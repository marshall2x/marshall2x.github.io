'use strict';
/* Visitor-selectable site themes: blurred festive background, falling snow, theme colours and music.
   Themes come from data.js (site.themes, site.defaultTheme) and are edited in the local editor. */
(() => {
  const S = (window.SITE_DATA || {}).site || {};
  const list = (S.themes || []).filter((t) => t && t.id && !t.hidden);
  const find = (id) => list.find((t) => t.id === id) || null;
  const def = find(S.defaultTheme) ? S.defaultTheme : '';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);

  // a visitor's own choice is kept until the owner picks another default theme
  let current = def;
  try { const s = JSON.parse(localStorage.getItem('theme') || 'null'); if (s && s.def === def && (s.id === '' || find(s.id))) current = s.id; } catch { /* no storage */ }
  const asked = new URLSearchParams(location.search).get('theme'); // preview from the editor
  if (asked !== null && (asked === '' || find(asked))) current = asked;

  window.themeNow = () => find(current);

  /* ---------------- background and snow ---------------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bg = null, snow = null, frame = 0, lastBg = 0, lights = [], bokeh = [], flakes = [], base = null, picture = null;

  const glow = (color, r) => {
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.18, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
    return c;
  };
  const warm = glow('rgba(255,184,64,.85)', 32), teal = glow('rgba(110,225,230,.65)', 32), white = glow('rgba(215,238,255,.8)', 32);
  const flake = (() => { // one six-armed snowflake with a soft halo
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.translate(32, 32); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; x.shadowColor = '#bfe8ff'; x.shadowBlur = 8;
    for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -23); x.moveTo(0, -14); x.lineTo(-7, -20); x.moveTo(0, -14); x.lineTo(7, -20); x.moveTo(0, -7); x.lineTo(-5, -11); x.moveTo(0, -7); x.lineTo(5, -11); x.stroke(); }
    return c;
  })();

  function paintBase() {
    const t = find(current); if (!t || !bg) return;
    const w = (bg.width = Math.ceil(innerWidth / 2)), h = (bg.height = Math.ceil(innerHeight / 2));
    base = document.createElement('canvas'); base.width = w; base.height = h;
    const x = base.getContext('2d');
    seed = 7; lights = []; bokeh = [];
    if (picture && picture.complete && picture.naturalWidth) {
      const k = Math.max(w / picture.naturalWidth, h / picture.naturalHeight);
      x.drawImage(picture, (w - picture.naturalWidth * k) / 2, (h - picture.naturalHeight * k) / 2, picture.naturalWidth * k, picture.naturalHeight * k);
      x.fillStyle = 'rgba(3,12,18,.35)'; x.fillRect(0, 0, w, h);
    } else {
      const g = x.createRadialGradient(w * 0.62, h * 0.42, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      g.addColorStop(0, '#17606a'); g.addColorStop(0.45, '#0b2f3c'); g.addColorStop(1, '#030b14');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      // snowy ground
      const ground = x.createLinearGradient(0, h * 0.86, 0, h);
      ground.addColorStop(0, 'rgba(120,170,190,0)'); ground.addColorStop(1, 'rgba(150,195,215,.45)');
      x.fillStyle = ground; x.fillRect(0, h * 0.86, w, h * 0.14);
      for (let i = 0; i < w; i++) { x.fillStyle = `rgba(225,245,255,${rnd() * 0.6})`; x.fillRect(rnd() * w, h * (0.91 + rnd() * 0.09), 1, 1); }
      // the tree: layers of needles, then its lights and star
      const th = h * 0.78, tx = Math.max(th * 0.3, w * 0.15), foot = h * 0.95, top = foot - th;
      const half = (p) => th * 0.34 * p * (0.72 + 0.28 * ((p * 7) % 1)) + 3; // p: 0 top .. 1 bottom
      x.lineCap = 'round';
      for (let i = 0; i < 2600; i++) {
        const p = Math.sqrt(rnd()), y = top + p * th * 0.93, dx = (rnd() * 2 - 1) * half(p);
        x.strokeStyle = `hsla(${150 + rnd() * 30},${35 + rnd() * 20}%,${9 + rnd() * 15}%,.95)`; x.lineWidth = 1 + rnd() * 2;
        x.beginPath(); x.moveTo(tx + dx * 0.75, y - 3); x.lineTo(tx + dx, y + 3 + rnd() * 4); x.stroke();
      }
      for (let i = 0; i < 190; i++) { const p = Math.sqrt(rnd()); lights.push({ x: tx + (rnd() * 2 - 1) * half(p) * 0.92, y: top + p * th * 0.92, r: 2.5 + rnd() * 5, img: warm, a: 0.55 + rnd() * 0.45, s: 0.6 + rnd() * 2, o: rnd() * 6.3 }); }
      lights.push({ x: tx, y: top, r: th * 0.07, img: warm, a: 1, s: 1.2, o: 0 });
      x.translate(tx, top); x.fillStyle = '#ffd766'; x.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = th * (i % 2 ? 0.018 : 0.045); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0);
    }
    for (let i = 0; i < 85; i++) bokeh.push({ x: rnd() * w, y: rnd() * h * 0.88, r: 3 + rnd() * rnd() * 24, img: rnd() < 0.55 ? warm : rnd() < 0.6 ? teal : white, a: 0.12 + rnd() * 0.4, s: 0.2 + rnd() * 0.8, o: rnd() * 6.3 });
  }
  function paintBg(now) {
    if (!base) return;
    const x = bg.getContext('2d'), s = now / 1000;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'lighter';
    for (const list of [bokeh, lights]) for (const d of list) {
      x.globalAlpha = d.a * (0.65 + 0.35 * Math.sin(s * d.s + d.o));
      x.drawImage(d.img, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
    }
  }
  function makeFlakes() {
    const t = find(current); if (!t || !snow) return;
    const k = Math.min(1.5, devicePixelRatio || 1);
    snow.width = Math.round(innerWidth * k); snow.height = Math.round(innerHeight * k);
    snow.getContext('2d').setTransform(k, 0, 0, k, 0, 0);
    const count = Math.round((innerWidth / 10) * Math.max(0, Math.min(250, num(t.snow, 100))) / 100);
    flakes = Array.from({ length: count }, () => {
      const big = Math.random() < 0.14, r = big ? 5 + Math.random() * 7 : 1 + Math.random() * 2.2;
      return { x: Math.random() * innerWidth, y: Math.random() * innerHeight, r, big, v: (big ? 34 : 22) + r * 5 + Math.random() * 18, sway: 8 + Math.random() * 26, o: Math.random() * 6.3, a: 0.45 + Math.random() * 0.5 };
    });
  }
  let last = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (now - lastBg > 90) { lastBg = now; paintBg(now); }
    const x = snow.getContext('2d');
    x.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.y += f.v * dt;
      if (f.y > innerHeight + f.r) { f.y = -f.r; f.x = Math.random() * innerWidth; }
      const px = f.x + Math.sin(now / 1400 + f.o) * f.sway;
      x.globalAlpha = f.a;
      if (f.big) { x.save(); x.translate(px, f.y); x.rotate(now / 2600 + f.o); x.drawImage(flake, -f.r, -f.r, f.r * 2, f.r * 2); x.restore(); }
      else x.drawImage(white, px - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
    }
    x.globalAlpha = 1;
  }

  /* ---------------- page frame, fairy lights and the profile wreath ---------------- */
  const BULBS = ['#ff4a4a', '#ffd34a', '#5dff7a', '#4ac8ff', '#ff6ad5'];
  const at = (x, y, i, cls = 'xbulb') => `<b class="${cls}" style="left:${x};top:${y};--c:${BULBS[i % BULBS.length]};animation-delay:-${(i * 0.37) % 2.4}s"></b>`;
  function pageFrame(on) {
    let box = document.getElementById('xframe');
    if (!on) { if (box) box.remove(); return; }
    if (box) return;
    box = document.createElement('div'); box.id = 'xframe'; box.setAttribute('aria-hidden', 'true');
    const string = (n, place) => Array.from({ length: n }, (_, i) => at(...place(((i + 0.5) / n) * 100), i)).join('');
    // a bauble on a gold string: horizontal place, string length, size, swing timing
    const hang = (img, x, len, size, i, extra = '', over = '') => `<span class="xhang ${extra}" style="left:${x};--len:${len};--size:${size};animation-delay:-${(i * 0.73) % 3}s;animation-duration:${2.8 + (i % 3) * 0.35}s"><i></i><span class="xball"><img src="themes/${img}.webp" alt="">${over}</span></span>`;
    // four mirrored quarters: a bent corner with a run of garland each way, cross-fading where they meet
    const quarter = (c) => `<div class="xq ${c}"><i class="xbend"></i><i class="xrun x"></i><i class="xrun y"></i></div>`;
    const GLOW = ['#ff3fc0', '#52ff3d', '#ffbe1a', '#35d8ff'];
    box.innerHTML = `${['tl', 'tr', 'bl', 'br'].map(quarter).join('')}
      <div class="xyear">${[1, 2, 3, 4].map((n, i) => hang(`ball${n}`, `${i * 24}%`, ['30', '52', '24', '44'][i], '25%', i, '', `<img class="xnum" src="themes/num${n}.webp" alt="" style="--c:${GLOW[i]};animation-delay:-${i * 0.4}s">`)).join('')}</div>
      ${hang('red', 'calc(var(--w) * 1.6)', '46', 'calc(var(--w) * .8)', 1, 'solo')}${hang('red', 'calc(100% - var(--w) * 2.4)', '64', 'calc(var(--w) * .8)', 2, 'solo')}
      <div class="xgifts"><img src="themes/gifts.webp" alt="">${[1, 2, 3].map((n) => `<img class="xbob b${n}" src="themes/gift${n}.webp" alt="">`).join('')}</div>
      <div class="xpile"><img src="themes/red.webp" alt=""><img src="themes/bigred.webp" alt=""><img src="themes/gold.webp" alt=""></div>
      <i class="xsnow"></i>
      ${string(30, (p) => [`${p}%`, 'calc(var(--w) * .5)'])}${string(30, (p) => [`${p}%`, 'calc(100% - var(--w) * .5)'])}${string(14, (p) => ['calc(var(--w) * .45)', `${p}%`])}${string(14, (p) => ['calc(100% - var(--w) * .45)', `${p}%`])}`;
    document.body.append(box);
  }
  // berry clusters cut out of the wreath picture (x, y, width, height on the 949 x 900 original)
  const BERRIES = [[236, 122, 130, 102], [610, 135, 80, 87], [108, 343, 70, 69], [745, 448, 87, 80], [202, 620, 70, 76], [676, 600, 72, 48], [440, 652, 80, 64]];
  function wreath() {
    const pfp = document.querySelector('#nav .brand .pfp'), t = find(current), on = !!t && t.wreath !== false;
    document.body.classList.toggle('th-wreath', on);
    if (!pfp) return;
    const old = pfp.querySelector('.xw');
    if (old) old.remove();
    pfp.style.margin = '';
    if (on) {
      const face = pfp.querySelector('.face'), d = face.offsetWidth || pfp.offsetWidth, w = (d * 949) / 420, h = (w * 900) / 949;
      const cx = face.offsetLeft + face.offsetWidth / 2, cy = face.offsetTop + face.offsetHeight / 2;
      const left = cx - (475 / 949) * w, top = cy - (410 / 900) * h;
      const el = document.createElement('span');
      el.className = 'xw'; el.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
      el.innerHTML = `<img src="themes/wreath.webp" alt=""><i class="xshine"></i>${BERRIES.map(([x, y, bw, bh], i) =>
        `<img class="xberry" src="themes/berry${i}.webp" alt="" style="left:${(x / 949) * 100}%;top:${(y / 900) * 100}%;width:${(bw / 949) * 100}%;height:${(bh / 900) * 100}%;animation-delay:-${i * 0.45}s">`).join('')}${
        [[30, 17], [72, 15], [13, 36], [86, 34], [12, 62], [87, 60], [27, 80], [74, 81], [50, 72], [50, 8]].map(([x, y], i) => at(`${x}%`, `${y}%`, i)).join('')}`;
      pfp.append(el);
      pfp.style.margin = `${Math.max(0, -top)}px ${Math.max(0, left + w - pfp.offsetWidth)}px ${Math.max(0, top + h - pfp.offsetHeight)}px ${Math.max(0, -left)}px`;
    }
    root.style.setProperty('--top', document.getElementById('nav').offsetHeight + 'px');
  }
  /* the site name in festive lettering, a wave running left to right, in place of the colourful plate */
  const fonts = new Map();
  function title() {
    const brand = document.querySelector('#nav .brand'), t = find(current), on = !!t && t.titleOn !== false;
    document.body.classList.toggle('th-title', on);
    if (!brand) return;
    const old = brand.querySelector('.xtitle');
    if (old) old.remove();
    if (on) {
      const text = String(t.title || (S.plate || {}).text || S.name || 'Marshall2x').slice(0, 40);
      const seg = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(text)].map((x) => x.segment) : [...text];
      const el = document.createElement('span');
      el.className = 'xtitle'; el.setAttribute('aria-label', text);
      el.innerHTML = seg.map((c, i) => `<span aria-hidden="true" style="animation-delay:${(i * 0.09).toFixed(2)}s">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
      if (t.titleFont && window.FontFace) { // a font file uploaded in the editor
        if (!fonts.has(t.titleFont)) {
          const name = 'ThemeTitle' + fonts.size;
          fonts.set(t.titleFont, name);
          new FontFace(name, `url("${String(t.titleFont).replace(/"/g, '%22')}")`).load().then((f) => document.fonts.add(f)).catch(() => {});
        }
        el.style.fontFamily = `"${fonts.get(t.titleFont)}", "Segoe Script", cursive`;
      }
      brand.append(el);
    }
    root.style.setProperty('--top', document.getElementById('nav').offsetHeight + 'px');
  }
  // the top bar is rebuilt on every page change, so these are put back each time
  new MutationObserver(() => { wreath(); title(); }).observe(document.getElementById('nav'), { childList: true });

  /* ---------------- switching ---------------- */
  const root = document.documentElement;
  let accentBefore = null;
  function apply() {
    const t = find(current);
    cancelAnimationFrame(frame); frame = 0;
    if (accentBefore === null) accentBefore = root.style.getPropertyValue('--accent');
    document.body.classList.toggle('th', !!t);
    pageFrame(!!t && t.pageFrame !== false);
    document.body.classList.toggle('th-frame', !!t && t.pageFrame !== false);
    wreath();
    title();
    if (!t) {
      for (const el of [bg, snow]) if (el) el.remove();
      bg = snow = null;
      if (accentBefore) root.style.setProperty('--accent', accentBefore); else root.style.removeProperty('--accent');
      return;
    }
    const color = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
    root.style.setProperty('--accent', color(t.accent, '#ffd36a'));
    document.body.style.setProperty('--th-gold', color(t.accent, '#ffd36a'));
    document.body.style.setProperty('--th-panel', color(t.panel, '#7a0f1c'));
    if (!bg) {
      bg = document.createElement('canvas'); bg.id = 'themebg';
      snow = document.createElement('canvas'); snow.id = 'themesnow';
      for (const el of [bg, snow]) el.setAttribute('aria-hidden', 'true');
      document.body.prepend(bg); document.body.append(snow);
    }
    bg.style.filter = `blur(${Math.max(0, Math.min(14, num(t.blur, 3)))}px)`;
    picture = null;
    if (t.bgImage) { picture = new Image(); picture.onload = () => { paintBase(); paintBg(performance.now()); }; picture.src = t.bgImage; }
    paintBase(); makeFlakes(); paintBg(performance.now());
    if (!still) { last = 0; frame = requestAnimationFrame(tick); }
  }
  let timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (find(current)) { paintBase(); makeFlakes(); paintBg(performance.now()); } }, 200); });

  /* ---------------- the button under the search box ---------------- */
  window.themeMenu = () => {
    if (!list.length) return '';
    const items = [['', 'Solo Leveling (ปกติ)'], ...list.map((t) => [t.id, t.name || t.id])];
    return `<div class="drop themedrop"><button type="button" id="themebtn">❄ ธีมเว็บไซต์ ▾</button><div class="menu" id="themes">${items.map(([id, name]) => `<a href="#" data-theme="${esc(id)}" class="${current === id ? 'on' : ''}">${esc(name)}</a>`).join('')}</div></div>`;
  };
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('themes');
    if (!menu) return;
    if (e.target.id === 'themebtn') { menu.classList.toggle('open'); return; }
    const pick = e.target.closest('[data-theme]');
    if (pick) {
      e.preventDefault();
      current = pick.dataset.theme;
      try { localStorage.setItem('theme', JSON.stringify({ id: current, def })); } catch { /* no storage */ }
      for (const a of menu.querySelectorAll('[data-theme]')) a.classList.toggle('on', a.dataset.theme === current);
      apply();
      document.dispatchEvent(new Event('themechange'));
      // the guide list marks whoever the new theme brings
      const g = document.querySelector('.guidedrop');
      if (g && window.guideMenu) g.outerHTML = window.guideMenu();
    }
    menu.classList.remove('open');
  });

  apply();
})();
