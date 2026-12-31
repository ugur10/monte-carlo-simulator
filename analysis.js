// Equal group labels share a uniform draw in the Go engine.
// Joint win probability is min(p,q), so the variance lift is exact.
function exposure(deals, linked = true) {
  let variance = 0,
    mean = 0,
    floor = 0,
    ceil = 0,
    independent = 0;
  deals.forEach(([value, p, group = "default"], i) => {
    mean += value * p;
    if (p === 1) floor += value;
    if (p > 0) ceil += value;
    independent += value ** 2 * p * (1 - p);
    if (linked && group)
      for (const [v, q, g = "default"] of deals.slice(0, i)) {
        if (group === g) variance += 2 * v * value * (Math.min(p, q) - p * q);
      }
  });
  return {
    variance: variance + independent,
    independent,
    range: [floor, mean, ceil],
  };
}
function accuracy(rows) {
  const bands = Array.from({ length: 5 }, () => ({ n: 0, hits: 0, sum: 0 }));
  let brier = 0,
    bias = 0,
    mae = 0;
  for (const [p, expected, actual, target] of rows) {
    const hit = Number(actual >= target);
    const b = bands[Math.min(4, Math.floor(5 * p))];
    b.n++;
    b.hits += hit;
    b.sum += p;
    brier += (p - hit) ** 2;
    bias += expected - actual;
    mae += Math.abs(expected - actual);
  }
  const n = rows.length || 1;
  return { bands, brier: brier / n, bias: bias / n, mae: mae / n };
}
if (typeof module !== "undefined")
  module.exports = Object.assign(exposure, { accuracy });
function briefing() {
  const root = $("#analysis");
  root.hidden =
    !$("#chance") || $("#answer").getAttribute("aria-busy") === "true";
  if (root.hidden) return;
  const active = last.deals.filter(
    (d) =>
      d.include !== "no" && (!last.until || (d.close && d.close <= last.until)),
  );
  const risk = exposure(
    active.map((d) => [
      Number(d.amount),
      Number(d.odds) / 100,
      d.group.trim().toLowerCase(),
    ]),
  );
  const [low, high] = $("#range").textContent.split(" to ").map(amount);
  const mean = risk.range[1],
    target = Number(last.target),
    gross = active.reduce((s, d) => s + Number(d.amount), 0);
  const today = new Date(),
    day = [
      today.getFullYear(),
      ...[today.getMonth() + 1, today.getDate()].map((n) =>
        String(n).padStart(2, "0"),
      ),
    ].join("-");
  const overdue = active.filter(
    (d) => d.close && d.close < day && +d.odds > 0 && +d.odds < 100,
  );
  const missing = last.deals.filter(
    (d) => d.include !== "no" && !d.close,
  ).length;
  const biggest = active.slice().sort((a, b) => b.amount - a.amount)[0];
  root.innerHTML = `<h2>Executive outlook</h2><div class=gridlab>${[
    ["Pessimistic · P10", low],
    ["Expected · mean", mean],
    ["Optimistic · P90", high],
  ]
    .map(
      ([l, n]) =>
        `<div class=metric><small>${l}</small>${usd(n)}<progress value="${n}" max="${Math.max(1, gross)}"></progress></div>`,
    )
    .join(
      "",
    )}</div><p>${(gross / target).toFixed(2)}× coverage · ${overdue.length} past due · ${missing} missing dates</p><p>Revenue standard deviation is ${usd(Math.sqrt(risk.variance))} with linked risks versus ${usd(Math.sqrt(risk.independent))} if independent.</p>`;
  const advice = (msg) => (note(msg, root).className = "advice");
  if (high < target)
    advice(
      "Even the optimistic case is short by " +
        usd(target - high) +
        ". Source additional opportunities or revise the deadline.",
    );
  else if (low < target)
    advice(
      "Build a fallback for the " +
        usd(target - low) +
        " downside gap. Confirm buying dates with the largest accounts.",
    );
  else
    advice(
      "The downside estimate covers the target. Protect close dates before committing additional spend.",
    );
  if (overdue.length)
    advice("Reconfirm " + overdue[0].name + " and update expired close dates.");
  if (missing)
    advice(
      "Set missing dates before applying a cutoff. Undated deals are excluded with a cutoff.",
    );
  if (biggest && biggest.amount / gross > 0.35)
    advice(
      biggest.name +
        " accounts for " +
        Math.round((100 * biggest.amount) / gross) +
        "% of pipeline value. Check the approval path and assign a backup opportunity.",
    );
  if (risk.variance > risk.independent)
    advice(
      "Separate opportunities that rely on the same budget. Stress-test the linked group before committing.",
    );
  const data = saved
    .filter((s) => s.metrics && s.actual != null)
    .map((s) => [
      amount(s.metrics.Probability) / 100,
      amount(s.metrics.Expected),
      Number(s.actual),
      amount(s.metrics.Target),
    ])
    .filter((r) => r.every(Number.isFinite) && r[0] >= 0 && r[0] <= 1);
  const title = document.createElement("h3");
  title.textContent = "Forecast accuracy";
  root.append(title);
  if (!data.length) {
    note(
      "Save scenarios and record actual revenue to compare target probabilities with hit rates.",
      root,
    );
    return;
  }
  const { bands, brier, bias, mae } = accuracy(data);
  note(
    data.length +
      " outcomes · Mean absolute error " +
      usd(mae) +
      " · Forecast minus actual " +
      usd(bias) +
      " · Brier score " +
      brier.toFixed(3) +
      " (lower is better)",
    root,
  );
  note("Predicted target chance → observed hit rate, in 20-point bands", root);
  for (const b of bands.filter((b) => b.n)) {
    const p = b.sum / b.n,
      rate = b.hits / b.n;
    const line = note(
      Math.round(p * 100) +
        "% → " +
        Math.round(rate * 100) +
        "% · " +
        b.hits +
        "/" +
        b.n +
        " hits",
      root,
    );
    const bar = document.createElement("progress");
    bar.max = 1;
    bar.value = rate;
    bar.setAttribute("aria-label", "Observed hit rate");
    line.append(" ", bar);
    if (b.n >= 5 && Math.abs(rate - p) > 0.1)
      advice(
        "Review the " +
          Math.round(p * 100) +
          "% forecasts for " +
          (rate < p ? "overconfidence." : "underconfidence."),
      );
  }
  note(
    "Uses rounded scenario probabilities. Small samples and overlapping scenarios can distort calibration. Record one forecast per period.",
    root,
  );
}

