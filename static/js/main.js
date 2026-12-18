/* OneField project page: interactive parts.
   1. Hero schematic of the embedding space (synthetic points, clearly labelled as a schematic).
   2. Tokenization explainer: one token per neuron (NeRF) and per Gaussian (3DGS).
   3. Retrieval gallery (tiles and cosine scores from Figures 3 and 7 of the paper).
   4. Recall@1 bars (Table 2), part segmentation viewer (Figure 6), BibTeX copy. */
{
const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- colours (resolved from CSS so the canvas follows light/dark) ---------- */
const col = {};
const probe = document.createElement('i');
probe.style.display = 'none';
document.body.append(probe);
function readColors() {
  for (const k of ['ink', 'mute', 'line', 'well', 'nerf', 'gs', 'bg']) {
    probe.style.color = `var(--${k})`;
    col[k] = getComputedStyle(probe).color;
  }
}
function rgba(c, a) {
  const m = c.match(/[\d.]+/g);
  return m && m.length >= 3 ? `rgba(${m[0]},${m[1]},${m[2]},${a})` : c;
}
readColors();
const themeHooks = [];
const retheme = () => { readColors(); themeHooks.forEach(f => f()); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
const themeObs = new MutationObserver(retheme);
themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- seeded random ---------- */
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
const ease = t => t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;

/* =====================================================================
   1. Hero: schematic embedding space
   ===================================================================== */
{
  const CLASSES = ['airplane', 'car', 'chair', 'lamp', 'sofa', 'table', 'watercraft', 'rifle'];
  const C = [[-.62, -.52], [.06, -.62], [.64, -.44], [-.7, .16], [-.1, .02], [.56, .2], [-.38, .66], [.3, .68]];
  const r = rng(11);
  const pts = [];
  CLASSES.forEach((name, ci) => {
    for (let k = 0; k < 12; k++) {
      const bx = C[ci][0] + gauss(r) * .085, by = C[ci][1] + gauss(r) * .075;
      const p = (ci * 3 + 2) % CLASSES.length; // 3DGS clusters land in an unrelated arrangement
      const id = `${ci}-${k}`;
      pts.push({ id, ci, k, rep: 'nerf', ang: 0,
        one: [bx + gauss(r) * .004, by + gauss(r) * .004],
        sep: [-.56 + C[ci][0] * .36 + gauss(r) * .045, C[ci][1] * .86 + gauss(r) * .045] });
      pts.push({ id, ci, k, rep: 'gs', ang: r() * Math.PI,
        one: [bx + gauss(r) * .004, by + gauss(r) * .004],
        sep: [.56 + C[p][0] * .36 + gauss(r) * .045, C[p][1] * .86 + gauss(r) * .045] });
    }
  });
  const twin = new Map();
  for (const p of pts) twin.set(p.id + p.rep, p);

  const cv = $('#field'), ctx = cv.getContext('2d'), tip = $('#field-tip');
  const bSep = $('#mode-sep'), bOne = $('#mode-one');
  let W = 0, H = 0, dpr = 1, t = reduce ? 1 : 0, hover = null, touched = false, raf = 0;

  const pos = p => {
    const e = ease(t);
    const x = p.sep[0] + (p.one[0] - p.sep[0]) * e, y = p.sep[1] + (p.one[1] - p.sep[1]) * e;
    const px = 28, py = 44;
    return [px + (x + 1) / 2 * (W - 2 * px), py + (y + 1) / 2 * (H - py - 30)];
  };

  function mark(p, big) {
    const [x, y] = pos(p);
    const s = big ? 1.7 : 1;
    if (p.rep === 'nerf') {
      ctx.beginPath(); ctx.arc(x, y, 5.6 * s, 0, 7);
      ctx.strokeStyle = col.nerf; ctx.lineWidth = big ? 2.6 : 1.7; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(x, y, 4.3 * s, 2.6 * s, p.ang, 0, 7);
      ctx.fillStyle = rgba(col.gs, big ? 1 : .9); ctx.fill();
    }
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const e = ease(t), fade = 1 - e;
    // dot grid: the space itself
    ctx.fillStyle = rgba(col.mute, .22);
    for (let x = 14; x < W; x += 22) for (let y = 14; y < H; y += 22) ctx.fillRect(x, y, 1.2, 1.2);
    // two separate spaces
    if (fade > .01) {
      ctx.globalAlpha = fade;
      ctx.strokeStyle = rgba(col.mute, .5); ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W / 2, 40); ctx.lineTo(W / 2, H - 16); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '600 14px "Fira Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = col.nerf; ctx.fillText('NeRF encoder space', W * .25, 26);
      ctx.fillStyle = col.gs; ctx.fillText('3DGS encoder space', W * .75, 26);
      ctx.globalAlpha = 1;
    }
    // class labels above each cluster
    ctx.font = '13px "Fira Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
    const groups = new Map();
    for (const p of pts) {
      const key = p.ci + p.rep, [x, y] = pos(p);
      const g = groups.get(key) || { sx: 0, n: 0, my: 1e9, p };
      g.sx += x; g.n++; g.my = Math.min(g.my, y); groups.set(key, g);
    }
    for (const g of groups.values()) {
      const a = g.p.rep === 'nerf' ? 1 : fade;
      if (a < .02) continue;
      ctx.fillStyle = rgba(col.mute, a);
      ctx.fillText(CLASSES[g.p.ci], g.sx / g.n, g.my - 10);
    }
    for (const p of pts) if (p.rep === 'gs') mark(p);
    for (const p of pts) if (p.rep === 'nerf') mark(p);
    if (hover) {
      const o = twin.get(hover.id + (hover.rep === 'nerf' ? 'gs' : 'nerf'));
      const [x1, y1] = pos(hover), [x2, y2] = pos(o);
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      mark(o, true); mark(hover, true);
      tip.style.left = x1 + 'px'; tip.style.top = y1 + 'px';
    }
  }

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    draw();
  }
  const fieldRO = new ResizeObserver(size);
  fieldRO.observe(cv);
  themeHooks.push(draw);

  function go(to) {
    bOne.setAttribute('aria-pressed', String(to === 1));
    bSep.setAttribute('aria-pressed', String(to === 0));
    cancelAnimationFrame(raf);
    if (reduce) { t = to; draw(); return; }
    const from = t, t0 = performance.now(), dur = 1300 * Math.abs(to - from) + 1;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      t = from + (to - from) * k; draw();
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  bSep.addEventListener('click', () => { touched = true; go(0); });
  bOne.addEventListener('click', () => { touched = true; go(1); });
  if (!reduce) {
    bOne.setAttribute('aria-pressed', 'false'); bSep.setAttribute('aria-pressed', 'true');
    const heroIO = new IntersectionObserver(es => {
      if (es[0].isIntersecting) { heroIO.disconnect(); setTimeout(() => { if (!touched) go(1); }, 900); }
    }, { threshold: .4 });
    heroIO.observe(cv);
  }

  function pick(ev) {
    const b = cv.getBoundingClientRect(), mx = ev.clientX - b.left, my = ev.clientY - b.top;
    let best = null, bd = 18 * 18;
    for (const p of pts) {
      const [x, y] = pos(p), d = (x - mx) ** 2 + (y - my) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    if (best !== hover) {
      hover = best;
      if (hover) {
        const name = CLASSES[hover.ci];
        tip.innerHTML = `<b>${esc(name[0].toUpperCase() + name.slice(1))} ${hover.k + 1}</b>, ${hover.rep === 'nerf' ? 'NeRF' : '3DGS'}<br>The dashed line goes to its ${hover.rep === 'nerf' ? '3DGS' : 'NeRF'}`;
        tip.hidden = false;
      } else tip.hidden = true;
      draw();
    }
  }
  cv.addEventListener('pointermove', pick);
  cv.addEventListener('pointerdown', pick);
  cv.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; draw(); });
}

