"""data/problems.json에 있는 모든 파이썬 풀이 코드를 실행해 오류가 없는지 확인합니다.

사용법:  python tools/check_solutions.py
"""
import contextlib
import io
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED = ["id", "type", "difficulty", "grade", "title", "concept",
            "story", "question", "choices", "answer", "explanation"]


def main() -> int:
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    meta, problems = data["meta"], data["problems"]
    failed = 0
    ids = set()
    for p in problems:
        pid = p.get("id", "?")
        try:
            for key in REQUIRED:
                assert key in p, f"'{key}' 항목이 없습니다"
            assert pid not in ids, "id가 중복됩니다"
            ids.add(pid)
            assert p["type"] in meta["types"], f"알 수 없는 유형: {p['type']}"
            assert p["difficulty"] in meta["difficulties"], f"알 수 없는 난이도: {p['difficulty']}"
            assert 0 <= p["answer"] < len(p["choices"]), "answer 번호가 보기 범위를 벗어납니다"
            line = "(파이썬 코드 없음)"
            if p.get("python"):
                buf = io.StringIO()
                with contextlib.redirect_stdout(buf):
                    exec(compile(p["python"], f"<{pid}>", "exec"), {"__name__": "__main__"})
                out = [l for l in buf.getvalue().splitlines() if l.startswith("정답")]
                line = out[-1] if out else "(정답 출력 없음)"
            print(f"[OK]   {pid:4} {p['title']} — {line} / 보기 정답: {p['choices'][p['answer']]}")
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f"[FAIL] {pid:4} {e!r}")
    print(f"\n{len(problems)}문제 중 {len(problems) - failed}문제 통과")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
