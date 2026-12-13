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
  // recorded lines (npc.voices, or theme.guideVoices; one per message); on entering the list they are read through once, after that only when clicked
  let voices = [], voice = null, waiting = null;
  let intro = true; // the first read-through: messages follow each other by themselves
  const hush = () => { waiting = null; if (!voice) return; const v = voice; voice = null; v.onended = null; v.pause(); };
  const stop = () => { hush(); clearInterval(timers.type); clearTimeout(timers.blink); clearTimeout(timers.next); typing = false; };
  // browsers hold sound back until the visitor touches the page: speak the waiting line then
  for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, (e) => {
    if (waiting === null || !box || box.classList.contains('closed') || (e.target.closest && e.target.closest('#npc'))) return;
    const i = waiting; waiting = null; say(i, true);
  });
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
  function say(i, asked) {
    clearInterval(timers.type); clearTimeout(timers.next); hush();
    page = i % pages.length;
    const list = parts(pages[page]);
    let at = 0, tick = 0;
    typing = true; box.classList.add('typing');
    const later = (ms) => {
      clearTimeout(timers.next);
      if (!intro) return;
      if (page + 1 >= pages.length) { intro = false; return; } // read through once: stay quiet until clicked
      timers.next = setTimeout(() => say(page + 1), ms);
    };
    const flap = () => mouth(['open', 'half', '', 'open', 'half'][Math.floor(Math.random() * 5)]);
    let speaking = false;
    const done = () => {
      clearInterval(timers.type); typing = false; write(list, list.length); box.classList.remove('typing');
      if (speaking) timers.type = setInterval(flap, 135); // still talking: the mouth carries on
      else { mouth(''); if (waiting === null) later(6500); }
    };
    box.finish = done;
    const type = (pace) => {
      clearInterval(timers.type);
      timers.type = setInterval(() => {
        at++; tick++;
        write(list, at);
        const ch = at <= list.length ? list[at - 1][1] : '';
        if (tick % 3 === 0) flap();
        if (/[\s!?.]/.test(ch)) mouth('');
        if (at >= list.length) done();
      }, pace);
    };
    type(45);
    const src = voices[page];
    if (!src || !(intro || asked)) return;
    const mine = page, v = new Audio(src);
    voice = v; speaking = true;
    // text keeps pace with the recording, and the next message waits for it to finish
    v.onloadedmetadata = () => { if (voice === v && typing && v.duration) type(Math.max(35, Math.min(140, (v.duration * 850) / list.length))); };
    v.onended = v.onerror = () => {
      if (voice !== v) return;
      voice = null; speaking = false;
      if (typing) return;
      clearInterval(timers.type); mouth(''); later(900);
    };
    v.play().catch(() => {
      if (voice !== v) return;
      voice = null; speaking = false; waiting = mine;
      if (!typing) { clearInterval(timers.type); mouth(''); } // hold here until the sound is allowed
    });
  }

  function build(N, name, xmas) {
    const el = document.createElement('aside');
    el.id = 'npc';
    if (xmas) el.className = 'bust';
    el.style.setProperty('--npc', Math.min(180, Math.max(50, +N.size || 100)) / 100);
    el.innerHTML = `<div class="ntalk" role="button" tabindex="0" title="คลิกเพื่อดูข้อความถัดไป"><span class="tname"></span><p></p><i class="more">▼</i><button type="button" class="hide" title="ซ่อน">✕</button></div>
      <div class="who"><div class="figure">${['body', 'mouth-half', 'mouth-open', 'blink'].map((x) => `<img class="${x}" src="${xmas ? 'themes/guide' : 'npc'}/${x}.webp" alt="" draggable="false">`).join('')}</div><small></small></div>
      <button type="button" class="call"></button>`;
    el.querySelector('.tname').textContent = name;
    el.querySelector('.call').textContent = `💬 ${name}`;
    el.querySelector('small').textContent = N.credit ? `ภาพ: ${N.credit}` : '';
    const talk = el.querySelector('.ntalk');
    const next = () => {
      if (waiting !== null) say(waiting, true); // the browser was still holding this line back
      else if (typing) el.finish();
      else { intro = false; say(page + 1, true); }
    };
    el.querySelector('.who').onclick = (e) => { e.stopPropagation(); next(); };
    talk.onclick = (e) => { e.stopPropagation(); if (e.target.closest('.hide')) { remember(true); el.classList.add('closed'); stop(); mouth(''); } else next(); };
    talk.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } };
    el.querySelector('.call').onclick = (e) => { e.stopPropagation(); remember(false); el.classList.remove('closed'); intro = true; say(0, true); blinkLater(); };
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

  let shown = false;
  document.addEventListener('themechange', () => { if (last) window.npcShow(last, shown); });
  window.npcShow = (S, visible) => {
    last = S; shown = visible;
    const N = { ...DEFAULT, ...(S.npc || {}) };
    // a theme may bring its own guide (and her own name)
    const th = window.themeNow && window.themeNow(), xmas = !!th && th.guide !== false;
    if (xmas) { N.name = th.guideName || DEFAULT.name; N.credit = th.guideCredit || ''; }
    const messages = String(N.text || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    const show = visible && N.on !== false && messages.length > 0;
    const now = JSON.stringify([N.name, N.text, N.size, N.credit, xmas, xmas ? th.guideVoices : N.voices]);
    document.body.classList.toggle('with-npc', show);
    // leaving for another page (not just opening a game) or changing theme starts the read-through afresh
    if ((!show && !location.hash.startsWith('#/game')) || (key && now !== key)) { intro = true; page = 0; }
    if (box && (!show || now !== key)) { stop(); box.remove(); box = null; }
    if (box) place();
    if (!show || box) return;
    key = now; pages = messages; voices = (xmas ? th.guideVoices : N.voices) || [];
    box = build(N, String(N.name || DEFAULT.name), xmas);
    place();
    if (wasClosed()) box.classList.add('closed'); else { say(page < pages.length ? page : 0); blinkLater(); } // back from a game: carry on from the same message
  };
})();
