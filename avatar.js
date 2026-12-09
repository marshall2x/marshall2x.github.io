'use strict';
/* The profile picture with an optional frame around it. Used by the website and by the editor's preview.
   S.logo picture · S.logoView {zoom,x,y} placement inside it · S.frame frame image with a see-through centre
   S.frameHole {x,y,d,r} where that centre is (parts of the frame's width/height) · S.frameFx false = frame stands still */
window.avatarHtml = (S, size, url) => {
  const attr = (u) => String(url(u)).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const n = (v, a, b, d) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.min(b, Math.max(a, +v)) : d);
  const v = S.logoView || {};
  const place = `left:${50 + n(v.x, -200, 200, 0)}%;top:${50 + n(v.y, -200, 200, 0)}%;transform:translate(-50%,-50%) scale(${n(v.zoom, 20, 500, 100) / 100})`;
  const picture = S.logo
    ? `<img src="${attr(S.logo)}" alt="" draggable="false" style="${place}" onload="this.classList.toggle('wide', this.naturalWidth > this.naturalHeight)">`
    : '<i></i>';
  if (!S.frame) return `<span class="pfp" style="width:${size}px;height:${size}px"><span class="face square">${picture}</span></span>`;
  const h = S.frameHole || {};
  const width = size / n(h.d, 0.2, 1, 0.6), height = width / n(h.r, 0.3, 3, 1);
  const face = size * 1.04; // a little wider than the opening, so the edge hides under the frame
  const left = n(h.x, 0, 1, 0.5) * width - face / 2, top = n(h.y, 0, 1, 0.5) * height - face / 2;
  const frame = attr(S.frame);
  const sparks = [[22, 26], [79, 27], [50, 15], [51, 74]].map(([x, y], i) => `<b class="spark" style="left:${x}%;top:${y}%;animation-delay:${i * 0.7}s"></b>`).join('');
  return `<span class="pfp framed${S.frameFx === false ? '' : ' fx'}" style="width:${width.toFixed(1)}px;height:${height.toFixed(1)}px">
    <span class="face" style="left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${face.toFixed(1)}px;height:${face.toFixed(1)}px">${picture}</span>
    <span class="ring"><img src="${frame}" alt="" draggable="false">${S.frameFx === false ? '' : `<span class="shine" style="-webkit-mask-image:url(&quot;${frame}&quot;);mask-image:url(&quot;${frame}&quot;)"></span>${sparks}`}</span></span>`;
};

// find the see-through opening in the middle of a frame picture (returns null if there is none)
window.findHole = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 400 / img.naturalWidth), w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const a = ctx.getImageData(0, 0, w, h).data, seen = new Uint8Array(w * h), start = (h >> 1) * w + (w >> 1);
    if (a[start * 4 + 3] > 60) return resolve(null);
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    const todo = [start]; seen[start] = 1;
    while (todo.length) {
      const p = todo.pop(), x = p % w, y = (p - x) / w;
      if (!x || !y || x === w - 1 || y === h - 1) return resolve(null); // not closed
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [p - 1, p + 1, p - w, p + w]) if (!seen[q] && a[q * 4 + 3] <= 60) { seen[q] = 1; todo.push(q); }
    }
    const r = (v) => Math.round(v * 10000) / 10000;
    resolve({ x: r((x0 + x1 + 1) / 2 / w), y: r((y0 + y1 + 1) / 2 / h), d: r(Math.max(x1 - x0 + 1, y1 - y0 + 1) / w), r: r(w / h) });
  };
  img.onerror = () => resolve(null);
  img.src = src;
});

/* The name plate beside the picture: a "system window" frame lit like an RGB sign.
   S.plate {on,text,size,gap,wide,tall,speed,rainbow,color,font} */
