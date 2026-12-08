'use strict';
/* Moving "system window" background (after Solo Leveling) for the game list pages. Drawn once, shown by body.sys */
(() => {
  const box = document.createElement('div');
  box.id = 'sysbg';
  box.setAttribute('aria-hidden', 'true');
  // circuit plates along the top; the bottom one is the same drawing upside down
  const plate = [
    'M0 22H210L232 6H520L540 22H700L724 38H878L902 22H1060L1082 6H1370L1392 22H1600',
    'M0 46H150L176 62H430L452 46H610L640 70H960L990 46H1150L1172 62H1424L1450 46H1600',
    'M40 34H260L280 22H480 M1120 22H1320L1340 34H1560 M300 78H560L580 90H760 M840 90H1020L1040 78H1300',
  ].join(' ');
  const hud = (cls) => `<svg class="hud ${cls}" viewBox="0 0 1600 100" preserveAspectRatio="none">
    <path class="thick" d="M232 12H520 M1082 12H1370 M656 62H944 M20 54H140 M1460 54H1580"/>
    <path class="line" d="${plate}"/><path class="pulse" d="${plate}"/></svg>`;
  const motes = Array.from({ length: 28 }, (_, i) => {
    const r = (n) => ((i * n) % 97) / 97; // spread out without randomness
    return `<b style="left:${(r(37) * 100).toFixed(1)}%;width:${2 + (i % 3)}px;height:${2 + (i % 3)}px;animation-duration:${9 + (i % 7) * 2}s;animation-delay:-${(r(53) * 18).toFixed(1)}s"></b>`;
  }).join('');
  box.innerHTML = `<div class="grid-lines"></div>
    <svg class="peak" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M500 40L120 1000 M500 40L880 1000 M500 40L330 1000 M500 40L670 1000 M500 40V1000 M300 540H700 M215 760H785"/></svg>
    ${hud('top')}${hud('bottom')}<i class="rail l"></i><i class="rail r"></i><div class="scan"></div><div class="motes">${motes}</div>`;
  document.body.prepend(box);
  const bg = document.getElementById('bg');
  if (bg) bg.after(box); // above the owner's background picture
})();
