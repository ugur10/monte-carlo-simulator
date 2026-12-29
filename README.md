# Sales Forecasting Studio

What are the odds of hitting a higher target? Try it across 20,000 simulated outcomes.

**[Open the forecast →](https://ugur10.github.io/sales-forecasting-studio/)** · [Offline ZIP](https://github.com/ugur10/sales-forecasting-studio/releases/download/offline-1.4.0/Sales-Forecasting-Studio.zip) · [Sample report](docs/sales-report.pdf) · [Mobile](docs/mobile.png)

[![Setting a higher sales target lowers the simulated chance of reaching it from 60.9% to 31.8%](docs/demo.gif)](https://ugur10.github.io/sales-forecasting-studio/)

Pick a point on **Target odds**, then test what happens if Meridian falls through. Save the forecast and enter actual revenue later to measure accuracy. CSV exports contain deals only.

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
