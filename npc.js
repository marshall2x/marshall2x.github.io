'use strict';
/* Guide character on the game list page: breathes, blinks, and moves her mouth while the words type out.
   S.npc {on,name,text,size,credit}  — a blank line in text starts the next message. Words in [brackets] glow. */
(() => {
  const DEFAULT = {
    name: 'ผู้ช่วยนำทาง',
    text: 'สวัสดีค่ะ! ยินดีต้อนรับสู่คลังแปลภาษาไทยของ [Marshall2x]\n\nเลือกปกเกมที่สนใจ แล้วกด [ดาวน์โหลดแปลไทย] ได้เลยค่ะ\n\nขอความร่วมมือไม่นำผลงานไปจำหน่ายหรืออัปโหลดต่อนะคะ ขอให้สนุกกับเกมค่ะ!',
    size: 100,
    credit: 'xfrostkey',
  };
  window.NPC_DEFAULT = DEFAULT;
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
  const letters = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]); // Thai vowels stay with their letter

  let box = null, key = '', timers = {}, pages = [], page = 0, typing = false;
  const stop = () => { clearInterval(timers.type); clearTimeout(timers.blink); clearTimeout(timers.next); typing = false; };
  const mouth = (state) => { box.dataset.mouth = state; };
  function blinkLater() {
    timers.blink = setTimeout(() => {
      box.classList.add('blink');
      setTimeout(() => box && box.classList.remove('blink'), 140);
      blinkLater();
    }, 2200 + Math.random() * 3000);
  }
  // [[glowing?, letter], ...] of one message
  const parts = (message) => message.split(/(\[[^\]\n]*\])/).flatMap((p) => letters(p).map((ch) => [/^\[.*\]$/.test(p), ch]));
  function write(list, upto) {
    const p = box.querySelector('p');
    p.textContent = '';
    let run = '', glow = false;
    const flush = () => { if (!run) return; if (glow) { const b = document.createElement('b'); b.textContent = run; p.append(b); } else p.append(run); run = ''; };
    for (let i = 0; i < upto; i++) { if (list[i][0] !== glow) { flush(); glow = list[i][0]; } run += list[i][1]; }
    flush();
  }
  function say(i) {
    clearInterval(timers.type); clearTimeout(timers.next);
    page = i % pages.length;
    const list = parts(pages[page]);
    let at = 0, tick = 0;
    typing = true; box.classList.add('typing');
    const done = () => {
      clearInterval(timers.type); typing = false; mouth(''); write(list, list.length); box.classList.remove('typing');
      if (pages.length > 1) timers.next = setTimeout(() => say(page + 1), 6500);
    };
    box.finish = done;
    timers.type = setInterval(() => {
      at++; tick++;
      write(list, at);
      const ch = at <= list.length ? list[at - 1][1] : '';
      if (tick % 3 === 0) mouth(['open', 'half', '', 'open', 'half'][Math.floor(Math.random() * 5)]);
      if (/[\s!?.]/.test(ch)) mouth('');
      if (at >= list.length) done();
    }, 45);
  }

  function build(N, name) {
    const el = document.createElement('aside');
    el.id = 'npc';
    el.style.setProperty('--npc', Math.min(180, Math.max(50, +N.size || 100)) / 100);
    el.innerHTML = `<div class="ntalk" role="button" tabindex="0" title="คลิกเพื่อดูข้อความถัดไป"><span class="tname"></span><p></p><i class="more">▼</i><button type="button" class="hide" title="ซ่อน">✕</button></div>
      <div class="who"><div class="figure">${['body', 'mouth-half', 'mouth-open', 'blink'].map((x) => `<img class="${x}" src="npc/${x}.webp" alt="" draggable="false">`).join('')}</div><small></small></div>
      <button type="button" class="call"></button>`;
    el.querySelector('.tname').textContent = name;
    el.querySelector('.call').textContent = `💬 ${name}`;
    el.querySelector('small').textContent = N.credit ? `ภาพ: ${N.credit}` : '';
    const talk = el.querySelector('.ntalk');
    const next = () => { if (typing) el.finish(); else say(page + 1); };
    talk.onclick = (e) => { e.stopPropagation(); if (e.target.closest('.hide')) { remember(true); el.classList.add('closed'); stop(); mouth(''); } else next(); };
    talk.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } };
    el.querySelector('.call').onclick = (e) => { e.stopPropagation(); remember(false); el.classList.remove('closed'); say(0); blinkLater(); };
    return el;
  }
  const remember = (closed) => { try { sessionStorage.setItem('npc', closed ? 'closed' : ''); } catch { /* no storage */ } };
  const wasClosed = () => { try { return sessionStorage.getItem('npc') === 'closed'; } catch { return false; } };

  // on phones and upright windows the guide is part of the page (see mobile.css), elsewhere she floats in the corner
  const upright = window.matchMedia('(max-width: 760px), (orientation: portrait) and (max-width: 1100px)');
  let last = null;
  function place() {
    const slot = upright.matches ? document.querySelector('#main .page > .stats') : null;
    box.classList.toggle('inline', !!slot);
    if (slot) { if (slot.nextElementSibling !== box) slot.after(box); } else if (box.parentElement !== document.body) document.body.append(box);
  }
  upright.addEventListener('change', () => { if (last && box) place(); });

  window.npcShow = (S, visible) => {
    last = S;
    const N = { ...DEFAULT, ...(S.npc || {}) };
    const messages = String(N.text || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    const show = visible && N.on !== false && messages.length > 0;
    const now = JSON.stringify([N.name, N.text, N.size, N.credit]);
    document.body.classList.toggle('with-npc', show);
    if (box && (!show || now !== key)) { stop(); box.remove(); box = null; }
    if (box) place();
    if (!show || box) return;
    key = now; pages = messages;
    box = build(N, String(N.name || DEFAULT.name));
    place();
    if (wasClosed()) box.classList.add('closed'); else { say(0); blinkLater(); }
  };
})();
