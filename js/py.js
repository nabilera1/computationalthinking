/* 일꾼에게 코드를 맡기고 답을 기다린다. 소식이 없으면 멈춘 것으로 본다 */
const PY = (() => {
  const url = new URL('worker.js', document.currentScript.src).href;
  let worker, ready, giveUp, now = null, seq = 0;
  function kill(kind) { worker?.terminate(); worker = ready = null; giveUp?.(new Error(kind)); giveUp = null; if (now) { const j = now; now = null; clearTimeout(j.timer); j.ok({ kind, err: '', out: '' }); } }
  const boot = () => ready ??= new Promise((ok, no) => {
    giveUp = no;
    try { worker = new Worker(url, { type: 'module' }); } catch (_) { kill('load'); return; }
    worker.onerror = () => kill('load');
    worker.onmessage = ({ data: d }) => {
      if (d.type === 'ready') { giveUp = null; ok(); } else if (d.type === 'fail') kill('load');
      else if (now?.id === d.id) { clearTimeout(now.timer); if (d.type === 'done') { const j = now; now = null; j.ok(d.r); } else now.timer = setTimeout(() => kill('time'), 60000); }
    };
  });
  return {
    get warm() { return !!worker && !giveUp; }, get busy() { return !!now; },
    async run(job) { try { await boot(); } catch (e) { return { kind: e.message, err: '', out: '' }; } return new Promise((ok) => { const id = ++seq; now = { id, ok, timer: setTimeout(() => kill('time'), 60000) }; worker.postMessage({ ...job, id }); }); },
    stop() { kill('stop'); },
    tips: {
      SyntaxError: '괄호, 따옴표, 콜론(:)이 빠지지 않았는지 그 줄과 바로 윗줄을 살펴보세요.', IndentationError: '들여쓰기 칸 수를 맞춰 보세요.', NameError: '이름의 철자를 확인하세요. 위의 코드를 먼저 실행해야 하는 경우도 있습니다.',
      TypeError: '자료형이 맞는지 확인하세요. input()으로 받은 값은 문자열입니다.', ValueError: '값이 알맞은지 확인하세요.', IndexError: '번호가 범위를 벗어났습니다.', KeyError: '없는 이름입니다. 철자를 확인하거나 in으로 먼저 살펴보세요.', AttributeError: '그 자료에 없는 기능입니다. 철자를 확인하세요.',
      EOFError: '입력 칸에 적은 줄보다 input()을 더 많이 불렀습니다.', ZeroDivisionError: '0으로 나누었습니다.', long: '출력이 너무 많아 멈췄습니다.', time: '1분 안에 끝나지 않아 멈췄습니다.', stop: '멈췄습니다.', load: '파이썬을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 보세요.', Crash: '실행 도중 멈췄습니다. 다시 눌러 보세요.',
    },
  };
})();
