# Sales Forecasting Studio

[![Cloud checks](https://github.com/ugur10/monte-carlo-simulator/actions/workflows/pipeline.yml/badge.svg)](https://github.com/ugur10/monte-carlo-simulator/actions/workflows/pipeline.yml)

**How likely are we to hit the number, and which deals could change that?** Run a pipeline review with 20,000 repeatable simulations. Compare a plan with a downside scenario, then record what closed.

![Sales forecast with example deals and a revenue distribution](docs/forecast.png)

[Mobile view](docs/mobile.png) · [Example executive report](docs/sales-report.pdf) · [Example CRM export](examples/deals.csv) · [Method and architecture](docs/model.md)

## Try a review

1. With Go 1.24+, GNU Make 4 and curl installed, run `make run`. Open [the studio](http://127.0.0.1:8080).
2. Start with the example or select **Import**. Review the amounts and percentages before appending or replacing the pipeline.
3. Enter a target and optional close-by date. Excluded rows and deals without a qualifying date are dimmed. Clear the cutoff to include undated deals.
4. Save a baseline. In the **•••** menu, give deals waiting on the same approval a shared risk group. Review the change in target probability under **Scenarios → Compare**.
5. Select **PDF report** and choose **Save as PDF** in the print dialog. Record closed revenue under **Scenarios → Actuals** after the period ends.

## Spreadsheet and CRM imports

Use UTF-8 CSV or the first sheet of an unencrypted XLSX workbook. The importer recognizes common HubSpot and Salesforce export headers. It accepts up to 100 deals and 4 MB per upload. Export data from your CRM first. There is no account connection or background synchronization.

| Data | Examples |
| --- | --- |
| Name | Deal Name, Opportunity Name, Name |
| Whole USD | Amount, Deal Value, Value |
| Win chance | Probability (%), Win Probability, Deal Probability, Odds |
| Optional | Close Date, Owner, Stage, Risk Group, Notes, Include |

Use explicit percentages like `65%` in CSV. Bare numbers between 0 and 1 are fractions except in the Odds column. Prefer ISO dates like `2027-03-31`. US month/day/year dates are also accepted. Check the preview for formatting issues. Export the current table from **Manage**.

## Running and privacy

`make build` produces one executable with browser assets embedded. Run `make test` for model and import tests. GitHub Actions also checks the browser workflow on phone and desktop widths.

The server binds to loopback by default. Keep it private. It has no user authentication. Uploaded files and calculation inputs go to the app server for processing. Drafts, scenarios and actuals use this browser's local storage. Clearing site data removes them. CSV export backs up deal rows only.

The [original Svelte version](https://github.com/ugur10/monte-carlo-simulator/tree/archive/svelte) retains its configurable JSON simulation API.
