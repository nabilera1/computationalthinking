/* 비버랑 컴퓨팅 사고력 — 정적 문제 사이트 (서버 없음) */
(() => {
  "use strict";

  const PYODIDE_VERSION = "314.0.8";
  const PYODIDE_BASE = `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`;
  const STORE_KEY = "ct-beaver-results-v1";
  const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥"];

  const state = {
    meta: null,
    problems: [],
    type: "전체",
    diff: "전체",
    results: loadResults(),
  };

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    for (const c of children) if (c != null) node.append(c);
    return node;
  };

  function loadResults() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch { return {}; }
  }
  function saveResult(id, correct) {
    state.results[id] = correct;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.results)); } catch { /* 저장 불가 환경 무시 */ }
  }

  /* ---------- 데이터 불러오기 ---------- */
  async function init() {
    try {
      const res = await fetch("data/problems.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      state.meta = data.meta;
      state.problems = data.problems;
    } catch (e) {
      $("#app").innerHTML =
        '<div class="problem"><h2>문제를 불러오지 못했어요</h2>' +
        "<p>파일을 더블클릭해서 열면(file://) 브라우저가 문제 파일을 읽지 못합니다. " +
        "GitHub Pages 주소로 접속하거나, 폴더에서 <code>python -m http.server</code>를 실행한 뒤 " +
        "<code>http://localhost:8000</code>으로 열어 주세요.</p></div>";
      return;
    }
    buildFilters();
    window.addEventListener("hashchange", route);
    route();
  }

  /* ---------- 목록 ---------- */
  function buildFilters() {
    const make = (box, values, key) => {
      box.replaceChildren();
      for (const v of ["전체", ...values]) {
        const b = el("button", { class: "chip", type: "button", "aria-pressed": String(state[key] === v), text: v });
        b.addEventListener("click", () => {
          state[key] = v;
          for (const c of box.children) c.setAttribute("aria-pressed", String(c === b));
          renderList();
        });
        box.append(b);
      }
    };
    make($("#type-filters"), state.meta.types, "type");
    make($("#diff-filters"), state.meta.difficulties, "diff");
  }

  function tagsFor(p) {
    return el("div", { class: "tags" },
      el("span", { class: "tag", text: p.type }),
      el("span", { class: `tag diff-${p.difficulty}`, text: p.difficulty }),
      el("span", { class: "tag grade", text: p.grade }),
      p.python ? el("span", { class: "tag py", text: "🐍 파이썬" }) : null,
    );
  }

  function statusFor(id) {
    if (!(id in state.results)) return el("span", { class: "status none", text: "아직 풀지 않음" });
    return state.results[id]
      ? el("span", { class: "status ok", text: "✔ 맞혔어요" })
      : el("span", { class: "status no", text: "✘ 다시 도전해 보세요" });
  }

  function filtered() {
    return state.problems.filter(p =>
      (state.type === "전체" || p.type === state.type) &&
      (state.diff === "전체" || p.difficulty === state.diff));
  }

  function renderList() {
    const list = filtered();
    const solved = state.problems.filter(p => state.results[p.id] === true).length;
    $("#summary").textContent =
      `${list.length}개 문제 · 전체 ${state.problems.length}문제 중 ${solved}문제 맞힘`;
    const cards = $("#cards");
    cards.replaceChildren();
    for (const p of list) {
      cards.append(el("a", { class: "card", href: `#/p/${p.id}` },
        tagsFor(p),
        el("h3", { text: p.title }),
        el("p", { class: "concept", text: p.concept }),
        statusFor(p.id),
      ));
    }
    if (!list.length) cards.append(el("p", { text: "조건에 맞는 문제가 없어요." }));
  }

  /* ---------- 문제 화면 ---------- */
  function renderDetail(p) {
    const view = $("#detail-view");
    view.replaceChildren();

    const story = el("p", { class: "story", text: p.story });
    const figure = p.image ? el("div", { class: "figure" }) : null;
    if (figure) figure.innerHTML = p.image; // 저장소 안의 신뢰된 SVG

    const choiceBox = el("fieldset", { class: "choices", "aria-label": "보기" });
    let revealed = false;
    p.choices.forEach((c, i) => {
      const input = el("input", { type: "radio", name: "choice", value: String(i) });
      input.addEventListener("change", () => { submit.disabled = revealed; });
      choiceBox.append(el("label", { class: "choice" },
        input, el("span", { class: "num", text: CIRCLED[i] || `${i + 1}.` }), el("span", { text: c })));
    });

    const result = el("div", { class: "result", role: "status" });
    result.hidden = true;

    const explain = el("details", { class: "panel" },
      el("summary", { text: "해설 보기" }),
      el("div", { class: "panel-body" },
        el("p", { class: "concept-box", text: `핵심 개념: ${p.concept}` }),
        el("p", { class: "explanation", text: p.explanation })));

    const codePanel = p.python ? pythonPanel(p) : null;

    const submit = el("button", { class: "btn", type: "button", text: "정답 확인" });
    submit.disabled = true;
    submit.addEventListener("click", () => {
      const picked = choiceBox.querySelector("input:checked");
      if (!picked) return;
      const idx = Number(picked.value);
      const correct = idx === p.answer;
      saveResult(p.id, correct);
      choiceBox.querySelectorAll(".choice").forEach((lab, i) => {
        lab.classList.remove("correct", "wrong");
        if (i === idx) lab.classList.add(correct ? "correct" : "wrong");
      });
      result.hidden = false;
      result.className = `result ${correct ? "ok" : "no"}`;
      result.textContent = correct
        ? "정답입니다! 🎉 해설과 파이썬 풀이도 확인해 보세요."
        : "아쉬워요. 다시 생각해 보거나 해설을 열어 보세요.";
      if (correct) {
        choiceBox.querySelectorAll(".choice")[p.answer].classList.add("correct");
      }
    });

    const reveal = el("button", { class: "btn secondary", type: "button", text: "정답 보기" });
    reveal.addEventListener("click", () => {
      revealed = true;
      submit.disabled = true; // 정답을 본 뒤에는 '맞힘'으로 기록하지 않음
      choiceBox.querySelectorAll(".choice")[p.answer].classList.add("correct");
      result.hidden = false;
      result.className = "result ok";
      result.textContent = `정답은 ${CIRCLED[p.answer]} ${p.choices[p.answer]} 입니다.`;
      explain.open = true;
    });

    const idx = state.problems.findIndex(q => q.id === p.id);
    const prev = state.problems[idx - 1], next = state.problems[idx + 1];

    view.append(
      el("a", { class: "back", href: "#/", text: "← 문제 목록" }),
      el("article", { class: "problem" },
        tagsFor(p),
        el("h2", { text: p.title }),
        story, figure,
        el("p", { class: "question", text: p.question }),
        choiceBox,
        el("div", { class: "actions" }, submit, reveal),
        result, explain, codePanel),
      el("nav", { class: "pager" },
        prev ? el("a", { href: `#/p/${prev.id}`, text: `← ${prev.title}` }) : el("span"),
        next ? el("a", { href: `#/p/${next.id}`, text: `${next.title} →` }) : el("span")),
    );
  }

  function pythonPanel(p) {
    const output = el("pre", { class: "output" });
    output.hidden = true;
    const run = el("button", { class: "btn small", type: "button", text: "▶ 브라우저에서 실행" });
    const copy = el("button", { class: "btn small secondary", type: "button", text: "코드 복사" });
    const note = el("span", { class: "run-note", text: "처음 실행할 때 파이썬(Pyodide)을 내려받느라 몇 초 걸려요." });

    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(p.python); copy.textContent = "복사했어요!"; }
      catch { copy.textContent = "복사 실패"; }
      setTimeout(() => (copy.textContent = "코드 복사"), 1500);
    });
    run.addEventListener("click", async () => {
      run.disabled = true;
      output.hidden = false;
      output.classList.remove("error");
      output.textContent = "파이썬 준비 중…";
      try {
        output.textContent = await runPython(p.python);
      } catch (e) {
        output.classList.add("error");
        output.textContent = String(e.message || e);
      } finally {
        run.disabled = false;
      }
    });

    return el("details", { class: "panel" },
      el("summary", { text: "🐍 파이썬으로 풀어 보기" }),
      el("div", { class: "panel-body" },
        el("pre", { class: "code" }, el("code", { text: p.python })),
        el("div", { class: "code-tools" }, run, copy, note),
        output));
  }

  /* ---------- Pyodide (필요할 때만 불러오기) ---------- */
  let pyodidePromise = null;
  function getPyodide() {
    if (!pyodidePromise) {
      pyodidePromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = PYODIDE_BASE + "pyodide.js";
        s.onload = () => window.loadPyodide({ indexURL: PYODIDE_BASE }).then(resolve, reject);
        s.onerror = () => reject(new Error("파이썬 실행기를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."));
        document.head.append(s);
      }).catch(e => { pyodidePromise = null; throw e; });
    }
    return pyodidePromise;
  }

  async function runPython(code) {
    const py = await getPyodide();
    const lines = [];
    py.setStdout({ batched: s => lines.push(s) });
    py.setStderr({ batched: s => lines.push(s) });
    // 문제마다 새 이름 공간에서 실행
    const ns = py.globals.get("dict")();
    try {
      await py.runPythonAsync(code, { globals: ns });
    } catch (e) {
      lines.push(String(e.message || e));
      throw new Error(lines.join("\n"));
    } finally {
      ns.destroy();
    }
    return lines.join("\n") || "(출력 없음)";
  }

  /* ---------- 라우팅 ---------- */
  function route() {
    const m = location.hash.match(/^#\/p\/([\w-]+)/);
    const p = m && state.problems.find(q => q.id === m[1]);
    $("#list-view").hidden = !!p;
    $("#detail-view").hidden = !p;
    if (p) {
      renderDetail(p);
      document.title = `${p.title} · 비버랑 컴퓨팅 사고력`;
    } else {
      renderList();
      document.title = "비버랑 컴퓨팅 사고력";
    }
    window.scrollTo(0, 0);
  }

  init();
})();
