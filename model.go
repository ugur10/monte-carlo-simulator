package main

import (
    "fmt"
    "math"
    "math/rand/v2"
    "net/url"
    "sort"
    "strconv"
    "strings"
    "time"
)

const trials = 20000
const bins = 28

type deal struct {
    name string
    amount int64
    odds float64
}
type result struct {
    Revision string
    Error, Odds, Mean, Low, High, Gross, Target, Median, Driver, Swing, Count string
    Bars []bar
}
type bar struct { Miss, Hit, Label string }

func money(n int64) string {
    s:=strconv.FormatInt(n,10)
    for i:=len(s)-3;i>0;i-=3 { s=s[:i]+","+s[i:] }
    return "$"+s
}
func dollars(raw string) (int64,bool) {
    v,e:=strconv.ParseInt(strings.TrimSpace(raw),10,64)
    return v,e==nil && v>0 && v<=100000000000
}
func invalid(s string) result {return result{Error:s}}
func forecast(f url.Values) result {
    target,ok:=dollars(f.Get("target"))
    if !ok {return invalid("Enter a target in whole dollars between $1 and $100 billion.")}
    until:=f.Get("until")
    if _,err:=time.Parse("2006-01-02",until);until!="" && err!=nil {return invalid("Check the forecast end date.")}
    n:=len(f["name"])
    if n>100 {return invalid("Use up to 100 deals per forecast.")}
    for _,k:=range []string{"amount","odds","close","include"} {
        if len(f[k])!=n {return invalid("A row is incomplete. Check the deal fields.")}
    }
    ds:=[]deal{}
    for i,name:=range f["name"] {
        if f["include"][i]=="no" {continue}
        date:=f["close"][i]
        if _,err:=time.Parse("2006-01-02",date);date!="" && err!=nil {return invalid("Check the close date in row "+strconv.Itoa(i+1)+".")}
        if until!="" && (date=="" || date>until) {continue}
        a,ok:=dollars(f["amount"][i])
        p,e:=strconv.ParseFloat(f["odds"][i],64)
        if !ok || e!=nil || math.IsNaN(p) || p<0 || p>100 || strings.TrimSpace(name)=="" {
            return invalid(fmt.Sprintf("Row %d needs a deal name, a positive whole-dollar amount up to $100 billion and a win chance from 0 to 100%%.",i+1))
        }
        ds=append(ds,deal{name,a,p/100})
    }
    if len(ds)==0 {return invalid("No deals in this forecast. Add a deal, include a row or clear the date filter.")}
    return simulate(ds,target)
}
func pct(n int) string {
    if n>0 && n<10 {return "<0.1%"}
    if n<trials && n>trials-10 {return ">99.9%"}
    return fmt.Sprintf("%.1f%%",float64(n)*100/trials)
}
func simulate(ds []deal,target int64) result {
    var gross int64
    var mean float64
    for _,d:=range ds {gross+=d.amount; mean+=float64(d.amount)*d.odds}
    totals:=make([]int64,trials)
    pivot:=make([]int,len(ds))
    wins:=make([]bool,len(ds))
    // Separate reproducible streams keep comparisons stable when a deal is toggled.
    streams:=make([]*rand.Rand,len(ds))
    for i,d:=range ds {
        seed:=uint64(17)
        for _,r:=range d.name {seed=seed*131+uint64(r)}
        serial:=uint64(97)
        for j:=0;j<i;j++ {if ds[j].name==d.name {serial++}}
        streams[i]=rand.New(rand.NewPCG(seed,serial))
    }
    hits:=0
    var counts,above [bins]int
    peak:=1
    for k:=range totals {
        var sum int64
        for i,d:=range ds {
            wins[i]=streams[i].Float64()<d.odds
            if wins[i] {sum+=d.amount}
        }
        totals[k]=sum
        b:=min(bins-1,int(sum*bins/gross))
        counts[b]++
        peak=max(peak,counts[b])
        if sum>=target {hits++;above[b]++}
        for i,d:=range ds {
            without:=sum
            if wins[i] {without-=d.amount}
            if without<target && without+d.amount>=target && d.odds>0 && d.odds<1 {pivot[i]++}
        }
    }
    sort.Slice(totals,func(i,j int)bool{return totals[i]<totals[j]})
    out:=result{Odds:pct(hits),Mean:money(int64(math.Round(mean))),Low:money(totals[trials/10]),High:money(totals[trials*9/10]),Median:money(totals[trials/2]),Gross:money(gross),Target:money(target),Count:strconv.Itoa(len(ds))}
    best:=0
    for i,x:=range pivot {
        if x>best {best=x;out.Driver=ds[i].name;out.Swing=strings.TrimSuffix(pct(x),"%")}
    }
    height:=func(x int)string{return fmt.Sprintf("%.4f",100*float64(x)/float64(peak))}
    for b,c:=range counts {
        start:=(int64(b)*gross+bins-1)/bins
        end:=(int64(b+1)*gross+bins-1)/bins-1
        if b==bins-1 {end=gross}
        label:=money(start)+" to "+money(end)+" · "+pct(c)
        if end<start {label="No outcomes"}
        out.Bars=append(out.Bars,bar{height(c-above[b]),height(above[b]),label})
    }
    return out
}
