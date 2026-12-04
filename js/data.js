/* Illustrative Business Central sales dataset (CRONUS USA, Inc. style demo data).
   Deterministic (seeded) so the page, screenshots and Copilot answers always agree. */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CATEGORIES = [
    { id: 'Desks',             share: 0.24, margin: 0.335, aov: 5200 },
    { id: 'Chairs',            share: 0.22, margin: 0.290, aov: 2100 },
    { id: 'Conference tables', share: 0.20, margin: 0.365, aov: 7800 },
    { id: 'Storage',           share: 0.15, margin: 0.305, aov: 3100 },
    { id: 'Lighting',          share: 0.10, margin: 0.410, aov: 1250 },
    { id: 'Accessories',       share: 0.09, margin: 0.455, aov: 640 }
  ];

  const TERRITORIES = [
    { id: 'West',    country: 'United States',  weight: 1.00, mAdj:  0.012 },
    { id: 'East',    country: 'United States',  weight: 0.90, mAdj:  0.004 },
    { id: 'Central', country: 'United States',  weight: 0.65, mAdj: -0.006 },
    { id: 'South',   country: 'United States',  weight: 0.70, mAdj: -0.010 },
    { id: 'Canada',  country: 'Canada',         weight: 0.35, mAdj:  0.000 },
    { id: 'Europe',  country: 'United Kingdom', weight: 0.30, mAdj: -0.020 },
    { id: 'Europe',  country: 'Germany',        weight: 0.25, mAdj: -0.015 }
  ];
  const WEIGHT_TOTAL = TERRITORIES.reduce((a, t) => a + t.weight, 0);

  const SEASON = [0.86, 0.90, 1.00, 1.02, 1.04, 1.06, 1.00, 0.98, 1.10, 1.10, 1.16, 1.20];
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const FIRST_YEAR = 2024;
  const LAST = { y: 2026, m: 10 }; // Nov 2026 is the latest synced month

  const rnd = mulberry32(20261204);
  const records = [];
  let t = 0;
  for (let y = FIRST_YEAR; y <= LAST.y; y++) {
    for (let m = 0; m < 12; m++) {
      if (y === LAST.y && m > LAST.m) break;
      const growth = Math.pow(1.011, t);
      const monthTotal = 1.5e6 * growth * SEASON[m];
      for (const c of CATEGORIES) {
        for (const tr of TERRITORIES) {
          const noise = 0.80 + rnd() * 0.40;
          const spike = rnd() > 0.965 ? 1.35 : 1;
          const sales = monthTotal * c.share * (tr.weight / WEIGHT_TOTAL) * noise * spike;
          const margin = c.margin + tr.mAdj + (rnd() - 0.5) * 0.03;
          const orders = Math.max(1, Math.round(sales / (c.aov * (0.85 + rnd() * 0.3))));
          records.push({
            y, m, ym: y * 12 + m,
            cat: c.id, terr: tr.id, country: tr.country,
            sales: sales,
            profit: sales * margin,
            orders: orders
          });
        }
      }
      t++;
    }
  }

  const PERIODS = [
    { id: 'all',     label: 'All dates',  test: () => true },
    { id: 'fy2024',  label: 'FY2024',     test: r => r.y === 2024 },
    { id: 'fy2025',  label: 'FY2025',     test: r => r.y === 2025 },
    { id: 'fy2026',  label: 'FY2026 YTD', test: r => r.y === 2026 },
    { id: 'q3-2026', label: 'Q3 2026',    test: r => r.y === 2026 && r.m >= 6 && r.m <= 8 }
  ];

  function filter(f) {
    f = f || {};
    const p = PERIODS.find(x => x.id === (f.period || 'all')) || PERIODS[0];
    return records.filter(r =>
      p.test(r) &&
      (!f.terr || f.terr === 'all' || r.terr === f.terr) &&
      (!f.country || f.country === 'all' || r.country === f.country) &&
      (!f.cat || f.cat === 'all' || r.cat === f.cat));
  }

  function totals(rows) {
    let sales = 0, profit = 0, orders = 0;
    for (const r of rows) { sales += r.sales; profit += r.profit; orders += r.orders; }
    return { sales, profit, orders, margin: sales ? profit / sales : 0 };
  }

  function group(rows, keyFn, sortFn) {
    const map = new Map();
    for (const r of rows) {
      const k = keyFn(r);
      const g = map.get(k) || { key: k, sales: 0, profit: 0, orders: 0 };
      g.sales += r.sales; g.profit += r.profit; g.orders += r.orders;
      map.set(k, g);
    }
    const out = Array.from(map.values());
    out.forEach(g => { g.margin = g.sales ? g.profit / g.sales : 0; });
    if (sortFn) out.sort(sortFn);
    return out;
  }

  function byMonth(rows) {
    return group(rows, r => r.ym, (a, b) => a.key - b.key).map(g => ({
      ym: g.key, y: Math.floor(g.key / 12), m: g.key % 12, sales: g.sales, profit: g.profit
    }));
  }

  function fmtMoney(v, digits) {
    const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(digits == null ? 1 : digits) + 'B';
    if (a >= 1e6) return (v / 1e6).toFixed(digits == null ? 1 : digits) + 'M';
    if (a >= 1e3) return (v / 1e3).toFixed(digits == null ? 0 : digits) + 'K';
    return v.toFixed(0);
  }
  const fmtInt = v => Math.round(v).toLocaleString('en-US');
  const fmtPct = v => (v * 100).toFixed(1) + '%';

  global.BCData = {
    records, CATEGORIES, TERRITORIES, PERIODS, MONTH_NAMES, LAST,
    filter, totals, group, byMonth, fmtMoney, fmtInt, fmtPct,
    territoryList: () => Array.from(new Set(TERRITORIES.map(t => t.id))),
    countryList: () => Array.from(new Set(TERRITORIES.map(t => t.country)))
  };
})(window);
