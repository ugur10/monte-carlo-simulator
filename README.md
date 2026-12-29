# Sales Forecasting Studio

Estimate the odds of reaching a sales target, find the deal that matters most and test what happens if it slips.

**[Open the forecast](https://ugur10.github.io/sales-forecasting-studio/)** · [Previous offline release](https://github.com/ugur10/sales-forecasting-studio/releases/download/offline-1.0.0/Sales-Forecasting-Studio.zip) · [Mobile view](docs/mobile.png) · [Sample report](docs/sales-report.pdf) · [Model notes](docs/model.md)

Calculations and imports run in your browser. For offline use, extract the ZIP and open `Sales-Forecasting-Studio.html`. Each version saves your work separately.

![Target probability, sales distribution, risk and deal editor](docs/forecast.png)

## Run a pipeline review

1. Choose **Import file** for a CSV or XLSX, or **Start fresh** to add deals by hand. Set the revenue target and optional close date.
2. Read the estimated chance of reaching the target. The middle 80% spans the 10th to 90th percentiles of 20,000 repeatable simulations.
3. **Save scenario** to keep a baseline. Choose **Test this loss** to remove the largest exposure, then **Undo change** to restore it. Search filters the deal list without changing the forecast.
4. Open **Scenarios** to compare results or record actual revenue. Choose **PDF report** to print the review, or **Manage** to export deals as CSV.

In the included example, $118,700 in expected sales gives a **60.9%** chance of reaching $110,000. Without Meridian, the chance falls to **16.0%**.

### Import rules

Use [the sample CSV](examples/deals.csv) or a CRM export with name, whole USD amount and probability. Use explicit percentages such as `65%`. Optional columns include close date, owner, stage, notes, include and risk group. The first worksheet is used for XLSX. Limits are 4 MB and 100 deals.

A close date cutoff excludes later and undated deals. A shared risk group links deals to one approval. Equal probabilities in that group win or lose together. The result depends on the probabilities you supply.

### Storage

Drafts, scenarios and actuals stay in this browser. Export your deals before moving the HTML file or clearing browser storage. CSV backups exclude scenario history and actuals.

## Build from source

Use Go 1.24+, GNU Make 4+ and curl. On macOS use `gmake` if needed.

```sh
git clone https://github.com/ugur10/sales-forecasting-studio.git
cd sales-forecasting-studio
make run
```

Open [127.0.0.1:8080](http://127.0.0.1:8080). This version sends inputs to the local Go process. It has no authentication and is intended for private use.

[Automated checks](.github/workflows/pipeline.yml) run Go tests, browser checks and an offline test of the extracted ZIP. Both editions use the same [model](model.go), [spreadsheet importer](import.go) and [views](view.templ).

[Pricing Strategy Studio](https://github.com/ugur10/pricing-strategy-studio) · [Archived Svelte version](https://github.com/ugur10/sales-forecasting-studio/tree/archive/svelte)

## Executive outlook

Compare simulated P10 and P90 with the analytical mean. The risk comparison computes how common draws change revenue dispersion using the exact covariance of linked wins. Missing dates, late deals and concentrated revenue trigger review prompts.

Save one scenario per period and enter actual revenue in Scenarios → Actuals. The report measures revenue error, signed bias, Brier score and observed versus predicted target attainment in five bands. It uses displayed probabilities including rounded tails. Calibration is descriptive and does not rewrite deal probabilities. Run `node analysis.test.cjs` for fixed fixtures.
