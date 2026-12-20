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

  // the guides a visitor can pick from; with no pick, each theme shows its own
  function guides(S) {
    const N = { ...DEFAULT, ...(S.npc || {}) }, x = (S.themes || []).find((t) => t && (t.guideName || t.guideVoices)), g3 = S.guide3 || {};
    const all = [{ id: 'cha', name: N.name, credit: N.credit, voices: N.voices, dir: 'npc', cls: '' }];
    if (x) all.push({ id: 'queen', name: x.guideName || DEFAULT.name, credit: x.guideCredit || '', voices: x.guideVoices, dir: 'themes/guide', cls: 'bust' });
    all.push({ id: 'third', name: g3.name || 'ผู้ช่วยนำทาง ( คุรุมิ )', credit: g3.credit || '', voices: g3.voices, dir: 'guides/g3', cls: 'full3', look: true });
    return all;
  }
  const chosen = () => { try { return localStorage.getItem('guide') || ''; } catch { return ''; } };
  // Doctor Doom belongs to the doomdays theme: he is not in the list, and while that theme is on nobody else can be picked
  const DOOM = { id: 'doom', name: 'ดร.ดูม', credit: '', dir: 'guides/doom', cls: 'doom', layers: ['body', 'blink'] };
  // his words: S.doom {name,text,voices}, edited in the admin page. Until then: his own three lines (plus any further shared ones) in a man's speech
  function doom(S) {
    const D = S.doom || {}, shared = String((S.npc && S.npc.text) || DEFAULT.text).replace(/นะคะ/g, 'นะครับ').replace(/ค่ะ|คะ/g, 'ครับ');
    const rest = shared.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).slice(3);
    return { ...DOOM, name: D.name || DOOM.name, script: D.text || ['มาแล้วรึ! ขอต้อนรับสู่ปราสาทของอักษรโบราณของ [ ดูม ]', 'จงเลือกสิ่งที่เจ้าแสวงหาและกด [ ดาวน์โหลด ]', 'อย่านำผลงานนี้ไปเผยแพร่ต่อ ไม่งั้นจะสาป!!', ...rest].join('\n\n'), voices: D.voices || ['guides/doom/hello.mp3', 'guides/doom/line2.mp3', 'guides/doom/line3.mp3'] };
  }
  window.doomGuide = doom;
  // Tomie belongs to the horror theme in the same way. She speaks the shared guide lines, ending them with "ค่า"
  function tomie(S) {
    const D = S.tomie || {}, shared = String((S.npc && S.npc.text) || DEFAULT.text).replace(/ค่ะ/g, 'ค่า').replace(/นะคะ/g, 'นะค่า');
    return { id: 'tomie', name: D.name || 'โทมิเอะ คาวาคามิ', credit: '', dir: 'guides/tomie', cls: 'tomie', layers: ['body', 'mouth-half', 'mouth-open', 'blink', 'face2'], script: D.text || shared, voices: D.voices || [1, 2, 3].map((n) => `guides/tomie/line${n}.mp3`) };
  }
  // themes with a guide of their own: nobody else can be picked while one of them is on
  const OWN = { doom, horror: tomie };
  const owner = () => { const th = window.themeNow && window.themeNow(); return (th && OWN[th.look]) || null; };
  const locked = () => !!owner();
  // the chains that seal the picker while Doom is on duty (decoration only)
  function seal() {
    const chain = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1), turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, n = Math.round(len / 11);
      const links = Array.from({ length: n + 1 }, (_, i) => {
        const x = (len * i) / n;
        const shape = (cls, w) => (i % 2 ? `<path class="${cls}" d="M${x - 6} 0H${x + 6}" stroke-width="${w + 0.6}"/>` : `<rect class="${cls}" x="${x - 7}" y="-4" width="14" height="8" rx="4" stroke-width="${w}"/>`);
        return shape('edge', 4) + shape('link', 2) + shape('shine', 1).replace('class="shine"', `class="shine" style="animation-delay:${(i * 0.09).toFixed(2)}s"`);
      }).join('');
      return `<g transform="translate(${x1} ${y1}) rotate(${turn})"><g class="sway">${links}</g></g>`;
    };
    return `<svg class="seal" viewBox="0 0 150 34" aria-hidden="true">${chain(-4, 5, 154, 29)}${chain(-4, 29, 154, 5)}</svg><canvas class="seal-fire" aria-hidden="true"></canvas>`;
  }
  // fire running round the sealed button: two long flames chasing each other along its edge
  // (drawn straight from the clock, so it looks the same at any frame rate)
  (() => {
    let drawn = 0;
    const M = 14, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (performance.now() - drawn < 40) return; // 25 pictures a second is plenty
      drawn = performance.now();
      const el = document.querySelector('.guidedrop.sealed .seal-fire');
      if (!el || calm) return;
      const w = el.parentElement.offsetWidth, h = el.parentElement.offsetHeight;
      if (!w) return;
      const k = Math.min(2, devicePixelRatio || 1);
      if (el.width !== Math.round((w + M * 2) * k)) {
        el.width = Math.round((w + M * 2) * k); el.height = Math.round((h + M * 2) * k);
        el.style.cssText = `left:${-M}px;top:${-M}px;width:${w + M * 2}px;height:${h + M * 2}px`;
      }
      const loop = 2 * (w + h), t = now / 1000;
      const along = (d) => { d = ((d % loop) + loop) % loop; return d < w ? [d, 0] : d < w + h ? [w, d - w] : d < 2 * w + h ? [w - (d - w - h), h] : [0, h - (d - 2 * w - h)]; };
      const x = el.getContext('2d');
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w + M * 2, h + M * 2);
      const tongue = (d, r, rise, color, alpha) => {
        const [px, py] = along(d);
        x.save(); x.translate(M + px, M + py - rise); x.scale(1, 1.15);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(0.5, `rgba(${color},${alpha * 0.6})`); g.addColorStop(1, `rgba(${color},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.restore();
      };
      x.strokeStyle = 'rgba(140,200,100,.45)'; x.lineWidth = 1; x.strokeRect(M, M, w, h);
      const head = (t / 2.6) * loop;
      for (const start of [head, head + loop / 2]) {
        for (let i = 39; i >= 0; i--) { // tail first, bright head on top
          const q = i / 40, lick = Math.sin(t * 17 - i * 0.9);
          tongue(start - q * loop * 0.3, (3.6 - 2.4 * q) * (1 + 0.2 * lick), q * 1.5 * Math.max(0, lick), q < 0.14 ? '200,238,150' : q < 0.5 ? '112,188,70' : '52,122,46', 0.95 * (1 - q * 0.7));
        }
      }
    };
    requestAnimationFrame(tick);
  })();
  function current(S) {
    if (locked()) return owner()(S);
    const all = guides(S), th = window.themeNow && window.themeNow();
    const pick = window.themeNow ? chosen() : 'cha'; // the editor previews the standard one
    return all.find((g) => g.id === pick) || all.find((g) => g.id === (th && th.guide !== false ? 'queen' : 'cha')) || all[0];
  }
  window.guideMenu = () => {
    const S = (window.SITE_DATA || {}).site || {};
    if ((S.npc || {}).on === false) return '';
    if (locked()) return `<div class="drop themedrop guidedrop sealed" title="ผนึกไว้โดย ${owner() === tomie ? 'โทมิเอะ' : 'ดร.ดูม'}"><button type="button" id="guidebtn" aria-disabled="true">✦ เปลี่ยนผู้ช่วยนำทาง ▾</button>${seal()}</div>`;
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const on = current(S).id;
    return `<div class="drop themedrop guidedrop"><button type="button" id="guidebtn">✦ เปลี่ยนผู้ช่วยนำทาง ▾</button><div class="menu" id="guides">${guides(S).map((g) => `<a href="#" data-guide="${g.id}" class="${g.id === on ? 'on' : ''}">${esc(g.name)}</a>`).join('')}</div></div>`;
  };
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
  const letters = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]); // Thai vowels stay with their letter

  let box = null, key = '', timers = {}, pages = [], page = 0, typing = false;
  // recorded lines (npc.voices, or theme.guideVoices; one per message); on entering the list they are read through once, after that only when clicked
  let voices = [], voice = null, waiting = null;
  let intro = true; // the first read-through: messages follow each other by themselves
  // while the other face is on her, the line is heard from somewhere else: an echoing copy takes over, in step
  let ghost = null;
  const unhaunt = () => { if (ghost) { ghost.pause(); ghost = null; } if (voice) voice.muted = false; };
  function haunt() {
    const on = box && box.classList.contains('twist') && !box.classList.contains('leaving');
    if (!on) { unhaunt(); return; }
    if (ghost || !voice || !voice.src.includes('guides/tomie/')) return;
    const main = voice, g = new Audio(main.src.replace(/\.mp3$/, '-ghost.mp3'));
    ghost = g; g.currentTime = main.currentTime; main.muted = true;
    g.play().catch(() => { if (ghost === g) unhaunt(); });
  }
  const hush = () => { unhaunt(); waiting = null; if (!voice) return; const v = voice; voice = null; v.onended = null; v.pause(); };
  const stop = () => { quiet(); hush(); clearInterval(timers.type); clearTimeout(timers.look); clearTimeout(timers.blink); clearTimeout(timers.next); typing = false; untwist(); };
  // Tomie's other face: once she has said two lines it comes over her, goes, and keeps coming back
  let spoken = 0;
  const untwist = () => { spoken = 0; clearTimeout(timers.twist); clearTimeout(timers.leave); timers.twist = null; if (box) box.classList.remove('twist', 'leaving'); curse(false); };
  // the page behind goes red and breaks up while the other face is on her
  function curse(on) {
    if (on && !document.getElementById('curse')) {
      const el = document.createElement('div'); el.id = 'curse'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><i></i>';
      document.body.append(el);
    }
    document.body.classList.toggle('cursed', on);
  }
  function twist() {
    if (!box) return;
    const on = !box.classList.contains('twist');
    if (on) box.classList.add('twist');
    else { // she flickers out the same way she flickered in
      const el = box; el.classList.add('leaving');
      timers.leave = setTimeout(() => el.classList.remove('twist', 'leaving'), 500);
    }
    haunt();
    curse(on);
    timers.twist = setTimeout(twist, on ? 4200 : 7000);
  }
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
  function glanceLater() { // eyes drift to one side and back, for guides that have those pictures
    clearTimeout(timers.look);
    timers.look = setTimeout(() => {
      if (!box) return;
      box.dataset.look = box.dataset.look ? '' : (Math.random() < 0.5 ? 'l' : 'r');
      glanceLater();
    }, box && box.dataset.look ? 900 + Math.random() * 900 : 1800 + Math.random() * 2600);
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
    if (!timers.twist && box.querySelector('.face2') && ++spoken > Math.min(2, pages.length)) twist();
    const list = parts(pages[page]);
    let at = 0, tick = 0;
    typing = true; box.classList.add('typing');
    const later = (ms) => {
      clearTimeout(timers.next);
      if (!intro) return;
      if (page + 1 >= pages.length) { intro = false; if (!timers.twist && box.querySelector('.face2')) timers.twist = setTimeout(twist, ms); return; } // read through once: stay quiet until clicked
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
    v.play().then(() => { if (voice === v) haunt(); }).catch(() => {
      if (voice !== v) return;
      voice = null; speaking = false; waiting = mine;
      if (!typing) { clearInterval(timers.type); mouth(''); } // hold here until the sound is allowed
    });
  }

  // Doom arrives through a portal (guides/doom/portal.webp), then a white light draws him from the head down.
  // Plays when he first turns up after opening the page or picking the theme, and when he is called back.
  let summoned = false, clip = null, whoosh = null;
  const quiet = () => { if (whoosh) { whoosh.pause(); whoosh = null; } };
  function summon(el) {
    summoned = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const who = el.querySelector('.who');
    who.querySelectorAll('.portal, .dflash').forEach((x) => x.remove());
    el.classList.remove('summon'); el.classList.add('arriving');
    const portal = document.createElement('img'); portal.className = 'portal'; portal.alt = '';
    const flash = document.createElement('i'); flash.className = 'dflash';
    clip = clip || fetch('guides/doom/portal.webp').then((r) => { if (!r.ok) throw new Error(); return r.blob(); });
    clip.then((blob) => {
      const url = URL.createObjectURL(blob); // a fresh address makes the animation start from its first frame
      portal.onload = () => {
        el.classList.add('summon');
        quiet(); // the portal's own sound, fading as he arrives (silent if the browser still holds sound back)
        whoosh = new Audio('guides/doom/portal.mp3'); whoosh.play().catch(() => {});
        setTimeout(() => { portal.remove(); URL.revokeObjectURL(url); }, 4000);
        setTimeout(() => { el.classList.remove('arriving', 'summon'); flash.remove(); }, 4500);
      };
      portal.src = url; who.prepend(portal); who.append(flash);
    }).catch(() => { clip = null; el.classList.remove('arriving'); });
    return true;
  }
  // the first words wait until he has arrived
  let held = null; // behind the loading screen: the entrance waits until the visitor is in
  document.addEventListener('preloaded', () => { if (held !== null && box) greet(held); held = null; });
  const greet = (i) => { if (window.preloading) { held = i; return; } if (box.querySelector('.who') && box.classList.contains('doom') && !summoned && summon(box)) { clearTimeout(timers.next); timers.next = setTimeout(() => say(i), 4200); } else say(i); };

  function build(N, name, who) {
    const el = document.createElement('aside');
    el.id = 'npc';
    if (who.cls) el.className = who.cls;
    el.style.setProperty('--npc', Math.min(180, Math.max(50, +N.size || 100)) / 100);
    el.innerHTML = `<div class="ntalk" role="button" tabindex="0" title="คลิกเพื่อดูข้อความถัดไป"><span class="tname"></span><p></p><i class="more">▼</i><button type="button" class="hide" title="ซ่อน">✕</button></div>
      <div class="who"><div class="figure">${(who.layers || ['body', ...(who.look ? ['look-l', 'look-r'] : []), 'mouth-half', 'mouth-open', 'blink']).map((x) => `<img class="${x}" src="${who.dir}/${x}.webp" alt="" draggable="false">`).join('')}</div><small></small></div>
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
    el.querySelector('.call').onclick = (e) => { e.stopPropagation(); remember(false); el.classList.remove('closed'); intro = true; if (who.id === 'doom' && summon(el)) { clearTimeout(timers.next); timers.next = setTimeout(() => say(0, true), 4200); } else say(0, true); blinkLater(); if (el.querySelector('.look-l')) glanceLater(); };
    return el;
  }
  const remember = (closed) => { try { sessionStorage.setItem('npc', closed ? 'closed' : ''); } catch { /* no storage */ } };
  const wasClosed = () => { try { return sessionStorage.getItem('npc') === 'closed'; } catch { return false; } };

  // she floats in the corner on every screen (mobile.css makes her smaller on phones)
  let last = null;
  function place() { if (box.parentElement !== document.body) document.body.append(box); }

  let shown = false;
  document.addEventListener('click', (e) => {
    const sealed = e.target.closest('.guidedrop.sealed');
    if (sealed) { // nothing opens: the chains only rattle
      sealed.classList.remove('rattle'); void sealed.offsetWidth; sealed.classList.add('rattle');
      return;
    }
    const menu = document.getElementById('guides');
    if (!menu) return;
    if (e.target.id === 'guidebtn') { menu.classList.toggle('open'); return; }
    const pick = e.target.closest('[data-guide]');
    if (pick) {
      e.preventDefault();
      try { localStorage.setItem('guide', pick.dataset.guide); sessionStorage.setItem('npc', ''); } catch { /* no storage */ }
      for (const a of menu.querySelectorAll('[data-guide]')) a.classList.toggle('on', a === pick);
      if (!/^#\/(all|cat)/.test(location.hash)) location.hash = '#/all'; // she stands on the game list
      if (last) window.npcShow(last, shown);
    }
    menu.classList.remove('open');
  });
  document.addEventListener('themechange', () => { summoned = false; if (last) window.npcShow(last, shown); });
  window.npcShow = (S, visible) => {
    last = S; shown = visible;
    const N = { ...DEFAULT, ...(S.npc || {}) };
    const who = current(S); // the theme's guide, or the one the visitor picked
    N.name = who.name; N.credit = who.credit;
    const script = String(who.script || N.text || '');
    const messages = script.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    const show = visible && N.on !== false && messages.length > 0;
    const now = JSON.stringify([who.id, N.name, script, N.size, N.credit, who.voices]);
    document.body.classList.toggle('with-npc', show);
    // leaving for another page (not just opening a game) or changing theme starts the read-through afresh
    if ((!show && !location.hash.startsWith('#/game')) || (key && now !== key)) { intro = true; page = 0; }
    if (box && (!show || now !== key)) { stop(); box.remove(); box = null; }
    if (box) place();
    if (!show || box) return;
    key = now; pages = messages; voices = who.voices || [];
    box = build(N, String(N.name || DEFAULT.name), who);
    place();
    if (wasClosed()) box.classList.add('closed'); else { greet(page < pages.length ? page : 0); blinkLater(); if (who.look) glanceLater(); } // back from a game: carry on from the same message
  };
})();
