package main

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/xuri/excelize/v2"
)

const maxUploadBytes = 4 << 20

// parseUpload validates the same file sizes and formats in the HTTP and WASM clients.
// An omitted format keeps the original CSV default.
func parseUpload(data []byte, format string) ([]map[string]string, error) {
	if len(data) > maxUploadBytes {
		return nil, fmt.Errorf("Choose a file of 4 MB or less.")
	}
	switch strings.ToLower(strings.TrimSpace(format)) {
	case "", "csv":
		return parseSheet(data, false)
	case "xlsx":
		return parseSheet(data, true)
	default:
		return nil, fmt.Errorf("Choose a CSV or XLSX file.")
	}
}

func importDeals(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxUploadBytes))
	if err != nil {
		http.Error(w, "Choose a file of 4 MB or less.", 413)
		return
	}
	rows, err := parseUpload(raw, r.URL.Query().Get("format"))
	if err != nil {
		http.Error(w, err.Error(), 400)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(rows)
}

var headers = map[string]string{
	"name": "name", "deal": "name", "dealname": "name", "opportunityname": "name", "opportunity": "name", "title": "name",
	"amount": "amount", "amountusd": "amount", "value": "amount", "dealvalue": "amount", "dealamount": "amount", "revenue": "amount",
	"odds": "odds", "probability": "odds", "winprobability": "odds", "dealprobability": "odds", "win": "odds", "hsdealstageprobability": "odds",
	"close": "close", "closedate": "close", "expectedclosedate": "close", "closingdate": "close",
	"dealowner": "owner", "opportunityowner": "owner", "owner": "owner", "stage": "stage", "dealstage": "stage", "notes": "notes",
	"include": "include", "group": "group", "riskgroup": "group", "dependency": "group",
}
var nonLetter = regexp.MustCompile("[^a-z]")
var usd = regexp.MustCompile("^[$]?([0-9]+|[0-9]{1,3}(,[0-9]{3})+)([.]0+)?$")