(() => {
  // block letters, 10 units high: [width, outline (and holes)]
  const B_HOLES = 'M2.8 2.2H4.4V4H2.8Z M2.8 6H4.4V7.8H2.8Z';
  const G = {
    A: [7, 'M0 10V2L2 0H5L7 2V10H4.5V7.5H2.5V10Z M2.5 3H4.5V5H2.5Z'], B: [7, 'M0 0H5.5L7 1.5V4L6 5L7 6V8.5L5.5 10H0Z ' + B_HOLES],
    C: [7, 'M2 0H7V3H3V7H7V10H2L0 8V2Z'], D: [7, 'M0 0H5L7 2V8L5 10H0Z M3 3H4V7H3Z'], E: [7, 'M0 0H7V2.5H3V4H6V6H3V7.5H7V10H0Z'],
    F: [7, 'M0 0H7V2.8H3V4.2H6V6.8H3V10H0Z'], G: [7, 'M2 0H7V3H3V7H4.2V6H3.6V4H7V10H2L0 8V2Z'], H: [7, 'M0 0H2.8V3.5H4.2V0H7V10H4.2V6.5H2.8V10H0Z'],
    I: [3, 'M0 0H3V10H0Z'], J: [7, 'M3 0H7V8L5 10H0V6.5H2.5V7.2H4V3H3Z'], K: [7.5, 'M0 0H3V3.5L4.5 0H7.5L5.5 5L7.5 10H4.5L3 6.5V10H0Z'],
    L: [6.5, 'M0 0H3V7H6.5V10H0Z'], M: [10, 'M0 10V2L2 0H8L10 2V10H7.4V3H6.2V10H3.8V3H2.6V10Z'], N: [7, 'M0 10V0H5L7 2V10H4.2V3H2.8V10Z'],
    O: [7, 'M2 0H5L7 2V8L5 10H2L0 8V2Z M3 3H4V7H3Z'], P: [7, 'M0 0H5.5L7 1.5V5.5L5.5 7H3V10H0Z M3 2.5H4.2V4.5H3Z'],
    Q: [8, 'M2 0H5L7 2V8L6.8 8.3L8 10H2L0 8V2Z M3 3H4V7H3Z'], R: [7.3, 'M0 0H5.5L7 1.5V4.5L5.8 5.7L7.3 10H4.3L3 6.8V10H0Z M3 2.5H4.2V4.3H3Z'],
    S: [7, 'M1.5 0H7V3H3V3.8H5.5L7 5.3V8.5L5.5 10H0V7H4V6.2H1.5L0 4.7V1.5Z'], T: [7, 'M0 0H7V3H5V10H2V3H0Z'],
    U: [7, 'M0 0H2.8V7H4.2V0H7V8L5 10H2L0 8Z'], V: [7.6, 'M0 0H3L3.8 6L4.6 0H7.6L5.6 10H2Z'], W: [10, 'M0 0H2.6V7H3.8V2H6.2V7H7.4V0H10V8L8 10H2L0 8Z'],
    X: [7.6, 'M0 0H3L3.8 2.8L4.6 0H7.6L5.8 5L7.6 10H4.6L3.8 7.2L3 10H0L1.8 5Z'], Y: [7.6, 'M0 0H3L3.8 3.5L4.6 0H7.6L5.3 6.5V10H2.3V6.5Z'],
    Z: [7, 'M0 0H7V3L3.8 7H7V10H0V7L3.2 3H0Z'],
    1: [4.5, 'M0 0H4.5V10H1.5V3H0Z'], 2: [7, 'M0 0H5.5L7 1.5V5L4.5 7H7V10H0V6.5L4 3.8V3H0Z'],
    3: [7, 'M0 0H5.5L7 1.5V4L6 5L7 6V8.5L5.5 10H0V7H4V6.2H1.5V3.8H4V3H0Z'], 4: [7, 'M0 0H3V4H4.2V0H7V10H4.2V7H0Z'],
    5: [7, 'M0 0H7V3H3V3.8H5.5L7 5.3V8.5L5.5 10H0V7H4V6.2H0Z'], 6: [7, 'M1.5 0H7V3H3V4H5.5L7 5.5V8.5L5.5 10H1.5L0 8.5V1.5Z M3 6H4V7.8H3Z'],
    7: [7, 'M0 0H7V3L4.5 10H1.5L4 3H0Z'], 8: [7, 'M1.5 0H5.5L7 1.5V4L6 5L7 6V8.5L5.5 10H1.5L0 8.5V6L1 5L0 4V1.5Z ' + B_HOLES],
    9: [7, 'M1.5 0H5.5L7 1.5V8.5L5.5 10H0V7H4V6H1.5L0 4.5V1.5Z M3 2.2H4V4H3Z'], 0: [7, 'M2 0H5L7 2V8L5 10H2L0 8V2Z M3 3H4V7H3Z'],
    ' ': [3.5, ''], _: [6, 'M0 7.5H6V10H0Z'], '-': [5, 'M0 4H5V6.5H0Z'], '.': [3, 'M0 7H3V10H0Z'], '!': [3, 'M0 0H3V6H0Z M0 7.5H3V10H0Z'],
  };
  // move and scale a path made of M, L, H, V, Z (everything stays in one coordinate space, so one light sweeps across all)
  const put = (d, u, dx, dy) => d.replace(/([MLHV])([^MLHVZ]*)/g, (_, c, rest) => {
    const p = rest.trim().split(/[ ,]+/).map(Number);
    if (c === 'H') return `H${(p[0] * u + dx).toFixed(1)}`;
    if (c === 'V') return `V${(p[0] * u + dy).toFixed(1)}`;
    return `${c}${(p[0] * u + dx).toFixed(1)} ${(p[1] * u + dy).toFixed(1)}`;
  });
  const fonts = new Map(); // uploaded font url -> family name once loaded
  let seq = 0;

  window.plateHtml = (S, url, redraw) => {
    const P = S.plate || {};
    const n = (v, a, b, d) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.min(b, Math.max(a, +v)) : d);
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const text = String(P.text || S.name || 'marshall2x translate').slice(0, 40);
    if (P.on === false) return `<span class="plainname">${esc(text)}</span>`;

    let family = '';
    if (P.font) {
      family = fonts.get(P.font) || '';
      if (!fonts.has(P.font) && window.FontFace) {
        fonts.set(P.font, '');
        const name = 'PlateFont' + fonts.size;
        new FontFace(name, `url("${String(url(P.font)).replace(/"/g, '%22')}")`).load().then((f) => { document.fonts.add(f); fonts.set(P.font, name); if (redraw) redraw(); }).catch(() => {});
      }
    }
    const upper = text.toUpperCase(), u = 2.2, gapU = 1.3;
    const blocks = !family && [...upper].every((c) => G[c]);
    let textWidth;
    if (blocks) textWidth = ([...upper].reduce((w, c) => w + G[c][0] + gapU, 0) - gapU) * u;
    else {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `28px ${family || '"TH Sarabun", sans-serif'}`;
      textWidth = ctx.measureText(text).width;
    }
    const padX = 26 + n(P.wide, 0, 150, 0), padY = 17 + n(P.tall, 0, 60, 0);
    const W = Math.round(textWidth + padX * 2), H = Math.round(22 + padY * 2), id = 'rgb' + (++seq);
    const paint = `url(#${id})`;

    const rainbow = P.rainbow !== false, color = /^#[0-9a-f]{6}$/i.test(P.color || '') ? P.color : '#43c9ff';
    const stops = rainbow
      ? ['#ff2d55', '#ff9f0a', '#ffe60a', '#30ff6a', '#0ad8ff', '#4a6bff', '#c04bff', '#ff2d55']
      : [color, color, '#e8fbff', color, color];
    const period = Math.max(240, Math.round(W * 1.4));
    const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${period}" y2="0" spreadMethod="repeat">
      ${stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('')}
      <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="${period} 0" dur="${n(P.speed, 1, 20, 4)}s" repeatCount="indefinite"/></linearGradient>`;

    const cut = (i, c) => `M${i + c} ${i}H${W - i - c}L${W - i} ${i + c}V${H - i - c}L${W - i - c} ${H - i}H${i + c}L${i} ${H - i - c}V${i + c}Z`;
    const a = W * 0.3, b = W * 0.68;
    const outline = `M11 1H${a}l4 3.5H${b}l4 -3.5H${W - 11}L${W - 1} 11V${H * 0.55}l-3 3V${H - 11}L${W - 11} ${H - 1}H${b - 6}l-4 -3.5H${a + 6}l-4 3.5H11L1 ${H - 11}V${H * 0.45}l3 -3V11Z`;
    const hatch = (x, y, count) => Array.from({ length: count }, (_, i) => `M${x + i * 7} ${y}h4l-3 4h-4Z`).join('');
    const frame = `<path d="${cut(7, 8)}" fill="rgba(4,12,30,.82)"/>
      <path d="${outline}" fill="none" stroke="${paint}" stroke-width="1.2"/>
      <path d="${cut(5, 9)} ${cut(8.5, 7)}" fill="${paint}" fill-rule="evenodd"/>
      <path d="${hatch(W * 0.56, 6.5, 4)}${hatch(W * 0.18, H - 10.5, 4)}" fill="${paint}"/>
      <path d="M5 ${H * 0.3}v${H * 0.4}h3.5l3 -4v${-(H * 0.4 - 8)}l-3 -4Z M${W - 5} ${H * 0.34}v${H * 0.32}h-3.5v${-H * 0.32}Z M12 11.5H${W * 0.34} M${W * 0.66} ${H - 11.5}H${W - 12}" fill="${paint}" stroke="${paint}" stroke-width="1"/>
      ${[0, 1, 2].map((i) => `<circle cx="${W - 22 - i * 6}" cy="12.5" r="1.4" fill="${paint}"/>`).join('')}`;

    let letters;
    const tx = (W - textWidth) / 2, ty = (H - 22) / 2;
    if (blocks) {
      let x = tx, d = '';
      for (const c of upper) { d += put(G[c][1], u, x, ty); x += (G[c][0] + gapU) * u; }
      letters = `<path d="${d}" transform="translate(-1.8 1.8)" fill="${paint}" fill-rule="evenodd" opacity=".9"/>
        <path d="${d}" fill="#07101f" fill-rule="evenodd"/>
        <path d="${d}" fill="${paint}" fill-opacity=".42" stroke="${paint}" stroke-width="1.5" stroke-linejoin="miter" fill-rule="evenodd"/>`;
    } else {
      letters = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" dominant-baseline="central" font-size="28" style="font-family:${family || "'TH Sarabun', sans-serif"}" fill="${paint}" stroke="${paint}" stroke-width=".5">${esc(text)}</text>`;
    }
    return `<span class="plate"><svg width="${Math.round(W * n(P.size, 50, 250, 100) / 100)}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(text)}"><defs>${gradient}</defs>${frame}${letters}</svg></span>`;
  };
})();

