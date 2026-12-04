(function () {
  'use strict';
  const zones = Object.freeze([[40,64],[49,71],[31,54],[57,78],[42,62]].map(Object.freeze));
  const targetHits = 3;
  const fresh = () => ({ round:0, hits:0, done:false });
  const tensionAt = (ms, slow = false) => Math.max(0, Math.min(100, Math.floor(ms * (slow ? .019 : .033))));
  const inZone = (round, value) => Boolean(zones[round] && value >= zones[round][0] && value <= zones[round][1]);
  function release(state, value) {
    if (state.done) return {state, kind:null};
    const kind = inZone(state.round, value) ? 'hit' : value < zones[state.round][0] ? 'early' : 'late';
    return {state:{round:state.round+1, hits:state.hits+(kind === 'hit' ? 1 : 0), done:state.round+1 === zones.length}, kind};
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = {zones, targetHits, fresh, tensionAt, inZone, release};
    return;
  }
  const by = id => document.getElementById(id);
  const action = by('action'), meter = by('meter'), feedback = by('feedback'), slow = by('slow');
  let state = fresh(), began = null, frame = 0, lastShown = -1, maxHint = false;
  function paint(value) {
    if (value === lastShown) return;
    lastShown = value;
    meter.style.setProperty('--value', value + '%');
    meter.dataset.inZone = String(began !== null && inZone(state.round, value));
    meter.setAttribute('aria-valuenow', String(value));
  }
  function show(message, kind = '') {
    feedback.textContent = message;
    feedback.dataset.kind = kind;
  }
  function counters() {
    by('round').textContent = Math.min(state.round+1, zones.length) + ' / ' + zones.length;
    by('hits').textContent = state.hits;
    const [lo, hi] = zones[Math.min(state.round,zones.length-1)];
    by('zone').textContent = lo + '–' + hi + '%';
    meter.style.setProperty('--lo', lo + '%');
    meter.style.setProperty('--hi', hi + '%');
  }
  function halt() {
    cancelAnimationFrame(frame);
    began = null; frame = 0; lastShown = -1;
    action.dataset.pulling = 'false';
    slow.disabled = false;
    paint(0);
  }
  function reset() {
    halt();
    state = fresh();
    counters();
    action.textContent = 'Тянуть';
    show('Готов? Начинай первый подход.');
  }
  function update(now) {
    if (began === null) return;
    const value = tensionAt(now - began, slow.checked);
    paint(value);
    if (value < 100) frame = requestAnimationFrame(update);
    else if (!maxHint) {
      maxHint = true;
      show('Перетянул! Отпусти, чтобы перейти дальше.', 'miss');
    }
  }
  function play() {
    if (state.done) { reset(); return; }
    if (began === null) {
      began = performance.now();
      slow.disabled = true;
      maxHint = false;
      action.textContent = 'Отпустить';
      action.dataset.pulling = 'true';
      show('Лента натягивается. Лови зелёную зону!');
      frame = requestAnimationFrame(update);
      return;
    }
    const value = tensionAt(performance.now()-began, slow.checked);
    const result = release(state,value);
    halt();
    state = result.state;
    counters();
    const prefix = result.kind === 'hit' ? 'Точно!' : result.kind === 'early' ? 'Рановато.' : 'Перетянул.';
    const kind = result.kind === 'hit' ? 'hit' : 'miss';
    if (state.done) {
      const won = state.hits >= targetHits;
      show(prefix + ' Итог: ' + state.hits + ' из ' + zones.length + '. ' + (won ? 'Михон доволен!' : 'Попробуй ещё раз!'), won ? 'hit' : 'miss');
      action.textContent = 'Сыграть ещё';
    } else {
      show(prefix + ' Натяжение: ' + value + '%. Следующий подход.', kind);
      action.textContent = 'Тянуть';
    }
  }
  action.addEventListener('keydown', event => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault(); });
  action.addEventListener('click',play);
  by('reset').addEventListener('click', () => { reset(); action.focus({preventScroll:true}); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && began !== null) {
      halt(); action.textContent = 'Тянуть';
      show('Подход на паузе. Нажми «Тянуть», чтобы начать его заново.');
    }
  });
  reset();
})();
