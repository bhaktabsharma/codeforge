// SQLite runner (sql.js). Classic worker: it loads the library with importScripts.
var SQL = null;
self.onmessage = async function (e) {
  var m = e.data;
  if (m.type === 'init') {
    try {
      importScripts(m.base + 'sql-wasm.js');
      SQL = await initSqlJs({ locateFile: function (file) { return m.base + file; } });
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'init-error', message: 'SQL could not be loaded: ' + ((err && err.message) || err) });
    }
    return;
  }
  if (m.type !== 'run') return;
  var db = new SQL.Database(); // a fresh database for every run
  try {
    if (m.setup) db.run(m.setup);
    var results = db.exec(m.code);
    if (m.verify) results = db.exec(m.verify);
    var text = results.map(function (r) {
      return [r.columns.join(' | ')].concat(r.values.map(function (row) {
        return row.map(function (v) { return v === null ? 'NULL' : String(v); }).join(' | ');
      })).join('\n');
    }).join('\n\n');
    if (text) self.postMessage({ type: 'out', id: m.id, stream: 'stdout', text: text + '\n' });
    self.postMessage({ type: 'done', id: m.id, ok: true });
  } catch (err) {
    var message = String((err && err.message) || err);
    self.postMessage({ type: 'done', id: m.id, ok: false, error: { name: 'SQLError', message: message, traceback: 'SQLError: ' + message } });
  } finally {
    db.close();
  }
};
