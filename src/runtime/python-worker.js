// Python runner. Loaded as the source of a module worker, so it must stay plain JavaScript
// with no static imports. Tests run this same file inside a Node worker thread.
var pyodide = null;
var written = [];
var BLOCKED = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'BroadcastChannel'];

self.onmessage = async function (e) {
  var m = e.data;
  if (m.type === 'init') {
    try {
      var mod = await import(m.moduleUrl);
      pyodide = await mod.loadPyodide({ indexURL: m.indexURL });
      pyodide.runPython(m.harness);
      // Best-effort restriction after loading. This is a speed bump, not a security boundary.
      BLOCKED.forEach(function (name) {
        try { Object.defineProperty(self, name, { value: undefined, configurable: true, writable: true }); } catch (_) {}
      });
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'init-error', message: 'Python could not be loaded: ' + String((err && err.message) || err) });
    }
    return;
  }
  if (m.type !== 'run') return;
  var emit = function (stream, text) { self.postMessage({ type: 'out', id: m.id, stream: stream, text: text }); };
  var run;
  try {
    // Extra files from the playground: replace last run's files so imports see the current text.
    var names = Object.keys(m.files || {});
    written.forEach(function (n) { try { pyodide.FS.unlink(n); } catch (_) {} });
    names.forEach(function (n) { pyodide.FS.writeFile(n, m.files[n]); });
    var modules = names.concat(written).map(function (n) { return n.replace(/\.py$/, ''); });
    written = names;
    if (modules.length) pyodide.runPython('import sys, importlib\nfor _n in ' + JSON.stringify(modules) + ':\n    sys.modules.pop(_n, None)\nimportlib.invalidate_caches()');
    if (m.trace) {
      run = pyodide.globals.get('cf_trace');
      var t = JSON.parse(run(m.code, m.filename, JSON.stringify(m.stdin), 500));
      self.postMessage({ type: 'done', id: m.id, ok: t.ok, error: t.error, trace: { steps: t.steps, output: t.output, truncated: t.truncated } });
      return;
    }
    run = pyodide.globals.get('cf_run');
    var result = JSON.parse(run(m.code, m.filename, JSON.stringify(m.stdin), emit, JSON.stringify(m.calls)));
    self.postMessage({ type: 'done', id: m.id, ok: result.ok, error: result.error, callResults: result.callResults });
  } catch (err) {
    self.postMessage({ type: 'done', id: m.id, ok: false, error: { name: 'RuntimeFailure', message: String((err && err.message) || err).slice(0, 2000) } });
  } finally {
    if (run && run.destroy) run.destroy();
  }
};