/* =====================================================================
   2. Tokenization explainer
   ===================================================================== */
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};

// --- NeRF: one token per neuron = [incoming row ; outgoing column] ---
{
  const svg = $('#mlp'), strip = $('#nerf-strip'), cap = $('#nerf-cap');
  const sizes = [4, 6, 6, 6, 4];
  const names = ['input', 'hidden layer 1', 'hidden layer 2', 'hidden layer 3', 'output layer'];
  const r = rng(5);
  const Wm = sizes.map((n, l) => l ? Array.from({ length: n }, () => Array.from({ length: sizes[l - 1] }, () => gauss(r) * .55)) : null);
  svg.setAttribute('viewBox', '0 0 400 230');
  const X = l => 44 + l * 78, Y = (n, i) => 108 + (i - (n - 1) / 2) * 31;
  const edges = el('g'), nodes = el('g'), labels = el('g');
  svg.append(edges, nodes, labels);
  const E = []; // E[l][u][v]: edge from neuron v of layer l-1 to neuron u of layer l
  for (let l = 1; l < sizes.length; l++) {
    E[l] = [];
    for (let u = 0; u < sizes[l]; u++) {
      E[l][u] = [];
      for (let v = 0; v < sizes[l - 1]; v++) {
        const ln = el('line', { x1: X(l - 1), y1: Y(sizes[l - 1], v), x2: X(l), y2: Y(sizes[l], u), 'stroke-width': 1 });
        edges.append(ln); E[l][u][v] = ln;
      }
    }
  }
  const N = [];
  sizes.forEach((n, l) => {
    N[l] = [];
    for (let u = 0; u < n; u++) {
      const c = el('circle', { cx: X(l), cy: Y(n, u), r: 8.5, 'stroke-width': 1.6 });
      if (l) {
        c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button');
        c.setAttribute('aria-label', `${names[l]}, neuron ${u + 1}`);
        const go = () => select(l, u);
        c.addEventListener('pointerenter', go); c.addEventListener('focus', go); c.addEventListener('click', go);
      }
      nodes.append(c); N[l][u] = c;
    }
    const t = el('text', { x: X(l), y: 222, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Fira Sans, system-ui, sans-serif' });
    t.textContent = ['input', 'h1', 'h2', 'h3', 'output'][l];
    labels.append(t);
  });
  let sel = [2, 2];
  function paint() {
    const [L, U] = sel;
    labels.setAttribute('fill', col.mute);
    for (let l = 1; l < sizes.length; l++) for (let u = 0; u < sizes[l]; u++) for (let v = 0; v < sizes[l - 1]; v++) {
      const ln = E[l][u][v];
      let s = rgba(col.mute, .18), w = 1;
      if (l === L && u === U) { s = rgba(col.nerf, .35 + .65 * Math.min(1, Math.abs(Wm[l][u][v]))); w = 2.4; }
      if (l === L + 1 && v === U) { s = rgba(getTeal(), .35 + .65 * Math.min(1, Math.abs(Wm[l][u][v]))); w = 2.4; }
      ln.setAttribute('stroke', s); ln.setAttribute('stroke-width', w);
    }
    sizes.forEach((n, l) => N[l].forEach((c, u) => {
      const on = l === L && u === U;
      c.setAttribute('fill', on ? col.nerf : col.bg);
      c.setAttribute('stroke', on ? col.nerf : rgba(col.mute, .8));
      c.setAttribute('r', on ? 10 : 8.5);
    }));
    const inc = Wm[L][U];
    const out = L + 1 < sizes.length ? Wm[L + 1].map(row => row[U]) : null;
    const cell = (c, w) => `<i style="background:${rgba(c, .25 + .75 * Math.min(1, Math.abs(w)))}"></i>`;
    strip.innerHTML =
      `<div class="grp" style="--n:${inc.length}"><div>${inc.map(w => cell(col.nerf, w)).join('')}</div><small>incoming</small></div>` +
      `<div class="grp" style="--n:${out ? out.length : 3}"><div>${out ? out.map(w => cell(getTeal(), w)).join('') : '<i class="empty"></i>'}</div><small>outgoing</small></div>`;
    cap.textContent = out
      ? `Neuron ${U + 1} of ${names[L]}: its ${inc.length} incoming and ${out.length} outgoing weights become one token, so each token follows the structure of the network.`
      : `Neuron ${U + 1} of the ${names[L]}: it has no outgoing weights, so that half of its token stays empty.`;
  }
  function select(l, u) { sel = [l, u]; paint(); }
  paint();
  themeHooks.push(paint);
}
function getTeal() { probe.style.color = 'var(--teal)'; return getComputedStyle(probe).color; }

// --- 3DGS: one token per Gaussian = [mu, opacity, scale, quaternion, colour] in R^14 ---
{
  const svg = $('#splat'), strip = $('#gs-strip'), cap = $('#gs-cap');
  svg.setAttribute('viewBox', '0 0 400 230');
  const r = rng(23);
  // A chair in three-quarter view, built from Gaussians. Panels are filled; legs are strokes.
  const inPoly = (x, y, P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  };
  const parts = [
    { poly: [[152, 126], [262, 120], [268, 30], [158, 36]], n: 80, l: 64, z: -.2, part: 'back', up: true },
    { line: [154, 132, 154, 186], n: 4, l: 70, z: -.25, far: true },
    { line: [258, 126, 258, 180], n: 4, l: 70, z: -.25, far: true },
    { poly: [[152, 126], [262, 120], [236, 152], [122, 158]], n: 55, l: 50, z: 0, part: 'seat' },
    { line: [126, 162, 124, 214], n: 5, l: 42, z: .2 },
    { line: [233, 156, 235, 208], n: 5, l: 42, z: .2 },
  ];
  const G = [];
  for (const pt of parts) {
    if (pt.poly) {
      const xs = pt.poly.map(p => p[0]), ys = pt.poly.map(p => p[1]);
      const e0 = pt.poly[0], e1 = pt.poly[1], a0 = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]);
      for (let i = 0; i < pt.n;) {
        const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs));
        const y = Math.min(...ys) + r() * (Math.max(...ys) - Math.min(...ys));
        if (!inPoly(x, y, pt.poly)) continue;
        const rx = 5 + r() * 6, ang = (pt.up && r() < .5 ? -Math.PI / 2 : a0) + gauss(r) * .25;
        G.push({ cx: x, cy: y, rx, ry: rx * (.38 + r() * .3), ang, h: 22 + r() * 12, s: 50 + r() * 20,
          l: pt.l + r() * 14 - 7, op: .72 + r() * .26, z: pt.z + gauss(r) * .03, part: pt.part });
        i++;
      }
    } else {
      const [x1, y1, x2, y2] = pt.line, a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
      for (let i = 0; i < pt.n; i++) {
        const f = (i + .5) / pt.n, rx = len / pt.n * .7 + 2;
        G.push({ cx: x1 + (x2 - x1) * f + gauss(r), cy: y1 + (y2 - y1) * f, rx, ry: 3 + r() * 1.2, ang: a + gauss(r) * .08,
          h: 24 + r() * 10, s: 55 + r() * 15, l: pt.l + r() * 10, op: pt.far ? .5 + r() * .2 : .8 + r() * .18, z: pt.z });
      }
    }
  }
  const g = el('g');
  svg.append(g);
  G.forEach((p, i) => {
    const e = el('ellipse', { cx: p.cx.toFixed(1), cy: p.cy.toFixed(1), rx: p.rx.toFixed(1), ry: p.ry.toFixed(1),
      transform: `rotate(${(p.ang * 180 / Math.PI).toFixed(1)} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)})`,
      fill: `hsl(${p.h} ${p.s}% ${p.l}%)`, 'fill-opacity': p.op.toFixed(2), tabindex: 0, role: 'button',
      'aria-label': `Gaussian ${i + 1}` });
    const go = () => select(i);
    e.addEventListener('pointerenter', go); e.addEventListener('focus', go); e.addEventListener('click', go);
    g.append(e); p.node = e;
  });
  const hsl2rgb = (h, s, l) => {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  };
  let sel = G.findIndex(p => p.part === 'seat') + 7;
  const f2 = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  function paint() {
    G.forEach((p, i) => {
      p.node.setAttribute('stroke', i === sel ? col.ink : 'none');
      p.node.setAttribute('stroke-width', i === sel ? 2.2 : 0);
    });
    const p = G[sel];
    g.append(p.node); // bring to front
    const mu = [(p.cx - 200) / 100, (130 - p.cy) / 100, p.z];
    const sc = [p.rx / 100, p.ry / 100, Math.min(p.rx, p.ry) / 140];
    const q = [Math.cos(p.ang / 2), 0, 0, Math.sin(p.ang / 2)];
    const c = hsl2rgb(p.h, p.s, p.l);
    const gs = col.gs;
    const cell = v => `<i style="background:${rgba(gs, .2 + .8 * Math.min(1, Math.abs(v)))}"></i>`;
    const grp = (label, cells, n) => `<div class="grp" style="--n:${n}"><div>${cells}</div><small>${label}</small></div>`;
    strip.innerHTML =
      grp('position', mu.map(v => cell(v * 1.4)).join(''), 3) +
      grp('opacity', cell(p.op), 1) +
      grp('scale', sc.map(v => cell(v * 4)).join(''), 3) +
      grp('rotation', q.map(cell).join(''), 4) +
      grp('colour', c.map((_, k) => `<i style="background:rgb(${c.map(v => Math.round(v * 255)).join(',')});opacity:${(.55 + .15 * k).toFixed(2)}"></i>`).join(''), 3);
    cap.textContent = `Gaussian ${sel + 1}: position (${mu.map(f2).join(', ')}), opacity ${f2(p.op)}, scale (${sc.map(f2).join(', ')}), rotation (${q.map(f2).join(', ')}), colour (${c.map(f2).join(', ')}). 14 numbers, one token.`;
  }
  function select(i) { sel = i; paint(); }
  paint();
  themeHooks.push(paint);
}

