# Sales Forecasting Studio

Estimate your odds of hitting a sales target and see which deals put it at risk.

**[Open the forecast →](https://ugur10.github.io/sales-forecasting-studio/)** · [Offline ZIP](https://github.com/ugur10/sales-forecasting-studio/releases/download/offline-1.1.0/Sales-Forecasting-Studio.zip) · [Sample report](docs/sales-report.pdf) · [Mobile](docs/mobile.png)

[![Forecast showing the target probability and distribution of simulated sales](docs/overview.png)](https://ugur10.github.io/sales-forecasting-studio/)

In the sample pipeline, select **Test this loss** to see what happens if Meridian falls through.

Save a scenario and record actual revenue to track accuracy. CSV exports include deals only.

<details>
<summary>Run locally</summary>

Use Go 1.24+, GNU Make 4+ and curl.

```sh
make run
```

Open [localhost](http://127.0.0.1:8080). Run `make test` and `node analysis.test.cjs` to check the models. Keep the local server private. It has no authentication.

[How the forecast works](docs/model.md)

For offline use, extract the ZIP and open the HTML file. The hosted and offline editions store data separately.

</details>
