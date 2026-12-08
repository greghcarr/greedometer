// A small stand-in for the Claude dashboard runtime, so the G.R.E.E.D.O.M.E.T.E.R. page runs on GitHub Pages
// (Greg, 2026-12-08). Written for this page only; it is not Claude's code. It gives the page the four things it uses:
//
//   dash.data(id)          { status: 'loading' | 'ok' | 'error', data } for a dataset or a calc. The first call
//                          for a dataset starts its download (window.DASH_CONFIG.datasets[id], a JSON file whose
//                          rows are in .rows).
//   dash.calc(id, spec)    a dataset worked out from others: spec.inputs (ids) and spec.fn(...inputData).
//   dash.draw(name, def)   registers a drawing for every [data-draw="name"] element and draws it. def is a
//                          function (el) or { mount(el), update(el, made), unmount(el, made) }.
//   dash.draw(name)        draws it again.
//   dash.colors            the series colors.
//
// Whenever a dataset arrives or fails, every drawing is drawn again (once per frame): the drawings check
// dash.data themselves and show a placeholder until what they need is in.
(function () {
  const cfg = window.DASH_CONFIG || {};
  const files = cfg.datasets || {};
  const sets = new Map(); // id -> { status, data }
  const calcs = new Map(); // id -> { spec, inputs: [data...], value }
  const draws = new Map(); // name -> def
  const made = new WeakMap(); // element -> what mount returned
  const mounted = new WeakSet();
  let ready = document.readyState !== 'loading';
  let queued = 0;

  const LOADING = Object.freeze({ status: 'loading', data: undefined });
  const ERROR = Object.freeze({ status: 'error', data: undefined });

  const load = (id) => {
    const url = files[id];
    if (!url) { sets.set(id, ERROR); return; }
    sets.set(id, LOADING);
    fetch(url, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(url + ': ' + r.status); return r.json(); })
      .then((j) => { sets.set(id, { status: 'ok', data: Array.isArray(j) ? j : (j.rows || []) }); })
      .catch((e) => { console.error('dash: could not load', id, e); sets.set(id, ERROR); })
      .then(redrawAll);
  };

  const calcData = (id) => {
    const c = calcs.get(id);
    const ins = c.spec.inputs.map((i) => data(i));
    if (ins.some((d) => d.status === 'error')) return ERROR;
    if (ins.some((d) => d.status !== 'ok')) return LOADING;
    const raw = ins.map((d) => d.data);
    if (!c.inputs || raw.some((d, k) => d !== c.inputs[k])) {
      c.inputs = raw;
      try { c.value = { status: 'ok', data: c.spec.fn(...raw) }; } catch (e) { console.error('dash: calc', id, e); c.value = ERROR; }
    }
    return c.value;
  };

  const data = (id) => {
    if (calcs.has(id)) return calcData(id);
    if (!sets.has(id)) load(id);
    return sets.get(id);
  };

  // A drawing is drawn again when its element changes width (the charts size themselves from it), at most once a
  // frame. The width it was last drawn at is kept, so a redraw that doesn't change the width doesn't loop.
  const drawnAt = new WeakMap(); // element -> width when last drawn
  const nameOf = new WeakMap(); // element -> drawing name
  const resized = new Set();
  let resizeQueued = 0;
  const ro = 'ResizeObserver' in window ? new ResizeObserver((entries) => {
    entries.forEach((e) => {
      const w = Math.round(e.contentRect.width);
      if (drawnAt.has(e.target) && drawnAt.get(e.target) !== w) resized.add(e.target);
    });
    if (resized.size && !resizeQueued) {
      resizeQueued = requestAnimationFrame(() => {
        resizeQueued = 0;
        const els = [...resized];
        resized.clear();
        els.forEach((el) => { const n = nameOf.get(el); if (n && draws.has(n) && el.isConnected) drawEl(n, draws.get(n), el); });
      });
    }
  }) : null;

  const drawEl = (name, def, el) => {
    if (ro && !nameOf.has(el)) { nameOf.set(el, name); ro.observe(el); }
    drawnAt.set(el, Math.round(el.getBoundingClientRect().width));
    try {
      if (typeof def === 'function') { def(el); return; }
      if (!mounted.has(el)) {
        mounted.add(el);
        if (def.mount) made.set(el, def.mount(el));
      }
      if (def.update) def.update(el, made.get(el));
    } catch (e) { console.error('dash: drawing', name, e); }
  };

  const drawName = (name) => {
    const def = draws.get(name);
    if (!def || !ready) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => drawEl(name, def, el));
  };

  function redrawAll() {
    if (queued) return;
    queued = requestAnimationFrame(() => { queued = 0; draws.forEach((def, name) => drawName(name)); });
  }

  const draw = (name, def) => {
    if (def !== undefined) draws.set(name, def);
    drawName(name);
  };

  const calc = (id, spec) => { calcs.set(id, { spec: { inputs: spec.inputs || [], fn: spec.fn } }); };

  if (!ready) {
    document.addEventListener('DOMContentLoaded', () => { ready = true; draws.forEach((def, name) => drawName(name)); });
  }

  window.dash = {
    data, calc, draw,
    colors: cfg.colors || ['#3987e5', '#e5823c', '#1fa67a', '#a46ee0', '#d65c87', '#c9a227', '#4bb3c4', '#8a8a8a'],
  };
})();
