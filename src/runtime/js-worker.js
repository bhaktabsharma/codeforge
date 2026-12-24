// JavaScript runner for a disposable worker. Plain script with no imports; tests run it in Node.
var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
var BLOCKED = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'BroadcastChannel', 'importScripts'];

function show(v) {
  if (typeof v === 'string') return v;
  if (v === undefined) return 'undefined';
  if (typeof v === 'function') return '[Function]';
  if (v instanceof Error) return v.name + ': ' + v.message;
  try { return JSON.stringify(v); } catch (_) { return String(v); }
}
function same(a, b, tolerance) {
  if (typeof b === 'number') return typeof a === 'number' && Math.abs(a - b) <= (tolerance || 0);
  if (b === null || typeof b !== 'object') return a === b;
  if (a === null || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  var keys = Object.keys(b);
  return Object.keys(a).length === keys.length && keys.every(function (k) { return same(a[k], b[k], tolerance); });
}
function describe(err) {
  var name = (err && err.name) || 'Error';
  var message = String((err && err.message) || err);
  var hit = /(?:<anonymous>|AsyncFunction):(\d+):\d+/.exec(String((err && err.stack) || ''));
  return { name: name, message: message, line: hit ? Math.max(1, Number(hit[1]) - 2) : undefined, traceback: name + ': ' + message };
}

self.onmessage = async function (e) {
  var m = e.data;
  if (m.type === 'init') {
    BLOCKED.forEach(function (name) {
      try { Object.defineProperty(self, name, { value: undefined, configurable: true, writable: true }); } catch (_) {}
    });
    self.postMessage({ type: 'ready' });
    return;
  }
  if (m.type !== 'run') return;
  var input = (m.stdin || []).slice();
  var send = function (stream) {
    return function () { self.postMessage({ type: 'out', id: m.id, stream: stream, text: Array.prototype.map.call(arguments, show).join(' ') + '\n' }); };
  };
  var output = { log: send('stdout'), info: send('stdout'), debug: send('stdout'), warn: send('stderr'), error: send('stderr') };
  var readLine = function () { return input.length ? input.shift() : null; };
  var calls = m.calls || [];
  var names = calls.map(function (c) { return c.fn; }).filter(function (n, i, all) { return /^[A-Za-z_$][\w$]*$/.test(n) && all.indexOf(n) === i; });
  var body = m.code + '\n;return {' + names.map(function (n) { return JSON.stringify(n) + ': typeof ' + n + " === 'function' ? " + n + ' : undefined'; }).join(',') + '};';
  var exported, error;
  var results = [];
  try { exported = await new AsyncFunction('console', 'readLine', body)(output, readLine); } catch (err) { error = describe(err); }
  for (var i = 0; !error && i < calls.length; i++) {
    var c = calls[i];
    try {
      if (!exported || typeof exported[c.fn] !== 'function') throw new Error('No function named ' + c.fn + ' was found at the top level.');
      var actual = await exported[c.fn].apply(null, structuredClone(c.args));
      results.push({ index: c.index, passed: same(actual, c.expect, c.tolerance), actual: JSON.parse(JSON.stringify(actual === undefined ? null : actual)) });
    } catch (err) {
      results.push({ index: c.index, passed: false, error: describe(err).traceback });
    }
  }
  self.postMessage({ type: 'done', id: m.id, ok: !error, error: error, callResults: results });
};