/* Glowing edge around the covers. S.glow {on,color,pad,strength,run,gap}; a game's own g.glow (true/false) wins over S.glow.on */
window.glowOf = (S, g) => (g && typeof g.glow === 'boolean' ? g.glow : (S.glow || {}).on !== false);
window.glowVars = (S, games, el) => {
  const G = S.glow || {};
  const n = (v, a, b, d) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.min(b, Math.max(a, +v)) : d);
  const any = games.some((g) => window.glowOf(S, g));
  el.style.setProperty('--glow-color', /^#[0-9a-f]{6}$/i.test(G.color || '') ? G.color : '#4fc3ff');
  el.style.setProperty('--glow-strength', n(G.strength, 0, 250, 100) / 100);
  el.style.setProperty('--gpad', any ? `${n(G.pad, 4, 20, 6)}px` : '0px');
  el.style.setProperty('--card-gap', `${n(G.gap, 4, 60, 18)}px`);
};
window.glowClass = (S, g) => (window.glowOf(S, g) ? `gframe on${(S.glow || {}).run === false ? '' : ' run'}` : 'gframe');

/* "System notification" box shown before a download (also used for the editor's preview).
   Words written in [square brackets] glow. OK is a real link, so the download page opens without being blocked. */
window.NOTICE_DEFAULT = {
  title: 'NOTIFICATION',
  text: 'ไฟล์แปลนี้จัดทำโดย [Marshall2x]\nขอความร่วมมือ [ห้ามขโมยผลงาน] ห้ามนำไปจำหน่าย หรืออัปโหลดต่อโดยไม่ได้รับอนุญาต\nคุณยอมรับเงื่อนไขนี้หรือไม่?',
  ok: 'ตกลง',
  cancel: 'ปฏิเสธ',
};
window.closeNotice = () => { for (const n of document.querySelectorAll('.notice')) n.remove(); };
window.showNotice = ({ title, text, ok, cancel, url }) => {
  window.closeNotice();
  const make = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; return e; };
  const back = make('div', 'notice'), win = make('div', 'nwin'), head = make('div', 'nhead'), body = make('div', 'ntext'), acts = make('div', 'nacts');
  win.setAttribute('role', 'alertdialog');
  head.append(make('span', 'nmark', '!'), make('span', 'ntitle', title || window.NOTICE_DEFAULT.title));
  String(text || '').split(/(\[[^\]\n]*\])/).forEach((part) => {
    if (/^\[.*\]$/.test(part)) body.append(make('b', '', part)); else if (part) body.append(part);
  });
  const yes = make(url ? 'a' : 'button', 'nbtn yes', ok || window.NOTICE_DEFAULT.ok), no = make('button', 'nbtn', cancel || window.NOTICE_DEFAULT.cancel);
  if (url) { yes.href = url; yes.target = '_blank'; yes.rel = 'noopener'; }
  yes.addEventListener('click', () => setTimeout(window.closeNotice, 0));
  no.addEventListener('click', window.closeNotice);
  acts.append(yes, no);
  win.append(head, body, acts);
  back.append(win);
  back.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === back) window.closeNotice(); });
  document.body.append(back);
  no.focus();
};