/* =====================================================================
   3. Retrieval gallery: real tiles and cosine scores (paper Figs. 3 and 7)
   n = NeRF, g = 3DGS. `diff` lists ranks whose object is from another category.
   ===================================================================== */
{
  const L = s => s.split(' ').map(x => [x[0], +x.slice(1)]);
  const GAL = {
    chair:      { nerf: L('g.99 n.90 g.90 n.89 g.88'), '3dgs': L('n.99 g.93 n.92 g.91 n.90') },
    airplane:   { nerf: L('g.95 n.82 g.75 n.74 n.71 g.69 n.68 g.68 g.67 n.63'), '3dgs': L('n.95 n.73 n.73 g.70 n.70 n.69 g.69 g.68 n.68 g.66') },
    car:        { nerf: L('g.98 g.94 n.93 g.93 n.91 g.87 n.87 n.87 g.84 n.84'), '3dgs': L('n.98 g.96 g.93 n.92 n.91 g.90 n.89 g.84 n.83 n.83') },
    sofa:       { nerf: L('g.99 n.76 g.73 n.64 g.63 n.63 n.58 g.58 n.58 g.58'), '3dgs': L('n.99 n.77 g.75 g.66 n.65 n.61 n.59 g.59 n.58 g.56'), diff: { nerf: [4], '3dgs': [7] } },
    lamp:       { nerf: L('g.98 g.71 g.71 n.71 g.68 n.68 g.66 n.65 n.65 g.65'), '3dgs': L('n.98 g.71 g.68 n.67 g.67 n.65 n.65 g.63 n.63 n.62') },
    watercraft: { nerf: L('g.96 n.73 n.71 n.69 g.68 n.65 g.65 n.65 n.65 g.65'), '3dgs': L('n.96 n.77 n.65 n.63 g.63 g.63 g.62 n.62 n.60 g.58'), diff: { '3dgs': [5, 8] } },
  };
  const tabs = $('#gal-cats'), box = $('#gallery'), bN = $('#q-nerf'), bG = $('#q-3dgs');
  let cat = 'chair', q = 'nerf';
  const src = (c, f, k) => `static/images/retrieval/${c}-${f}-${String(k).padStart(2, '0')}.webp`;
  const fmt = f => f === 'n' || f === 'nerf' ? '<span class="fmt n">NeRF</span>' : '<span class="fmt g">3DGS</span>';
  function preload(c) { for (const f of ['nerf', '3dgs']) for (let k = 0; k <= GAL[c][f].length; k++) new Image().src = src(c, f, k); }

  tabs.innerHTML = Object.keys(GAL).map(c =>
    `<button type="button" role="tab" id="gt-${c}" aria-selected="${c === cat}" tabindex="${c === cat ? 0 : -1}">${c}</button>`).join('');
  function render(animate) {
    const list = GAL[cat][q], diff = (GAL[cat].diff || {})[q] || [];
    const html = `<figure class="gq"><img src="${src(cat, q, 0)}" alt="Query: ${cat} as ${q === 'nerf' ? 'NeRF' : '3DGS'}" width="256" height="256"><figcaption><span>Query</span>${fmt(q)}</figcaption></figure>` +
      `<div class="gres">${list.map(([f, s], i) => {
        const k = i + 1, kind = k === 1 ? 'same' : diff.includes(k) ? 'diff' : 'cat';
        const what = kind === 'same' ? 'same object' : kind === 'diff' ? 'different category' : 'same category';
        return `<figure class="gt ${kind}"><span class="r">${k}</span><img src="${src(cat, q, k)}" alt="Rank ${k}: ${f === 'n' ? 'NeRF' : '3DGS'}, ${what}, cosine ${s.toFixed(2)}" width="256" height="256" loading="lazy"><figcaption>${fmt(f)}${k === 1 ? `<b>${s.toFixed(2)}</b>` : `<span>${s.toFixed(2)}</span>`}</figcaption></figure>`;
      }).join('')}</div>`;
    if (!animate || reduce) { box.innerHTML = html; return; }
    box.classList.add('swap');
    setTimeout(() => { box.innerHTML = html; requestAnimationFrame(() => box.classList.remove('swap')); }, 160);
  }
  function setCat(c, focus) {
    cat = c; preload(c);
    for (const b of tabs.children) {
      const on = b.id === 'gt-' + c;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    }
    render(true);
  }
  function setQ(f) {
    q = f;
    bN.setAttribute('aria-pressed', f === 'nerf'); bG.setAttribute('aria-pressed', f === '3dgs');
    render(true);
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCat(b.id.slice(3)); });
  tabs.addEventListener('keydown', e => {
    const keys = Object.keys(GAL), i = keys.indexOf(cat);
    if (e.key === 'ArrowRight') { e.preventDefault(); setCat(keys[(i + 1) % keys.length], true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setCat(keys[(i + keys.length - 1) % keys.length], true); }
  });
  bN.addEventListener('click', () => setQ('nerf'));
  bG.addEventListener('click', () => setQ('3dgs'));
  preload(cat);
  render(false);
}

