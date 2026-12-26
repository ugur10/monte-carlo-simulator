# Forecast model

## What the numbers mean

- **Expected revenue** sums deal value times win probability, rounded to the nearest dollar. It need not be a possible exact outcome.
- **Target odds** count totals at or above the target in 20,000 trials. The middle 80% uses the 10th and 90th sample percentiles. Discrete outcomes can put more than 80% inside that interval.
- **Worst and best** assume only deals marked 100% close, or all deals above 0% close. These bounds differ from the percentile range.
- **Individual leverage** is the fraction of runs where switching one uncertain deal alone from lost to won crosses the target, keeping the other outcomes fixed.
- **Concentration** is the share of gross deal value in each independent deal or linked group. The stress test zeros out that entire exposure in every run. The drop is the difference in target probability in percentage points.
- **Accuracy** is mean absolute dollar error across saved forecasts with actuals. Each recorded scenario counts once, including scenarios covering the same period.

## Dependence and limitations

Independent deals draw separate reproducible uniform values. A shared group uses the first member's draw for every member. A deal wins when that draw falls below its probability. Two linked 50% deals win together roughly half the time, compared with roughly a quarter independently. Grouping preserves the expected total while changing the distribution.

This is a strong shared-dependency assumption. It does not model partial correlation or mutually exclusive bids. Renaming deals or reordering linked members can change the random stream. Rerunning the same inputs gives identical results. At 50% the Monte Carlo standard error is about 0.35 percentage points. Incorrect win estimates may have a much larger effect.

## Architecture

Chi serves an embedded templ page and static assets. Browser code manages draft editing, spreadsheet preview and named snapshots. Datastar posts the forecast form after edits. Go validates the active rows, runs the simulation, and streams the new results fragment. The distribution uses 28 equal-width bins. The Excelize reader and Go CSV parser return normalized rows before the user changes the pipeline. Browser print styles produce the executive report.
