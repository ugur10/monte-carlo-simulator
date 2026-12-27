package main

import (
	"bytes"
	"strings"
	"testing"

	"github.com/xuri/excelize/v2"
)

func TestUploadIncludeCSV(t *testing.T) {
	const head = "Deal,Amount,Probability,Include\n"
	for _, tc := range []struct{ input, want string }{
		{"", "yes"}, {" YES ", "yes"}, {"TrUe", "yes"}, {"1", "yes"},
		{"No", "no"}, {" FALSE ", "no"}, {"0", "no"}, {"no", "no"},
	} {
		t.Run("flag="+tc.input, func(t *testing.T) {
			rows, err := parseUpload([]byte(head+"Demo,500,80%,"+tc.input+"\n"), "CSV")
			if err != nil || len(rows) != 1 || rows[0]["include"] != tc.want {
				t.Fatalf("wanted %s, got %v, error %v", tc.want, rows, err)
			}
		})
	}
	rows, err := parseUpload([]byte("Deal,Amount,Probability\nDemo,500,80%\n"), "")
	if err != nil || len(rows) != 1 || rows[0]["include"] != "yes" {
		t.Fatal("Include should default to yes when absent", rows, err)
	}
	rows, err = parseUpload([]byte(head+"First,500,80%,1\nSecond,250,90%,maybe\n"), "csv")
	if rows != nil || err == nil || !strings.Contains(err.Error(), "Row 3") || !strings.Contains(err.Error(), "Include") {
		t.Fatal("invalid flag must identify its row without returning a partial import", rows, err)
	}
}

func TestUploadIncludeXLSX(t *testing.T) {
	book := excelize.NewFile()
	defer book.Close()
	for cell, value := range map[string]any{
		"A1": "Name", "B1": "Amount", "C1": "Odds", "D1": "Include",
		"A2": "Excluded", "B2": 500, "C2": 90, "D2": false,
		"A3": "Included", "B3": 100, "C3": 25, "D3": true,
	} {
		if err := book.SetCellValue("Sheet1", cell, value); err != nil {
			t.Fatal(err)
		}
	}
	data, err := book.WriteToBuffer()
	if err != nil {
		t.Fatal(err)
	}
	rows, err := parseUpload(data.Bytes(), "xlsx")
	if err != nil || len(rows) != 2 || rows[0]["include"] != "no" || rows[1]["include"] != "yes" {
		t.Fatal(rows, err)
	}
}

func TestUploadFormatAndLimit(t *testing.T) {
	const valid = "Deal,Amount,Odds\nTest,100,50\n"
	if _, err := parseUpload([]byte(valid), "xls"); err == nil {
		t.Fatal("unsupported format accepted")
	}
	raw := append([]byte(valid), bytes.Repeat([]byte{'\n'}, maxUploadBytes-len(valid))...)
	if rows, err := parseUpload(raw, "csv"); err != nil || len(rows) != 1 {
		t.Fatal("file at the limit should be accepted", rows, err)
	}
	if _, err := parseUpload(append(raw, '\n'), "csv"); err == nil || !strings.Contains(err.Error(), "4 MB") {
		t.Fatal("oversized file accepted", err)
	}
}
