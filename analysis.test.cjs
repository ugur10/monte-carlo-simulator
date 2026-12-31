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

const baseline = { deals: [
  {name:'A',amount:100,odds:50}, {name:'A',amount:80,odds:100},
  {name:'B',amount:100,odds:10}, {name:'C',amount:30,odds:100,include:'no'} ] }
const now = { until:'2028-03-30', deals:[
  {name:'A',amount:100,odds:0,close:'2028-01-01'},
  {name:'B',amount:100,odds:10,close:'2028-04-01'},
  {name:'C',amount:30,odds:100,close:'2028-01-15'} ] }
assert.deepEqual(model.movements(baseline, now).map(x=>[x.name,x.delta]),[['A',-130],['C',30],['B',-10]])
assert.equal(model.movements({deals:[{name:'A',amount:100,odds:'5_0'}]}, {deals:[{name:'A',amount:100,odds:'50'}]}).length,0)