/* =====================================================================
   4a. Recall@1 bars (Table 2)
   ===================================================================== */
{
  const R1 = [
    ['Other-format gallery', 'NeRF query', 86.41, 92.29],
    ['Other-format gallery', '3DGS query', 88.83, 91.61],
    ['Mixed gallery', 'NeRF query', 71.55, 89.69],
    ['Mixed gallery', '3DGS query', 74.08, 87.87],
  ];
  $('#r1-bars').innerHTML = R1.map(([g, qq, c, o]) =>
    `<div class="brow"><div class="lbl"><b>${g}</b>${qq}</div><div class="bt">` +
    `<div class="b"><i style="--w:${c}"></i><em>CLIP ${c.toFixed(2)}</em></div>` +
    `<div class="b o"><i style="--w:${o}"></i><em>OneField ${o.toFixed(2)}</em></div></div></div>`).join('');
}

/* =====================================================================
   4b. Part segmentation viewer (Figure 6; per-shape mIoU)
   ===================================================================== */
{
  const CATS = ['airplane', 'car', 'chair', 'lamp', 'table'];
  const M = [
    ['gt', 'Ground truth', ''],
    ['nf2vec', 'nf2vec', 'NeRF'],
    ['gmae', 'ShapeSplat-GMAE', '3DGS'],
    ['unigs', 'UniGS', '3DGS'],
    ['of-nerf', 'OneField', 'NeRF'],
    ['of-3dgs', 'OneField', '3DGS, head trained on NeRF'],
  ];
  const IOU = {
    airplane: [80.6, 80.3, 74.0, 82.2, 81.3], car: [74.1, 78.2, 17.7, 65.6, 66.5],
    chair: [88.0, 82.7, 88.2, 91.8, 92.1], lamp: [43.0, 74.2, 71.8, 80.8, 79.6], table: [90.3, 89.7, 89.7, 90.4, 90.1],
  };
  const tabs = $('#seg-cats'), grid = $('#segrid');
  let cat = 'chair';
  tabs.innerHTML = CATS.map(c => `<button type="button" role="tab" id="st-${c}" aria-selected="${c === cat}" tabindex="${c === cat ? 0 : -1}">${c}</button>`).join('');
  function render() {
    grid.innerHTML = M.map(([k, name, f], i) => {
      const cls = k.startsWith('of') ? 'of' + (k === 'of-3dgs' ? ' unseen' : '') : '';
      const sub = i ? `${f}, ${IOU[cat][i - 1].toFixed(1)} mIoU` : '&nbsp;';
      return `<figure class="${cls}"><img src="static/images/seg/${cat}-${k}.webp" alt="${name} ${f ? '(' + f + ')' : ''} part segmentation of a ${cat}" width="400" height="250" loading="lazy"><figcaption>${name}<span>${sub}</span></figcaption></figure>`;
    }).join('');
  }
  function setCat(c, focus) {
    cat = c;
    for (const b of tabs.children) {
      const on = b.id === 'st-' + c;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    }
    render();
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCat(b.id.slice(3)); });
  tabs.addEventListener('keydown', e => {
    const i = CATS.indexOf(cat);
    if (e.key === 'ArrowRight') { e.preventDefault(); setCat(CATS[(i + 1) % CATS.length], true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setCat(CATS[(i + CATS.length - 1) % CATS.length], true); }
  });
  render();
}

/* =====================================================================
   4c. Copy BibTeX
   ===================================================================== */
{
  const b = $('#copy-bib');
  b.addEventListener('click', async () => {
    const text = $('#bibtex').textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; }
    catch {
      const range = document.createRange(); range.selectNodeContents($('#bibtex'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(range);
      b.textContent = 'Selected, press Ctrl+C';
    }
    setTimeout(() => { b.textContent = 'Copy'; }, 2200);
  });
}
}
