// Optional command-line runner for the engine + AI tests:  node tests/run-node.js
// (The full suite, including the interface tests, runs in the browser: open tests/index.html.)
'use strict';
var T = require('./harness.js');
require('./engine.test.js');
require('./ai.test.js');

var t0 = Date.now();
T.run(function (suite, test, err) {
  if (err) console.log('  ✗ ' + suite + ' › ' + test + '\n      ' + (err && err.message));
}).then(function (res) {
  console.log('\n' + res.passed + ' passed, ' + res.failed + ' failed (' + (Date.now() - t0) + ' ms)');
  process.exit(res.failed ? 1 : 0);
});
