# Sales Forecasting Studio

![Sales Forecasting Studio. Odds of hitting the example target fall from 60.9% to 16.0% without Meridian.](docs/cover.svg)

<p align="center">
  <a href="https://github.com/ugur10/sales-forecasting-studio/actions/workflows/pipeline.yml"><img alt="Build and browser tests" src="https://github.com/ugur10/sales-forecasting-studio/actions/workflows/pipeline.yml/badge.svg?branch=main"></a>
  <img alt="Go 1.24+" src="https://img.shields.io/badge/Go-1.24%2B-176786?style=flat">
  <img alt="UI built with templ and Datastar" src="https://img.shields.io/badge/UI-templ%20%2B%20Datastar-354ec3?style=flat">
  <img alt="Single binary" src="https://img.shields.io/badge/deploy-single%20binary-21334d?style=flat">
</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> ·
  <a href="docs/sales-report.pdf"><b>Executive PDF</b></a> ·
  <a href="examples/deals.csv"><b>Sample CRM data</b></a> ·
  <a href="docs/mobile.png"><b>Mobile view</b></a> ·
  <a href="docs/model.md"><b>Model notes</b></a>
</p>

**You’re forecasting $118,700 against a $110,000 target. How confident should you be?**

With the eight deals in the built-in example, revenue clears the target in **60.9%** of simulations. Lose one $48,000 deal, Meridian, and those odds fall to **16.0%**. That makes Meridian the first deal worth discussing at the next pipeline review.

Sales Forecasting Studio helps founders and sales leads run that review. Import a pipeline, test what happens when deals slip together, and bring a PDF summary to the meeting.

## Inside the studio

<a href="docs/forecast.png"><img src="docs/forecast.png" width="100%" alt="Desktop forecast with target odds, revenue histogram, outcome bounds and eight editable deals"></a>

### Read the forecast

| Question | Built-in example | How to use it |
| --- | ---: | --- |
| What could close? | $181,000 | Total face value of the included deals |
| What should we expect? | $118,700 | Each deal weighted by its estimated win probability |
| How wide is the range? | $73,000 to $159,000 | 10th and 90th percentiles of simulated revenue |
| What if Meridian falls through? | −44.9 pp | Change in target odds when that deal contributes zero |

The smallest and largest possible outcomes are shown separately. A best case is a ceiling, and the middle 80% describes the range between two simulated percentiles.

## Quick start

Install [Go 1.24+](https://go.dev/dl/), GNU Make 4+ and curl. On macOS, use `gmake` if the system Make is older than version 4.

```sh
git clone https://github.com/ugur10/sales-forecasting-studio.git sales-forecasting-studio
cd sales-forecasting-studio
make run
```

Open **[127.0.0.1:8080](http://127.0.0.1:8080)**. The first build downloads dependencies, generates the views, runs tests and compiles one executable. Subsequent launches only need `./pipeline`.

## Run a pipeline review

1. **Save your baseline.** Keep the $110,000 example target and save the current forecast as *Base case*.
2. **Stress-test a loss.** Clear Meridian’s checkbox. Open **Scenarios** and choose **Compare** under *Base case* to see the new odds, expected revenue and downside. Use **Undo** to restore the deal.
3. **Test a shared approval.** Open **•••** for Meridian and Forma. Give both the same risk group, such as *Board approval*. Their individual probabilities stay fixed, but their outcomes now move together.
4. **Prepare the meeting.** Expand **Concentration & shared risks** to see which losses matter most. Choose **PDF report → Save as PDF** to export the forecast and ranked exposures. [View the sample report](docs/sales-report.pdf).
5. **Check the forecast later.** Enter booked revenue under **Scenarios → Actuals**. The studio tracks the mean absolute dollar error across recorded forecasts.

> [!TIP]
> A shared group represents a strong dependency. Two independent 50% deals both close roughly 25% of the time. With the same approval group, they both close roughly 50% of the time. Their expected revenue stays the same.

## Bring your own deals

Choose **Import** and preview a UTF-8 CSV or the first sheet of an unencrypted XLSX workbook. Append to the current pipeline or replace it. The [five-deal sample](examples/deals.csv) includes a shared approval group and differs from the built-in demo.

| Column | Example | Accepted headers |
| --- | --- | --- |
| Name | Meridian | Deal Name, Opportunity Name, Name |
| Amount | 48000 | Amount, Deal Value, Value |
| Probability | 70% | Probability (%), Win Probability, Deal Probability, Odds |
| Optional details | 2027-03-07 | Close Date, Owner, Stage, Risk Group, Notes, Include |

<details>
<summary><b>CRM compatibility, dates and limits</b></summary>

- Export a file from HubSpot or Salesforce first. The importer recognizes common column names. It does not connect to your CRM account.
- Use up to 100 deals, a 4 MB file and positive whole-dollar USD amounts.
- Prefer explicit percentages like `65%`. Bare decimals between 0 and 1 are fractions except in the Odds column. Check the preview before accepting.
- ISO dates such as `2027-03-31` are unambiguous. US month/day/year dates also work. A close-by filter excludes undated and later deals.
- Use **Manage → Export deals as CSV** to back up the current rows. Scenario history and actuals stay in your browser.

</details>

## Under the hood

| Component | Responsibility |
| --- | --- |
| [Go + Chi](main.go) | Serve the embedded app and handle forecast and import requests |
| [Monte Carlo engine](model.go) | Run 20,000 repeatable trials, compute percentiles and stress-test each exposure |
| [templ + Datastar](view.templ) | Stream updated HTML into the forecast while keeping the deal editor in place |
| [Excelize + Go CSV](import.go) | Normalize spreadsheet and CRM export rows before import |
| [Browser](app.js) | Manage draft edits, undo, scenario comparisons, actuals and print output |

[Model assumptions and limitations](docs/model.md) · [Automated tests](model_test.go) · [GitHub Actions](.github/workflows/pipeline.yml)

### Build and verify

```sh
make test       # Forecast and spreadsheet tests
make build      # Test and compile the embedded application
./pipeline      # Run the compiled binary
```

GitHub Actions also exercises Chrome at 360, 390 and 1280 px, checks scenario persistence and imports, and generates a PDF and screenshots from the example data.

### Data and privacy

The server binds to loopback by default and has no user authentication. Keep it private. Files and forecast inputs go to the app server for processing. The app does not retain the uploaded file. Drafts, scenarios and actuals live in this browser’s local storage and disappear if you clear site data.

## Related projects

- [Pricing Strategy Studio](https://github.com/ugur10/pricing-strategy-sandbox) shows how much conversion can change after a price increase while preserving new subscription revenue.
- The [archived Svelte implementation](https://github.com/ugur10/sales-forecasting-studio/tree/archive/svelte) preserves the earlier configurable JSON API.
