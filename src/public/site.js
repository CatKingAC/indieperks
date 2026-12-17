// IndiePerks front-end: filters, animations, copy link. No dependencies.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Card spotlight follows the pointer
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  // Fallback reveal with IntersectionObserver when scroll-driven animations are unsupported
  if (!reduce && !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }, { rootMargin: '0px 0px -40px 0px' });
    for (const el of $$('.reveal')) { el.classList.add('js-reveal'); io.observe(el); }
  }

  // Count numbers up from 0
  if (!reduce) {
    for (const el of $$('[data-countup]')) {
      const target = +el.dataset.countup;
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - start) / 900);
        el.textContent = Math.round(target * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    }
  }

  // Copy link
  for (const b of $$('[data-copy]')) {
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
      const old = b.textContent;
      b.textContent = b.dataset.copied || '#copied ✓';
      setTimeout(() => { b.textContent = old; }, 1500);
    });
  }

  // Email signup: post to Kit's form endpoint and show the result inline.
  // If the request can't be made from here, fall back to a normal form post (Kit shows its own page).
  for (const f of $$('form[data-kit]')) {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button', f);
      const msg = $('.signup-msg', f);
      const email = f.elements.email_address.value.trim();
      btn.disabled = true;
      f.classList.remove('ok', 'err');
      let res;
      try {
        res = await fetch(f.action, {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify({ email_address: email }),
        });
      } catch {
        f.submit();
        return;
      }
      const data = await res.json().catch(() => ({}));
      btn.disabled = false;
      const ok = res.ok && data.status === 'success';
      f.classList.add(ok ? 'ok' : 'err');
      msg.textContent = ok ? f.dataset.ok : f.dataset.err;
    });
  }

  // "Unchanged for N days": count the days in the visitor's clock, so the number is right between deploys
  for (const el of $$('[data-since]')) {
    const n = Math.max(0, Math.floor((Date.now() - Date.parse(`${el.dataset.since}T00:00:00Z`)) / 864e5));
    if (Number.isFinite(n)) {
      el.textContent = n;
      const unit = el.nextSibling;
      if (unit?.nodeType === 3 && document.documentElement.lang === 'en') unit.textContent = unit.textContent.replace(/^ days?/, n === 1 ? ' day' : ' days');
    }
  }

  // Last checked: the daily watch writes the latest clean check to the snapshots branch. Show it if it is newer
  // than the date this page was built with (the site is only rebuilt when data changes).
  const stamps = $$('[data-checked]');
  if (stamps.length) {
    fetch('https://raw.githubusercontent.com/CatKingAC/indieperks/snapshots/checked.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((checked) => {
        for (const el of stamps) {
          const d = checked[el.dataset.checked]?.checked;
          const time = $('time', el);
          if (!d || !time || !/^\d{4}-\d{2}-\d{2}$/.test(d) || d <= time.dateTime) continue;
          time.dateTime = d;
          time.textContent = d;
          el.classList.replace('stale', 'fresh');
        }
      })
      .catch(() => {});
  }

  // ---------- Home page filters ----------
  const q = $('#q');
  if (!q) return;
  const cards = $$('.card');
  const PREVIEW = 9;
  for (const b of $$('.show-all')) b.addEventListener('click', () => { b.closest('[data-kind-section]').classList.add('open'); render(); });
  const state = { cat: '', hq: '', self: false, nocard: false, safe: false, open: false, showended: false };

  // Restore filters from the URL (shareable)
  const params = new URLSearchParams(location.search);
  q.value = params.get('q') || '';
  state.cat = params.get('cat') || '';
  state.hq = params.get('hq') || '';
  for (const k of ['self', 'nocard', 'safe', 'open', 'showended']) state[k] = params.has(k);

  function syncButtons() {
    for (const b of $$('.cat-chip')) b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat));
    for (const b of $$('.hq-chip')) b.setAttribute('aria-pressed', String(b.dataset.hq === state.hq));
    for (const b of $$('[data-filter]')) b.setAttribute('aria-pressed', String(state[b.dataset.filter]));
  }

  function render() {
    const term = q.value.trim().toLowerCase();
    let shown = 0;
    const counts = {};
    for (const c of cards) {
      const d = c.dataset;
      const ok = (!term || d.q.includes(term))
        && (!state.cat || d.cat === state.cat)
        && (!state.hq || d.hq === state.hq)
        && (!state.open || !d.region)
        && (!state.self || d.self === 'true')
        && (!state.nocard || d.card === 'false')
        && (!state.safe || d.over === 'stop-no-charge')
        && (state.showended || d.status !== 'ended');
      c.hidden = !ok;
      if (ok) { shown += 1; counts[d.kind] = (counts[d.kind] || 0) + 1; }
    }
    // With no search or filter, each section shows its first PREVIEW cards and a "show all" button.
    const filtering = Boolean(term || state.cat || state.hq || state.self || state.nocard || state.safe || state.open);
    const F = $('#filters');
    for (const sec of $$('[data-kind-section]')) {
      const n = counts[sec.dataset.kindSection] || 0;
      sec.hidden = n === 0;
      $('[data-count-for]', sec).textContent = `${n} ${F.dataset.items}`;
      const collapse = !filtering && !sec.classList.contains('open') && n > PREVIEW + 2;
      let i = 0;
      for (const c of $$('.card', sec)) if (!c.hidden && (i++ >= PREVIEW) && collapse) c.hidden = true;
      const btn = $('.show-all', sec);
      btn.hidden = !collapse;
      btn.textContent = F.dataset.showAll.replace('{n}', n);
    }
    const extra = (state.hq ? 1 : 0) + ['self', 'nocard', 'safe', 'open', 'showended'].filter((k) => state[k]).length;
    $('.more-filters .n').textContent = extra ? ` · ${extra}` : '';
    $('.result').textContent = (shown === cards.length ? F.dataset.resultAll : F.dataset.resultSome).replace('{n}', shown).replace('{t}', cards.length);
    syncButtons();
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (state.cat) p.set('cat', state.cat);
    if (state.hq) p.set('hq', state.hq);
    for (const k of ['self', 'nocard', 'safe', 'open', 'showended']) if (state[k]) p.set(k, '');
    const qs = p.toString().replace(/=(&|$)/g, '$1');
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }

  // Use a View Transition so cards re-flow smoothly
  function update(fn, animate = true) {
    if (!animate || reduce || !document.startViewTransition) { fn(); render(); return; }
    document.startViewTransition(() => { fn(); render(); });
  }

  for (const b of $$('.cat-chip')) b.addEventListener('click', () => update(() => { state.cat = b.dataset.cat; }));
  for (const b of $$('.hq-chip')) b.addEventListener('click', () => update(() => { state.hq = b.dataset.hq; }));
  for (const b of $$('[data-filter]')) b.addEventListener('click', () => update(() => { state[b.dataset.filter] = !state[b.dataset.filter]; }));
  q.addEventListener('input', () => update(() => {}, false));
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; update(() => {}, false); q.blur(); }
  });
  if (state.hq || ['self', 'nocard', 'safe', 'open', 'showended'].some((k) => state[k])) $('.more-filters').open = true;
  render();
})();
