'use strict';
/* คลังแปลไทยเกม PC: static site, no server needed. All content comes from data/data.js (edit it with the editor). */
(() => {
  const D = window.SITE_DATA || { site: {}, categories: [], games: [] };
  const S = D.site || {}, games = (D.games || []).filter((g) => !g.hidden);
  const $ = (q, r = document) => r.querySelector(q);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (u && !/^\s*(javascript|data|vbscript):/i.test(u) ? esc(u) : '');
  const num = (n) => Number(n || 0).toLocaleString('th-TH');
  const hue = (s) => ([...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) * 47) % 360;
  const grad = (g) => `linear-gradient(160deg, hsl(${hue(g.id)} 52% 38%), hsl(${(hue(g.id) + 45) % 360} 58% 13%))`;
  const isVideo = (u) => /\.(mp4|webm|m4v|mov)(\?|$)/i.test(u || '');
  // the field accepts the number or the whole store link
  const appId = (g) => (/app\/(\d+)/.exec(g.steamAppId || '') || /^\s*(\d+)\s*$/.exec(g.steamAppId || '') || [])[1] || '';
  const steamArt = (g, file) => (appId(g) ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId(g)}/${file}` : '');
  const coverOf = (g) => g.cover || steamArt(g, 'library_600x900.jpg');
  const coverStyle = (g) => { const v = g.coverView; return v ? `transform:translateY(${clamp(v.y, -50, 50, 0)}%) scale(${clamp(v.zoom, 100, 200, 100) / 100})` : ''; };
  const bannerOf = (g) => (g.banner && !isVideo(g.banner) ? g.banner : steamArt(g, 'library_hero.jpg'));
  // the moving picture of a banner: an mp4/webm banner first, else the intro video; covers use the intro video first
  const bannerVideo = (g) => [g.banner, g.video].find(isVideo) || '';
  const coverVideo = (g) => [g.video, g.banner].find(isVideo) || '';
  // set in the editor: size of the title logo, and size / position of the banner picture or video
  const clamp = (v, a, b, d) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.min(b, Math.max(a, +v)) : d);
  const logoStyle = (g) => `--ls:${clamp(g.logoSize, 20, 300, 100) / 100}`;
  const viewStyle = (g) => { const v = g.view || {}; return `transform:translate(${clamp(v.x, -100, 100, 0)}%, ${clamp(v.y, -100, 100, 0)}%) scale(${clamp(v.zoom, 20, 300, 100) / 100})`; };
  // the part of a clip that plays (seconds), chosen in the editor
  const clipAttr = (g, url) => { const c = (url === g.banner ? g.bannerClip : g.videoClip) || {}; return `data-start="${Math.max(0, +c.start || 0)}" data-end="${Math.max(0, +c.end || 0)}"`; };
  const byDate = (a, b) => String(b.updated || '').localeCompare(String(a.updated || ''));
  const bright = (hex) => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); return !!m && (0.2126 * parseInt(m[1], 16) + 0.7152 * parseInt(m[2], 16) + 0.0722 * parseInt(m[3], 16)) > 60; };
  if (bright(S.accent)) document.documentElement.style.setProperty('--accent', S.accent); // too dark to see on black: keep the default gold
  glowVars(S, games, document.documentElement);
  if (S.background) $('#bg').style.backgroundImage = `url("${S.background.replace(/"/g, '%22')}")`;
  document.title = S.name || document.title;
  if (S.logo) { const icon = document.createElement('link'); icon.rel = 'icon'; icon.href = S.logo; document.head.appendChild(icon); } // the same icon on the browser tab

  /* ---------------- download counts: GitHub Releases reports them for free ---------------- */
  const counts = new Map(); // decoded asset url -> downloads
  const REL = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/releases\/download\//i;
  const dec = (u) => { try { return decodeURIComponent(u).toLowerCase(); } catch { return String(u).toLowerCase(); } };
  async function loadCounts() {
    const repos = new Set();
    for (const g of games) for (const f of g.files || []) { const m = REL.exec(f.url || ''); if (m) repos.add(`${m[1]}/${m[2]}`); }
    await Promise.all([...repos].map(async (repo) => {
      const key = 'rel:' + repo;
      let list = null;
      try { const c = JSON.parse(sessionStorage.getItem(key) || 'null'); if (c && Date.now() - c.at < 600000) list = c.list; } catch { /* no storage */ }
      if (!list) {
        try {
          list = [];
          for (let page = 1; page <= 3; page++) {
            const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`);
            if (!r.ok) throw new Error(r.status);
            const j = await r.json();
            for (const rel of j) for (const a of rel.assets || []) list.push([a.browser_download_url, a.download_count]);
            if (j.length < 100) break;
          }
          try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list })); } catch { /* no storage */ }
        } catch { return; } // offline or rate-limited: numbers stay hidden
      }
      for (const [u, n] of list) counts.set(dec(u), n);
    }));
  }
  const fileCount = (f) => counts.get(dec(f.url));
  const gameCount = (g) => {
    const known = (g.files || []).map(fileCount).filter((n) => n !== undefined);
    const base = Number(g.baseDownloads || 0);
    return known.length || base ? known.reduce((a, b) => a + b, base) : null;
  };

  /* ---------------- routing: #/  #/all  #/tab/<id>  #/cat/<name>  #/game/<id>  #/search/<q> ---------------- */
  const route = () => { const p = location.hash.replace(/^#\/?/, '').split('/'); let arg = p.slice(1).join('/'); try { arg = decodeURIComponent(arg); } catch { /* keep */ } return { page: p[0] || 'home', arg }; };
  const link = (page, arg) => `#/${page}${arg ? '/' + encodeURIComponent(arg) : ''}`;
  let lastPage = '#/';

  let lastRoute = { page: 'home', arg: '' };
  // the visitor can switch the background music off (only that: clips, game songs and the guide's voice stay)
  let bgmOff = false;
  try { bgmOff = localStorage.getItem('bgmOff') === '1'; } catch { /* no storage */ }
  const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.2 20 2v13.6a3.2 2.7 0 1 1-1.8-2.4V7.3l-7.4 1.5v9.4A3.2 2.7 0 1 1 9 15.8z" fill="currentColor"/><path class="cut" d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const bgmTitle = () => (bgmOff ? 'เปิดเพลงพื้นหลัง' : 'ปิดเพลงพื้นหลัง');
  function nav(r) {
    lastRoute = r;
    const tabs = [['home', 'หน้าแรก', '#/'], ['all', 'เกมทั้งหมด', '#/all'], ...myTabs().map((t) => ['tab/' + t.id, t.name, link('tab', t.id)])];
    const here = r.page === 'tab' ? 'tab/' + r.arg : r.page;
    const plain = (u) => (/^\s*(javascript|data|vbscript):/i.test(u) ? '' : u);
    const gap = Math.round(clamp((S.plate || {}).gap, 0, 100, 12));
    $('#nav').innerHTML = `<a class="brand" href="#/" style="gap:${gap}px">${avatarHtml(S, Math.round(clamp(S.logoSize, 50, 220, 100) * 0.36), plain)}${plateHtml(S, plain, () => nav(lastRoute))}</a>
      <nav class="tabs">${tabs.map(([k, l, h]) => `<a href="${h}" class="${here === k ? 'on' : ''}">${esc(l)}</a>`).join('')}<button type="button" class="btn bgmbtn${bgmOff ? ' off' : ''}" id="bgmbtn" title="${bgmTitle()}" aria-label="${bgmTitle()}" aria-pressed="${bgmOff}">${NOTE}</button></nav>
      <div class="nav-r"><input class="search" id="q" type="search" placeholder="ค้นหาเกม…" value="${r.page === 'search' ? esc(r.arg) : ''}">${window.themeMenu ? window.themeMenu() : ''}${window.guideMenu ? window.guideMenu() : ''}</div>`;
    document.documentElement.style.setProperty('--top', $('#nav').offsetHeight + 'px'); // a big framed picture makes the bar taller
    const mb = $('#bgmbtn');
    mb.onclick = () => { // runs before the page-wide click handler, which then starts or stops the music
      bgmOff = !bgmOff;
      try { localStorage.setItem('bgmOff', bgmOff ? '1' : ''); } catch { /* no storage */ }
      mb.classList.toggle('off', bgmOff); mb.title = bgmTitle(); mb.setAttribute('aria-label', bgmTitle()); mb.setAttribute('aria-pressed', bgmOff);
    };
    const q = $('#q');
    q.oninput = () => { const v = q.value.trim(); history.replaceState(null, '', v ? link('search', v) : lastPage); render(true); };
  }

  const card = (g) => {
    const cover = coverOf(g), n = gameCount(g), p = g.progress == null ? null : Math.max(0, Math.min(100, +g.progress));
    return `<a class="card" href="${link('game', g.id)}" data-id="${esc(g.id)}"><div class="${glowClass(S, g)}"><div class="cv" style="background:${grad(g)}${g.coverRatio === '3:4' ? ';aspect-ratio:3/4' : ''}">
      <div class="ph">${esc(g.title)}</div>${cover ? `<img loading="lazy" style="${coverStyle(g)}" src="${safeUrl(cover)}" alt="${esc(g.title)}" onerror="this.remove()">` : ''}
      ${safeUrl(g.platform) ? `<img class="plat" style="--ps:${clamp(g.platformSize, 30, 300, 100) / 100}" src="${safeUrl(g.platform)}" alt="" onerror="this.remove()">` : ''}
      ${p !== null && p < 100 ? `<span class="pct">แปลแล้ว ${p}%</span><span class="bar" style="width:${p}%"></span>` : ''}
      ${g.showTranslator && g.translator ? `<span class="trn${p !== null && p < 100 ? ' under' : ''}${g.translatorRed ? ' red' : ''}${g.translatorRed && g.errFx === 'warn' ? ' warn' : ''}"><i data-text="ผู้แปล ${esc(g.translator)}">ผู้แปล ${esc(g.translator)}</i></span>` : ''}
      ${g.errBox ? `<span class="errbox${g.errFx === 'warn' ? ' warn' : ''}"><i data-text="${esc(g.errText || 'ERROR')}">${esc(g.errText || 'ERROR')}</i></span>` : ''}</div></div>
      <div class="cn"><span>${esc(g.title)}</span></div><div class="cm">${n !== null ? `⬇ ${num(n)} ครั้ง` : esc(g.status || '')}</div></a>`;
  };
  // on a computer the wheel over a row of covers moves it sideways (down = older games); at either end the page scrolls on as usual
  let aim = null, aimRow = null, aimT = 0;
  document.addEventListener('wheel', (e) => {
    const r = e.target.closest && e.target.closest('#main .row');
    if (!r || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = r.scrollWidth - r.clientWidth, going = e.timeStamp - aimT < 260 && aimRow === r;
    const from = going ? aim : r.scrollLeft, to = Math.max(0, Math.min(max, from + e.deltaY * (e.deltaMode ? 40 : 1) * 2));
    if (max <= 0 || Math.abs(to - from) < 1) return;
    e.preventDefault(); aim = to; aimRow = r; aimT = e.timeStamp;
    r.scrollTo({ left: to, behavior: 'smooth' });
  }, { passive: false });
  const row = (title, list) => (list.length ? `<section class="sec"><h3>${esc(title)}</h3><div class="row">${list.map(card).join('')}</div></section>` : '');
  // 3:4 covers go in their own block under the 2:3 ones; each block keeps the usual order
  const grids = (list) => [list.filter((g) => g.coverRatio !== '3:4'), list.filter((g) => g.coverRatio === '3:4')].filter((x) => x.length).map((x) => `<div class="grid">${x.map(card).join('')}</div>`).join('<div style="height:24px"></div>');
  const grid = (title, list) => (list.length ? `<section class="sec">${title ? `<h3>${esc(title)}</h3>` : ''}${grids(list)}</section>` : '<div class="empty">ยังไม่มีเกมในรายการนี้</div>');

  function heading(current) {
    const cats = (D.categories || []).map((c) => [c, games.filter((g) => (g.categories || []).includes(c)).length]).filter((c) => c[1]);
    return `<div class="heading"><h1>แปลภาษาไทย</h1><div class="drop"><button id="catbtn">${esc(current || 'หมวด')} ▾</button><div class="menu" id="cats">
      <a href="#/all" class="${current ? '' : 'on'}">ทุกหมวด <small>${games.length}</small></a>
      ${cats.map(([c, n]) => `<a href="${link('cat', c)}" class="${current === c ? 'on' : ''}">${esc(c)} <small>${n}</small></a>`).join('')}</div></div></div>`;
  }
  const media = (g, id, lazy) => { // lazy: plays only while it is on screen
    const art = bannerOf(g);
    return `${art ? `<img class="art" src="${safeUrl(art)}" style="${viewStyle(g)}" alt="" onerror="this.remove()">` : ''}
      ${bannerVideo(g) ? `<video id="${id}" src="${safeUrl(bannerVideo(g))}" style="${viewStyle(g)}" ${clipAttr(g, bannerVideo(g))} muted loop playsinline ${lazy ? 'class="bv" preload="metadata"' : 'autoplay'}></video>` : ''}`;
  };
  const stats = () => {
    const total = games.map(gameCount).filter((n) => n !== null);
    return `<div class="stats"><span><b>${num(games.length)}</b>เกม</span><span><b>${num(games.filter((g) => g.progress == null || +g.progress >= 100).length)}</b>แปลครบแล้ว</span>${total.length ? `<span><b>${num(total.reduce((a, b) => a + b, 0))}</b>ดาวน์โหลดรวม</span>` : ''}</div>`;
  };

  // tabs and video banners the owner set up in the editor
  const myTabs = () => (S.tabs || []).filter((t) => t.id && String(t.name || '').trim());
  const pick = (ids) => (ids || []).map((id) => games.find((g) => g.id === id)).filter(Boolean);
  const spotlight = (g, id, badge, cls = '', top = '') => `<div class="hero ${cls}"><div class="stage">${media(g, id, true)}</div><div class="shade"></div>${top}
      <div class="in"><div class="meta"><span class="badge">${badge}</span><span>${esc(g.status || '')}</span>${g.updated ? `<span>· อัปเดต ${esc(g.updated)}</span>` : ''}</div>
      ${g.logo ? `<img class="logo-art" style="${logoStyle(g)}" src="${safeUrl(g.logo)}" alt="${esc(g.title)}">` : `<h2>${esc(g.title)}</h2>`}<p>${esc(g.desc)}</p>
      <div class="acts"><a class="btn p" href="${link('game', g.id)}">⬇ ดาวน์โหลดแปลไทย</a><a class="btn" href="${link('game', g.id)}">ⓘ ข้อมูลเพิ่มเติม</a></div></div></div>`;

  // doomdays shows one still picture of Doom at the top instead of the game videos
  const doomLook = () => { const th = window.themeNow && window.themeNow(); return !!th && th.look === 'doom'; };
  const doomHero = (g) => `<div class="hero doomhero"><div class="stage"><img class="art" src="themes/doom/hero.webp" alt=""><i class="mist"></i><i class="mist m2"></i></div><div class="shade"></div>
      <div class="in"><img class="logo-art" src="themes/doom/logo.webp" alt="Avengers Doomsday"><p>${esc(g.desc)}</p></div></div>`;
  // the horror theme puts a silent trailer there instead, laid out the same way
  const horrorLook = () => { const th = window.themeNow && window.themeNow(); return !!th && th.look === 'horror'; };
  const horrorHero = (g) => `<div class="hero doomhero horrorhero"><div class="stage"><video class="art" src="themes/horror/hero.mp4" poster="themes/horror/hero.webp" autoplay muted loop playsinline></video></div><div class="shade"></div>
      <div class="in"><img class="logo-art" src="themes/horror/logo-ff.webp" alt="Fatal Frame II: Crimson Butterfly Remake"><p>${esc(g.desc)}</p></div></div>`;
  // trailers closing the page in place of the picks; each loads and runs only while in view
  const SHOWS = [['show', 'logo-mle', 'Fatal Frame: Mask of the Lunar Eclipse'], ['show2', 'logo-mbw', 'Fatal Frame: Maiden of Black Water'], ['show3', 'logo-shf', 'Silent Hill f']];
  const horrorShow = () => SHOWS.map(([v, logo, name]) => `<div class="hero show horrorshow"><div class="stage"><video class="art seeplay" src="themes/horror/${v}.mp4" poster="themes/horror/${v}.webp" preload="none" muted loop playsinline></video></div><div class="shade"></div>
      <div class="in"><img class="logo-art" src="themes/horror/${logo}.webp" alt="${name}"></div></div>`).join('');
  const inView = new IntersectionObserver((list) => { for (const e of list) { if (e.isIntersecting) { e.target.muted = true; e.target.play().catch(() => {}); } else e.target.pause(); } });
  new MutationObserver(() => { for (const v of document.querySelectorAll('#main video.seeplay:not([data-seen])')) { v.dataset.seen = '1'; inView.observe(v); } }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('themechange', () => { if (/^#?\/?$/.test(shown || '')) { setMain(homeHtml() + footer()); playVisible(); } });

  function homeHtml() {
    if (!games.length) return '<div class="page"><div class="empty">ยังไม่มีเกม — เปิดตัวแก้ไขเพื่อเพิ่มเกมแรก</div></div>';
    const f = games.find((g) => g.id === S.featured) || [...games].sort(byDate)[0];
    const doom = doomLook();
    let h = `${doom ? doomHero(f) : horrorLook() ? horrorHero(f) : spotlight(f, 'hv', 'แนะนำ')}<div class="after">${stats()}`;
    h += row('อัปเดตล่าสุด', [...games].sort(byDate).slice(0, 20));
    h += '<div class="sec-more" style="padding:0 16px"><a class="btn more-all" href="#/all">ดูเกมทั้งหมด ▸</a></div>';
    h += doom ? '<div class="doomshow"><img src="themes/doom/show.webp" alt="Scarlet Witch" loading="lazy"><i class="mist"></i></div>'
      : horrorLook() ? horrorShow()
      : pick(S.showcase).map((g, i) => spotlight(g, 'sv' + i, 'น่าเล่น', 'show')).join('');
    return h + '</div>';
  }
  const listPage = (title, list, current) => `<div class="page">${heading(current)}${stats()}${grid(title, list)}</div>`;

  function pageHtml(r) {
    if (r.page === 'all') return listPage('', [...games].sort((a, b) => a.title.localeCompare(b.title, 'th', { numeric: true })), '');
    const tab = r.page === 'tab' && myTabs().find((t) => t.id === r.arg);
    if (tab) return `<div class="page"><div class="heading"><h1>${esc(tab.name)}</h1></div>${grid('', pick(tab.games))}</div>`;
    if (r.page === 'cat') return listPage('', games.filter((g) => (g.categories || []).includes(r.arg)), r.arg);
    if (r.page === 'search') {
      const words = r.arg.toLowerCase().split(/\s+/).filter(Boolean);
      return listPage(`ผลค้นหา “${r.arg}”`, games.filter((g) => { const hay = [g.title, g.desc, ...(g.categories || [])].join(' ').toLowerCase(); return words.every((w) => hay.includes(w)); }), '');
    }
    return homeHtml();
  }

  /* ---------------- tall preview pictures to swipe through before downloading ---------------- */
  function slides(g) {
    const list = (g.previews || []).filter((u) => safeUrl(u));
    if (!list.length) return '';
    return `<h4>ตัวอย่างงานแปล</h4><div class="slides"><div class="track">${list.map((u, i) => `<figure class="slide"><img src="${safeUrl(u)}" alt="ภาพตัวอย่างที่ ${i + 1}" draggable="false"></figure>`).join('')}</div>
      ${list.length > 1 ? `<button class="round prev" data-slide="-1" aria-label="ภาพก่อนหน้า" hidden>‹</button><button class="round next" data-slide="1" aria-label="ภาพถัดไป">›</button>` : ''}<div class="count">1 / ${list.length}</div></div>`;
  }
  // each frame takes the shape of its picture (tall or wide), so every picture fills its frame
  document.addEventListener('load', (e) => {
    const img = e.target; if (img.tagName !== 'IMG' || !img.naturalWidth) return;
    const slide = img.closest('.slide'); if (!slide) return;
    slide.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    slide.classList.toggle('land', img.naturalWidth > img.naturalHeight * 1.1);
    updateSlides(slide.parentElement);
  }, true);
  const slideAt = (t) => { let i = 0; [...t.children].forEach((s, k) => { if (s.offsetLeft - t.children[0].offsetLeft <= t.scrollLeft + 10) i = k; }); return i; };
  const moveSlides = (d) => {
    const t = $('.slides .track'); if (!t) return;
    const atEnd = t.scrollLeft + t.clientWidth > t.scrollWidth - 10;
    const from = slideAt(t) + (atEnd && d < 0 && t.children[slideAt(t)].offsetLeft < t.scrollLeft - 10 ? 1 : 0);
    const to = t.children[Math.max(0, Math.min(t.children.length - 1, from + d))];
    t.scrollTo({ left: to.offsetLeft - t.children[0].offsetLeft, behavior: 'smooth' });
  };
  // the first picture sits at the left edge; the left arrow appears only after moving on, the right one goes away at the end
  function updateSlides(t = $('.slides .track')) {
    if (!t) return;
    const box = t.parentElement, prev = box.querySelector('.prev'), next = box.querySelector('.next'), count = box.querySelector('.count');
    const atStart = t.scrollLeft < 10, atEnd = t.scrollLeft + t.clientWidth > t.scrollWidth - 10, n = t.children.length;
    if (prev) prev.hidden = atStart;
    if (next) next.hidden = atEnd;
    if (count) count.textContent = `${atStart ? 1 : atEnd ? n : slideAt(t) + 1} / ${n}`;
  }
  document.addEventListener('scroll', (e) => { if (e.target.classList && e.target.classList.contains('track')) updateSlides(e.target); }, true);
  window.addEventListener('resize', () => updateSlides());

  /* ---------------- full-screen picture, with previous / next ---------------- */
  function zoom(list, i) {
    const z = document.createElement('div'); z.className = 'ov zoom';
    const show = (n) => { i = (n + list.length) % list.length; z.innerHTML = `<img src="${esc(list[i])}" alt="">${list.length > 1 ? '<button class="round prev" data-z="-1">‹</button><button class="round next" data-z="1">›</button>' : ''}<button class="round x">✕</button>`; };
    z.onclick = (e) => { e.stopPropagation(); const b = e.target.closest('[data-z]'); if (b) show(i + +b.dataset.z); else z.remove(); };
    z.step = (d) => show(i + d);
    show(i); $('#layer').appendChild(z);
  }

  function detail(g) {
    const n = gameCount(g), p = g.progress == null ? null : Math.max(0, Math.min(100, +g.progress));
    const facts = [['สถานะ', g.status], ['เวอร์ชันไฟล์แปล', g.version], ['รองรับเกมเวอร์ชัน', g.gameVersion], ['ผู้แปล', g.translator], ['อัปเดต', g.updated], ['ดาวน์โหลดแล้ว', n === null ? '' : num(n) + ' ครั้ง']].filter((x) => x[1]);
    const files = (g.files || []).filter((f) => safeUrl(f.url));
    return `<div class="ov" data-close="1"><div class="modal"><button class="round x" data-close="1">✕</button>
      <div class="ban">${media(g, 'dv')}<div class="shade"></div>${g.logo ? `<img class="logo-art" style="${logoStyle(g)}" src="${safeUrl(g.logo)}" alt="${esc(g.title)}">` : `<h2>${esc(g.title)}</h2>`}</div>
      <div class="bd">
        <div class="tags">${(g.categories || []).map((c) => `<a href="${link('cat', c)}">${esc(c)}</a>`).join('')}</div>
        ${slides(g)}
        <h4>ดาวน์โหลดไฟล์แปลภาษาไทย</h4>
        ${files.length ? files.map((f) => { const c = fileCount(f); return `<div class="file"><a class="btn dl" href="${safeUrl(f.url)}" target="_blank" rel="noopener">⬇ ${esc(f.label || 'ดาวน์โหลดแปลไทย')}</a><span class="meta">${esc(f.size || '')}${c !== undefined ? ` · โหลดแล้ว ${num(c)} ครั้ง` : ''}</span></div>`; }).join('') : '<div class="cm">ยังไม่เปิดให้ดาวน์โหลด</div>'}
        ${p !== null ? `<div style="max-width:420px">ความคืบหน้าการแปล ${p}%<div class="progress"><i style="width:${p}%"></i></div></div>` : ''}
        <div class="facts">${facts.map(([k, v]) => `<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>
        ${g.desc ? `<h4>เกี่ยวกับเกม</h4><div class="pre">${esc(g.desc)}</div>` : ''}
        ${g.howto ? `<h4>วิธีติดตั้ง</h4><div class="pre">${esc(g.howto)}</div>` : ''}
        ${(g.shots || []).length ? `<h4>ภาพจากในเกม</h4><div class="shots">${g.shots.map((s) => `<img loading="lazy" src="${safeUrl(s)}" alt="">`).join('')}</div>` : ''}
        ${appId(g) ? `<p><a class="btn" href="https://store.steampowered.com/app/${appId(g)}/" target="_blank" rel="noopener">ดูเกมบน Steam</a></p>` : ''}
      </div></div></div>`;
  }

  /* ---------------- sound: on from the start, no buttons ----------------
     The clip on screen is heard; where there is no clip, the background music plays. Browsers block sound until the
     visitor has clicked or pressed a key (unless they allow this site), so it starts silent there and comes on then. */
  let bgm = null;
  function music(on) {
    const th = window.themeNow && window.themeNow(), src = (th && th.music) || S.bgm; // a theme brings its own song
    if (bgm && bgm.dataset.src !== src) { bgm.pause(); bgm = null; }
    if (!src) return;
    if (!bgm) { const vol = th && th.music ? th.musicVolume : S.bgmVolume; bgm = new Audio(src); bgm.dataset.src = src; bgm.loop = true; bgm.volume = Math.max(0, Math.min(1, (vol == null || vol === '' ? 30 : vol) / 100)); }
    if (on && !bgmOff) bgm.play().catch(() => {}); else bgm.pause();
  }
  // a game without a clip can have its own song: it plays while that game is open, inside the chosen range
  let song = null;
  function gameSong(g) {
    const url = g && !bannerVideo(g) && safeUrl(g.music) ? g.music : '';
    if (song && (!url || song.dataset.game !== g.id)) { song.pause(); song = null; }
    if (url && !song) {
      const a = new Audio(url), c = g.musicClip || {}, start = Math.max(0, +c.start || 0), end = Math.max(0, +c.end || 0);
      a.dataset.game = g.id; a.loop = true;
      a.volume = 0.7;
      a.onloadedmetadata = a.ontimeupdate = () => { if ((start && a.currentTime < start - 0.3) || (end > start && a.currentTime >= end)) a.currentTime = start; };
      song = a;
    }
    return song;
  }
  function sound(v, own) {
    music(!v && !own);
    if (own) own.play().catch(() => {});
    if (!v) return;
    v.muted = false;
    v.play().catch((err) => {
      if (err.name !== 'NotAllowedError' || !v.isConnected) return;
      v.muted = true; v.play().catch(() => {}); music(true);
    });
  }
  for (const type of ['click', 'keydown', 'touchend', 'themechange']) document.addEventListener(type, () => playVisible());

  /* ---------------- a notice to accept before going to the download page ---------------- */
  function askBeforeDownload(e) {
    const a = e.target.closest && e.target.closest('a.btn.dl');
    if (!a || (e.type === 'auxclick' && e.button !== 1)) return;
    const g = games.find((x) => x.id === route().arg), site = { ...NOTICE_DEFAULT, ...(S.notice || {}) };
    const rules = rulesOf(g);
    if (rules.length) { e.preventDefault(); showRules({ rules, url: a.getAttribute('href') }); return; } // this game has its own rules
    const text = g && !g.noticeOff ? (String(g.notice || '').trim() || String(site.text || '').trim()) : '';
    if (!text) return; // no message set: go straight to the download page
    e.preventDefault();
    showNotice({ ...site, text, url: a.getAttribute('href') });
  }
  document.addEventListener('click', askBeforeDownload);
  document.addEventListener('auxclick', askBeforeDownload);

  /* ---------------- banner clips play only while on screen ---------------- */
  const watcher = new IntersectionObserver((list) => { for (const e of list) e.target.dataset.vis = e.intersectionRatio >= 0.5 ? '1' : ''; playVisible(); }, { threshold: [0, 0.5] });
  function playVisible() {
    const covered = route().page === 'game';
    const clips = [...document.querySelectorAll('#main video.bv')];
    const on = covered ? null : clips.find((v) => v.dataset.vis);
    for (const v of clips) if (v !== on) { v.pause(); v.muted = true; }
    const own = gameSong(covered ? games.find((g) => g.id === route().arg) : null);
    sound(covered ? $('#dv') : on, own);
  }
  function setMain(html) {
    watcher.disconnect();
    $('#main').innerHTML = html;
    for (const v of document.querySelectorAll('#main video.bv')) watcher.observe(v);
  }

  /* ---------------- rows move by dragging (no scrollbar, no arrows) ---------------- */
  let drag = null, dragged = false;
  document.addEventListener('pointerdown', (e) => {
    dragged = false;
    const r = e.pointerType === 'mouse' && e.button === 0 && e.target.closest('.row');
    if (r) drag = { row: r, x: e.clientX, left: r.scrollLeft };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const d = e.clientX - drag.x;
    if (Math.abs(d) > 6) { dragged = true; drag.row.classList.add('dragging'); }
    if (dragged) drag.row.scrollLeft = drag.left - d;
  });
  const drop = () => { if (drag) drag.row.classList.remove('dragging'); drag = null; };
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  document.addEventListener('dragstart', (e) => { if (e.target.closest('.row')) e.preventDefault(); });
  document.addEventListener('click', (e) => { if (dragged && e.target.closest('.row')) { e.preventDefault(); e.stopPropagation(); } dragged = false; }, true);

  /* ---------------- render ---------------- */
  let shown = null;
  function render(typing) {
    const r = route();
    if (!(r.page === 'game' && $('#layer .modal'))) closeNotice();
    const g = r.page === 'game' ? games.find((x) => x.id === r.arg) : null;
    const base = g ? (shown || '#/') : (location.hash || '#/');
    if (!g && r.page !== 'search') lastPage = base;
    if (!typing) { const old = shown; nav(g ? { page: '' } : r); if (g && old === null) { shown = '#/'; setMain(homeHtml() + footer()); } }
    if (!g && (typing || shown !== base)) { setMain(pageHtml(r) + footer()); shown = base; if (!typing) window.scrollTo(0, 0); }
    $('#layer').innerHTML = g ? detail(g) : '';
    document.body.classList.toggle('locked', !!g);
    npcShow(S, !g && (r.page === 'all' || r.page === 'cat')); // the guide stands on the game list
    document.body.classList.toggle('sys', !!shown && !/^#\/?$/.test(shown)); // list pages get the system background
    if (g) updateSlides();
    playVisible();
  }
  const footer = () => `<footer>${esc(S.footer || '')}<div>${(S.links || []).filter((l) => safeUrl(l.url)).map((l) => `<a href="${safeUrl(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)}</a>`).join('')}</div></footer>`;

  document.addEventListener('click', (e) => {
    if (e.target.id === 'catbtn') { $('#cats').classList.toggle('open'); return; }
    const m = $('#cats'); if (m) m.classList.remove('open');
    const arrow = e.target.closest('[data-slide]');
    if (arrow) { moveSlides(+arrow.dataset.slide); return; }
    const img = e.target.closest('.shots img, .slide img');
    if (img) { const all = [...img.closest('.shots, .track').querySelectorAll('img')]; zoom(all.map((x) => x.getAttribute('src')), all.indexOf(img)); return; }
    if (e.target.dataset.close) location.hash = lastPage;
  });
  document.addEventListener('keydown', (e) => {
    if ($('.notice')) { if (e.key === 'Escape') closeNotice(); return; }
    const z = $('#layer .zoom'), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d && route().page === 'game') { if (z) z.step(d); else moveSlides(d); return; }
    if (e.key === 'Escape') { if (z) z.remove(); else if (route().page === 'game') location.hash = lastPage; }
  });

  // hover a cover for a moment: its trailer plays on the card, like Nexus
  let hoverT = null;
  document.addEventListener('mouseover', (e) => {
    const c = e.target.closest('.card');
    if (!c || c.contains(e.relatedTarget)) return;
    const g = games.find((x) => x.id === c.dataset.id);
    if (!g || !coverVideo(g)) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(() => { if (!c.matches(':hover')) return; const v = document.createElement('video'); v.src = coverVideo(g); v.dataset.start = ((coverVideo(g) === g.banner ? g.bannerClip : g.videoClip) || {}).start || 0; v.dataset.end = ((coverVideo(g) === g.banner ? g.bannerClip : g.videoClip) || {}).end || 0; v.muted = true; v.loop = true; v.playsInline = true; v.className = 'pv'; c.querySelector('.cv').appendChild(v); v.play().catch(() => {}); }, 900);
  });
  document.addEventListener('mouseout', (e) => { const c = e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) { clearTimeout(hoverT); const v = c.querySelector('video.pv'); if (v) v.remove(); } });

  // keep every clip inside its chosen range (media events do not bubble, so listen in the capture phase)
  const keepRange = (e) => {
    const v = e.target; if (!v || v.tagName !== 'VIDEO') return;
    const start = +v.dataset.start || 0, end = +v.dataset.end || 0;
    if ((start && v.currentTime < start - 0.3) || (end > start && v.currentTime >= end)) v.currentTime = start;
  };
  document.addEventListener('loadedmetadata', keepRange, true);
  document.addEventListener('timeupdate', keepRange, true);
  window.addEventListener('scroll', () => $('#nav').classList.toggle('solid', window.scrollY > 30), { passive: true });
  window.addEventListener('hashchange', () => render(false));
  render(false);
  loadCounts().then(() => { if (counts.size) { shown = null; const y = window.scrollY; render(false); window.scrollTo(0, y); } });
})();
