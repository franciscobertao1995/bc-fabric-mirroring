/* AI-power your Business Central data with Microsoft Fabric — page behaviour */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav ---------- */
  const links = $('[data-links]'), menu = $('[data-menu]');
  menu.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });
  links.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); } });

  if ('IntersectionObserver' in window) {
    const map = new Map($$('a', links).map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        map.forEach(a => a.classList.remove('active'));
        const a = map.get(en.target.id);
        if (a) a.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => spy.observe(s));
  }

  /* ---------- reveal on scroll ---------- */
  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rv.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); });
  } else rv.forEach(el => el.classList.add('in'));

  /* ---------- Copilot icon ---------- */
  $$('[data-icon-copilot]').forEach(el => { el.innerHTML = window.BCCopilot.ICON_COPILOT; });

  /* ---------- today vs fabric ---------- */
  const COMPARE = {
    today: [
      ['Write and maintain API queries', 'Every table or endpoint needs its own query, paging and refresh logic.'],
      ['Work within API limits', 'Reports read from Business Central itself, so volume and limits shape what is practical.'],
      ['Excel exports drift', 'Files get copied around and are out of date the moment they are sent.'],
      ['Hard to go beyond reports', 'Each solution is built for one report, so AI and advanced analytics start from scratch.']
    ],
    fabric: [
      ['Choose once, in Business Central', 'Select the companies and tables on a single setup page.'],
      ['Automatic, ongoing sync', 'An initial snapshot, then changes flow into OneLake on a schedule you set.'],
      ['One copy, many experiences', 'Power BI, SQL, notebooks and pipelines all read the same synced data.'],
      ['Ready for AI', 'Copilot and modern reports work on the same governed data.']
    ]
  };
  const cmp = $('[data-compare]'), cmpList = $('[data-compare-list]');
  function renderCompare(mode) {
    cmp.dataset.mode = mode;
    const mark = mode === 'today' ? '!' : '✓';
    cmpList.innerHTML = COMPARE[mode].map(([t, d]) =>
      '<li><span class="mk">' + mark + '</span><div><b>' + t + '</b><span>' + d + '</span></div></li>').join('');
    $$('.seg [data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
  }
  $$('.seg [data-mode]').forEach(b => b.addEventListener('click', () => renderCompare(b.dataset.mode)));
  renderCompare('today');

  /* ---------- setup stepper ---------- */
  const shot = $('[data-shot]');
  const IMG_W = 1062, IMG_H = 537;
  const SPOTS = [
    [[50, 178, 650, 34], [50, 366, 650, 34]],
    [[733, 186, 245, 138], [733, 392, 245, 145]],
    [[54, 135, 148, 38], [54, 280, 310, 58]]
  ];
  const hls = SPOTS.map(group => group.map(([x, y, w, h], i) => {
    const d = document.createElement('div');
    d.className = 'hl';
    d.style.cssText = 'left:' + (x / IMG_W * 100) + '%;top:' + (y / IMG_H * 100) + '%;width:' + (w / IMG_W * 100) + '%;height:' + (h / IMG_H * 100) + '%';
    d.innerHTML = group.length > 1 ? '<b>' + (i + 1) + '</b>' : '';
    shot.appendChild(d);
    return d;
  }));
  const steps = $$('[data-step]');
  const STEP_MS = 5500;
  let current = 0, timer = null, auto = true;
  function setStep(i, run) {
    current = i;
    steps.forEach((s, n) => {
      const on = n === i;
      s.setAttribute('aria-selected', String(on));
      const bar = $('.bar', s);
      bar.classList.remove('run');
      if (on && run) { void bar.offsetWidth; bar.style.setProperty('--dur', STEP_MS + 'ms'); bar.classList.add('run'); }
    });
    hls.forEach((g, n) => g.forEach(h => h.classList.toggle('on', n === i)));
  }
  function loop() {
    clearTimeout(timer);
    if (!auto) return;
    timer = setTimeout(() => { setStep((current + 1) % steps.length, true); loop(); }, STEP_MS);
  }
  steps.forEach((s, n) => s.addEventListener('click', () => { auto = false; clearTimeout(timer); setStep(n, false); }));
  setStep(0, false);
  if ('IntersectionObserver' in window && !reduceMotion) {
    new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting && auto) { setStep(current, true); loop(); }
        else { clearTimeout(timer); if (auto) steps.forEach(s => $('.bar', s).classList.remove('run')); }
      });
    }, { threshold: 0.5 }).observe($('.setup'));
  }

  /* ---------- live report ---------- */
  window.BCReport.mount($('#report-live'), {});

  /* ---------- copilot tabs + widget ---------- */
  let widgetMounted = false;
  $$('[data-cop]').forEach(b => b.addEventListener('click', () => {
    const which = b.dataset.cop;
    $$('[data-cop]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $$('[data-cop-panel]').forEach(p => { p.hidden = p.dataset.copPanel !== which; });
    if (which === 'live' && !widgetMounted) { window.BCCopilot.mountWidget($('#copilot-live')); widgetMounted = true; }
  }));

  /* ---------- lightbox ---------- */
  const lb = $('[data-lightbox]'), lbImg = $('img', lb);
  function closeLb() { lb.hidden = true; lbImg.removeAttribute('src'); document.body.style.overflow = ''; }
  $$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.zoom; lbImg.alt = $('img', b).alt; lb.hidden = false; document.body.style.overflow = 'hidden';
  }));
  lb.addEventListener('click', e => { if (e.target !== lbImg) closeLb(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  /* ---------- videos: one at a time ---------- */
  const vids = $$('[data-video]');
  vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));
})();
