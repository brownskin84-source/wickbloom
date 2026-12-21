/* Wickbloom — core rules (pure functions, shared by the game and the level tester) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LumenCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Colour bits: R = 1, G = 2, B = 4. Mixed colours add up with bitwise OR.
  const R = 1, G = 2, B = 4;

  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const RIGHT = { N: 'E', E: 'S', S: 'W', W: 'N' };
  const LEFT = { N: 'W', W: 'S', S: 'E', E: 'N' };
  const MIRROR = {
    '/': { N: 'E', E: 'N', S: 'W', W: 'S' },
    '\\': { N: 'W', W: 'N', S: 'E', E: 'S' }
  };

  const COLOR_HEX = {
    0: '#9fb0c8',
    1: '#ff5f6d', // red
    2: '#5df08a', // green
    4: '#5b8cff', // blue
    3: '#ffe066', // yellow   R+G
    6: '#5fe9ff', // cyan     G+B
    5: '#ff78e0', // magenta  R+B
    7: '#fff5dc'  // white    R+G+B
  };
  const COLOR_NAME = { 1: 'Red', 2: 'Green', 4: 'Blue', 3: 'Yellow', 6: 'Cyan', 5: 'Magenta', 7: 'White' };
  const COLOR_PARTS = {
    1: ['R'], 2: ['G'], 4: ['B'], 3: ['R', 'G'], 6: ['G', 'B'], 5: ['R', 'B'], 7: ['R', 'G', 'B']
  };

  function maskOf(str) {
    let m = 0;
    for (const c of String(str)) {
      if (c === 'R') m |= 1;
      else if (c === 'G') m |= 2;
      else if (c === 'B') m |= 4;
    }
    return m;
  }
  function partsOf(mask) { return COLOR_PARTS[mask] || []; }

  // ---- level compile -------------------------------------------------------
  // A level: { w, h, rows:[...], sources:[{x,y,dir,color}], buds:[{x,y,need}], mirrors derived }
  function compile(level) {
    const rows = level.rows.map(r => r.split(''));
    const h = rows.length, w = rows[0].length;
    const mirrors = [];
    const prisms = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = rows[y][x];
        if (c === '/' || c === '\\') mirrors.push({ x, y, init: c });
        else if (c === '*') prisms.push({ x, y });
      }
    }
    const sources = (level.sources || []).map(s => ({
      x: s.x, y: s.y, dir: s.dir, mask: typeof s.color === 'number' ? s.color : maskOf(s.color)
    }));
    const sourceAt = new Set(sources.map(s => s.x + ',' + s.y));
    const buds = (level.buds || []).map(b => ({
      x: b.x, y: b.y, need: typeof b.need === 'number' ? b.need : maskOf(b.need)
    }));
    return { w, h, rows, mirrors, prisms, sources, buds, sourceAt };
  }

  // orientations: array as long as mirrors (each '/' or '\'). If omitted, every mirror starts in its init state.
  function simulate(level, orientations) {
    const L = level.__compiled || (level.__compiled = compile(level));
    const w = L.w, h = L.h;
    const rows = L.rows.map(r => r.slice());
    for (let i = 0; i < L.mirrors.length; i++) {
      const m = L.mirrors[i];
      rows[m.y][m.x] = orientations && orientations[i] ? orientations[i] : m.init;
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? null : rows[y][x];
    const isLantern = (x, y) => L.sourceAt.has(x + ',' + y);

    const cellMasks = new Array(w * h).fill(0);
    const segments = [];
    const queue = [];
    for (const s of L.sources) queue.push({ x: s.x, y: s.y, dir: s.dir, mask: s.mask });

    let guard = 0;
    while (queue.length && guard++ < 200) {
      const st = queue.shift();
      let cx = st.x, cy = st.y, d = st.dir, m = st.mask;
      const seen = new Set();
      let steps = 0;
      while (steps++ < 4000) {
        const key = cx + ',' + cy + ',' + d + ',' + m;
        if (seen.has(key)) break;
        seen.add(key);
        const dx = DIRS[d][0], dy = DIRS[d][1];
        const nx = cx + dx, ny = cy + dy;
        const cell = at(nx, ny);
        if (cell === null) {
          segments.push({ x1: cx, y1: cy, x2: cx + dx * 0.55, y2: cy + dy * 0.55, mask: m });
          break;
        }
        if (cell === '#' || isLantern(nx, ny)) {
          segments.push({ x1: cx, y1: cy, x2: cx + dx * 0.5, y2: cy + dy * 0.5, mask: m });
          break;
        }
        segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, mask: m });
        if (cell === '/' || cell === '\\') {
          const nd = MIRROR[cell][d];
          cx = nx; cy = ny; d = nd;
          continue;
        }
        if (cell === '*') {
          // dispersion: red turns right, green goes straight, blue turns left
          if (m & R) queue.push({ x: nx, y: ny, dir: RIGHT[d], mask: R });
          if (m & G) queue.push({ x: nx, y: ny, dir: d, mask: G });
          if (m & B) queue.push({ x: nx, y: ny, dir: LEFT[d], mask: B });
          break;
        }
        // plain cell (empty, bud, lantern base): light passes through and accumulates here
        cellMasks[ny * w + nx] |= m;
        cx = nx; cy = ny;
      }
    }

    const budMasks = L.buds.map(b => cellMasks[b.y * w + b.x]);
    const bloomed = L.buds.map((b, i) => budMasks[i] === b.need);
    const solved = L.buds.length > 0 && bloomed.every(Boolean);
    return { segments, cellMasks, budMasks, bloomed, solved };
  }

  // ---- solver --------------------------------------------------------------
  // Enumerate every mirror orientation (2^M) and find the fewest turns from the start.
  function solve(level) {
    const L = level.__compiled || (level.__compiled = compile(level));
    const n = L.mirrors.length;
    if (n > 20) return { solvable: null, par: null, solutions: [] };
    let best = null, bestStates = [];
    const total = 1 << n;
    for (let s = 0; s < total; s++) {
      const orient = [];
      for (let i = 0; i < n; i++) orient.push((s >> i) & 1 ? '\\' : '/');
      const res = simulate(level, orient);
      if (res.solved) {
        // moves = how many mirrors differ from their initial orientation
        let moves = 0;
        for (let i = 0; i < n; i++) if (orient[i] !== L.mirrors[i].init) moves++;
        if (best === null || moves < best) { best = moves; bestStates = [orient.slice()]; }
        else if (moves === best) bestStates.push(orient.slice());
      }
    }
    return { solvable: best !== null, par: best, solutions: bestStates, mirrorCount: n, budCount: L.buds.length };
  }

  // ---- endless generator ----------------------------------------------------
  // Builds a fresh, always-solvable night from a numeric seed.
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function needFromMask(m) {
    return m === 1 ? 'R' : m === 2 ? 'G' : m === 4 ? 'B' : m === 3 ? 'RG' : m === 6 ? 'GB' : m === 5 ? 'RB' : 'RGB';
  }
  function generateLevel(seed, minPar) {
    const rnd = mulberry32((Number(seed) >>> 0) || 1);
    const w = 11, h = 9;
    const start = Math.max(2, Math.min(5, minPar || 3));
    for (let desired = start; desired >= 2; desired--) {
    for (let attempt = 0; attempt < 260; attempt++) {
      const rows = [];
      for (let y = 0; y < h; y++) {
        let r = '';
        for (let x = 0; x < w; x++) r += (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? '#' : '.';
        rows.push(r);
      }
      const setCell = (x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
      const nWalls = Math.floor(rnd() * 6);
      for (let k = 0; k < nWalls; k++) setCell(1 + Math.floor(rnd() * (w - 2)), 1 + Math.floor(rnd() * (h - 2)), '#');

      const sx = 1, sy = 1 + Math.floor(rnd() * (h - 2));
      setCell(sx, sy, '.');
      const isWhite = rnd() < 0.55;
      const color = isWhite ? 'RGB' : ['R', 'G', 'B'][Math.floor(rnd() * 3)];
      const source = { x: sx, y: sy, dir: 'E', color };

      let prism = null;
      const usePrism = rnd() < 0.6;
      if (usePrism) {
        for (let t = 0; t < 12; t++) {
          const px = 3 + Math.floor(rnd() * (w - 4)), py = 1 + Math.floor(rnd() * (h - 2));
          if (px <= sx + 1 || rows[py][px] !== '.') continue;
          prism = { x: px, y: py }; setCell(px, py, '*'); break;
        }
      }

      const M = (desired >= 5 ? 5 : 4) + Math.floor(rnd() * 2);
      const mirrors = [];
      for (let t = 0; t < 60 && mirrors.length < M; t++) {
        const x = 2 + Math.floor(rnd() * (w - 3)), y = 1 + Math.floor(rnd() * (h - 2));
        if (rows[y][x] !== '.') continue;
        if (x === sx && y === sy) continue;
        if (mirrors.some(m => m.x === x && m.y === y)) continue;
        const ch = rnd() < 0.5 ? '/' : '\\';
        mirrors.push({ x, y, ch }); setCell(x, y, ch);
      }
      if (mirrors.length < 4) continue;

      const base = { w, h, rows, sources: [source], buds: [] };
      const Lb = compile(base);
      const init = Lb.mirrors.map(m => m.init);
      const n = init.length, total = 1 << n;
      const states = [];
      for (let s = 0; s < total; s++) {
        const orient = []; for (let i = 0; i < n; i++) orient.push((s >> i) & 1 ? '\\' : '/');
        const res = simulate(base, orient);
        let dist = 0; for (let i = 0; i < n; i++) if (orient[i] !== init[i]) dist++;
        states.push({ orient, res, dist });
      }
      const order = states.filter(st => st.dist >= desired).slice().sort(() => rnd() - 0.5);
      for (const st of order.slice(0, 14)) {
        const cand = [];
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            if (rows[y][x] !== '.') continue;
            const m = st.res.cellMasks[y * w + x];
            if (m >= 1 && m <= 7) cand.push({ x, y, m });
          }
        }
        if (cand.length < 2) continue;
        const mixed = cand.filter(c => c.m === 3 || c.m === 5 || c.m === 6 || c.m === 7);
        const pool = (mixed.length >= 2 ? mixed : cand).slice().sort(() => rnd() - 0.5);
        const chosen = [];
        const target = 2 + (rnd() < 0.4 ? 1 : 0);
        for (const c of pool) {
          if (chosen.length >= target) break;
          if (chosen.every(b => Math.abs(b.x - c.x) + Math.abs(b.y - c.y) >= 2)) chosen.push(c);
        }
        if (chosen.length < 2) continue;
        const buds = chosen.map(c => ({ x: c.x, y: c.y, need: needFromMask(c.m) }));
        const lvl = {
          id: 'endless-' + seed, endless: true, ch: 4, name: 'Endless Night', seed: Number(seed),
          hint: 'A garden that has never grown before. Every night here can be solved — take your time.',
          w, h, rows: rows.slice(), sources: [source], buds
        };
        let best = 99, cnt = 0;
        const initRes = simulate(lvl, init);
        if (initRes.solved) continue;
        for (let s = 0; s < total; s++) {
          const orient = []; for (let i = 0; i < n; i++) orient.push((s >> i) & 1 ? '\\' : '/');
          const res = simulate(lvl, orient);
          if (res.solved) {
            let dist = 0; for (let i = 0; i < n; i++) if (orient[i] !== init[i]) dist++;
            if (dist < best) best = dist;
            if (dist === st.dist) cnt++;
          }
        }
        if (best >= desired && best <= n && cnt <= 2) return lvl;
      }
    }
    }
    return null;
  }

  return {
    R, G, B, DIRS, RIGHT, LEFT, MIRROR, COLOR_HEX, COLOR_NAME, COLOR_PARTS,
    maskOf, partsOf, compile, simulate, solve, generateLevel
  };
}));
