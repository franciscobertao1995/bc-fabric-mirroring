/* Microsoft 365 Copilot-style Q&A on the same Business Central data (answers are computed from BCData). */
(function (global) {
  'use strict';
  const D = global.BCData;

  const ICON_COPILOT = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="cpA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d8cff"/><stop offset=".45" stop-color="#7a5cf0"/><stop offset=".8" stop-color="#e45bb6"/><stop offset="1" stop-color="#ff9a4d"/></linearGradient><linearGradient id="cpB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ad0c3"/><stop offset="1" stop-color="#2d8cff"/></linearGradient></defs><path d="M9 29c-3.4-1.6-4.6-6-2.2-10l5.7-9.7c1.6-2.8 4.4-3.6 6.7-2.2 1.8 1.1 2.4 3 1.6 5.2L19 19h7.6c3.3 0 5 3 3.4 5.8l-2.6 4.5c-1.3 2.2-3.5 3.2-5.9 2.4z" fill="url(#cpA)"/><path d="M9.2 29.3c3.7 2.2 8.2 1.5 10.7-1.8l4.1-5.6-6.4-2.8-5.4 7.6c-.9 1.3-1.8 2-3 2.6z" fill="url(#cpB)" opacity=".9"/></svg>';
  const ICON_REPORT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1a4a3f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 17v-5M12 17V8M16 17v-3"/></svg>';
  const ICON_DB = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5b43c6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>';
  const ACTIONS = '<div class="m-actions"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11v9H4v-9zM7 11l4-8c1.5 0 2.5 1.3 2 2.7L12.4 9H19a2 2 0 0 1 2 2.3l-1.2 6.6A2 2 0 0 1 17.8 20H7"/></svg><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 13V4h3v9zM17 13l-4 8c-1.5 0-2.5-1.3-2-2.7l.6-3.3H5a2 2 0 0 1-2-2.3l1.2-6.6A2 2 0 0 1 6.2 4H17"/></svg><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="m8.2 10.9 7.6-3.8M8.2 13.1l7.6 3.8"/></svg></div>';

  const money = v => '$' + D.fmtMoney(v, 1);
  const rows = (y, m0, m1) => D.records.filter(r => r.y === y && r.m >= m0 && r.m <= m1);
  const pct = v => (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + '%';

  function bars(items, opts) {
    opts = opts || {};
    const max = Math.max.apply(null, items.map(i => i.value)) * (opts.headroom || 1.0) || 1;
    return '<div class="m-bars">' + items.map(i =>
      '<div class="m-bar"><span class="l">' + i.label + '</span><span class="t"><span class="f' + (opts.alt ? ' alt' : '') + '" data-w="' + (i.value / max * 100).toFixed(1) + '"></span></span><span class="v">' + i.text + '</span></div>'
    ).join('') + '</div>';
  }
  function card(title, tag, inner) {
    return '<div class="m-card"><div class="m-card-head"><h4>' + title + '</h4><span>' + tag + '</span></div>' + inner + '</div>';
  }
  const SOURCES = '<div class="m-src"><span>Sources</span><span class="m-chip">' + ICON_REPORT + 'Sales &amp; margin overview</span><span class="m-chip">' + ICON_DB + 'Business Central · CRONUS USA, Inc.</span></div>';
  function wrap(html) { return { reason: 'Looked at “Sales &amp; margin overview” · Business Central data in Fabric', html: html + SOURCES + ACTIONS }; }

  const QUESTIONS = [
    {
      id: 'q3-categories',
      short: 'Top categories last quarter & margin by region',
      text: 'Which item categories drove the most sales last quarter, and how does gross margin compare by region?',
      answer() {
        const q3 = rows(2026, 6, 8), q2 = rows(2026, 3, 5);
        const t3 = D.totals(q3), t2 = D.totals(q2);
        const cats = D.group(q3, r => r.cat, (a, b) => b.sales - a.sales);
        const terrs = D.group(q3, r => r.terr, (a, b) => b.margin - a.margin);
        const top3 = cats.slice(0, 3), share = top3.reduce((a, c) => a + c.sales, 0) / t3.sales;
        const best = terrs[0], worst = terrs[terrs.length - 1];
        const html =
          '<div class="m-text"><p>Last quarter (<b>Q3 2026, Jul–Sep</b>) you booked <b>' + money(t3.sales) + '</b> in sales at a <b>' + D.fmtPct(t3.margin) + '</b> gross margin, ' + pct(t3.sales / t2.sales - 1) + ' vs Q2.</p>' +
          '<p><b>' + top3[0].key + '</b> (' + money(top3[0].sales) + '), <b>' + top3[1].key + '</b> (' + money(top3[1].sales) + ') and <b>' + top3[2].key + '</b> (' + money(top3[2].sales) + ') drove <b>' + Math.round(share * 100) + '%</b> of sales.</p>' +
          '<p>By region, gross margin was highest in <b>' + best.key + ' (' + D.fmtPct(best.margin) + ')</b> and lowest in <b>' + worst.key + ' (' + D.fmtPct(worst.margin) + ')</b>, a spread of ' + ((best.margin - worst.margin) * 100).toFixed(1) + ' points.</p></div>' +
          card('Q3 2026 at a glance', 'Source: Business Central via Fabric',
            '<div class="m-grid"><div><div class="m-card-head"><h4 style="font-weight:500;color:#756f8c">Sales by item category</h4></div>' +
            bars(cats.map(c => ({ label: c.key, value: c.sales, text: money(c.sales) }))) + '</div>' +
            '<div><div class="m-card-head"><h4 style="font-weight:500;color:#756f8c">Gross margin by territory</h4></div>' +
            bars(terrs.map(t => ({ label: t.key, value: t.margin, text: D.fmtPct(t.margin) })), { alt: true, headroom: 1.08 }) + '</div></div>');
        return wrap(html);
      }
    },
    {
      id: 'trend',
      short: 'Sales trend: 2026 vs 2025',
      text: 'How are monthly sales trending in 2026 compared with 2025?',
      answer() {
        const a25 = rows(2025, 0, 10), a26 = rows(2026, 0, 10);
        const t25 = D.totals(a25), t26 = D.totals(a26);
        const m25 = D.byMonth(a25), m26 = D.byMonth(a26);
        const bestIdx = m26.reduce((bi, m, i) => m.sales > m26[bi].sales ? i : bi, 0);
        const max = Math.max.apply(null, m25.concat(m26).map(m => m.sales));
        const cols = m26.map((m, i) =>
          '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:0"><div style="display:flex;align-items:flex-end;gap:3px;height:120px;width:100%;justify-content:center">' +
          '<span style="display:block;width:38%;background:#cfc6ee;border-radius:3px 3px 0 0;height:' + (m25[i].sales / max * 100).toFixed(1) + '%"></span>' +
          '<span style="display:block;width:38%;background:#1a4a3f;border-radius:3px 3px 0 0;height:' + (m.sales / max * 100).toFixed(1) + '%"></span></div>' +
          '<span style="font-size:.68em;color:#756f8c">' + D.MONTH_NAMES[m.m] + '</span></div>').join('');
        const html =
          '<div class="m-text"><p>Year to date (Jan–Nov), sales are <b>' + money(t26.sales) + '</b> in 2026 vs <b>' + money(t25.sales) + '</b> in 2025: <b>' + pct(t26.sales / t25.sales - 1) + '</b>. Gross margin is <b>' + D.fmtPct(t26.margin) + '</b> (' + D.fmtPct(t25.margin) + ' last year).</p>' +
          '<p>The strongest month was <b>' + D.MONTH_NAMES[m26[bestIdx].m] + ' 2026</b> at ' + money(m26[bestIdx].sales) + '.</p></div>' +
          card('Monthly sales, Jan–Nov', '<span style="color:#9a8fd0">■</span> 2025 &nbsp; <span style="color:#1a4a3f">■</span> 2026', '<div style="display:flex;gap:4px;align-items:flex-end">' + cols + '</div>');
        return wrap(html);
      }
    },
    {
      id: 'low-margin',
      short: 'Where are we losing margin?',
      text: 'Which territory has the lowest gross margin this year, and which item category is dragging it down?',
      answer() {
        const y = rows(2026, 0, 10);
        const terrs = D.group(y, r => r.terr, (a, b) => a.margin - b.margin);
        const low = terrs[0];
        const cats = D.group(y.filter(r => r.terr === low.key), r => r.cat, (a, b) => a.margin - b.margin);
        const overall = D.totals(y).margin;
        const html =
          '<div class="m-text"><p><b>' + low.key + '</b> has the lowest gross margin in 2026 YTD at <b>' + D.fmtPct(low.margin) + '</b>, ' + ((overall - low.margin) * 100).toFixed(1) + ' points below the company average of ' + D.fmtPct(overall) + '.</p>' +
          '<p>Within ' + low.key + ', <b>' + cats[0].key + '</b> is the main drag at ' + D.fmtPct(cats[0].margin) + ' margin on ' + money(cats[0].sales) + ' of sales. <b>' + cats[cats.length - 1].key + '</b> is the healthiest at ' + D.fmtPct(cats[cats.length - 1].margin) + '.</p></div>' +
          card('Gross margin by item category · ' + low.key, '2026 YTD', bars(cats.map(c => ({ label: c.key, value: c.margin, text: D.fmtPct(c.margin) })), { alt: true, headroom: 1.08 }));
        return wrap(html);
      }
    },
    {
      id: 'growth',
      short: 'Fastest-growing territories',
      text: 'Which territories are growing fastest in 2026 versus 2025?',
      answer() {
        const g25 = D.group(rows(2025, 0, 10), r => r.terr), g26 = D.group(rows(2026, 0, 10), r => r.terr);
        const list = g26.map(g => {
          const p = g25.find(x => x.key === g.key);
          return { key: g.key, growth: g.sales / p.sales - 1, sales: g.sales };
        }).sort((a, b) => b.growth - a.growth);
        const html =
          '<div class="m-text"><p><b>' + list[0].key + '</b> is growing fastest at <b>' + pct(list[0].growth) + '</b> year to date (' + money(list[0].sales) + '), followed by <b>' + list[1].key + '</b> (' + pct(list[1].growth) + ') and <b>' + list[2].key + '</b> (' + pct(list[2].growth) + ').</p>' +
          '<p><b>' + list[list.length - 1].key + '</b> is the slowest at ' + pct(list[list.length - 1].growth) + '.</p></div>' +
          card('Sales growth by territory', '2026 vs 2025, Jan–Nov', bars(list.map(l => ({ label: l.key, value: Math.max(l.growth, 0.001), text: pct(l.growth) })), { headroom: 1.05 }));
        return wrap(html);
      }
    }
  ];

  function userBubble(text) { return '<div class="m-user">' + text + '</div>'; }
  function aiBlock(ans, withReason) {
    return '<div class="m-ai"><div class="m-avatar">' + ICON_COPILOT + '</div><div class="m-ai-body">' +
      '<div class="m-ai-name">Copilot</div>' +
      (withReason ? '<div class="m-reason"><i class="dot"></i>' + ans.reason + '</div>' : '') + ans.html + '</div></div>';
  }
  function growBars(root, animate) {
    root.querySelectorAll('.f[data-w]').forEach(f => {
      if (!animate) { f.style.transition = 'none'; f.style.width = f.dataset.w + '%'; return; }
      requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = f.dataset.w + '%'; }));
    });
  }

  /* static conversation for the screenshot mockup */
  function renderStatic(col, qid) {
    const q = QUESTIONS.find(x => x.id === qid) || QUESTIONS[0];
    const follow = QUESTIONS.filter(x => x.id !== q.id).slice(0, 3).map(x => '<span class="m-chip">' + x.text.replace(/^(.{64}).+$/, '$1…') + '</span>').join('');
    col.innerHTML = userBubble(q.text) + aiBlock(q.answer(), true).replace(/(<\/div><\/div>)$/, '<div class="m-follow">' + follow + '</div>$1');
    growBars(col, false);
  }

  /* live widget */
  function mountWidget(root) {
    root.classList.add('cw');
    root.innerHTML =
      '<div class="cw-top"><div class="cw-brand">' + ICON_COPILOT + 'Microsoft 365 Copilot</div><span class="cw-tag">Demo · answers computed from illustrative BC data</span></div>' +
      '<div class="cw-body" data-body></div>' +
      '<div class="cw-chips" data-chips></div>' +
      '<div class="m-composer"><span class="ph" data-ph>Pick a question to ask your Business Central data</span><span class="m-send"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></span></div>';
    const body = root.querySelector('[data-body]'), chips = root.querySelector('[data-chips]'), ph = root.querySelector('[data-ph]');
    const PLACEHOLDER = ph.textContent;
    let busy = false;

    function empty() {
      body.innerHTML = '<div class="cw-empty"><div style="width:54px;height:54px;margin:0 auto">' + ICON_COPILOT + '</div><h4>What would you like to know?</h4><p>Ask anything about your Business Central sales and margin.</p></div>';
    }
    empty();
    QUESTIONS.forEach(q => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'm-chip'; b.textContent = q.short;
      b.addEventListener('click', () => ask(q, b));
      chips.appendChild(b);
    });
    const reset = document.createElement('button');
    reset.type = 'button'; reset.className = 'm-chip'; reset.textContent = '↺ Clear chat';
    reset.addEventListener('click', () => { if (!busy) { empty(); ph.textContent = PLACEHOLDER; } });
    chips.appendChild(reset);

    function typeInto(text, done) {
      ph.textContent = ''; ph.style.color = '#231a45';
      let i = 0;
      const t = setInterval(() => {
        ph.textContent = text.slice(0, ++i);
        if (i >= text.length) { clearInterval(t); setTimeout(done, 280); }
      }, 14);
    }
    function ask(q) {
      if (busy) return; busy = true;
      chips.querySelectorAll('button').forEach(b => b.disabled = true);
      typeInto(q.text, () => {
        ph.textContent = PLACEHOLDER; ph.style.color = '';
        if (body.querySelector('.cw-empty')) body.innerHTML = '<div class="m-col"></div>';
        const col = body.querySelector('.m-col') || body.appendChild(Object.assign(document.createElement('div'), { className: 'm-col' }));
        col.insertAdjacentHTML('beforeend', '<div class="fade-in">' + userBubble(q.text) + '</div>');
        const holder = document.createElement('div');
        holder.className = 'm-ai fade-in';
        holder.innerHTML = '<div class="m-avatar">' + ICON_COPILOT + '</div><div class="m-ai-body"><div class="m-ai-name">Copilot</div><div class="cw-typing"><i></i><i></i><i></i></div></div>';
        col.appendChild(holder);
        body.scrollTop = body.scrollHeight;
        setTimeout(() => {
          const ans = q.answer();
          holder.outerHTML = '<div class="fade-in" data-new>' + aiBlock(ans, true) + '</div>';
          const fresh = col.querySelector('[data-new]'); fresh.removeAttribute('data-new');
          growBars(fresh, true);
          body.scrollTop = fresh.offsetTop - 12;
          busy = false;
          chips.querySelectorAll('button').forEach(b => b.disabled = false);
        }, 1300);
      });
    }
  }

  global.BCCopilot = { QUESTIONS, renderStatic, mountWidget, ICON_COPILOT };
})(window);
