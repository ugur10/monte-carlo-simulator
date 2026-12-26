# Pipeline forecast

A single Go executable with Chi, templ and Datastar. Run `make build` with Go 1.24+, curl and GNU Make 4, then `./pipeline`. The default address is http://127.0.0.1:8080. Override ADDR to change the listener.

Set a revenue target and edit deal values and estimated win percentages. A close-by filter excludes undated deals. Toggle rows to model losses. Save alternative scenarios for side-by-side context and export deals from Manage. Browser storage is local to the browser profile. Clearing it removes drafts and scenarios. Only forecast fields are posted to the server. Notes, owner and stage stay local.

The forecast uses 20,000 independent trials with repeatable per-deal random streams. Target hits include equality. Expected revenue is analytical. The displayed interval uses the 10th and 90th percentiles. Deal leverage estimates how often winning rather than losing a given uncertain deal changes the target outcome. Results depend on entered probabilities and assume independent outcomes.

This UI replaces the Svelte app. The [archived version](https://github.com/ugur10/monte-carlo-simulator/tree/archive/svelte) retains the previous JSON API, custom simulation settings and multi-target output. The new /forecast route accepts form posts and streams HTML.
