/* Interactive "Sales & margin overview" report (Power BI-style) driven by BCData. */
(function (global) {
  'use strict';
  const D = global.BCData;
  const NS = 'http://www.w3.org/2000/svg';

  const LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7d6a"/><stop offset="1" stop-color="#14473c"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="13" fill="url(#cg)"/><circle cx="24" cy="24" r="11" fill="none" stroke="#fff" stroke-width="3.4" stroke-dasharray="52 20" stroke-linecap="round" transform="rotate(35 24 24)"/><circle cx="35" cy="14" r="3.4" fill="#f59e0b"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const CHEV = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6 8 10.5 12.5 6"/></svg>';

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function svg(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function niceMax(v) {
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * pow >= v) return m * pow;
    return v;
  }

  function mount(root, opts) {
    opts = opts || {};
    const animate = !opts.static;
    const state = {
      period: opts.period || 'all', terr: opts.terr || 'all', country: opts.country || 'all',
      cat: opts.cat || 'all', theme: opts.theme || 'light'
    };
    root.innerHTML = '';
    root.classList.add('rpt');
    root.dataset.theme = state.theme;

    const periodLabel = () => D.PERIODS.find(p => p.id === state.period).label;
    const syncText = opts.syncText || 'Synced from Business Central · 2 min ago';

    // --- header
    const head = el('section', 'rpt-card rpt-head');
    head.innerHTML =
      '<div class="rpt-brand"><span class="rpt-logo">' + LOGO + '</span><span class="rpt-brand-text"><b>CRONUS</b><b>USA, Inc.</b></span></div>' +
      '<div class="rpt-head-main"><h2 class="rpt-title">Sales &amp; margin overview</h2>' +
      '<p class="rpt-sub" data-sub></p></div>' +
      '<span class="rpt-sync" title="Business Central data mirrored into Fabric"><i></i>' + syncText + '</span>' +
      '<button class="rpt-theme" type="button" aria-label="Toggle dark mode" data-theme-btn>' + MOON + '</button>';
    root.appendChild(head);

    // --- filters
    const filters = el('section', 'rpt-card rpt-filters');
    function makeSelect(key, label, options) {
      const wrap = el('label', 'rpt-select');
      wrap.innerHTML = '<span class="rpt-select-label">' + label + '</span>';
      const sel = el('select');
      options.forEach(o => { const op = el('option'); op.value = o.v; op.textContent = o.t; sel.appendChild(op); });
      sel.value = state[key];
      sel.addEventListener('change', () => { state[key] = sel.value; update(); });
      wrap.appendChild(sel);
      wrap.insertAdjacentHTML('beforeend', '<span class="rpt-chev">' + CHEV + '</span>');
      wrap._sel = sel;
      return wrap;
    }
    const selPeriod = makeSelect('period', 'Posting date', D.PERIODS.map(p => ({ v: p.id, t: p.label })));
    const selTerr = makeSelect('terr', 'Territory', [{ v: 'all', t: 'All' }].concat(D.territoryList().map(t => ({ v: t, t: t }))));
    const selCountry = makeSelect('country', 'Country/Region', [{ v: 'all', t: 'All' }].concat(D.countryList().map(c => ({ v: c, t: c }))));
    const clear = el('button', 'rpt-clear', 'Clear filters'); clear.type = 'button';
    clear.addEventListener('click', () => { state.period = 'all'; state.terr = 'all'; state.country = 'all'; state.cat = 'all'; update(); });
    filters.append(selPeriod, selTerr, selCountry, clear);
    root.appendChild(filters);

    // --- KPIs
    const kpis = el('section', 'rpt-kpis');
    const KPI_DEFS = [
      { id: 'sales', label: 'Sales', cls: 'rpt-kpi-primary' },
      { id: 'profit', label: 'Gross profit' },
      { id: 'margin', label: 'Gross margin' },
      { id: 'orders', label: 'Orders' }
    ];
    const kpiEls = {};
    KPI_DEFS.forEach(k => {
      const c = el('div', 'rpt-card rpt-kpi ' + (k.cls || ''));
      c.innerHTML = '<span class="rpt-kpi-label">' + k.label + '</span><b class="rpt-kpi-value">0</b><span class="rpt-kpi-delta"></span>';
      kpiEls[k.id] = c; kpis.appendChild(c);
    });
    root.appendChild(kpis);

    // --- trend
    const trend = el('section', 'rpt-card rpt-trend');
    trend.innerHTML = '<h3 class="rpt-h">Monthly sales</h3><div class="rpt-trend-body"></div><div class="rpt-tip" hidden></div>';
    root.appendChild(trend);

    // --- bars
    const row = el('div', 'rpt-row');
    const catCard = el('section', 'rpt-card rpt-bars');
    catCard.innerHTML = '<h3 class="rpt-h">Sales by item category</h3><div class="rpt-bars-body" data-cats></div>';
    const terrCard = el('section', 'rpt-card rpt-bars');
    terrCard.innerHTML = '<h3 class="rpt-h">Sales by territory</h3><div class="rpt-bars-body" data-terrs></div>';
    row.append(catCard, terrCard);
    root.appendChild(row);

    head.querySelector('[data-theme-btn]').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = state.theme;
      head.querySelector('[data-theme-btn]').innerHTML = state.theme === 'dark' ? SUN : MOON;
    });

    // ---- rendering
    let lastMonths = null, lastWidth = 0;
    const prevKpi = {};
    function setKpi(id, target, formatter) {
      const node = kpiEls[id].querySelector('.rpt-kpi-value');
      const from = prevKpi[id] == null ? 0 : prevKpi[id];
      prevKpi[id] = target;
      if (!animate) { node.textContent = formatter(target); return; }
      const start = performance.now(), dur = 450;
      cancelAnimationFrame(node._raf);
      (function tick(now) {
        const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
        node.textContent = formatter(from + (target - from) * e);
        if (p < 1) node._raf = requestAnimationFrame(tick);
      })(start);
    }

    function renderTrend(months) {
      const body = trend.querySelector('.rpt-trend-body');
      body.innerHTML = '';
      const W = Math.max(300, body.clientWidth || 1400), H = 270, L = 48, R = 18, T = 14, B = 34;
      lastMonths = months; lastWidth = W;
      const maxV = niceMax(Math.max.apply(null, months.map(m => m.sales)) * 1.02);
      const x = i => L + (months.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (months.length - 1));
      const y = v => T + (H - T - B) * (1 - v / maxV);
      const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'rpt-trend-svg', role: 'img', 'aria-label': 'Monthly sales line chart' });
      for (let i = 0; i <= 4; i++) {
        const v = maxV * i / 4, yy = y(v);
        s.appendChild(svg('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'rpt-grid' }));
        const tx = svg('text', { x: L - 10, y: yy + 4, class: 'rpt-axis', 'text-anchor': 'end' });
        tx.textContent = D.fmtMoney(v, v >= 1e6 ? 1 : 0).replace('.0M', 'M');
        s.appendChild(tx);
      }
      const every = months.length > 24 ? 3 : months.length > 8 ? 2 : 1;
      months.forEach((m, i) => {
        if (i % every !== 0) return;
        s.appendChild(svg('line', { x1: x(i), x2: x(i), y1: T, y2: H - B, class: 'rpt-grid rpt-grid-v' }));
        const tx = svg('text', { x: x(i), y: H - 10, class: 'rpt-axis', 'text-anchor': 'middle' });
        tx.textContent = D.MONTH_NAMES[m.m] + ' ' + String(m.y).slice(2);
        s.appendChild(tx);
      });
      const pts = months.map((m, i) => x(i).toFixed(1) + ',' + y(m.sales).toFixed(1));
      const area = svg('path', { d: 'M' + x(0) + ',' + (H - B) + ' L' + pts.join(' L') + ' L' + x(months.length - 1) + ',' + (H - B) + ' Z', class: 'rpt-area' });
      const line = svg('polyline', { points: pts.join(' '), class: 'rpt-line', fill: 'none' });
      s.append(area, line);
      const dot = svg('circle', { r: 6, class: 'rpt-dot', cx: 0, cy: 0, visibility: 'hidden' });
      const cross = svg('line', { y1: T, y2: H - B, class: 'rpt-cross', x1: 0, x2: 0, visibility: 'hidden' });
      s.append(cross, dot);
      body.appendChild(s);

      const tip = trend.querySelector('.rpt-tip');
      const move = ev => {
        const rect = s.getBoundingClientRect();
        const px = (ev.clientX - rect.left) / rect.width * W;
        let idx = Math.round((px - L) / ((W - L - R) / Math.max(1, months.length - 1)));
        idx = Math.max(0, Math.min(months.length - 1, idx));
        const m = months[idx];
        cross.setAttribute('x1', x(idx)); cross.setAttribute('x2', x(idx));
        dot.setAttribute('cx', x(idx)); dot.setAttribute('cy', y(m.sales));
        cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
        tip.hidden = false;
        tip.innerHTML = '<b>' + D.MONTH_NAMES[m.m] + ' ' + m.y + '</b><span>Sales ' + D.fmtMoney(m.sales, 2) + '</span><span>Gross profit ' + D.fmtMoney(m.profit, 2) + '</span>';
        const cardRect = trend.getBoundingClientRect();
        const tx = rect.left - cardRect.left + x(idx) / W * rect.width;
        tip.style.left = Math.min(Math.max(tx + 14, 10), cardRect.width - 170) + 'px';
        tip.style.top = (rect.top - cardRect.top + 6) + 'px';
      };
      s.addEventListener('pointermove', move);
      s.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); });
    }

    function renderBars(container, groups, selectedKey, onPick, maxOverride) {
      const max = maxOverride || Math.max.apply(null, groups.map(g => g.sales)) || 1;
      if (!container._built || container._keys !== groups.map(g => g.key).join('|')) {
        container.innerHTML = '';
        groups.forEach(g => {
          const r = el('button', 'rpt-bar');
          r.type = 'button';
          r.innerHTML = '<span class="rpt-bar-label"></span><span class="rpt-bar-track"><span class="rpt-bar-fill"></span></span><span class="rpt-bar-val"></span>';
          r.dataset.key = g.key;
          r.addEventListener('click', () => onPick(r.dataset.key));
          container.appendChild(r);
        });
        container._built = true; container._keys = groups.map(g => g.key).join('|');
      }
      Array.from(container.children).forEach((r, i) => {
        const g = groups[i];
        r.querySelector('.rpt-bar-label').textContent = g.key;
        const fill = r.querySelector('.rpt-bar-fill');
        fill.style.width = Math.max(0.8, g.sales / max * 100) + '%';
        r.querySelector('.rpt-bar-val').textContent = D.fmtMoney(g.sales, 1);
        r.classList.toggle('is-selected', selectedKey !== 'all' && selectedKey === g.key);
        r.classList.toggle('is-dim', selectedKey !== 'all' && selectedKey !== g.key);
        r.setAttribute('aria-pressed', selectedKey === g.key ? 'true' : 'false');
        r.title = g.key + ' · Sales ' + D.fmtMoney(g.sales, 2) + ' · Gross margin ' + D.fmtPct(g.margin);
      });
    }

    function update() {
      selPeriod._sel.value = state.period; selTerr._sel.value = state.terr; selCountry._sel.value = state.country;
      const all = D.filter({ period: state.period, terr: state.terr, country: state.country, cat: state.cat });
      const tot = D.totals(all);
      setKpi('sales', tot.sales, v => D.fmtMoney(v, 1));
      setKpi('profit', tot.profit, v => D.fmtMoney(v, 1));
      setKpi('margin', tot.margin, v => D.fmtPct(v));
      setKpi('orders', tot.orders, v => D.fmtInt(v));
      KPI_DEFS.forEach(k => { kpiEls[k.id].querySelector('.rpt-kpi-delta').textContent = ''; });

      const months = D.byMonth(all);
      renderTrend(months.length ? months : [{ ym: 0, y: 2024, m: 0, sales: 0, profit: 0 }]);

      const catRows = D.filter({ period: state.period, terr: state.terr, country: state.country, cat: 'all' });
      const cats = D.group(catRows, r => r.cat, (a, b) => b.sales - a.sales);
      renderBars(catCard.querySelector('[data-cats]'), cats, state.cat, k => { state.cat = state.cat === k ? 'all' : k; update(); });

      const terrRows = D.filter({ period: state.period, terr: 'all', country: state.country, cat: state.cat });
      const terrs = D.group(terrRows, r => r.terr, (a, b) => b.sales - a.sales);
      renderBars(terrCard.querySelector('[data-terrs]'), terrs, state.terr, k => { state.terr = state.terr === k ? 'all' : k; update(); });

      const bits = ['Posting date: <b>' + periodLabel() + '</b>',
        'Territory: <b>' + (state.terr === 'all' ? 'All territories' : state.terr) + '</b>',
        'Country/Region: <b>' + (state.country === 'all' ? 'All countries' : state.country) + '</b>'];
      if (state.cat !== 'all') bits.push('Item category: <b>' + state.cat + '</b>');
      head.querySelector('[data-sub]').innerHTML = bits.join(' · ');
      clear.hidden = state.period === 'all' && state.terr === 'all' && state.country === 'all' && state.cat === 'all';
    }

    update();
    if (global.ResizeObserver) {
      new ResizeObserver(() => {
        const w = trend.querySelector('.rpt-trend-body').clientWidth;
        if (lastMonths && Math.abs(w - lastWidth) > 4) { lastWidth = w; renderTrend(lastMonths); }
      }).observe(trend);
    }
    return {
      state,
      set(patch) { Object.assign(state, patch); update(); },
      setTheme(t) { state.theme = t; root.dataset.theme = t; head.querySelector('[data-theme-btn]').innerHTML = t === 'dark' ? SUN : MOON; }
    };
  }

  global.BCReport = { mount };
})(window);
