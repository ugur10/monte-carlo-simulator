package main

import (
    "net/url"
    "testing"
)

func TestForecast(t *testing.T) {
    f:=url.Values{"target":{"100"},"name":{"A","B"},"amount":{"100","80"},"odds":{"100","0"},"close":{"2027-01-01",""},"include":{"yes","yes"}}
    if o:=forecast(f);o.Odds!="100.0%"||o.Mean!="$100"||o.Low!="$100"||o.High!="$100" {t.Fatal(o)}
    f.Set("target","101")
    if forecast(f).Odds!="0.0%" {t.Fatal("target boundary")}
    f.Set("until","2027-01-01")
    if forecast(f).Count!="1" {t.Fatal("date filter")}
    f["include"][0]="no"
    if forecast(f).Error=="" {t.Fatal("empty selection")}
    f["include"][0]="yes"
    for _,s:=range []string{"NaN","-1","101",""} {
        f["odds"][0]=s
        if forecast(f).Error=="" {t.Fatal(s)}
    }
}
func TestRepeatable(t *testing.T){
    d:=[]deal{{"A",100,.5},{"B",50,.25}}
    a,b:=simulate(d,100),simulate(d,100)
    if a.Odds!=b.Odds||a.Mean!="$63"||a.Driver!="A"||a.Swing!="100.0"||a.Odds<"48"||a.Odds>"52" {t.Fatal(a)}
}
