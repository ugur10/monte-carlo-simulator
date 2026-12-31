# <img src="docs/mark.svg" width="34" height="34" align="center" alt="">  Sales Forecasting Studio

Test a quarterly target against 20,000 simulated outcomes, then compare the forecast with actual sales.

**[Run a forecast →](https://ugur10.github.io/sales-forecasting-studio/)** · [Offline ZIP](https://github.com/ugur10/sales-forecasting-studio/releases/download/offline-1.7.0/Sales-Forecasting-Studio.zip)

[![Testing a lost Meridian deal drops the odds from 60.9% to 16.0%. Undo restores the forecast.](docs/demo.gif)](https://ugur10.github.io/sales-forecasting-studio/)

<details>
<summary>Usage and local setup</summary>

Choose a target under **Target odds**. Open **Deal risk** to see how much each deal or linked group changes your chances. Select one to test a loss, then undo it. Save a forecast, change a deal and use **Scenarios → Compare** to see what moved. Record actual revenue to track accuracy. CSV exports contain deals only.

[Sample report](docs/sales-report.pdf) · [Mobile](docs/mobile.png)

Use Go 1.24+, GNU Make 4+ and curl.

```sh
make run
```

Open [localhost](http://127.0.0.1:8080). Run `make test` and `node analysis.test.cjs` to check the models. Keep the local server private. It has no authentication.

[How the forecast works](docs/model.md)

For offline use, extract the ZIP and open the HTML file. The hosted and offline editions store data separately.

</details>

[MIT License](LICENSE) · [Font notices](type.css)
