// Background art behind the launcher (assets/backgrounds/1..N.webp). The whole picture always fits
// (a blurred copy fills the space around it) and drifts slowly. The arrows on the Play tab switch pictures with a short
// cross-fade; the choice is remembered on this PC.
(() => {
  const COUNT = 4; // three pictures, then the animated "Live eclipse" (live-bg.js)
  const LIVE = 3;
  const src = i => `../../assets/backgrounds/${i + 1}.webp`;
  const stage = document.getElementById('bgStage');
  const dots = document.getElementById('bgDots');
  let index = 0, layer = null, busy = false;
  // Settings > Background effects: full | smooth | off (kept on this PC).
  let fx = 'full';
  try { fx = localStorage.getItem('bg-effects') || 'full'; } catch { /* storage off */ }
  function setFx(v) {
    fx = v;
    document.documentElement.dataset.bgfx = v;
    try { localStorage.setItem('bg-effects', v); } catch { /* storage off */ }
    document.querySelectorAll('#bgEffects button').forEach(b => b.classList.toggle('on', b.dataset.fx === v));
  }
  setFx(fx);
  document.querySelectorAll('#bgEffects button').forEach(b => b.addEventListener('click', () => setFx(b.dataset.fx)));
  // Nothing picked yet: start on the Live eclipse.
  try { const saved = localStorage.getItem('bg-index'); index = saved === null ? LIVE : Math.min(COUNT - 1, Math.max(0, Number(saved) || 0)); } catch { index = LIVE; }

  function makeLayer(i) {
    if (i === LIVE && window.makeLiveEclipse) return window.makeLiveEclipse();
    const el = document.createElement('div');
    el.className = 'bg-layer';
    el.innerHTML = '<div class="bg-fill"></div><div class="bg-img"></div>';
    for (const part of el.children) part.style.backgroundImage = `url("${src(i)}")`;
    return el;
  }

  function mark() {
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === index));
  }

  function show(i) {
    i = (i + COUNT) % COUNT;
    if (i === index || busy) return;
    busy = true;
    index = i;
    try { localStorage.setItem('bg-index', String(i)); } catch { /* storage off */ }
    mark();
    const old = layer;
    layer = makeLayer(i);
    layer.classList.add('enter');
    stage.append(layer);
    if (old) old.classList.add('leave');
    setTimeout(() => {
      old?.remove();
      layer.classList.remove('enter');
      busy = false;
    }, fx === 'off' ? 0 : 420);
  }

  for (let i = 0; i < COUNT; i++) {
    const d = document.createElement('button');
    d.className = 'bg-dot';
    d.title = i === LIVE ? 'Live eclipse (animated)' : `Background ${i + 1}`;
    d.addEventListener('click', () => show(i));
    dots.append(d);
  }
  layer = makeLayer(index);
  stage.append(layer);
  mark();
  document.getElementById('bgPrev').addEventListener('click', () => show(index - 1));
  document.getElementById('bgNext').addEventListener('click', () => show(index + 1));
  window.backgroundDebug = { index: () => index, show, setFx };
})();