/* Rules to accept before a download (also used for the editor's preview): a red window where every rule must be
   ticked, then a green window where the visitor types LINK START. Without a url nothing is downloaded (preview). */
window.rulesOf = (g) => String((g && g.rules) || '').split('\n').map((x) => x.trim()).filter(Boolean);
window.showRules = ({ rules, url }) => {
  const make = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; return e; };
  const glowing = (box, words) => {
    String(words).split(/(\[[^\]\n]*\])/).forEach((part) => { if (/^\[.*\]$/.test(part)) box.append(make('b', '', part)); else if (part) box.append(part); });
    return box;
  };
  const open = (colour, mark, title) => {
    window.closeNotice();
    const back = make('div', `notice gate ${colour}`), win = make('div', 'nwin'), head = make('div', 'nhead');
    win.setAttribute('role', 'alertdialog');
    head.append(make('span', 'nmark', mark), make('span', 'ntitle', title));
    win.append(head); back.append(win);
    back.addEventListener('click', (e) => e.stopPropagation());
    document.body.append(back);
    return { back, win };
  };
  const button = (cls, words, run) => { const b = make('button', cls, words); b.type = 'button'; b.addEventListener('click', run); return b; };

  const confirmStep = () => {
    const { back, win } = open('green', '✓', 'CONFIRM');
    const input = make('input', 'gword');
    Object.assign(input, { type: 'text', placeholder: 'LINK START', autocomplete: 'off', spellcheck: false, maxLength: 20 });
    input.setAttribute('autocapitalize', 'characters');
    const ready = () => input.value.trim().replace(/\s+/g, ' ').toUpperCase() === 'LINK START';
    const start = () => {
      if (!ready()) return;
      if (url) { // same tab, no new window: a file link (GitHub Releases) saves straight to the device
        const a = make('a'); a.href = url; a.rel = 'noopener'; a.setAttribute('download', '');
        document.body.append(a); a.click(); a.remove();
      }
      win.querySelector('.gbody').replaceChildren(make('p', 'gdone', url ? '✔ เริ่มดาวน์โหลดแล้ว' : '✔ (ตัวอย่าง ไม่ได้ดาวน์โหลดจริง)'));
      setTimeout(() => back.remove(), 2200);
    };
    const go = button('nbtn yes', 'คอนเฟิร์ม', start);
    go.disabled = true;
    input.addEventListener('input', () => { go.disabled = !ready(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
    const close = button('gx', '✕', () => back.remove());
    close.title = 'ปิด';
    const body = make('div', 'gbody'), acts = make('div', 'nacts');
    acts.append(go);
    body.append(make('p', 'gask', 'คุณต้องการเริ่มดาวน์โหลดเลยไหม?'), glowing(make('p'), 'พิมพ์คำว่า [LINK START] แล้วกดคอนเฟิร์ม'), input, acts);
    win.append(close, body);
    input.focus({ preventScroll: true });
  };

  const { back, win } = open('red', '!', 'WARNING');
  const list = make('div', 'grules'), count = make('p', 'gcount'), acts = make('div', 'nacts');
  const yes = button('nbtn yes', 'ตกลง', () => confirmStep());
  const boxes = rules.map((rule, i) => {
    const row = make('label'), box = make('input');
    box.type = 'checkbox';
    row.append(box, glowing(make('span'), `${i + 1}. ${rule}`));
    list.append(row);
    return box;
  });
  const check = () => {
    const done = boxes.filter((b) => b.checked).length;
    count.textContent = `ติ๊กแล้ว ${done}/${boxes.length} ข้อ`;
    yes.disabled = done < boxes.length;
  };
  list.addEventListener('change', check);
  check();
  acts.append(yes, button('nbtn', 'ปฏิเสธ', () => back.remove()));
  const tape = () => { const t = make('div', 'gtape'); t.setAttribute('aria-hidden', 'true'); t.append(make('span', '', '⚠ ERROR // WARNING // SYSTEM ALERT // '.repeat(6))); return t; };
  win.querySelector('.ntitle').dataset.text = 'WARNING';
  win.append(tape(), make('p', 'gask', 'กฎก่อนดาวน์โหลด กรุณาติ๊กยอมรับให้ครบทุกข้อ'), list, count, acts, tape());
};
window.addEventListener('hashchange', () => { for (const n of document.querySelectorAll('.notice.gate')) n.remove(); });
