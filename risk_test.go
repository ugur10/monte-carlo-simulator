package main

import "testing"

func TestRankedGroupPositions(t *testing.T) {
	o := simulate([]deal{{"Base", 20, 1, ""}, {"A", 75, .5, "Board"}, {"B", 4, 0, ""}, {"C", 75, .5, "board"}}, 120)
	if o.Risks[0].Indices != "1,3" || o.Risks[0].Loss != "0.0%" {
		t.Fatal(o.Risks)
	}
}
