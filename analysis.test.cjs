const assert = require("node:assert/strict"),
  model = require("./analysis.js");
assert.deepEqual(
  model(
    [
      [100, 1],
      [200, 0],
    ],
    1,
  ).range,
  [100, 100, 100],
);
assert.equal(
  model(
    [
      [100, 0.5],
      [100, 0.5],
    ],
    1,
  ).variance,
  10000,
);
assert.equal(
  model([
    [100, 0.5, "a"],
    [100, 0.5, "b"],
  ]).variance,
  5000,
);
assert.equal(model.accuracy([[0.5, 100, 110, 110]]).brier, 0.25);
assert.equal(model.accuracy([[1, 100, 100, 100]]).bands[4].hits, 1);
assert.equal(model.accuracy([]).mae, 0);
assert.equal(model.chartTarget(0.5, 1500), 750);
assert.equal(model.chartTarget(-0.2, 1500), 1);
assert.equal(model.chartTarget(1, 2e11), 1e11);
