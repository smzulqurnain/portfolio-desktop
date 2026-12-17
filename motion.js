// Two hands-on bits: thumbnails that play and scrub on hover, and before/after sliders.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');

  // clips are short, so fetch them whole: jumping around is then instant
  const cache = new Map();
  const clip = src => {
    if (!cache.has(src)) cache.set(src, fetch(src)
      .then(r => { if (!r.ok) throw new Error(src); return r.blob(); })
      .then(URL.createObjectURL)
      .catch(() => { cache.delete(src); return src; }));
    return cache.get(src);
  };

  // ---------- thumbnails: rest the mouse to play, move left/right to scrub ----------
  let live = null; // the one thumbnail being previewed

  function start(card) {
    const shot = card.querySelector('.shot');
    const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true });
    const me = live = { card, v, want: null, idle: 0, raf: 0 };
    const play = () => { me.want = null; if (!calm.matches) v.play().catch(() => {}); };
    me.scrub = x => {
      const r = shot.getBoundingClientRect();
      me.want = Math.max(0, Math.min(.999, (x - r.left) / r.width));
      v.pause();
      clearTimeout(me.idle); me.idle = setTimeout(play, 350); // stopped moving: play on from here
    };
    const tick = () => {
      if (live !== me || !card.isConnected) return stop(me);
      if (v.duration) {
        if (me.want !== null && !v.seeking && Math.abs(v.currentTime - me.want * v.duration) > .03) v.currentTime = me.want * v.duration;
      }
      me.raf = requestAnimationFrame(tick);
    };
    // a short rest first, so sweeping across the grid doesn't load everything
    me.idle = setTimeout(async () => {
      const src = await clip(card.dataset.clip);
      if (live !== me) return;
      v.addEventListener('loadeddata', () => { if (live === me) { shot.classList.add('on'); if (me.want === null) play(); } }, { once: true });
      v.src = src; shot.append(v); tick();
    }, 90);
  }
  function stop(me = live) {
    if (!me) return;
    if (live === me) live = null;
    clearTimeout(me.idle); cancelAnimationFrame(me.raf);
    const shot = me.card.querySelector('.shot'), old = me.v;
    shot.classList.remove('on'); me.v.pause();
    setTimeout(() => old.remove(), 160);
  }
  const cardAt = e => e.target.closest?.('.file[data-clip]');
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || !canHover.matches) return;
    const c = cardAt(e);
    if (live && live.card !== c) stop();
    if (c && !live) start(c);
  });
  document.addEventListener('pointermove', e => {
    if (live?.v.isConnected && e.pointerType === 'mouse' && Math.abs(e.movementX) > 0 && cardAt(e) === live.card) live.scrub(e.clientX);
  });
  document.documentElement.addEventListener('pointerleave', () => stop());
  document.addEventListener('click', () => stop(), true);
  // keyboard: tabbing onto a thumbnail plays it
  document.addEventListener('focusin', e => { const c = cardAt(e); if (c?.matches(':focus-visible')) { stop(); start(c); } });
  document.addEventListener('focusout', e => { if (live && cardAt(e) === live.card) stop(); });

  // loops for the thumbnails on screen load ahead, two at a time, so hovering starts at once.
  // Not on touch screens, data saver or slow connections: those load on hover only.
  const net = navigator.connection;
  if (canHover.matches && !net?.saveData && !/2g/.test(net?.effectiveType || '') && !(net?.downlink < 1)) {
    const wanted = new Set(); let busy = 0;
    const next = () => {
      while (busy < 2 && wanted.size) {
        const c = wanted.values().next().value; wanted.delete(c);
        if (!c.isConnected || cache.has(c.dataset.clip)) continue;
        busy++; clip(c.dataset.clip).then(() => { busy--; next(); });
      }
    };
    let rest = 0; // wait for scrolling to settle
    const near = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? wanted.add(e.target) : wanted.delete(e.target));
      clearTimeout(rest); rest = setTimeout(next, 350);
    }, { threshold: .3 });
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.matches('.file[data-clip]')) near.observe(n);
      n.querySelectorAll('.file[data-clip]').forEach(c => near.observe(c));
    }))).observe(document.body, { childList: true, subtree: true });
  }

  // ---------- before / after ----------
  const isClip = src => /\.(mp4|webm)(\?|$)/i.test(src);
  const side = (src, cls) => isClip(src)
    ? `<video class="${cls}" data-src="${src}" muted playsinline loop preload="none"></video>`
    : `<img class="${cls}" src="${src}" alt="" draggable="false">`;

  window.compareHtml = b => `<div class="compare">${side(b.after, 'cmp-after')}${side(b.before, 'cmp-before')}
    <span class="cmp-tag l">Before</span><span class="cmp-tag r">After</span>
    <i class="cmp-line"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></i>
    <input type="range" min="0" max="100" value="50" aria-label="Before and after: how much of the before picture shows"></div>`;

  const seen = new IntersectionObserver(es => es.forEach(e => e.target.cmp?.(e.isIntersecting)), { threshold: .1 });

  window.setupCompare = root => root.querySelectorAll('.compare').forEach(el => {
    const range = el.querySelector('input'), vids = [...el.querySelectorAll('video')];
    const set = p => {
      p = Math.max(0, Math.min(100, p));
      el.style.setProperty('--p', p + '%'); range.value = p;
      el.classList.toggle('at-start', p < 18); el.classList.toggle('at-end', p > 82);
    };
    const at = e => { const r = el.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    el.addEventListener('pointerdown', e => { if (e.button) return; el.setPointerCapture(e.pointerId); el.classList.add('held'); at(e); });
    el.addEventListener('pointermove', e => { if (el.classList.contains('held')) at(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => el.classList.remove('held'));
    range.addEventListener('input', () => set(+range.value));
    set(50);

    const size = (w, h) => { if (w && h) { el.style.aspectRatio = `${w}/${h}`; el.classList.toggle('squarish', w / h < 1.2); } };
    const top = el.querySelector('.cmp-after');
    if (top.tagName === 'IMG') { const f = () => size(top.naturalWidth, top.naturalHeight); top.complete ? f() : top.addEventListener('load', f); }
    else top.addEventListener('loadedmetadata', () => size(top.videoWidth, top.videoHeight));

    // two clips: load both, start together and stay on the same frame
    let on = false, ready = null, raf = 0;
    const [a, b] = vids;
    const keep = () => {
      if (!on || !el.isConnected) return;
      if (b && !b.seeking && !a.seeking && Math.abs(a.currentTime - b.currentTime) > .045) b.currentTime = a.currentTime;
      raf = requestAnimationFrame(keep);
    };
    el.cmp = async vis => {
      on = vis; cancelAnimationFrame(raf);
      if (!vids.length) return;
      if (!vis) return vids.forEach(v => v.pause());
      ready ||= Promise.all(vids.map(async v => {
        v.src = await clip(v.dataset.src);
        if (v.readyState < 3) await new Promise(r => { v.addEventListener('canplay', r, { once: true }); v.addEventListener('error', r, { once: true }); });
      }));
      await ready;
      if (!on) return;
      vids.forEach(v => v.play().catch(() => {}));
      keep();
    };
    seen.observe(el);
  });
})();
