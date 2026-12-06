/*
 * A tiny test harness that runs in the browser and in Node.
 *   describe('group', function () { it('does a thing', function () { expect(1).toBe(1); }); });
 * Async tests: return a Promise from it().
 */
(function (root) {
  'use strict';
  var suites = [], current = null;

  function describe(name, fn) {
    var suite = { name: name, tests: [], before: [] };
    var prev = current;
    current = suite;
    suites.push(suite);
    fn();
    current = prev;
  }
  function it(name, fn) { current.tests.push({ name: name, fn: fn }); }
  function beforeEach(fn) { current.before.push(fn); }

  function fmt(v) {
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  }

  function deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) if (!deepEqual(a[ka[i]], b[ka[i]])) return false;
    return true;
  }

  function expect(actual) {
    function assert(ok, msg) { if (!ok) throw new Error(msg); }
    var api = {
      toBe: function (e) { assert(actual === e, 'Expected ' + fmt(actual) + ' to be ' + fmt(e)); },
      toEqual: function (e) { assert(deepEqual(actual, e), 'Expected ' + fmt(actual) + ' to equal ' + fmt(e)); },
      toBeTruthy: function () { assert(!!actual, 'Expected ' + fmt(actual) + ' to be truthy'); },
      toBeFalsy: function () { assert(!actual, 'Expected ' + fmt(actual) + ' to be falsy'); },
      toBeGreaterThan: function (e) { assert(actual > e, 'Expected ' + fmt(actual) + ' > ' + fmt(e)); },
      toBeGreaterThanOrEqual: function (e) { assert(actual >= e, 'Expected ' + fmt(actual) + ' >= ' + fmt(e)); },
      toBeLessThan: function (e) { assert(actual < e, 'Expected ' + fmt(actual) + ' < ' + fmt(e)); },
      toBeLessThanOrEqual: function (e) { assert(actual <= e, 'Expected ' + fmt(actual) + ' <= ' + fmt(e)); },
      toContain: function (e) { assert(actual != null && actual.indexOf(e) !== -1, 'Expected ' + fmt(actual) + ' to contain ' + fmt(e)); },
      toMatch: function (re) { assert(re.test(actual), 'Expected ' + fmt(actual) + ' to match ' + re); },
      toThrow: function () {
        var threw = false;
        try { actual(); } catch (e) { threw = true; }
        assert(threw, 'Expected function to throw');
      }
    };
    api.not = {
      toBe: function (e) { assert(actual !== e, 'Expected ' + fmt(actual) + ' not to be ' + fmt(e)); },
      toEqual: function (e) { assert(!deepEqual(actual, e), 'Expected values to differ: ' + fmt(actual)); },
      toContain: function (e) { assert(actual == null || actual.indexOf(e) === -1, 'Expected ' + fmt(actual) + ' not to contain ' + fmt(e)); }
    };
    return api;
  }

  // Runs every registered suite. onResult(suiteName, testName, error|null) per test.
  function run(onResult) {
    var results = { passed: 0, failed: 0, failures: [] };
    var queue = [];
    suites.forEach(function (s) { s.tests.forEach(function (t) { queue.push({ suite: s, test: t }); }); });
    var i = 0;
    return new Promise(function (resolve) {
      function next() {
        if (i >= queue.length) { resolve(results); return; }
        var item = queue[i++];
        var done = function (err) {
          if (err) { results.failed++; results.failures.push({ suite: item.suite.name, test: item.test.name, error: err }); }
          else results.passed++;
          if (onResult) onResult(item.suite.name, item.test.name, err || null);
          next();
        };
        try {
          item.suite.before.forEach(function (b) { b(); });
          var r = item.test.fn();
          if (r && typeof r.then === 'function') r.then(function () { done(null); }, function (e) { done(e || new Error('rejected')); });
          else done(null);
        } catch (e) { done(e); }
      }
      next();
    });
  }

  function reset() { suites = []; }

  var T = { describe: describe, it: it, beforeEach: beforeEach, expect: expect, run: run, reset: reset, deepEqual: deepEqual };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  root.TestHarness = T;
})(typeof window !== 'undefined' ? window : globalThis);
