/* 학자와 함께 푸는 컴퓨팅 사고력. 서버 없이 도는 문제 사이트 */
(() => {
  'use strict';
  const NAME = '학자와 함께 푸는 컴퓨팅 사고력', KEY = 'ct-scholar-results-v2', app = document.getElementById('app'), html = document.documentElement;
  const NUM = ['①', '②', '③', '④', '⑤', '⑥'];
  const SKILL = { 분해: '큰 문제를 다룰 수 있는 작은 문제로 나눕니다.', 패턴: '되풀이되는 모양과 규칙을 찾습니다.', 추상화: '꼭 필요한 것만 남기고 나머지는 버립니다.', 알고리즘: '누구나 따라 할 수 있는 순서로 정리합니다.' };
  let meta, problems, people, seal = null; const pick = { type: '', difficulty: '', skill: '' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const color = (t) => window.hljs ? hljs.highlight(t, { language: 'python' }).value : esc(t);
  const who = (p) => people.find((x) => x.id === p.person), problemOf = (x) => problems.find((p) => p.person === x.id);

  /* 푼 기록. 예전 주소에서 쓰던 기록이 있으면 한 번 옮겨 온다 */
  let results = {};
  try {
    results = JSON.parse(localStorage.getItem(KEY)) || {};
    if (!localStorage.getItem(KEY)) for (const k of Object.keys(localStorage)) if (/^ct-\w+-results-v1$/.test(k)) { results = JSON.parse(localStorage.getItem(k)) || {}; save(); }
  } catch (_) { results = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(results)); } catch (_) { /* 저장할 수 없는 창 */ } }

  /* 밝은 화면과 어두운 화면 */
  const theme = document.getElementById('theme'), label = () => { theme.textContent = html.dataset.theme === 'dark' ? '밝은 화면' : '어두운 화면'; }; label();
  theme.addEventListener('click', () => { html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('ct-scholar-theme', html.dataset.theme); } catch (_) { /* 저장할 수 없는 창 */ } label(); });

  /* 인장. 푼 문제는 속이 찬 도장, 아직이면 테두리만 있는 도장 */
  function stamp(x, done, size = 1) {
    const s = x.seal, rows = s.length > 3 ? [s.slice(0, 2), s.slice(2)] : [...s], w = s.length === 1 ? 84 : s.length > 3 ? 104 : s.length === 2 ? 74 : 62, h = s.length === 1 ? 84 : 112, ph = (h - 18) / rows.length;
    const text = rows.map((t, i) => { const cw = (w - 16) / t.length; return [...t].map((c, j) => `<text transform="translate(${8 + cw * (j + 0.5)} ${9 + ph * (i + 0.5)}) scale(${(cw / 46).toFixed(2)} ${(ph / 46).toFixed(2)})" y="16" text-anchor="middle">${c}</text>`).join(''); }).join('');
    return `<svg class="seal${done ? ' done' : ''}" viewBox="0 0 ${w} ${h}" width="${w * size}" height="${h * size}" aria-hidden="true"><rect x="2.5" y="2.5" width="${w - 5}" height="${h - 5}" rx="5"/>${text}</svg>`;
  }
  const state = (p) => results[p.id] === true ? '풀었음' : p.id in results ? '다시 도전' : '';

  /* 글을 문단과 목록으로 바꾼다 */
  function prose(t) {
    let out = '', list = [];
    const flush = () => { if (list.length) out += `<ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>`; list = []; };
    for (const line of t.split('\n')) if (line.startsWith('• ')) list.push(esc(line.slice(2))); else { flush(); if (line.trim()) out += `<p>${esc(line)}</p>`; }
    flush(); return out;
  }

  /* 첫 화면 */
  function home() {
    const solved = problems.filter((p) => results[p.id] === true).length;
    app.innerHTML = `<section class="hero"><div class="intro"><h1>학자 스무 명이 <br>남긴 생각을 <br>문제로 풉니다</h1><p>문제를 맞히면 그 학자의 도장이 찍힙니다. 도장을 눌러 누구인지 만나 보세요.</p><p class="count" aria-live="polite"><strong>${solved}</strong> / ${problems.length}개 찍음</p></div>
      <div class="album"><div class="seals" role="group" aria-label="학자 고르기">${people.map((x) => `<button type="button" data-id="${x.id}" aria-label="${x.name}${results[problemOf(x).id] === true ? ', 풀었음' : ''}">${stamp(x, results[problemOf(x).id] === true)}</button>`).join('')}</div><div class="meet" aria-live="polite"></div></div></section>
      <section class="page"><div class="pickers">${[['type', '유형', meta.types], ['difficulty', '난이도', meta.difficulties], ['skill', '생각하는 방법', meta.skills]].map(([k, t, v]) => `<label>${t}<select data-key="${k}"><option value="">모두</option>${v.map((x) => `<option${pick[k] === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`).join('')}<button type="button" class="plain" id="print">활동지 인쇄</button></div><p class="total" aria-live="polite"></p><div id="list"></div></section>`;
    const meet = (id) => {
      seal = id; const x = people.find((a) => a.id === id), p = problemOf(x);
      app.querySelectorAll('.seals button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
      app.querySelector('.meet').innerHTML = `<div><h2>${x.name}</h2><p>${esc(x.role)}<br>${esc(x.life)}, ${esc(x.country)}</p></div><a class="btn" href="#/p/${p.id}">${esc(p.title)}</a>`;
    };
    app.querySelector('.seals').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) meet(b.dataset.id); });
    meet(seal || (problems.find((p) => results[p.id] !== true) || problems[0]).person);
    app.querySelectorAll('select').forEach((s) => s.addEventListener('change', () => { pick[s.dataset.key] = s.value; list(); }));
    app.querySelector('#print').addEventListener('click', () => { location.hash = '#/print'; });
    list();
  }
  const chosen = () => problems.filter((p) => (!pick.type || p.type === pick.type) && (!pick.difficulty || p.difficulty === pick.difficulty) && (!pick.skill || p.skills.includes(pick.skill)));
  function list() {
    const rows = chosen(), box = app.querySelector('#list');
    app.querySelector('.total').textContent = rows.length ? `문제 ${rows.length}개` : '조건에 맞는 문제가 없습니다. 고른 조건을 하나 풀어 보세요.';
    box.innerHTML = meta.types.filter((t) => rows.some((p) => p.type === t)).map((t) => `<section class="group"><h2>${t}</h2><ul>${rows.filter((p) => p.type === t).map((p) => `<li><a href="#/p/${p.id}"><span class="t">${esc(p.title)}</span><span class="c">${esc(p.concept)}</span><span class="d">${p.difficulty}, ${p.grade}</span><span class="s">${state(p)}</span></a></li>`).join('')}</ul></section>`).join('');
  }

  /* 문제 화면 */
  function detail(p) {
    const x = who(p), i = problems.indexOf(p), prev = problems[i - 1], next = problems[i + 1], [why, think = ''] = p.explanation.split('[컴퓨팅 사고]');
    app.innerHTML = `<article class="page problem"><p class="where"><a href="#/">문제 목록</a> <span>${p.type}, ${p.difficulty}, ${p.grade}</span></p><h1>${esc(p.title)}</h1>
      <div class="cols"><div class="work"><div class="story">${prose(p.story)}</div><div class="fig">${p.image}</div>
      <form><fieldset><legend>${esc(p.question)}</legend>${p.choices.map((c, k) => `<label class="choice"><input type="radio" name="c" value="${k}"><span>${NUM[k]}</span><span>${esc(c)}</span></label>`).join('')}</fieldset>
      <div class="row"><button class="btn" disabled>정답 확인</button><button type="button" class="plain" id="hint" aria-expanded="false">힌트</button><button type="button" class="plain" id="show">정답과 해설 보기</button></div></form>
      <p class="tip" hidden>${esc(p.hint)}</p><p class="mark" role="status"></p>
      <section class="why" hidden><h2>해설</h2>${prose(why)}<h2>컴퓨팅 사고</h2>${prose(think)}<dl class="skills">${p.skills.map((s) => `<div><dt>${s}</dt><dd>${SKILL[s]}</dd></div>`).join('')}</dl><h2>한 걸음 더</h2><p>${esc(p.more)}</p><details><summary>생각해 본 뒤 답 보기</summary><p>${esc(p.moreAnswer)}</p></details></section>
      <section class="code"><h2>파이썬으로 풀기</h2><p>숫자를 바꾸어 다시 실행해 보세요. 처음 실행할 때는 파이썬을 내려받느라 시간이 조금 걸립니다.</p><details${results[p.id] === true ? ' open' : ''}><summary>코드 펼치기 (답이 나옵니다)</summary><div class="ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="파이썬 코드. 탭 키는 들여쓰기입니다. Esc를 누른 뒤 탭을 누르면 다음 칸으로 갑니다."></textarea></div><div class="row"><button type="button" class="btn" id="run">실행</button><button type="button" class="plain" id="stop" hidden>멈추기</button><button type="button" class="plain" id="copy">코드 복사</button><button type="button" class="plain" id="reset" hidden>처음 코드로</button></div><div class="out" aria-live="polite"></div></details></section></div>
      <aside class="person"><div class="face">${stamp(x, results[p.id] === true, 1.25)}</div><h2>${x.name}</h2><p class="life">${x.latin}<br>${esc(x.life)}, ${esc(x.country)}</p><p>${esc(x.about)}</p><h3>이 문제와 만나는 점</h3><p>${esc(x.link)}</p><p class="src">참고: ${x.sources.map((s) => `<a href="${s.url}">${esc(s.title)}</a>`).join(', ')}</p></aside></div>
      <nav class="pager" aria-label="앞뒤 문제">${prev ? `<a href="#/p/${prev.id}"><small>앞 문제</small>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#/p/${next.id}"><small>다음 문제</small>${esc(next.title)}</a>` : '<span></span>'}</nav></article>`;
    const $ = (s) => app.querySelector(s), form = $('form'), ok = form.querySelector('.btn'), mark = $('.mark'), choices = [...app.querySelectorAll('.choice')]; let seen = false;
    const clear = () => choices.forEach((c) => c.classList.remove('yes', 'no')), open = () => { $('.why').hidden = false; };
    form.addEventListener('change', () => { ok.disabled = seen; if (!seen) { clear(); mark.textContent = ''; mark.className = 'mark'; } });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const v = form.c.value; if (v === '' || seen) return;
      const right = +v === p.answer; clear(); choices[+v].classList.add(right ? 'yes' : 'no');
      if (right || results[p.id] !== true) { results[p.id] = right; save(); }
      mark.className = 'mark ' + (right ? 'yes' : 'no'); mark.textContent = right ? `맞았습니다. ${x.name}의 도장을 찍었습니다.` : '아직 아닙니다. 힌트를 보고 다시 골라 보세요.';
      if (right) { const f = $('.face'); f.innerHTML = stamp(x, true, 1.25); f.classList.add('hit'); open(); }
    });
    $('#hint').addEventListener('click', (e) => { $('.tip').hidden = !$('.tip').hidden; e.target.setAttribute('aria-expanded', !$('.tip').hidden); });
    $('#show').addEventListener('click', () => { if (results[p.id] !== true) seen = true; ok.disabled = true; clear(); choices[p.answer].classList.add('yes'); mark.className = 'mark'; mark.textContent = `정답은 ${NUM[p.answer]} ${p.choices[p.answer]}입니다.${seen ? ' 답을 보았으므로 도장은 찍지 않았습니다. 화면을 새로 열면 다시 풀 수 있습니다.' : ''}`; open(); });
    editor($, p.python);
  }

  /* 고쳐서 실행할 수 있는 코드 칸 */
  function editor($, code) {
    const area = $('.ed textarea'), pre = $('.ed pre'), out = $('.out'); let leave = false;
    const paint = () => { pre.innerHTML = color(area.value + '\n'); $('#reset').hidden = area.value === code; };
    area.value = code; paint(); area.addEventListener('input', paint);
    const run = async () => {
      if (PY.busy) return; $('#run').disabled = true; $('#stop').hidden = false; out.innerHTML = `<p>${PY.warm ? '실행하고 있습니다.' : '파이썬을 준비하고 있습니다.'}</p>`;
      const r = await PY.run({ code: area.value }); if (!out.isConnected) return;
      $('#run').disabled = false; $('#stop').hidden = true; out.innerHTML = '';
      const add = (tag, cls, t) => { const e = document.createElement(tag); e.className = cls; e.textContent = t; out.append(e); };
      if (r.out) add('pre', '', r.out.replace(/\n$/, ''));
      if (r.kind) { add('p', 'no', PY.tips[r.kind] || '실행하다가 오류가 났습니다.'); if (r.err) add('pre', 'no', r.err); } else if (!r.out) add('p', '', '실행했습니다. print()로 출력한 것이 없습니다.');
    };
    area.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { leave = true; return; } if (e.isComposing) return;
      const a = area.selectionStart, b = area.selectionEnd, head = area.value.slice(area.value.lastIndexOf('\n', a - 1) + 1, a), put = (t, from = a) => { e.preventDefault(); area.setRangeText(t, from, b, 'end'); paint(); };
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); run(); }
      else if (e.key === 'Tab' && !leave && !e.shiftKey) put('    ');
      else if (e.key === 'Enter') put('\n' + head.match(/^ */)[0] + (/:\s*(#.*)?$/.test(head) ? '    ' : ''));
      else if (e.key === 'Backspace' && a === b && /^( {4})+$/.test(head)) put('', a - 4);
      leave = false;
    });
    $('#run').addEventListener('click', run); $('#stop').addEventListener('click', () => PY.stop());
    $('#reset').addEventListener('click', () => { area.value = code; paint(); out.innerHTML = ''; });
    $('#copy').addEventListener('click', async (e) => { try { await navigator.clipboard.writeText(area.value); e.target.textContent = '복사했습니다'; } catch (_) { area.select(); e.target.textContent = 'Ctrl+C를 누르세요'; } setTimeout(() => { e.target.textContent = '코드 복사'; }, 1800); });
  }

  /* 인물 소개. 태어난 때의 차례 */
  function persons() {
    app.innerHTML = `<section class="page"><h1>문제로 만나는 학자들</h1><p class="lead">먼저 태어난 사람부터 차례로 놓았습니다. 태어난 해를 모르는 사람은 활동한 때를 보고 놓았습니다. 우리나라 출신이 열 명, 다른 나라 사람이 열 명입니다.</p><ol class="line">${[...people].sort((a, b) => a.order - b.order).map((x) => { const p = problemOf(x); return `<li id="${x.id}"><div>${stamp(x, results[p.id] === true, 0.9)}</div><div><h2>${x.name}</h2><p class="life">${x.latin}, ${esc(x.life)}, ${esc(x.country)}</p><p>${esc(x.about)}</p><p><a href="#/p/${p.id}">${esc(p.title)}</a></p><p class="src">참고: ${x.sources.map((s) => `<a href="${s.url}">${esc(s.title)}</a>`).join(', ')}</p></div></li>`; }).join('')}</ol></section>`;
  }

  /* 길잡이 */
  function guide() {
    app.innerHTML = `<section class="page guide"><h1>컴퓨팅 사고란 무엇일까요?</h1><p class="lead">문제를 컴퓨터가 도울 수 있는 모양으로 바꾸어 생각하는 힘입니다. 컴퓨터를 켜지 않고도 기를 수 있습니다.</p>
      <p>시모어 패퍼트가 1980년에 이 말을 썼고, 지넷 윙이 2006년에 글 「Computational Thinking」을 발표하면서 널리 퍼졌습니다. 윙은 컴퓨터 과학자만이 아니라 누구에게나 필요한 능력이라고 보았습니다.</p>
      <h2>네 가지 생각하는 방법</h2><dl class="four">${meta.skills.map((s) => { const ps = problems.filter((p) => p.skills.includes(s)); return `<div><dt>${s}</dt><dd>${SKILL[s]}<br>${ps.slice(0, 3).map((p) => `<a href="#/p/${p.id}">${esc(p.title)}</a>`).join(', ')} 등 ${ps.length}문제</dd></div>`; }).join('')}</dl>
      <h2>혼자 공부할 때</h2><ol><li>그림을 보며 종이에 직접 그리거나 적어 봅니다.</li><li>답을 고르고, 막히면 힌트를 봅니다.</li><li>해설에서 내 방법과 다른 점을 찾습니다.</li><li>"한 걸음 더"를 생각해 보고 답을 견줍니다.</li><li>파이썬 코드의 숫자를 바꾸어 예상한 대로 나오는지 확인합니다.</li></ol>
      <h2>수업에서 쓸 때</h2><p>문제 하나로 한 차시를 꾸리는 예입니다.</p><table><thead><tr><th scope="col">시간</th><th scope="col">활동</th></tr></thead><tbody><tr><td>5분</td><td>인물 소개를 읽고, 그 사람이 풀려던 문제가 무엇이었는지 이야기합니다.</td></tr><tr><td>10분</td><td>활동지로 각자 풉니다. 답보다 푼 순서를 적게 합니다.</td></tr><tr><td>15분</td><td>모둠에서 서로 다른 풀이를 견주고, 더 빠르거나 확실한 방법을 고릅니다.</td></tr><tr><td>15분</td><td>코드를 실행하고 조건을 바꿉니다. "한 걸음 더"를 코드로 확인합니다.</td></tr><tr><td>5분</td><td>네 가지 생각하는 방법 가운데 무엇을 썼는지 한 문장으로 적습니다.</td></tr></tbody></table>
      <p><a href="#/print">활동지 인쇄 화면 열기</a></p>
      <h2>인물 이름을 쓴 방법</h2><p>학자의 이름은 문제 속 교실, 동아리, 기계의 이름으로만 썼습니다. 실제로 하지 않은 말이나 행동을 그 사람이 한 것처럼 적지 않았습니다. 인물 소개는 문제마다 적어 둔 참고 자료를 바탕으로 썼습니다.</p>
      <h2>참고한 자료</h2><ul><li><a href="https://www.cs.columbia.edu/~wing/publications/Wing06.pdf">지넷 윙, Computational Thinking, 2006</a></li><li><a href="https://link.springer.com/doi/10.1007/s11191-021-00202-5">패퍼트와 윙의 컴퓨팅 사고를 견준 논문, 2021</a></li></ul><p>이야기로 푸는 짧은 문제라는 형식은 국제 정보 과학 대회 Bebras에서 영감을 받았습니다. 문제는 모두 새로 만들었으며, 이 사이트는 그 대회와 관련이 없습니다.</p></section>`;
  }

  /* 인쇄용 활동지 */
  function print() {
    const rows = chosen();
    app.innerHTML = `<section class="page sheet"><div class="noprint"><h1>활동지</h1><p>문제 목록에서 고른 조건에 맞는 ${rows.length}문제입니다. 문제마다 새 쪽에서 시작하고, 정답은 마지막 쪽에 나옵니다.</p><div class="row"><button type="button" class="btn" id="go">인쇄하기</button><label class="check"><input type="checkbox" id="key" checked> 정답 쪽 넣기</label><a href="#/">문제 목록</a></div></div>${rows.map((p) => `<article><p class="name">학년 &nbsp;&nbsp;&nbsp;&nbsp; 반 &nbsp;&nbsp;&nbsp;&nbsp; 이름</p><h2>${esc(p.title)}</h2>${prose(p.story)}<div class="fig">${p.image}</div><p class="q">${esc(p.question)}</p><ol class="opts">${p.choices.map((c, k) => `<li>${NUM[k]} ${esc(c)}</li>`).join('')}</ol><div class="blank">내가 푼 방법</div><p>한 걸음 더: ${esc(p.more)}</p></article>`).join('')}<article class="key"><h2>정답</h2><table><tbody>${rows.map((p) => `<tr><td>${esc(p.title)}</td><td>${NUM[p.answer]} ${esc(p.choices[p.answer])}</td><td>${esc(p.moreAnswer)}</td></tr>`).join('')}</tbody></table></article></section>`;
    app.querySelector('#go').addEventListener('click', () => window.print());
    app.querySelector('#key').addEventListener('change', (e) => { app.querySelector('.key').hidden = !e.target.checked; });
  }

  let first = true;
  function route() {
    const h = location.hash, m = h.match(/^#\/p\/([\w-]+)/), p = m && problems.find((q) => q.id === m[1]);
    if (h === '#app') { app.focus(); return; }
    if (PY.busy) PY.stop();
    const page = p ? 'home' : h.startsWith('#/people') ? 'people' : h.startsWith('#/guide') ? 'guide' : h.startsWith('#/print') ? 'print' : 'home';
    if (p) detail(p); else ({ people: persons, guide, print, home })[page]();
    document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = (p ? p.title + ' | ' : page === 'people' ? '인물 | ' : page === 'guide' ? '길잡이 | ' : page === 'print' ? '활동지 | ' : '') + NAME;
    scrollTo(0, 0); if (!first) app.focus({ preventScroll: true }); first = false;
  }

  Promise.all(['data/problems.json', 'data/people.json'].map((u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }))).then(([a, b]) => {
    ({ meta, problems } = a); people = b; addEventListener('hashchange', route); route();
  }, () => { app.innerHTML = '<section class="page"><h1>문제를 불러오지 못했습니다</h1><p>파일을 두 번 눌러 열면 브라우저가 문제 파일을 읽지 못합니다. 깃허브 페이지 주소로 접속하거나, 폴더에서 <code>python -m http.server</code>를 실행한 뒤 <code>http://localhost:8000</code>을 열어 주세요.</p></section>'; });
})();