function chartTarget(fraction, gross) {
  return Math.min(
    1e11,
    Math.max(1, Math.round(Math.min(1, Math.max(0, fraction)) * gross)),
  );
}
if (typeof module !== "undefined") module.exports.chartTarget = chartTarget;

// Expected revenue is additive even for linked deals. Track inclusion separately
// from zero odds so a lost deal and a moved cutoff stay distinguishable.
function movements(before, after) {
  const byName = new Map();
  for (const [key, data] of [["prior", before], ["current", after]]) {
    for (const d of data.deals) {
      const name = d.name.trim();
      if (!byName.has(name)) byName.set(name, {name});
      const row = byName.get(name);
      const state = row[key] ??= { total:0, count:0, active:0, reasons:new Set() };
      state.count++;
      if (d.include === "no") state.reasons.add("Excluded");
      else if (data.until && (!d.close || d.close > data.until)) state.reasons.add("Outside cutoff");
      else {
        state.active++;
        const odds = Number(String(d.odds).replaceAll("_", ""));
        const value = Number(d.amount) * odds / 100;
        if (!Number.isFinite(value)) return null;
        state.total += value;
      }
    }
  }
  const result = [];
  for (const row of byName.values()) {
    const {prior, current} = row;
    const delta = (current?.total || 0) - (prior?.total || 0);
    if (Math.abs(delta) < 0.000001) continue;
    let reason = "Revised";
    if (!prior) reason = "Added";
    else if (!current) reason = "Removed";
    else if (!current.active) reason = [...current.reasons].join(" / ");
    else if (!prior.active) reason = "Included";
    if (prior?.count > 1 || current?.count > 1) reason += " · grouped by name";
    result.push({...row, delta, reason});
  }
  return result.sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta));
}
if (typeof module !== "undefined") module.exports.movements = movements;
