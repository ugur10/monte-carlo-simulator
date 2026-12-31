package main

import (
	"bytes"
	"github.com/xuri/excelize/v2"
	"net/url"
	"testing"
)

func TestForecast(t *testing.T) {
	f := url.Values{"target": {"100"}, "name": {"A", "B"}, "amount": {"100", "80"}, "odds": {"100", "0"}, "close": {"2027-01-01", ""}, "include": {"yes", "yes"}}
	if o := forecast(f); o.Odds != "100.0%" || o.Mean != "$100" || o.Low != "$100" || o.High != "$100" {
		t.Fatal(o)
	}
	f.Set("target", "101")
	if forecast(f).Odds != "0.0%" {
		t.Fatal("target boundary")
	}
	f.Set("until", "2027-01-01")
	if forecast(f).Count != "1" {
		t.Fatal("date filter")
	}
	f["include"][0] = "no"
	if forecast(f).Error == "" {
		t.Fatal("empty selection")
	}
	f["include"][0] = "yes"
	for _, s := range []string{"NaN", "-1", "101", ""} {
		f["odds"][0] = s
		if forecast(f).Error == "" {
			t.Fatal(s)
		}
	}
}
func TestRepeatable(t *testing.T) {
	d := []deal{{"A", 100, .5, ""}, {"B", 50, .25, ""}}
	a, b := simulate(d, 100), simulate(d, 100)
	if a.Odds != b.Odds || a.Mean != "$63" || a.Driver != "A" || a.Swing != "100.0" || a.Odds < "48" || a.Odds > "52" {
		t.Fatal(a)
	}
}

func TestDependencies(t *testing.T) {
	d := []deal{{"A", 100, .5, "Board"}, {"B", 100, .5, "board"}, {"C", 10, 1, ""}, {"D", 20, 0, ""}}
	x := simulate(d, 210)
	if x.Odds < "48" || x.Odds > "52" || x.Floor != "$10" || x.Ceiling != "$210" || x.Risks[0].Size != 2 || x.Risks[0].Loss != "0.0%" {
		t.Fatal(x)
	}
	d[1].group = ""
	y := simulate(d, 210)
	if y.Odds < "23" || y.Odds > "27" {
		t.Fatal(y)
	}
}
func TestImports(t *testing.T) {
	s := []byte("Opportunity Name,Amount,Probability (%),Close Date\nAcme,\"$1,200\",65%,3/31/2027\n")
	rows, err := parseSheet(s, false)
	if err != nil || rows[0]["amount"] != "1200" || rows[0]["close"] != "2027-03-31" {
		t.Fatal(rows, err)
	}
	if _, e := parseSheet(bytes.ReplaceAll(s, []byte("65%"), []byte("150%")), false); e == nil {
		t.Fatal("invalid probability")
	}
	book := excelize.NewFile()
	defer book.Close()
	for k, v := range map[string]any{"A1": "Deal Name", "B1": "Amount", "C1": "Deal Probability", "A2": "Excel", "B2": 6000, "C2": 0.8} {
		if e := book.SetCellValue("Sheet1", k, v); e != nil {
			t.Fatal(e)
		}
	}
	style, err := book.NewStyle(&excelize.Style{NumFmt: 10})
	if err != nil {
		t.Fatal(err)
	}
	for k, v := range map[string]any{"A3": "Certain", "B3": 500, "C3": 1} {
		book.SetCellValue("Sheet1", k, v)
	}
	if err := book.SetCellStyle("Sheet1", "C3", "C3", style); err != nil {
		t.Fatal(err)
	}
	book.SetCellValue("Sheet1", "C1", "Probability")
	buf, e := book.WriteToBuffer()
	if e != nil {
		t.Fatal(e)
	}
	x, e := parseSheet(buf.Bytes(), true)
	if e != nil || x[0]["odds"] != "80" || x[1]["odds"] != "100" {
		t.Fatal(x, e)
	}
}

func TestOddsCurve(t *testing.T) {
	// Reach or exceed the threshold, including ties.
	points := survival([]int64{0, 25, 50, 50, 100}, 100)
	if len(points) != 101 || points[0] != 5 || points[50] != 3 || points[51] != 1 || points[100] != 1 {
		t.Fatal(points)
	}
	for i := 1; i < len(points); i++ {
		if points[i] > points[i-1] {
			t.Fatal(i)
		}
	}
}
func TestPreviewTie(t *testing.T) {
	if got := sampleText(19850); got != "19850:99.2%" {
		t.Errorf("preview %s differs from applied forecast", got)
	}
}

func TestRepeatedDealNamesKeepLossPreview(t *testing.T) {
	f := url.Values{"target": {"10000"}, "name": {"Sample", "Sample"}, "amount": {"1000", "10000"}, "odds": {"50", "50"}, "close": {"", ""}, "include": {"yes", "yes"}}
	before := forecast(f)
	f["include"][0] = "no"
	after := forecast(f)
	if before.Risks[1].Indices != "0" || before.Risks[1].Loss != after.Odds {
		t.Fatalf("expected preview %s, applied %s", before.Risks[1].Loss, after.Odds)
	}
}

func simulate(ds []deal, target int64) result {
	serials := make([]uint64, len(ds))
	seen := map[string]uint64{}
	for i, d := range ds {
		seen[d.name]++
		serials[i] = 96 + seen[d.name]
	}
	return simulateStreams(ds, target, serials)
}
