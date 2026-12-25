"""문제와 인물 데이터를 검사하고, 파이썬 풀이를 실행해 보기의 정답과 견줍니다.

사용법:  python tools/check_solutions.py
"""
import contextlib
import io
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED = ["id", "type", "difficulty", "grade", "title", "concept",
            "story", "image", "question", "choices", "answer", "hint",
            "explanation", "more", "moreAnswer", "person", "skills"]
PERSON = ["id", "name", "seal", "latin", "order", "life", "country", "role", "about", "link", "sources"]


def squash(text: str) -> str:
    """비교할 때 공백을 무시합니다."""
    return "".join(text.split())


def main() -> int:
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    meta, problems = data["meta"], data["problems"]
    people = json.loads((ROOT / "data" / "people.json").read_text(encoding="utf-8"))
    names = {x["id"] for x in people}
    failed = 0
    for x in people:
        missing = [k for k in PERSON if not x.get(k)]
        if missing or not all(s["url"].startswith("https://") for s in x["sources"]):
            failed += 1
            print(f"[FAIL] 인물 {x.get('id')}: 빈 항목 {missing} 또는 잘못된 출처 주소")
    unused = names - {p.get("person") for p in problems}
    if unused:
        failed += 1
        print(f"[FAIL] 문제가 없는 인물: {', '.join(sorted(unused))}")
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
            assert p["person"] in names, f"people.json에 없는 인물: {p['person']}"
            assert p["skills"] and set(p["skills"]) <= set(meta["skills"]), "알 수 없는 생각하는 방법"
            assert len(set(p["choices"])) == len(p["choices"]), "같은 보기가 있습니다"
            assert "[컴퓨팅 사고]" in p["explanation"], "해설에 [컴퓨팅 사고] 부분이 없습니다"
            assert 0 <= p["answer"] < len(p["choices"]), "answer 번호가 보기 범위를 벗어납니다"
            correct = p["choices"][p["answer"]]
            line = "(파이썬 코드 없음)"
            if p.get("python"):
                buf = io.StringIO()
                with contextlib.redirect_stdout(buf):
                    exec(compile(p["python"], f"<{pid}>", "exec"), {"__name__": "__main__"})
                out = [l for l in buf.getvalue().splitlines() if l.startswith("정답")]
                assert out, "파이썬 코드가 '정답: ...' 줄을 출력하지 않습니다"
                line = out[-1]
                got = line.split(":", 1)[1]
                assert squash(got) == squash(correct), (
                    f"파이썬 결과({got.strip()})와 보기 정답({correct})이 다릅니다")
            print(f"[OK]   {pid:4} {p['title']}  {line} / 보기 정답: {correct}")
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f"[FAIL] {pid:4} {e!r}")
    print(f"\n문제 {len(problems)}개, 인물 {len(people)}명 검사. 잘못된 곳 {failed}개")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
