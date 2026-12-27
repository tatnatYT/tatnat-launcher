// 3D Minecraft heads, the startup splash and list entrance animations. Loaded before renderer.js.
(() => {
  const TATNAT_SKIN = '../../assets/tatnat-skin.png';

  // ---------- 3D heads (built from a 64x64 skin: head + hat layer) ----------
  const FACES = {
    front: [8, 8], back: [24, 8], right: [0, 8], left: [16, 8], top: [8, 0], bottom: [16, 0],
  };
  const HAT = Object.fromEntries(Object.entries(FACES).map(([k, [x, y]]) => [k, [x + 32, y]]));

  function layer(faces, cls) {
    const cube = document.createElement('div');
    cube.className = `cube ${cls}`;
    for (const [name, [x, y]] of Object.entries(faces)) {
      const f = document.createElement('div');
      f.className = `face ${name}`;
      f.style.setProperty('--fx', x);
      f.style.setProperty('--fy', y);
      cube.append(f);
    }
    return cube;
  }

  // mode: 'spin' (turns forever), 'sway' (gentle side to side) or 'look' (follows the mouse)
  function head3d(size, { skin, mode = 'sway' } = {}) {
    const root = document.createElement('div');
    root.className = `head3d ${mode}`;
    root.style.setProperty('--size', `${size}px`);
    if (skin) root.style.setProperty('--skin', `url("${skin}")`);
    const rig = document.createElement('div');
    rig.className = 'rig';
    rig.append(layer(FACES, 'base'), layer(HAT, 'hat'));
    root.append(rig);
    return root;
  }

  // Heads in 'look' mode turn towards the mouse.
  const lookers = new Set();
  window.addEventListener('mousemove', e => {
    for (const el of lookers) {
      if (!el.isConnected) { lookers.delete(el); continue; }
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      el.querySelector('.rig').style.transform = `rotateX(${(-dy * 40).toFixed(1)}deg) rotateY(${(dx * 70).toFixed(1)}deg)`;
    }
  });

  function replaceWithHead(selector, size, mode) {
    document.querySelectorAll(selector).forEach(img => {
      const head = head3d(size, { skin: TATNAT_SKIN, mode });
      head.classList.add(...[...img.classList].filter(c => c !== 'logo'));
      img.replaceWith(head);
      if (mode === 'look') lookers.add(head);
    });
  }

  // tatnat's head in Credits (made by). The player's own head in the sidebar stays a still, flat face.
  replaceWithHead('img.creator-head', 112, 'look');

  // ---------- startup splash ----------
  const splash = document.createElement('div');
  splash.id = 'splash';
  const inner = document.createElement('div');
  inner.className = 'splash-inner';
  const title = document.createElement('div');
  title.className = 'splash-title';
  title.innerHTML = 'Eclipse<span>LAUNCHER</span>';
  const bar = document.createElement('div');
  bar.className = 'splash-bar';
  bar.append(document.createElement('i'));
  const mark = document.createElement('img');
  mark.className = 'splash-logo';
  mark.src = '../../assets/logo-256.png';
  inner.append(mark, title, bar);
  splash.append(inner);
  // Coming back from resting in the background: no splash, the page should just be there.
  const woke = new URLSearchParams(location.search).has('woke');
  if (!woke) document.body.append(splash);
  const shownAt = woke ? -1e9 : performance.now();
  window.hideSplash = () => {
    const wait = Math.max(0, 3300 - (performance.now() - shownAt)); // long enough for the eclipse intro (ui2.js)
    setTimeout(() => { splash.classList.add('gone'); setTimeout(() => splash.remove(), 600); }, wait);
  };
  setTimeout(() => window.hideSplash(), 6000); // never get stuck behind it

  // ---------- staggered entrance for list items ----------
  const stagger = list => {
    if (list.dataset.quiet) { [...list.children].forEach(ch => { ch.dataset.in = '1'; }); return; } // a refresh, not new content
    [...list.children].forEach((child, i) => {
      if (child.dataset.in) return;
      child.dataset.in = '1';
      child.style.setProperty('--i', Math.min(i, 14));
      child.classList.add('enter');
    });
  };
  const watch = new MutationObserver(records => {
    for (const r of records) if (r.target.matches?.('.mod-list, .pack-grid, #accountList, .boost-pack')) stagger(r.target);
  });
  document.querySelectorAll('.mod-list, .pack-grid, #accountList, .boost-pack').forEach(list => watch.observe(list, { childList: true }));
})();
