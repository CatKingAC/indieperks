// IndiePerks 前端交互：筛选、动画、复制链接。没有依赖。
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 卡片光斑跟随鼠标
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  // 不支持滚动驱动动画时，用 IntersectionObserver 做浮现效果
  if (!reduce && !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }, { rootMargin: '0px 0px -40px 0px' });
    for (const el of $$('.reveal')) { el.classList.add('js-reveal'); io.observe(el); }
  }

  // 数字从 0 滚动到目标值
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

  // 复制链接
  for (const b of $$('[data-copy]')) {
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
      const old = b.textContent;
      b.textContent = '#已复制 ✓';
      setTimeout(() => { b.textContent = old; }, 1500);
    });
  }

  // ---------- 首页筛选 ----------
  const q = $('#q');
  if (!q) return;
  const cards = $$('.card');
  const state = { cat: '', self: false, nocard: false, safe: false, showended: false };

  // 从网址恢复筛选（方便分享）
  const params = new URLSearchParams(location.search);
  q.value = params.get('q') || '';
  state.cat = params.get('cat') || '';
  for (const k of ['self', 'nocard', 'safe', 'showended']) state[k] = params.has(k);

  function syncButtons() {
    for (const b of $$('.cat-chip')) b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat));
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
        && (!state.self || d.self === 'true')
        && (!state.nocard || d.card === 'false')
        && (!state.safe || d.over === 'stop-no-charge')
        && (state.showended || d.status !== 'ended');
      c.hidden = !ok;
      if (ok) { shown += 1; counts[d.kind] = (counts[d.kind] || 0) + 1; }
    }
    for (const sec of $$('[data-kind-section]')) {
      const n = counts[sec.dataset.kindSection] || 0;
      sec.hidden = n === 0;
      $('[data-count-for]', sec).textContent = `${n} items`;
    }
    $('.result').textContent = shown === cards.length ? `// 共 ${shown} 条` : `// 筛出 ${shown} / ${cards.length} 条`;
    syncButtons();
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (state.cat) p.set('cat', state.cat);
    for (const k of ['self', 'nocard', 'safe', 'showended']) if (state[k]) p.set(k, '');
    const qs = p.toString().replace(/=(&|$)/g, '$1');
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }

  // 用 View Transition 让卡片平滑重新排列
  function update(fn, animate = true) {
    if (!animate || reduce || !document.startViewTransition) { fn(); render(); return; }
    document.startViewTransition(() => { fn(); render(); });
  }

  for (const b of $$('.cat-chip')) b.addEventListener('click', () => update(() => { state.cat = b.dataset.cat; }));
  for (const b of $$('[data-filter]')) b.addEventListener('click', () => update(() => { state[b.dataset.filter] = !state[b.dataset.filter]; }));
  q.addEventListener('input', () => update(() => {}, false));
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; update(() => {}, false); q.blur(); }
  });
  render();
})();