func parseSheet(raw []byte, xlsx bool) ([]map[string]string, error) {
	var next func() ([]string, error)
	formattedPercent := func(row, col int) bool { return false }
	epoch := false
	if xlsx {
		book, err := excelize.OpenReader(bytes.NewReader(raw), excelize.Options{UnzipSizeLimit: 32 << 20, UnzipXMLSizeLimit: 4 << 20})
		if err != nil {
			return nil, fmt.Errorf("Cannot read workbook. Use an unencrypted .xlsx file.")
		}
		defer book.Close()
		formattedPercent = func(row, col int) bool {
			cell, e := excelize.CoordinatesToCellName(col, row)
			if e != nil {
				return false
			}
			id, e := book.GetCellStyle(book.GetSheetName(0), cell)
			if e != nil {
				return false
			}
			style, e := book.GetStyle(id)
			return e == nil && style != nil && (style.NumFmt == 9 || style.NumFmt == 10 || (style.CustomNumFmt != nil && strings.Contains(*style.CustomNumFmt, "%")))
		}
		if props, e := book.GetWorkbookProps(); e == nil && props.Date1904 != nil {
			epoch = *props.Date1904
		}
		it, err := book.Rows(book.GetSheetName(0))
		if err != nil {
			return nil, fmt.Errorf("Cannot read the first worksheet.")
		}
		defer it.Close()
		next = func() ([]string, error) {
			if !it.Next() {
				if it.Error() != nil {
					return nil, it.Error()
				}
				return nil, io.EOF
			}
			return it.Columns(excelize.Options{RawCellValue: true})
		}
	} else {
		c := csv.NewReader(bytes.NewReader(raw))
		first, _, _ := bytes.Cut(raw, []byte("\n"))
		if bytes.Count(first, []byte(";")) > bytes.Count(first, []byte(",")) {
			c.Comma = ';'
		}
		next = c.Read
	}
	head, err := next()
	if err != nil || len(head) > 256 {
		return nil, fmt.Errorf("The first row must contain column names (up to 256).")
	}
	cols := map[string]int{}
	for i, h := range head {
		k := headers[nonLetter.ReplaceAllString(strings.ToLower(h), "")]
		if k == "" {
			continue
		}
		if _, found := cols[k]; found {
			return nil, fmt.Errorf("Keep only one %s column.", k)
		}
		cols[k] = i
	}
	for _, k := range []string{"name", "amount", "odds"} {
		if _, ok := cols[k]; !ok {
			return nil, fmt.Errorf("Missing %s column. Include Deal Name, Amount and Probability.", k)
		}
	}
	var out []map[string]string
	for line := 2; ; line++ {
		row, e := next()
		if e == io.EOF {
			break
		}
		if e != nil || line > 1002 {
			return nil, fmt.Errorf("Cannot read row %d. Check column counts and blank rows.", line)
		}
		d := map[string]string{}
		for k, i := range cols {
			if i < len(row) {
				d[k] = strings.TrimSpace(row[i])
			}
		}
		if d["name"] == "" && d["amount"] == "" && d["odds"] == "" {
			continue
		}
		if len(out) >= 100 {
			return nil, fmt.Errorf("Import up to 100 deals at a time.")
		}
		rawAmount := d["amount"]
		a, ok := dollars(strings.Split(strings.ReplaceAll(strings.TrimPrefix(rawAmount, "$"), ",", ""), ".")[0])
		if !ok || !usd.MatchString(rawAmount) {
			return nil, fmt.Errorf("Row %d needs a positive amount in whole USD.", line)
		}
		d["amount"] = strconv.FormatInt(a, 10)
		s := d["odds"]
		p, e := strconv.ParseFloat(strings.TrimSpace(strings.TrimSuffix(s, "%")), 64)
		key := nonLetter.ReplaceAllString(strings.ToLower(head[cols["odds"]]), "")
		if !strings.HasSuffix(s, "%") && (formattedPercent(line, cols["odds"]+1) || (p > 0 && p < 1 && key != "odds") || ((key == "hsdealstageprobability" || key == "dealprobability") && p == 1)) {
			p *= 100
		}
		if e != nil || math.IsNaN(p) || p < 0 || p > 100 {
			return nil, fmt.Errorf("Row %d needs a probability from 0 to 100%%.", line)
		}
		d["odds"] = strconv.FormatFloat(math.Round(p*10000)/10000, 'f', -1, 64)
		if s := d["close"]; s != "" {
			var date time.Time
			for _, layout := range []string{"2006-01-02", "1/2/2006", "1/2/06", time.RFC3339, "2006-01-02 15:04:05"} {
				if t, e := time.Parse(layout, s); e == nil {
					date = t
					break
				}
			}
			if xlsx && date.IsZero() {
				if v, e := strconv.ParseFloat(s, 64); e == nil && v > 0 && v < 2958466 {
					date, _ = excelize.ExcelDateToTime(v, epoch)
				}
			}
			if date.IsZero() {
				return nil, fmt.Errorf("Row %d needs a close date like 2027-03-31.", line)
			}
			d["close"] = date.Format("2006-01-02")
		}
		if d["name"] == "" || len(d["name"]) > 160 || len(d["group"]) > 80 || len(d["owner"]) > 80 || len(d["stage"]) > 80 || len(d["notes"]) > 2000 {
			return nil, fmt.Errorf("Row %d has a missing name or oversized text field.", line)
		}
		switch strings.ToLower(strings.TrimSpace(d["include"])) {
		case "", "yes", "true", "1":
			d["include"] = "yes"
		case "no", "false", "0":
			d["include"] = "no"
		default:
			return nil, fmt.Errorf("Row %d: use yes/no, true/false or 1/0 for Include, or leave it blank.", line)
		}
		out = append(out, d)
	}
	if len(out) == 0 {
		return nil, fmt.Errorf("No deal rows found.")
	}
	return out, nil
}
