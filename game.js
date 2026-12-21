/* Wickbloom — game, rendering and sound (no external assets) */
(function () {
  'use strict';

  const C = window.LumenCore;
  const LEVELS = window.LUMEN_LEVELS;

  const CHAPTERS = [
    { no: 1, name: 'Dusk', blurb: 'Mirrors and first light' },
    { no: 2, name: 'Colours', blurb: 'Mix light on the buds' },
    { no: 3, name: 'Dispersion', blurb: 'Prisms and rainbows' },
    { no: 4, name: 'Midnight', blurb: 'The deep garden' }
  ];

  // ------------------------------------------------------------------ utils
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const TAU = Math.PI * 2;
  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function hash2(x, y) {
    let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  // ------------------------------------------------------------------ sound
  const Sound = (function () {
    let ctx = null, master = null, padGain = null;
    let muted = false;
    try { muted = localStorage.getItem('wickbloom_mute') === '1'; } catch (e) {}

    function ensure() {
      if (ctx) { if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return true; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ctx.destination);
        startPad();
        return true;
      } catch (e) { ctx = null; return false; }
    }

    function startPad() {
      // A quiet night-garden drone: D2 + A2 with a slow swell
      padGain = ctx.createGain();
      padGain.gain.value = 0.0001;
      padGain.connect(master);
      const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 73.42;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 110.0;
      const o3 = ctx.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 146.83;
      const g3 = ctx.createGain(); g3.gain.value = 0.12;
      o1.connect(padGain); o2.connect(padGain); o3.connect(g3); g3.connect(padGain);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.055;
      const lfoG = ctx.createGain(); lfoG.gain.value = 0.014;
      lfo.connect(lfoG); lfoG.connect(padGain.gain);
      const now = ctx.currentTime;
      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.045, now + 5);
      o1.start(); o2.start(); o3.start(); lfo.start();
    }

    function tone(freq, opts) {
      if (muted || !ensure()) return;
      const o = Object.assign({ type: 'sine', dur: 0.5, gain: 0.12, attack: 0.012, when: 0, slideTo: 0 }, opts || {});
      const t0 = ctx.currentTime + o.when;
      const osc = ctx.createOscillator();
      osc.type = o.type;
      osc.frequency.setValueAtTime(freq, t0);
      if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + o.dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain), t0 + o.attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.08);
    }

    const BLOOM_NOTES = {
      1: [293.66, 440.00], 2: [329.63, 493.88], 4: [369.99, 554.37],
      3: [440.00, 659.25], 6: [493.88, 739.99], 5: [587.33, 880.00], 7: [739.99, 1108.73]
    };

    return {
      unlock() { ensure(); },
      get muted() { return muted; },
      toggleMute() {
        muted = !muted;
        try { localStorage.setItem('wickbloom_mute', muted ? '1' : '0'); } catch (e) {}
        if (master) master.gain.value = muted ? 0 : 0.9;
        return muted;
      },
      ensure,
      ui() { tone(660, { type: 'sine', dur: 0.14, gain: 0.05 }); },
      rotate() {
        tone(392, { type: 'triangle', dur: 0.16, gain: 0.055 });
        tone(784, { type: 'sine', dur: 0.22, gain: 0.035, when: 0.015 });
      },
      bloom(mask, delay) {
        const notes = BLOOM_NOTES[mask] || [440];
        notes.forEach((f, i) => {
          tone(f, { type: 'sine', dur: 1.5, gain: 0.085, when: (delay || 0) + i * 0.075 });
          tone(f * 2, { type: 'triangle', dur: 0.8, gain: 0.018, when: (delay || 0) + i * 0.075 });
        });
      },
      solve() {
        const scale = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 739.99, 880.00, 987.77];
        scale.forEach((f, i) => {
          tone(f, { type: 'sine', dur: 1.9, gain: 0.075, when: i * 0.085 });
          tone(f * 2, { type: 'triangle', dur: 0.9, gain: 0.016, when: i * 0.085 });
        });
        tone(146.83, { type: 'sine', dur: 3.4, gain: 0.06, attack: 0.2 });
        tone(220.0, { type: 'sine', dur: 3.2, gain: 0.04, attack: 0.2, when: 0.05 });
      },
      wilt() { tone(220, { type: 'sine', dur: 0.3, gain: 0.03, slideTo: 150 }); }
    };
  }());

  // ------------------------------------------------------------------ DOM
  const $ = s => document.querySelector(s);
  const canvas = $('#stage');
  const ctx = canvas.getContext('2d', { alpha: false });

  const dom = {
    title: $('#screen-title'), levels: $('#screen-levels'),
    hud: $('#hud'), hintbar: $('#hintbar'), hint: $('#hint-text'),
    hudChapter: $('#hud-chapter'), hudName: $('#hud-name'),
    hudMoves: $('#hud-moves'), hudPar: $('#hud-par'),
    complete: $('#overlay-complete'), completeName: $('#complete-name'),
    completeStars: $('#complete-stars'), completeLine: $('#complete-line'),
    btnNext: $('#btn-complete-next'),
    howto: $('#overlay-howto'),
    chapters: $('#chapters'), totalStars: $('#total-stars'),
    titleProgress: $('#title-progress'), btnSound: $('#btn-sound')
  };

  // ------------------------------------------------------------------ state
  let W = 0, H = 0, DPR = 1;
  let G = { cell: 48, ox: 0, oy: 0 }; // geometry of current board

  const S = {
    screen: 'title',
    level: null, L: null, par: 0,
    orient: [], moves: 0, solved: false, solvedAt: 0, completeTimer: 0, completeShown: false,
    hoverMirror: -1,
    sim: null, bloomAnim: [], bloomedPrev: [],
    mirrorAngle: [],
    particles: [], flash: 0,
    time: 0,
    attract: null,
    pointer: { x: -1, y: -1 }
  };

  // background decoration (normalised coordinates)
  const stars = [];
  for (let i = 0; i < 140; i++) {
    stars.push({ x: Math.random(), y: Math.random() * 0.9, r: 0.4 + Math.random() * 1.3, ph: Math.random() * TAU, sp: 0.4 + Math.random() * 1.4 });
  }
  const fireflies = [];
  for (let i = 0; i < 26; i++) {
    fireflies.push({ x: Math.random(), y: Math.random(), ph: Math.random() * TAU, sp: 0.15 + Math.random() * 0.35, vx: (Math.random() - 0.5) * 0.008, vy: -0.003 - Math.random() * 0.008, r: 1 + Math.random() * 1.8 });
  }

  // ------------------------------------------------------------------ progress
  let progress = { stars: {}, best: {} };
  try {
    const raw = localStorage.getItem('wickbloom_v1');
    if (raw) { const p = JSON.parse(raw); if (p && p.stars) progress = p; }
  } catch (e) {}
  function saveProgress() { try { localStorage.setItem('wickbloom_v1', JSON.stringify(progress)); } catch (e) {} }
  function totalStars() { return Object.values(progress.stars).reduce((a, b) => a + b, 0); }
  function completedCount() { return Object.keys(progress.stars).length; }
  function isUnlocked(id) { return id === 1 || progress.stars[id] !== undefined || progress.stars[id - 1] !== undefined; }
  function nextUnfinished() {
    for (const lv of LEVELS) if (progress.stars[lv.id] === undefined && isUnlocked(lv.id)) return lv;
    return null;
  }

  // ------------------------------------------------------------------ layout
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    layout();
  }
  function layout() {
    if (!S.L) return;
    const cols = S.L.w, rows = S.L.h;
    const topPad = S.screen === 'game' ? 84 : 40;
    const bottomPad = S.screen === 'game' ? 72 : 30;
    const sidePad = 24;
    const availW = W - sidePad * 2, availH = H - topPad - bottomPad;
    const cell = Math.max(20, Math.min(availW / cols, availH / rows, 104));
    G = { cell, ox: (W - cols * cell) / 2, oy: topPad + (availH - rows * cell) / 2, cols, rows };
  }
  function cellCenterPx(x, y) { return [G.ox + (x + 0.5) * G.cell, G.oy + (y + 0.5) * G.cell]; }

  // ------------------------------------------------------------------ level flow
  function loadLevel(level, opts) {
    opts = opts || {};
    S.level = level;
    S.L = C.compile(level);
    const sol = C.solve(level);
    S.par = sol.par || 0;
    S.orient = S.L.mirrors.map(m => m.init);
    S.moves = 0; S.solved = false; S.solvedAt = 0; S.completeShown = false; S.completeTimer = 0;
    S.hoverMirror = -1;
    S.mirrorAngle = S.orient.map(o => o === '/' ? -Math.PI / 4 : Math.PI / 4);
    S.sim = C.simulate(level, S.orient);
    S.bloomedPrev = S.sim.bloomed.slice();
    S.bloomAnim = S.sim.bloomed.map(b => b ? 1 : 0);
    S.particles.length = 0;
    S.flash = 0;
    layout();
    if (!opts.silent) {
      dom.hint.textContent = level.hint || '';
      updateHud();
    }
  }

  function updateHud() {
    if (!S.level) return;
    if (S.level.endless) {
      dom.hudChapter.textContent = 'Endless Night';
      dom.hudName.textContent = 'Garden #' + (S.level.seed || 1);
    } else {
      dom.hudChapter.textContent = 'Chapter ' + S.level.ch + ' · ' + CHAPTERS[S.level.ch - 1].name;
      dom.hudName.textContent = S.level.name;
    }
    dom.hudMoves.textContent = String(S.moves);
    dom.hudPar.textContent = String(S.par);
  }

  function showScreen(name) {
    S.screen = name;
    dom.title.classList.toggle('active', name === 'title');
    dom.levels.classList.toggle('active', name === 'levels');
    dom.hud.classList.toggle('hidden', name !== 'game');
    dom.hintbar.classList.toggle('hidden', name !== 'game');
    dom.complete.classList.add('hidden');
    canvas.classList.remove('pointer');
    layout();
  }

  function goTitle() {
    showScreen('title');
    loadLevel(LEVELS[18], { silent: true }); // Crown of Glass runs as the attract scene
    S.attract = { sol: C.solve(LEVELS[18]).solutions[0], step: 0, timer: 1.0, hold: 0 };
    updateTitleText();
  }

  function updateTitleText() {
    const done = completedCount();
    if (done === 0) dom.titleProgress.textContent = '24 nights · 4 chapters · no timer, just light';
    else dom.titleProgress.textContent = done + ' of ' + LEVELS.length + ' nights bloomed  ·  ★ ' + totalStars() + ' / ' + (LEVELS.length * 3);
  }

  function goLevels() {
    S.attract = null;
    showScreen('levels');
    renderLevels();
  }

  function renderLevels() {
    dom.totalStars.textContent = '★ ' + totalStars() + ' / ' + (LEVELS.length * 3);
    let html = '';
    for (const ch of CHAPTERS) {
      html += '<div class="chapter">';
      html += '<div class="chapter-head"><span class="chapter-no">Chapter ' + ch.no + '</span><span class="chapter-name">' + ch.name + '</span><span class="chapter-blurb">' + ch.blurb + '</span></div>';
      html += '<div class="level-grid">';
      for (const lv of LEVELS.filter(l => l.ch === ch.no)) {
        const st = progress.stars[lv.id];
        const unlocked = isUnlocked(lv.id);
        let starHtml = '';
        if (unlocked) {
          for (let k = 0; k < 3; k++) starHtml += '<span class="' + (k < (st || 0) ? '' : 'off') + '">★</span>';
        } else {
          starHtml = '<span class="off">· locked</span>';
        }
        html += '<button class="level-btn' + (unlocked ? '' : ' locked') + (st !== undefined ? ' done' : '') + '" data-id="' + lv.id + '"' + (unlocked ? '' : ' disabled') + '>' +
          '<span class="num">NIGHT ' + String(lv.id).padStart(2, '0') + '</span>' +
          '<span class="nm">' + lv.name + '</span>' +
          '<span class="st">' + starHtml + '</span></button>';
      }
      html += '</div></div>';
    }
    // Endless garden card
    const endlessOpen = completedCount() >= 8;
    const cleared = progress.endless || 0;
    html += '<div class="chapter endless' + (endlessOpen ? '' : ' locked-chapter') + '">';
    html += '<div class="chapter-head"><span class="chapter-no">Endless</span><span class="chapter-name">Night Garden</span><span class="chapter-blurb">A new solvable puzzle every time</span></div>';
    if (endlessOpen) {
      html += '<div class="endless-row"><button id="btn-endless" class="btn primary">Enter the Endless Night →</button><span class="endless-count">' + (cleared > 0 ? cleared + ' endless nights bloomed so far' : 'Every seed grows a different garden') + '</span></div>';
    } else {
      html += '<div class="endless-row"><span class="endless-count">Bloom 8 nights to open the endless garden (' + completedCount() + ' / 8).</span></div>';
    }
    html += '</div>';
    dom.chapters.innerHTML = html;
    dom.chapters.querySelectorAll('.level-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        if (!isUnlocked(id)) return;
        Sound.unlock(); Sound.ui();
        openGame(id);
      });
    });
    const eBtn = document.getElementById('btn-endless');
    if (eBtn) eBtn.addEventListener('click', () => { Sound.unlock(); Sound.ui(); openEndless(); });
  }

  function endlessMinPar(seed) { return 3 + Math.min(2, Math.floor((seed - 1) / 4)); }
  function openEndless() {
    let seed = progress.endlessSeed || 1;
    let lvl = null;
    for (let k = 0; k < 4 && !lvl; k++) {
      lvl = C.generateLevel(seed, endlessMinPar(seed));
      if (!lvl) seed++;
    }
    if (!lvl) lvl = C.generateLevel(seed, 2);
    if (!lvl) return;
    S.attract = null;
    showScreen('game');
    loadLevel(lvl);
    Sound.unlock();
  }

  function openGame(id) {
    const lv = LEVELS.find(l => l.id === id);
    if (!lv) return;
    S.attract = null;
    showScreen('game');
    loadLevel(lv);
    Sound.unlock();
  }

  function resetLevel() {
    if (!S.level || S.screen !== 'game') return;
    S.orient = S.L.mirrors.map(m => m.init);
    S.mirrorAngle = S.orient.map(o => o === '/' ? -Math.PI / 4 : Math.PI / 4);
    S.moves = 0; S.solved = false; S.completeShown = false; S.completeTimer = 0;
    S.sim = C.simulate(S.level, S.orient);
    S.bloomedPrev = S.sim.bloomed.slice();
    dom.complete.classList.add('hidden');
    updateHud();
    Sound.ui();
  }

  function toggleMirror(i) {
    if (S.solved || S.screen !== 'game') return;
    if (i < 0 || i >= S.orient.length) return;
    S.orient[i] = S.orient[i] === '/' ? '\\' : '/';
    S.moves++;
    S.sim = C.simulate(S.level, S.orient);
    const [mx, my] = cellCenterPx(S.L.mirrors[i].x, S.L.mirrors[i].y);
    spawnRing(mx, my, '#9fe9ff', G.cell * 0.9);
    Sound.rotate();
    updateHud();
    const newly = [];
    for (let b = 0; b < S.sim.bloomed.length; b++) {
      if (S.sim.bloomed[b] && !S.bloomedPrev[b]) newly.push(b);
    }
    S.bloomedPrev = S.sim.bloomed.slice();
    newly.forEach((b, k) => {
      const bud = S.L.buds[b];
      const [bx, by] = cellCenterPx(bud.x, bud.y);
      spawnBurst(bx, by, C.COLOR_HEX[bud.need], 16 + k * 2);
      Sound.bloom(bud.need, k * 0.07);
    });
    if (S.sim.solved) onSolved();
  }

  function onSolved() {
    if (S.solved) return;
    S.solved = true; S.solvedAt = S.time;
    const stars = S.moves <= S.par ? 3 : (S.moves <= S.par + 2 ? 2 : 1);
    S.lastStars = stars;
    const id = S.level.id;
    if (S.level.endless) {
      progress.endless = (progress.endless || 0) + 1;
      progress.endlessSeed = (S.level.seed || 1) + 1;
      saveProgress();
    } else {
      const prev = progress.stars[id] || 0;
      progress.stars[id] = Math.max(prev, stars);
      if (!progress.best[id] || S.moves < progress.best[id]) progress.best[id] = S.moves;
      saveProgress();
    }
    for (let b = 0; b < S.L.buds.length; b++) {
      const bud = S.L.buds[b];
      const [bx, by] = cellCenterPx(bud.x, bud.y);
      spawnBurst(bx, by, C.COLOR_HEX[bud.need], 26);
      spawnRing(bx, by, C.COLOR_HEX[bud.need], G.cell * 1.6);
    }
    S.flash = 0.9;
    Sound.solve();
    S.completeTimer = 1.0;
    S.completeShown = false;
  }

  function showComplete() {
    S.completeShown = true;
    const id = S.level.id;
    const stars = S.level.endless ? (S.lastStars || 1) : (progress.stars[id] || 1);
    dom.completeName.textContent = S.level.endless ? 'Endless Night #' + (S.level.seed || 1) : S.level.name;
    dom.completeStars.innerHTML = [0, 1, 2].map(k =>
      '<span class="star' + (k < stars ? '' : ' off') + '" style="animation-delay:' + (0.12 + k * 0.16) + 's">★</span>').join('');
    let line = 'Par ' + S.par + ' · solved in ' + S.moves + (S.moves === 1 ? ' move' : ' moves');
    if (stars === 3) line += ' — a perfect bloom.';
    else if (stars === 2) line += ' — close to par.';
    else line += ' — every bud woke.';
    if (S.level.endless) line += '  (' + (progress.endless || 0) + ' endless nights bloomed)';
    dom.completeLine.textContent = line;
    const next = LEVELS.find(l => l.id === id + 1);
    dom.btnNext.textContent = S.level.endless ? 'Another Garden →' : (next ? 'Next Night →' : 'Back to Levels');
    dom.complete.classList.remove('hidden');
  }

  function nextFromComplete() {
    const id = S.level ? S.level.id : 0;
    dom.complete.classList.add('hidden');
    if (S.level && S.level.endless) { Sound.ui(); openEndless(); return; }
    const next = LEVELS.find(l => l.id === id + 1);
    if (next) { Sound.ui(); openGame(next.id); }
    else { Sound.ui(); goLevels(); }
  }

  // ------------------------------------------------------------------ particles
  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, sp = G.cell * (0.5 + Math.random() * 2.4);
      S.particles.push({
        type: Math.random() < 0.42 ? 'petal' : 'spark',
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - G.cell * 0.4,
        life: 0.9 + Math.random() * 1.0, max: 1.9,
        size: G.cell * (0.03 + Math.random() * 0.05), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 7,
        color
      });
    }
  }
  function spawnRing(x, y, color, r) {
    S.particles.push({ type: 'ring', x, y, vx: 0, vy: 0, life: 0.55, max: 0.55, size: r || G.cell, color, rot: 0, vr: 0 });
  }
  function updateParticles(dt) {
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const p = S.particles[i];
      p.life -= dt;
      if (p.life <= 0) { S.particles.splice(i, 1); continue; }
      if (p.type === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= (1 - 1.6 * dt); p.vy = p.vy * (1 - 1.6 * dt) - 6 * dt; }
      else if (p.type === 'petal') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= (1 - 2.4 * dt); p.vy = p.vy * (1 - 2.4 * dt) + 55 * dt; p.rot += p.vr * dt; }
    }
  }

  // ------------------------------------------------------------------ attract mode
  function updateAttract(dt) {
    const A = S.attract; if (!A) return;
    A.timer -= dt;
    if (A.timer > 0) return;
    if (!S.solved) {
      let idx = -1;
      for (let i = 0; i < S.orient.length; i++) if (S.orient[i] !== A.sol[i]) { idx = i; break; }
      if (idx >= 0) {
        S.orient[idx] = A.sol[idx];
        S.sim = C.simulate(S.level, S.orient);
        const [mx, my] = cellCenterPx(S.L.mirrors[idx].x, S.L.mirrors[idx].y);
        spawnRing(mx, my, '#9fe9ff', G.cell * 0.9);
        for (let b = 0; b < S.sim.bloomed.length; b++) {
          if (S.sim.bloomed[b] && !S.bloomedPrev[b]) {
            const bud = S.L.buds[b]; const [bx, by] = cellCenterPx(bud.x, bud.y);
            spawnBurst(bx, by, C.COLOR_HEX[bud.need], 18);
          }
        }
        S.bloomedPrev = S.sim.bloomed.slice();
        if (S.sim.solved) { S.flash = 0.6; A.hold = 1; A.timer = 2.8; }
        else A.timer = 0.62;
      } else A.timer = 0.5;
    } else if (A.hold === 1) {
      loadLevel(LEVELS[18], { silent: true });
      A.step = 0; A.hold = 0; A.timer = 1.0;
    }
  }

  // ------------------------------------------------------------------ drawing
  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1428'); g.addColorStop(0.5, '#070d1b'); g.addColorStop(1, '#04070f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    let rg = ctx.createRadialGradient(W * 0.5, H * 0.22, 0, W * 0.5, H * 0.22, Math.max(W, H) * 0.8);
    rg.addColorStop(0, 'rgba(80,130,215,0.20)'); rg.addColorStop(0.4, 'rgba(50,95,175,0.08)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    // stars
    ctx.save();
    for (const s of stars) {
      const a = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.r > 1.2 ? '#ffe9c4' : '#cfe2ff';
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // fireflies
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of fireflies) {
      const fx = ((f.x + t * f.vx) % 1 + 1) % 1, fy = ((f.y + t * f.vy) % 1 + 1) % 1;
      const px = fx * W, py = fy * H;
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * f.sp * 2.2 + f.ph));
      const r = f.r * (0.8 + 0.5 * pulse);
      const fg = ctx.createRadialGradient(px, py, 0, px, py, r * 7);
      fg.addColorStop(0, 'rgba(215,255,170,' + (0.5 * pulse) + ')');
      fg.addColorStop(0.35, 'rgba(180,255,150,' + (0.16 * pulse) + ')');
      fg.addColorStop(1, 'rgba(160,255,140,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(px, py, r * 7, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // vignette
    rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.78);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }

  function drawFloor(x, y, px, py, size) {
    const h = hash2(x * 3 + 1, y * 5 + 7);
    const inset = size * 0.055;
    roundRect(ctx, px + inset, py + inset, size - inset * 2, size - inset * 2, size * 0.14);
    ctx.fillStyle = 'rgba(' + Math.round(14 + h * 12) + ',' + Math.round(27 + h * 16) + ',' + Math.round(48 + h * 20) + ',' + (0.30 + h * 0.16) + ')';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(150,200,255,0.04)';
    ctx.stroke();
  }

  function drawWall(x, y, px, py, size) {
    const h = hash2(x * 7 + 3, y * 11 + 5);
    const inset = size * 0.07;
    const w = size - inset * 2;
    ctx.save();
    // drop shadow under the stone
    roundRect(ctx, px + inset, py + inset + size * 0.035, w, w, size * 0.14);
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fill();
    // stone body
    roundRect(ctx, px + inset, py + inset, w, w, size * 0.14);
    const g = ctx.createLinearGradient(px, py, px + size, py + size);
    g.addColorStop(0, '#41527c'); g.addColorStop(0.32, '#27324f'); g.addColorStop(0.75, '#151c30'); g.addColorStop(1, '#0b1020');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1.3, size * 0.026);
    ctx.strokeStyle = 'rgba(205,225,255,0.34)'; ctx.stroke();
    // inner bevel highlight
    roundRect(ctx, px + inset + size * 0.065, py + inset + size * 0.065, w - size * 0.13, w - size * 0.13, size * 0.09);
    ctx.lineWidth = Math.max(1, size * 0.014);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.stroke();
    // speckles
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let k = 0; k < 3; k++) {
      const hx = hash2(x * 13 + k * 5, y * 17 + k * 3), hy = hash2(x * 19 + k * 2, y * 23 + k * 7);
      ctx.beginPath(); ctx.arc(px + size * (0.24 + 0.52 * hx), py + size * (0.26 + 0.5 * hy), Math.max(0.8, size * 0.02 * (0.6 + h)), 0, TAU); ctx.fill();
    }
    // hint of moss on some stones
    if (h > 0.52) {
      ctx.fillStyle = 'rgba(115,210,155,' + (0.10 + (h - 0.52) * 0.45) + ')';
      ctx.beginPath(); ctx.ellipse(px + size * 0.5, py + inset + size * 0.11, size * 0.24, size * 0.055, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawBeams(t) {
    const segs = S.sim.segments; if (!segs.length) return;
    const c = G.cell;
    const toPx = (x, y) => [G.ox + (x + 0.5) * c, G.oy + (y + 0.5) * c];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // layered strokes
    const layers = [
      { w: 0.46, a: 0.075 },
      { w: 0.21, a: 0.16 },
      { w: 0.095, a: 0.34 }
    ];
    for (const seg of segs) {
      const [x1, y1] = toPx(seg.x1, seg.y1), [x2, y2] = toPx(seg.x2, seg.y2);
      const col = C.COLOR_HEX[seg.mask] || '#ffffff';
      const breathe = 0.88 + 0.12 * Math.sin(t * 1.6 + seg.mask);
      for (const l of layers) {
        ctx.strokeStyle = col;
        ctx.globalAlpha = l.a * breathe;
        ctx.lineWidth = c * l.w;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
    // bright core + flowing pulses
    for (const seg of segs) {
      const [x1, y1] = toPx(seg.x1, seg.y1), [x2, y2] = toPx(seg.x2, seg.y2);
      const col = C.COLOR_HEX[seg.mask] || '#ffffff';
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, c * 0.045);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.8, c * 0.018);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      // pulses
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, c * 0.06);
      ctx.setLineDash([c * 0.06, c * 0.52]);
      ctx.lineDashOffset = -((t * c * 1.9 + seg.mask * 3) % (c * 0.58));
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawMirror(i, t) {
    const m = S.L.mirrors[i];
    const [cxp, cyp] = cellCenterPx(m.x, m.y);
    const c = G.cell;
    const hovered = S.screen === 'game' && S.hoverMirror === i && !S.solved;
    ctx.save();
    // pedestal
    ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.30, 0, TAU);
    ctx.fillStyle = 'rgba(8,14,28,0.86)'; ctx.fill();
    ctx.lineWidth = Math.max(1, c * 0.018);
    ctx.strokeStyle = hovered ? 'rgba(160,240,255,0.75)' : 'rgba(130,185,235,0.22)';
    ctx.stroke();
    if (hovered) {
      const hg = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, c * 0.62);
      hg.addColorStop(0, 'rgba(150,235,255,0.22)'); hg.addColorStop(1, 'rgba(150,235,255,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.62, 0, TAU); ctx.fill();
    }
    // mirror bar
    ctx.translate(cxp, cyp);
    ctx.rotate(S.mirrorAngle[i] || (S.orient[i] === '/' ? -Math.PI / 4 : Math.PI / 4));
    const half = c * 0.30 * (hovered ? 1.08 : 1);
    ctx.lineCap = 'round';
    ctx.shadowColor = hovered ? 'rgba(170,245,255,0.95)' : 'rgba(120,200,255,0.6)';
    ctx.shadowBlur = hovered ? c * 0.5 : c * 0.24;
    const grad = ctx.createLinearGradient(-half, 0, half, 0);
    grad.addColorStop(0, '#7fd8ff'); grad.addColorStop(0.5, '#ffffff'); grad.addColorStop(1, '#ffe9b8');
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(2.2, c * 0.085);
    ctx.beginPath(); ctx.moveTo(-half, 0); ctx.lineTo(half, 0); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eefaff';
    ctx.beginPath(); ctx.arc(-half, 0, c * 0.048, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(half, 0, c * 0.048, 0, TAU); ctx.fill();
    ctx.restore();

    if (hovered) {
      // little turn hint arrows
      ctx.save();
      ctx.strokeStyle = 'rgba(190,245,255,0.75)';
      ctx.lineWidth = Math.max(1.2, c * 0.02);
      ctx.lineCap = 'round';
      const r = c * 0.40, a0 = t * 1.4;
      ctx.beginPath(); ctx.arc(cxp, cyp, r, a0, a0 + 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(cxp, cyp, r, a0 + Math.PI, a0 + Math.PI + 0.9); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPrism(pr, t) {
    const [cxp, cyp] = cellCenterPx(pr.x, pr.y);
    const c = G.cell;
    ctx.save();
    ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.33, 0, TAU);
    ctx.fillStyle = 'rgba(8,14,28,0.7)'; ctx.fill();
    ctx.lineWidth = Math.max(1, c * 0.018);
    ctx.strokeStyle = 'rgba(200,230,255,0.20)'; ctx.stroke();

    const R = c * 0.29;
    const top = [cxp, cyp - R * 1.02];
    const bl = [cxp - R * 0.94, cyp + R * 0.62];
    const br = [cxp + R * 0.94, cyp + R * 0.62];
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(br[0], br[1]); ctx.lineTo(bl[0], bl[1]); ctx.closePath();
    const g = ctx.createLinearGradient(cxp, cyp - R, cxp, cyp + R);
    g.addColorStop(0, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.5, 'rgba(180,225,255,0.16)');
    g.addColorStop(1, 'rgba(120,180,255,0.07)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1.4, c * 0.022);
    ctx.strokeStyle = 'rgba(255,250,232,' + (0.62 + 0.12 * Math.sin(t * 2 + pr.x)) + ')';
    ctx.shadowColor = 'rgba(190,235,255,0.75)'; ctx.shadowBlur = c * 0.3;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // inner dispersion streak
    const my = cyp + R * 0.12;
    ctx.lineWidth = Math.max(1, c * 0.02);
    const cols = [['rgba(255,110,120,0.85)', -0.18], ['rgba(120,245,150,0.85)', 0.02], ['rgba(120,170,255,0.85)', 0.22]];
    for (const [col, dy] of cols) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(cxp - R * 0.36, my + dy * R * 0.2);
      ctx.lineTo(cxp + R * 0.48, my + dy * R);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLantern(s, t) {
    const [cxp, cyp] = cellCenterPx(s.x, s.y);
    const c = G.cell;
    const col = C.COLOR_HEX[s.mask] || '#fff5dc';
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + s.x * 1.9 + s.y * 1.3);
    ctx.save();
    // halo
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, c * 0.95);
    rg.addColorStop(0, hexA(col, 0.5 + 0.1 * pulse));
    rg.addColorStop(0.35, hexA(col, 0.16 + 0.05 * pulse));
    rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.95, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save();
    // stone base
    ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.255, 0, TAU);
    ctx.fillStyle = 'rgba(9,15,30,0.92)'; ctx.fill();
    ctx.lineWidth = Math.max(1, c * 0.018); ctx.strokeStyle = 'rgba(220,235,255,0.22)'; ctx.stroke();
    // orb
    const oR = c * (0.155 + 0.012 * pulse);
    const og = ctx.createRadialGradient(cxp - oR * 0.3, cyp - oR * 0.35, 0, cxp, cyp, oR);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.4, col);
    og.addColorStop(1, hexA(col, 0.65));
    ctx.fillStyle = og;
    ctx.shadowColor = col; ctx.shadowBlur = c * 0.42;
    ctx.beginPath(); ctx.arc(cxp, cyp, oR, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    // direction tick
    const d = C.DIRS[s.dir];
    ctx.strokeStyle = hexA(col, 0.9); ctx.lineWidth = Math.max(1.4, c * 0.026); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cxp + d[0] * c * 0.28, cyp + d[1] * c * 0.28);
    ctx.lineTo(cxp + d[0] * c * 0.38, cyp + d[1] * c * 0.38);
    ctx.stroke();
    ctx.restore();
  }

  function drawChannelDots(cxp, y, need, c) {
    const cols = ['#ff5f6d', '#5df08a', '#5b8cff'];
    const bits = [1, 2, 4];
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const dx = cxp + (k - 1) * c * 0.095;
      ctx.beginPath(); ctx.arc(dx, y, c * 0.026, 0, TAU);
      if (need & bits[k]) { ctx.fillStyle = cols[k]; ctx.shadowColor = cols[k]; ctx.shadowBlur = c * 0.1; ctx.fill(); ctx.shadowBlur = 0; }
      else { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke(); }
    }
    ctx.restore();
  }

  function drawBud(b, i, t) {
    const [cxp, cyp] = cellCenterPx(b.x, b.y);
    const c = G.cell;
    const col = C.COLOR_HEX[b.need];
    const bloom = clamp(S.bloomAnim[i] || 0, 0, 1);
    const open = bloom <= 0 ? 0 : easeOutBack(Math.min(1, bloom));
    const sway = Math.sin(t * 1.4 + i * 1.3 + b.x) * 0.06 * open;

    ctx.save();
    // target ring
    ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.365, 0, TAU);
    ctx.lineWidth = Math.max(1.4, c * 0.02);
    ctx.strokeStyle = hexA(col, 0.26 + 0.18 * bloom + 0.06 * Math.sin(t * 2 + i));
    ctx.setLineDash([c * 0.055, c * 0.06]);
    ctx.lineDashOffset = t * 6;
    ctx.stroke();
    ctx.setLineDash([]);

    // stem
    ctx.strokeStyle = 'rgba(120,190,150,0.55)';
    ctx.lineWidth = Math.max(1.5, c * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cxp, cyp + c * 0.34); ctx.lineTo(cxp, cyp + c * 0.12); ctx.stroke();

    // petals
    const n = 6;
    const r0 = c * 0.27;
    for (let k = 0; k < n; k++) {
      const closedA = -Math.PI / 2 + (k - (n - 1) / 2) * 0.30;
      const openA = -Math.PI / 2 + k * TAU / n;
      const ang = lerp(closedA, openA, open * (1 + sway));
      const dist = lerp(r0 * 0.12, r0 * 0.62, open);
      const len = lerp(r0 * 0.42, r0 * 0.68, open);
      const wid = lerp(r0 * 0.15, r0 * 0.34, open);
      const px = cxp + Math.cos(ang) * dist;
      const py = cyp + Math.sin(ang) * dist * 0.92 - (1 - open) * c * 0.02;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang + Math.PI / 2);
      const alpha = lerp(0.34, 0.95, bloom);
      const pg = ctx.createRadialGradient(0, -len * 0.2, 0, 0, 0, len);
      pg.addColorStop(0, hexA('#ffffff', 0.55 * bloom));
      pg.addColorStop(0.45, hexA(col, alpha));
      pg.addColorStop(1, hexA(col, alpha * 0.55));
      ctx.fillStyle = pg;
      if (bloom > 0.45) { ctx.shadowColor = col; ctx.shadowBlur = c * 0.28 * bloom; }
      ctx.beginPath(); ctx.ellipse(0, 0, wid, len, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // core
    ctx.beginPath();
    ctx.arc(cxp, cyp - (1 - open) * c * 0.01, lerp(c * 0.06, c * 0.115, open), 0, TAU);
    ctx.fillStyle = bloom > 0.4 ? '#fffbe8' : hexA(col, 0.6);
    if (bloom > 0.4) { ctx.shadowColor = col; ctx.shadowBlur = c * 0.45 * bloom; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // channel dots
    drawChannelDots(cxp, cyp + c * 0.43, b.need, c);
    // tiny breathing glow when bloomed
    if (bloom > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, c * 0.75);
      const a = 0.22 * bloom * (0.8 + 0.2 * Math.sin(t * 2.4 + i));
      g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cxp, cyp, c * 0.75, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles() {
    ctx.save();
    for (const p of S.particles) {
      const k = clamp(p.life / p.max, 0, 1);
      if (p.type === 'ring') {
        const rr = p.size * (1.15 - k * 0.6);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexA(p.color, 0.5 * k);
        ctx.lineWidth = Math.max(1.5, G.cell * 0.03 * k + 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke();
      } else if (p.type === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        const r = p.size * (0.4 + k);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
        g.addColorStop(0, hexA(p.color, 0.9 * k)); g.addColorStop(0.4, hexA(p.color, 0.35 * k)); g.addColorStop(1, hexA(p.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, TAU); ctx.fill();
      } else {
        // petal
        ctx.globalCompositeOperation = 'source-over';
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.fillStyle = hexA(p.color, 0.9);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.6, p.size * 1.5, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function render() {
    const t = S.time;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawBackground(t);
    if (S.screen === 'levels') return;
    if (!S.L) return;
    const { cell, ox, oy, cols, rows } = G;
    // board backdrop
    ctx.save();
    roundRect(ctx, ox - 12, oy - 12, cols * cell + 24, rows * cell + 24, 24);
    ctx.fillStyle = 'rgba(5,10,22,0.68)'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(140,195,255,0.10)'; ctx.stroke();
    if (S.screen === 'game') {
      ctx.shadowColor = 'rgba(255,220,160,' + (0.10 + 0.25 * S.flash) + ')';
      ctx.shadowBlur = 40 + 60 * S.flash;
      ctx.strokeStyle = 'rgba(255,225,170,' + (0.10 + 0.5 * S.flash) + ')';
      ctx.stroke();
    }
    ctx.restore();

    // cells
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const ch = S.L.rows[y][x];
        const px = ox + x * cell, py = oy + y * cell;
        if (ch === '#') drawWall(x, y, px, py, cell);
        else drawFloor(x, y, px, py, cell);
      }
    }

    // beams
    drawBeams(t);

    // objects
    for (const pr of S.L.prisms) drawPrism(pr, t);
    for (let i = 0; i < S.L.mirrors.length; i++) drawMirror(i, t);
    for (const s of S.L.sources) drawLantern(s, t);
    for (let i = 0; i < S.L.buds.length; i++) drawBud(S.L.buds[i], i, t);

    // particles & flash
    drawParticles();
    if (S.flash > 0.01 && S.screen === 'game') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,232,190,' + (S.flash * 0.16) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ input
  function pickMirror(px, py) {
    if (!S.L) return -1;
    const gx = Math.floor((px - G.ox) / G.cell), gy = Math.floor((py - G.oy) / G.cell);
    for (let i = 0; i < S.L.mirrors.length; i++) {
      if (S.L.mirrors[i].x === gx && S.L.mirrors[i].y === gy) return i;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', e => {
    Sound.unlock();
    if (S.screen !== 'game' || S.solved) return;
    const i = pickMirror(e.clientX, e.clientY);
    if (i >= 0) toggleMirror(i);
  });
  canvas.addEventListener('pointermove', e => {
    S.pointer.x = e.clientX; S.pointer.y = e.clientY;
    if (S.screen === 'game' && !S.solved) {
      const i = pickMirror(e.clientX, e.clientY);
      S.hoverMirror = i;
      canvas.classList.toggle('pointer', i >= 0);
    } else {
      S.hoverMirror = -1;
      canvas.classList.remove('pointer');
    }
  });
  canvas.addEventListener('pointerleave', () => { S.hoverMirror = -1; canvas.classList.remove('pointer'); });

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'm') { toggleSound(); return; }
    if (k === 'escape') {
      if (!dom.howto.classList.contains('hidden')) { dom.howto.classList.add('hidden'); return; }
      if (!dom.complete.classList.contains('hidden')) { dom.complete.classList.add('hidden'); return; }
      if (S.screen === 'game') { Sound.ui(); goLevels(); }
      return;
    }
    if (S.screen === 'game') {
      if (k === 'r' && !S.solved) resetLevel();
      if ((k === 'n' || k === 'enter') && S.solved && S.completeShown) nextFromComplete();
    }
  });

  // ------------------------------------------------------------------ buttons
  function toggleSound() {
    Sound.unlock();
    const m = Sound.toggleMute();
    dom.btnSound.classList.toggle('off', m);
  }

  $('#btn-play').addEventListener('click', () => {
    Sound.unlock(); Sound.ui();
    const nxt = nextUnfinished();
    if (nxt) openGame(nxt.id); else goLevels();
  });
  $('#btn-levels-title').addEventListener('click', () => { Sound.unlock(); Sound.ui(); goLevels(); });
  $('#btn-howto').addEventListener('click', () => { Sound.unlock(); Sound.ui(); dom.howto.classList.remove('hidden'); });
  $('#btn-howto-close').addEventListener('click', () => { Sound.ui(); dom.howto.classList.add('hidden'); });
  $('#btn-howto-ok').addEventListener('click', () => { Sound.ui(); dom.howto.classList.add('hidden'); });
  $('#btn-back-title').addEventListener('click', () => { Sound.ui(); goTitle(); });
  $('#btn-hud-back').addEventListener('click', () => { Sound.ui(); S.attract = null; goLevels(); });
  $('#btn-reset').addEventListener('click', () => resetLevel());
  $('#btn-sound').addEventListener('click', () => toggleSound());
  $('#btn-complete-next').addEventListener('click', () => nextFromComplete());
  $('#btn-complete-replay').addEventListener('click', () => {
    dom.complete.classList.add('hidden'); resetLevel();
  });
  $('#btn-complete-levels').addEventListener('click', () => { dom.complete.classList.add('hidden'); Sound.ui(); goLevels(); });

  // ------------------------------------------------------------------ main loop
  let last = performance.now();
  function update(dt) {
    S.time += dt;
    // mirror rotation animation
    for (let i = 0; i < S.orient.length; i++) {
      const target = S.orient[i] === '/' ? -Math.PI / 4 : Math.PI / 4;
      S.mirrorAngle[i] = lerp(S.mirrorAngle[i], target, Math.min(1, dt * 16));
    }
    // bloom animation
    for (let i = 0; i < S.bloomAnim.length; i++) {
      const target = S.sim && S.sim.bloomed[i] ? 1 : 0;
      if (target > S.bloomAnim[i]) S.bloomAnim[i] = Math.min(1, S.bloomAnim[i] + dt * 2.4);
      else if (target < S.bloomAnim[i]) S.bloomAnim[i] = Math.max(0, S.bloomAnim[i] - dt * 1.6);
    }
    updateParticles(dt);
    S.flash = Math.max(0, S.flash - dt * 2.0);
    if (S.screen === 'title') updateAttract(dt);
    if (S.screen === 'game' && S.solved && !S.completeShown) {
      S.completeTimer -= dt;
      if (S.completeTimer <= 0) showComplete();
    }
  }
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  if (Sound.muted) dom.btnSound.classList.add('off');
  goTitle();
  requestAnimationFrame(frame);

  // small debug surface (used by automated playtests)
  window.__lumen = {
    S,
    get G() { return G; },
    openGame, goLevels, goTitle, resetLevel, toggleMirror, nextFromComplete, openEndless,
    findLevel: id => LEVELS.find(l => l.id === id),
    mirrorPx: i => { const m = S.L.mirrors[i]; return cellCenterPx(m.x, m.y); },
    solveCurrent: () => C.solve(S.level),
    progress: () => progress
  };
}());
