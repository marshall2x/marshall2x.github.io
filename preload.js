'use strict';
/* Loading screen: on the first visit of a browser session every theme's pictures and sounds are fetched before the page is shown.
   Add ?preloader to the address to see it again. */
(() => {
  const box = document.getElementById('preloader');
  if (!box) return;
  const force = /[?&]preloader\b/.test(location.search);
  let done = false;
  try { done = sessionStorage.getItem('preloaded') === '1'; } catch { /* no storage */ }
  if (done && !force) { box.remove(); return; }
  window.preloading = true; // the guide waits until the visitor is in (see npc.js)
  document.documentElement.classList.add('loading');

  // the moving backdrop (only fetched when the loading screen is really shown)
  const clip = box.querySelector('.pl-video');
  if (clip && !matchMedia('(prefers-reduced-motion: reduce)').matches) { clip.muted = true; clip.src = 'themes/preload.mp4'; clip.play().catch(() => {}); }

  // the spoken name, once per showing: at once if the browser allows sound, otherwise with the first click or key
  const voice = new Audio('themes/preload-voice.mp3');
  let said = false;
  const speak = () => { if (said) return; said = true; voice.play().catch(() => { said = false; }); };
  speak();
  for (const type of ['pointerdown', 'keydown']) box.addEventListener(type, speak);

  const D = window.SITE_DATA || {}, S = D.site || {};
  const logo = box.querySelector('.pl-logo');
  if (S.logo) logo.src = S.logo; else logo.remove();

  // the files in the themes/, guides/ and npc/ folders (a browser cannot list a folder itself)
  const names = (dir, list, ext = 'webp') => list.split(' ').map((n) => `${dir}/${n}.${ext}`);
  const files = new Set([
    ...names('themes', 'ball1 ball2 ball3 ball4 bend berry0 berry1 berry2 berry3 berry4 berry5 berry6 bigred gift1 gift2 gift3 gifts gold num1 num2 num3 num4 red run_t strip_l wreath'),
    ...names('themes/doom', 'bg border-doom hero hood logo mask show smoke1 smoke2'),
    ...names('themes/horror', 'aura bg bite border fang1 girl head hero hole logo-ff logo-mbw logo-mle logo-shf lunge scare show show2 show3 swirlface'),
    ...names('themes/guide', 'blink body mouth-half mouth-open'),
    ...names('guides/doom', 'blink body portal white'),
    ...names('guides/doom', 'hello line2 line3 portal', 'mp3'),
    ...names('guides/tomie', 'blink body face2 mouth-half mouth-open'),
    ...names('guides/tomie', 'line1 line1-ghost line2 line2-ghost line3 line3-ghost', 'mp3'),
    ...names('guides/g3', 'blink body look-l look-r mouth-half mouth-open'),
    ...names('npc', 'blink body mouth-half mouth-open'),
  ]);
  // plus whatever the settings and themes point to (profile, frame, backgrounds, songs, voices)
  (function walk(v) {
    if (typeof v === 'string') { if (/^(media|themes|guides|npc)\//.test(v)) files.add(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  })([S, D.themes]);

  const list = [...files], bar = box.querySelector('.pl-bar i'), num = box.querySelector('.pl-num'), go = box.querySelector('.pl-go');
  let loaded = 0, ready = false;
  const show = (p) => { bar.style.width = `${p}%`; num.textContent = `${p}%`; box.querySelector('.pl-bar').setAttribute('aria-valuenow', p); };
  const finish = () => { if (ready) return; ready = true; clearTimeout(limit); box.classList.add('ready'); go.disabled = false; go.focus(); };
  const limit = setTimeout(finish, 25000); // a slow line must not lock anyone out

  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const url = list[next++];
      try { const r = await fetch(url); await r.blob(); } catch { /* a missing file must not stop the page */ }
      loaded++;
      show(Math.round((loaded / list.length) * 100));
      if (loaded === list.length) finish();
    }
  };
  show(0);
  for (let i = 0; i < 6; i++) worker();

  // entering is a click, which also lets the browser play sound from the first moment
  go.onclick = () => {
    speak();
    try { sessionStorage.setItem('preloaded', '1'); } catch { /* no storage */ }
    window.preloading = false;
    document.documentElement.classList.remove('loading');
    box.classList.add('out');
    document.dispatchEvent(new Event('preloaded'));
    setTimeout(() => box.remove(), 600);
  };
})();
