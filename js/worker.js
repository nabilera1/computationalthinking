/* 브라우저 안에서 파이썬을 실행하는 일꾼. 화면이 멈추지 않도록 따로 돈다 */
const PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/';
const MAIN = `
import io, json, sys, traceback

class TooLong(BaseException):
    pass

class Out(io.StringIO):
    def write(self, s):
        if self.tell() > 200_000:
            raise TooLong
        return super().write(s)

def run(code):
    out, kind, err = Out(), "", ""
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    try:
        exec(compile(code, "내 코드", "exec"), {"__name__": "__main__"})
    except SystemExit:
        pass
    except TooLong:
        kind = "long"
    except BaseException as e:
        kind = type(e).__name__
        rows = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "내 코드"][-1:]
        err = "".join(f"{n}번째 줄\\n" for n in rows) + "".join(traceback.format_exception_only(type(e), e)).strip()
    finally:
        sys.stdout, sys.stderr = old
    return json.dumps({"out": out.getvalue(), "kind": kind, "err": err}, ensure_ascii=False)
`;
let py;
const loading = (async () => {
  const { loadPyodide } = await import(PYODIDE + 'pyodide.mjs');
  py = await loadPyodide({ indexURL: PYODIDE });
  py.runPython(MAIN);
})();
loading.then(() => postMessage({ type: 'ready' }), (e) => postMessage({ type: 'fail', err: String(e) }));
onmessage = async ({ data: d }) => {
  try {
    await loading;
    postMessage({ type: 'done', id: d.id, r: JSON.parse(py.globals.get('run')(d.code)) });
  } catch (e) {
    postMessage({ type: 'done', id: d.id, r: { kind: 'Crash', err: String(e.message || e).slice(-300), out: '' } });
  }
};
