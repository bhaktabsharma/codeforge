import builtins, json, linecache, reprlib, sys, traceback


class _Stream:
    encoding = "utf-8"

    def __init__(self, emit, name):
        self._emit, self._name = emit, name

    def write(self, text):
        if text:
            self._emit(self._name, str(text))
        return len(text)

    def flush(self):
        pass

    def isatty(self):
        return False

    def writable(self):
        return True


class _Null(_Stream):
    def __init__(self):
        pass

    def write(self, text):
        return len(text)


def _describe(exc, filename):
    name = type(exc).__name__
    if isinstance(exc, SyntaxError):
        line = exc.lineno
        shown = (exc.text or "").rstrip()
        report = f'  File "{filename}", line {line}\n' + (f"    {shown.strip()}\n" if shown else "") + f"{name}: {exc.msg}"
        return {"name": name, "message": str(exc.msg), "line": line, "traceback": report}
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == filename]
    message = str(exc)
    report = "Traceback (most recent call last):\n" + "".join(traceback.format_list(frames[-6:])) + f"{name}: {message}"
    return {"name": name, "message": message, "line": frames[-1].lineno if frames else None, "traceback": report}


def _plain(value):
    if isinstance(value, (list, tuple)):
        return [_plain(v) for v in value]
    if isinstance(value, dict):
        return {str(k): _plain(v) for k, v in value.items()}
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return repr(value)


def _same(actual, expected, tolerance):
    if isinstance(expected, bool) or isinstance(actual, bool):
        return actual is expected
    if isinstance(expected, (int, float)):
        return isinstance(actual, (int, float)) and abs(actual - expected) <= (tolerance or 0)
    if isinstance(expected, list):
        return isinstance(actual, list) and len(actual) == len(expected) and all(_same(a, e, tolerance) for a, e in zip(actual, expected))
    if isinstance(expected, dict):
        return isinstance(actual, dict) and actual.keys() == expected.keys() and all(_same(actual[k], v, tolerance) for k, v in expected.items())
    return actual == expected


def _call(spec, namespace):
    fn = namespace.get(spec["fn"])
    if not callable(fn):
        return {"index": spec["index"], "passed": False, "error": f"No function named {spec['fn']} was found at the top level."}
    try:
        actual = _plain(fn(*spec["args"]))
    except BaseException as exc:
        return {"index": spec["index"], "passed": False, "error": f"{type(exc).__name__}: {exc}"}
    return {"index": spec["index"], "passed": _same(actual, spec["expect"], spec.get("tolerance")), "actual": actual}


def cf_run(source, filename, stdin_json, emit, calls_json):
    """Runs one program in a fresh namespace and returns a JSON report."""
    pending = json.loads(stdin_json)
    calls = json.loads(calls_json)
    linecache.cache[filename] = (len(source), None, source.splitlines(True), filename)

    def fake_input(prompt=""):
        if prompt:
            emit("stdout", str(prompt))
        if not pending:
            raise EOFError("EOF when reading a line")
        return pending.pop(0)

    saved = sys.stdout, sys.stderr, builtins.input
    sys.stdout, sys.stderr, builtins.input = _Stream(emit, "stdout"), _Stream(emit, "stderr"), fake_input
    namespace = {"__name__": "__main__", "__file__": filename}
    result = {"ok": True, "error": None, "callResults": []}
    try:
        try:
            exec(compile(source, filename, "exec"), namespace)
        except SystemExit:
            pass
        except BaseException as exc:
            result["ok"] = False
            result["error"] = _describe(exc, filename)
        if result["ok"] and calls:
            sys.stdout = _Null()
            result["callResults"] = [_call(c, namespace) for c in calls]
    finally:
        sys.stdout, sys.stderr, builtins.input = saved
    return json.dumps(result)


class _Stop(BaseException):
    pass


def _show(value, refs):
    """Short text for a value. Mutable containers get a number so shared references are visible."""
    if isinstance(value, type):
        return "class"
    if callable(value):
        return "function"
    try:
        text = reprlib.repr(value)
    except Exception:
        text = "<unprintable>"
    if isinstance(value, (list, dict, set)):
        return f"{text}  (object {refs.setdefault(id(value), len(refs) + 1)})"
    return text


def cf_trace(source, filename, stdin_json, limit):
    """Runs a program while recording every line, the call stack and the variables."""
    pending = json.loads(stdin_json)
    steps, written, refs = [], [], {}
    linecache.cache[filename] = (len(source), None, source.splitlines(True), filename)

    class Recorder(_Stream):
        def __init__(self):
            pass

        def write(self, text):
            written.append(str(text))
            return len(text)

    def fake_input(prompt=""):
        written.append(str(prompt))
        if not pending:
            raise EOFError("EOF when reading a line")
        return pending.pop(0)

    def record(frame, event, arg):
        stack, f = [], frame
        while f is not None:
            if f.f_code.co_filename == filename:
                name = f.f_code.co_name
                variables = {k: _show(v, refs) for k, v in f.f_locals.items() if not k.startswith(("__", ".")) and type(v).__name__ != "module"}
                stack.append({"name": "main program" if name == "<module>" else name, "vars": variables})
            f = f.f_back
        stack.reverse()
        if event == "return" and frame.f_code.co_name != "<module>":
            stack[-1]["returns"] = _show(arg, refs)
        steps.append({"line": frame.f_lineno, "event": event, "stack": stack, "output": sum(map(len, written))})
        if len(steps) >= limit:
            raise _Stop

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != filename:
            return None
        if event in ("line", "return"):
            record(frame, event, arg)
        return tracer

    saved = sys.stdout, sys.stderr, builtins.input
    sys.stdout = sys.stderr = Recorder()
    builtins.input = fake_input
    result = {"ok": True, "error": None, "truncated": False}
    try:
        code = compile(source, filename, "exec")
        sys.settrace(tracer)
        try:
            exec(code, {"__name__": "__main__"})
        finally:
            sys.settrace(None)
    except _Stop:
        result["truncated"] = True
    except SystemExit:
        pass
    except BaseException as exc:
        result["ok"] = False
        result["error"] = _describe(exc, filename)
    finally:
        sys.stdout, sys.stderr, builtins.input = saved
    result["steps"] = steps
    result["output"] = "".join(written)
    return json.dumps(result)
