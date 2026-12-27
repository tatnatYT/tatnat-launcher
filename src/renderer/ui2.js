// Eclipse UI 2: the interactive half of ui2.css.
//  - Ctrl+K (or the search box in the title bar): a command palette for pages, versions, loaders and actions.
//  - The Play page greets the signed-in player and shows a timer while a game runs.
//  - The menu collapses to icons, and the account card opens a quick switcher.
(() => {
  const $id = id => document.getElementById(id);

  // ---------- greeting with the player's head on the Play page ----------
  const hero = document.querySelector('#tab-play .hero-text');
  const heroHead = document.createElement('div');
  heroHead.className = 'head hero-head';
  const heroRow = document.createElement('div');
  heroRow.className = 'hero-row';
  if (hero) { hero.before(heroRow); heroRow.append(heroHead, hero); }
  const greet = document.createElement('div');
  greet.className = 'hero-greet';
  hero?.prepend(greet);
  function paintHero() {
    const acc = typeof activeAccount === 'function' ? activeAccount() : null;
    const h = new Date().getHours();
    const part = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    greet.textContent = acc ? `${part}, ${acc.name}` : `${part}`;
    heroHead.hidden = !acc;
    if (acc && typeof paintHead === 'function') paintHead(heroHead, acc);
  }
  if (typeof renderAccounts === 'function') {
    const orig = renderAccounts;
    window.renderAccounts = function (...a) { const r = orig.apply(this, a); paintHero(); return r; };
  }
  paintHero();
  setInterval(paintHero, 10 * 60 * 1000);

  // ---------- command palette ----------
  const tb = document.querySelector('.titlebar');
  const open = document.createElement('button');
  open.className = 'tb-search';
  open.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>Search pages, versions, actions…</span><kbd>Ctrl K</kbd>';
  tb?.append(open);

  const wrap = document.createElement('div');
  wrap.className = 'cmdk';
  wrap.hidden = true;
  wrap.innerHTML = '<div class="cmdk-card"><div class="cmdk-input"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input placeholder="Type a page, a version like 1.8.9, or an action…" spellcheck="false" autocomplete="off"><kbd>Esc</kbd></div><div class="cmdk-list"></div><div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>';
  document.body.append(wrap);
  const input = wrap.querySelector('input');
  const list = wrap.querySelector('.cmdk-list');
  let items = [], sel = 0;

  const ICON = {
    page: '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4"/>',
    version: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    loader: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/>',
    action: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  };
  function commands() {
    const out = [];
    document.querySelectorAll('.nav-btn[data-tab]').forEach(b => {
      const name = b.querySelector('.nav-text')?.textContent || b.dataset.tab;
      out.push({ kind: 'page', label: name, hint: 'Go to page', run: () => showTab(b.dataset.tab) });
    });
    out.push({ kind: 'action', label: 'Play', hint: 'Start the selected version', run: () => { showTab('play'); $id('play')?.click(); } });
    out.push({ kind: 'action', label: 'Next background', hint: 'Play page art', run: () => { showTab('play'); $id('bgNext')?.click(); } });
    out.push({ kind: 'action', label: 'Add an account', hint: 'Sign in with Microsoft', run: () => showTab('accounts') });
    out.push({ kind: 'action', label: 'Search mods', hint: 'Modrinth', run: () => { showTab('mods'); setTimeout(() => $id('modSearch')?.focus(), 60); } });
    for (const [id, name] of [['vanilla', 'Vanilla'], ['fabric', 'Fabric'], ['forge', 'Forge'], ['neoforge', 'NeoForge'], ['boost', 'FPS Boost']]) {
      out.push({ kind: 'loader', label: `Use ${name}`, hint: 'Loader', run: () => { showTab('play'); document.querySelector(`#loader [data-loader="${id}"]`)?.click(); } });
    }
    const vd = typeof versionData !== 'undefined' ? versionData : { versions: [], latest: {} };
    for (const v of vd.versions || []) {
      const tag = v.id === vd.latest.release ? 'Latest release' : v.id === vd.latest.snapshot ? 'Latest snapshot' : (TYPE_LABEL?.[v.type] || v.type);
      out.push({ kind: 'version', label: `Minecraft ${v.id}`, hint: tag, id: v.id, type: v.type, run: () => pickVersion(v) });
    }
    return out;
  }
  function pickVersion(v) {
    showTab('play');
    if (v.type && v.type !== 'custom' && !enabledTypes().has(v.type)) {
      document.querySelector(`#typeChips [data-type="${v.type}"]`)?.click();
    }
    const sel = $id('version');
    sel.value = v.id;
    sel.dispatchEvent(new Event('change'));
    updateHero();
  }
  function score(c, q) {
    if (!q) return c.kind === 'version' ? (c.hint.startsWith('Latest') ? 1 : -1) : 2;
    const l = c.label.toLowerCase();
    if (c.id && c.id.toLowerCase() === q) return 10;
    if (l === q) return 9;
    if (l.startsWith(q) || (c.id && c.id.startsWith(q))) return 6 + (c.kind === 'page' ? 1 : 0);
    if (l.includes(q)) return 4;
    // letters in order ("tp" finds Texture Packs)
    let i = 0;
    for (const ch of l) if (ch === q[i]) i++;
    return i === q.length ? 1 : -1;
  }
  function render() {
    const q = input.value.trim().toLowerCase();
    items = commands().map(c => [score(c, q), c]).filter(([s]) => s >= 0)
      .sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, c]) => c);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.replaceChildren(...items.map((c, i) => {
      const b = document.createElement('button');
      b.className = 'cmdk-item' + (i === sel ? ' on' : '');
      b.innerHTML = `<svg viewBox="0 0 24 24">${ICON[c.kind]}</svg><strong></strong><span></span>`;
      b.querySelector('strong').textContent = c.label;
      b.querySelector('span').textContent = c.hint;
      b.addEventListener('click', () => choose(i));
      b.addEventListener('pointermove', () => { if (sel !== i) { sel = i; mark(); } });
      return b;
    }));
    if (!items.length) list.innerHTML = '<div class="cmdk-empty">Nothing found</div>';
  }
  function mark() {
    list.querySelectorAll('.cmdk-item').forEach((b, i) => b.classList.toggle('on', i === sel));
    list.querySelectorAll('.cmdk-item')[sel]?.scrollIntoView({ block: 'nearest' });
  }
  function choose(i) {
    const c = items[i];
    close();
    c?.run();
  }
  function show() {
    wrap.hidden = false;
    input.value = '';
    sel = 0;
    render();
    requestAnimationFrame(() => input.focus());
  }
  function close() { wrap.hidden = true; }
  open.addEventListener('click', show);
  wrap.addEventListener('pointerdown', e => { if (e.target === wrap) close(); });
  input.addEventListener('input', () => { sel = 0; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); wrap.hidden ? show() : close(); }
  });

  // ---------- Play page ----------
  const play = $id('play');

  // "In game" with a live timer in the Play page pill while a game runs.
  const heroText = document.querySelector('#tab-play .hero-text');
  let since = 0;
  function pill() {
    const running = document.body.dataset.game === 'running';
    if (running && !since) since = Date.now();
    if (!running) since = 0;
    if (!heroText) return;
    if (running) {
      const s = Math.floor((Date.now() - since) / 1000);
      const hms = (s >= 3600 ? `${Math.floor(s / 3600)}:` : '') + `${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      heroText.dataset.pill = `IN GAME · ${hms}`;
    }
    heroText.classList.toggle('live', running);
  }
  pill();
  setInterval(pill, 1000);

  // ---------- the menu (sidebar) ----------
  const sidebar = document.querySelector('.sidebar');

  // Collapse to icons only; remembered on this PC. Names show as tooltips while collapsed.
  const collapse = document.createElement('button');
  collapse.className = 'side-collapse';
  collapse.title = 'Collapse menu';
  collapse.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
  document.querySelector('.brand')?.append(collapse);
  const setCollapsed = on => {
    document.body.classList.toggle('side-mini', on);
    collapse.title = on ? 'Expand menu' : 'Collapse menu';
    try { localStorage.setItem('side-mini', on ? '1' : '0'); } catch { /* storage off */ }
    setTimeout(() => window.moveIndicator?.(), 320);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 340);
  };
  collapse.addEventListener('click', () => setCollapsed(!document.body.classList.contains('side-mini')));
  try { if (localStorage.getItem('side-mini') === '1') setCollapsed(true); } catch { /* storage off */ }

  const tip = document.createElement('div');
  tip.className = 'side-tip';
  document.body.append(tip);
  sidebar?.addEventListener('pointerover', e => {
    const b = e.target.closest('.nav-btn, .status-card, .account-card');
    if (!b || !document.body.classList.contains('side-mini')) { tip.classList.remove('on'); return; }
    const label = b.querySelector('.nav-text, strong')?.textContent || '';
    const r = b.getBoundingClientRect();
    tip.textContent = label;
    tip.style.top = `${r.top + r.height / 2}px`;
    tip.style.left = `${r.right + 10}px`;
    tip.classList.add('on');
  });
  sidebar?.addEventListener('pointerleave', () => tip.classList.remove('on'));

  // The account card opens a quick switcher instead of jumping straight to Accounts.
  const card = $id('accountCard');
  const pop = document.createElement('div');
  pop.className = 'acct-pop';
  pop.hidden = true;
  document.body.append(pop);
  function closePop() { pop.hidden = true; card?.classList.remove('open'); }
  function openPop() {
    const accs = (typeof accountData !== 'undefined' && accountData.accounts) || [];
    pop.replaceChildren();
    const head = document.createElement('div');
    head.className = 'acct-pop-head';
    head.textContent = accs.length ? 'Play as' : 'No accounts yet';
    pop.append(head);
    for (const a of accs) {
      const row = document.createElement('button');
      row.className = 'acct-pop-row' + (a.id === accountData.active ? ' on' : '');
      const meta = document.createElement('span');
      meta.className = 'acct-pop-meta';
      meta.innerHTML = '<strong></strong><em></em>';
      meta.querySelector('strong').textContent = a.name;
      meta.querySelector('em').textContent = a.type === 'microsoft' ? 'Microsoft' : 'Offline';
      const check = document.createElement('i');
      check.className = 'acct-pop-check';
      row.append(headEl(a), meta, check);
      row.addEventListener('click', async () => {
        closePop();
        if (a.id === accountData.active) return;
        accountData = await api.selectAccount(a.id);
        renderAccounts();
        toast(`Playing as ${a.name}`);
      });
      pop.append(row);
    }
    const manage = document.createElement('button');
    manage.className = 'acct-pop-manage';
    manage.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Add or manage accounts</span>';
    manage.addEventListener('click', () => { closePop(); showTab('accounts'); });
    pop.append(manage);
    const r = card.getBoundingClientRect();
    pop.style.left = `${r.left}px`;
    pop.style.width = `${Math.max(r.width, 220)}px`;
    pop.style.bottom = `${window.innerHeight - r.top + 8}px`;
    pop.hidden = false;
    card.classList.add('open');
  }
  // Capture phase, so the card's own "go to Accounts" click doesn't run.
  document.addEventListener('click', e => {
    if (card && card.contains(e.target)) {
      e.stopPropagation();
      e.preventDefault();
      pop.hidden ? openPop() : closePop();
      return;
    }
    if (!pop.hidden && !pop.contains(e.target)) closePop();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });

  // Status card: a progress ring while downloading, a timer while playing.
  const status = $id('statusCard');
  const timer = document.createElement('span');
  timer.className = 'status-timer';
  status?.append(timer);
  setInterval(() => {
    const running = document.body.dataset.game === 'running';
    timer.textContent = running && since ? (() => {
      const s = Math.floor((Date.now() - since) / 1000);
      return (s >= 3600 ? `${Math.floor(s / 3600)}:` : '') + `${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    })() : '';
  }, 1000);

  // Switchers (loader, Browse/Installed, effects...): one highlight that slides to the chosen option.
  function slidePill(seg) {
    if (seg._pill) return;
    const pill = document.createElement('i');
    pill.className = 'seg-pill';
    seg.prepend(pill);
    seg._pill = pill;
    seg.classList.add('has-pill');
    const place = () => {
      const on = seg.querySelector(':scope > button.on');
      if (!on || !seg.offsetWidth) { pill.style.opacity = '0'; return; }
      pill.style.opacity = '1';
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.height = `${on.offsetHeight}px`;
      pill.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
      pill.classList.toggle('boost', on.classList.contains('boost'));
    };
    new MutationObserver(place).observe(seg, { subtree: true, attributes: true, attributeFilter: ['class'] });
    new ResizeObserver(place).observe(seg);
    place();
  }
  document.querySelectorAll('.segmented').forEach(slidePill);

  // Toasts: a little bar that runs down while the message is shown (it closes after 8 seconds).
  const toastEl = $id('toast');
  if (toastEl) new MutationObserver(() => {
    if (toastEl.hidden) return;
    toastEl.classList.remove('timed');
    void toastEl.offsetWidth;
    toastEl.classList.add('timed');
  }).observe(toastEl, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });

  const fill = $id('progressFill');
  if (fill && play) new MutationObserver(() => {
    const p = fill.style.width || '0%';
    play.style.setProperty('--p', p);
    status?.style.setProperty('--p', parseFloat(p) || 0);
  })
    .observe(fill, { attributes: true, attributeFilter: ['style'] });
})();
