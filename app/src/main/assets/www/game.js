/* =========================================================
   CARES PLAY · juego de combinar emojis (match-3)
   Funciona sin internet: sonidos generados con Web Audio,
   sin fuentes ni librerías externas.
   ========================================================= */
'use strict';
(() => {

// ---------- Configuración ----------
const COLORS = ['🍎', '💎', '⭐', '🍀', '🍊', '🍇'];
const HEX = ['#ff4d6d', '#38b6ff', '#ffc93c', '#2ee59d', '#ff8a3d', '#b46bff'];
const N = 8;
const SAVE_KEY = 'cares-play-save-v2';
const OLD_SAVE_KEY = 'cares-play-game_save';
const COST = { hammer: 90, shuffle: 60, moves: 120 };
const BOOSTER_INFO = {
  hammer: { icon: '🔨', name: 'Martillo' },
  shuffle: { icon: '🔀', name: 'Mezclar' },
  moves: { icon: '➕', name: '+5 movimientos' },
};
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Plano de cada nivel (8x8): . normal · i hielo · I hielo doble · b caja · B caja reforzada
const E = '........';
const LEVELS = [
  { name: 'El Despertar', moves: 20, colors: 5, goals: [{ c: 0, n: 12 }] },
  { name: 'Minería Estelar', moves: 22, colors: 5, goals: [{ c: 1, n: 15 }, { c: 2, n: 12 }] },
  { name: 'Primer Hielo', moves: 26, colors: 5, goals: [{ ice: 1 }],
    layout: [E, E, '..iiii..', '.iiiiii.', '.iiiiii.', '..iiii..', E, E] },
  { name: 'Cajas Selladas', moves: 26, colors: 5, goals: [{ box: 1 }],
    layout: [E, E, E, '.b.bb.b.', '.b.bb.b.', E, E, E] },
  { name: 'Racimos Intensos', moves: 27, colors: 6, goals: [{ c: 5, n: 18 }, { ice: 1 }],
    layout: ['i......i', '.i....i.', '..i..i..', '...ii...', '...ii...', '..i..i..', '.i....i.', 'i......i'] },
  { name: 'La Gran Cosecha', moves: 25, colors: 6, goals: [{ c: 1, n: 18 }, { c: 0, n: 18 }, { box: 1 }],
    layout: [E, E, 'b.b..b.b', E, E, 'b.b..b.b', E, E] },
  { name: 'Bosque Laberíntico', moves: 25, colors: 6, goals: [{ c: 2, n: 20 }, { box: 1 }],
    layout: [E, '.B....B.', E, '...BB...', '...BB...', E, '.B....B.', E] },
  { name: 'Cóctel de Vitaminas', moves: 26, colors: 6, goals: [{ c: 0, n: 15 }, { c: 4, n: 15 }, { c: 5, n: 15 }] },
  { name: 'El Gran Trébol', moves: 29, colors: 6, goals: [{ c: 3, n: 22 }, { ice: 1 }],
    layout: [E, E, '..IIII..', '..IIII..', '..IIII..', '..IIII..', E, E] },
  { name: 'Bloqueo Masivo', moves: 31, colors: 6, goals: [{ box: 1 }, { ice: 1 }],
    layout: [E, 'bbbbbbbb', E, 'iiiiiiii', 'iiiiiiii', E, E, E] },
  { name: 'Cascada Infinita', moves: 25, colors: 6, goals: [{ score: 4500 }] },
  { name: 'Laberinto Vertical', moves: 28, colors: 6, goals: [{ c: 4, n: 20 }, { box: 1 }],
    layout: [E, '.b.b.b.b', '.b.b.b.b', '.B.B.B.B', E, E, E, E] },
  { name: 'El Abismo', moves: 31, colors: 6, goals: [{ c: 1, n: 20 }, { ice: 1 }],
    layout: [E, E, E, E, E, 'IIIIIIII', 'IIIIIIII', 'IIIIIIII'] },
  { name: 'Diluvio Divino', moves: 25, colors: 6, goals: [{ c: 2, n: 28 }, { c: 0, n: 28 }] },
  { name: 'Fortaleza', moves: 33, colors: 6, goals: [{ box: 1 }, { ice: 1 }],
    layout: [E, '.BBBBBB.', '.b....b.', '.b.II.b.', '.b.II.b.', '.b....b.', '.BBBBBB.', E] },
  { name: 'Glaciar', moves: 33, colors: 6, goals: [{ ice: 1 }],
    layout: [E, E, 'iiiiiiii', 'iiiIIiii', 'iiiIIiii', 'iiiiiiii', E, E] },
  { name: 'Tormenta', moves: 26, colors: 6, goals: [{ c: 3, n: 25 }, { c: 4, n: 25 }, { box: 1 }],
    layout: [E, 'b......b', E, '..i..i..', '..i..i..', E, 'b......b', E] },
  { name: 'Relojería', moves: 20, colors: 6, goals: [{ c: 0, n: 18 }, { score: 3500 }] },
  { name: 'Cumbre Helada', moves: 33, colors: 6, goals: [{ c: 5, n: 22 }, { ice: 1 }],
    layout: ['IIIIIIII', 'iiiiiiii', E, E, E, E, '.b.bb.b.', E] },
  { name: 'GRAN TRAVESÍA', moves: 38, colors: 6, goals: [{ c: 0, n: 25 }, { c: 1, n: 25 }, { box: 1 }, { ice: 1 }],
    layout: ['iiiiiiii', 'B......B', '.b.II.b.', '..bIIb..', '..bIIb..', '.b.II.b.', 'B......B', 'iiiiiiii'] },
];

// Niveles 21 a 100: se generan siempre iguales (misma "semilla" por nivel),
// con dificultad que sube poco a poco y un nivel jefe cada 10.
const NOUNS = ['Valle', 'Río', 'Cumbre', 'Isla', 'Bosque', 'Cueva', 'Templo', 'Jardín', 'Desierto', 'Volcán',
  'Lago', 'Galaxia', 'Arrecife', 'Castillo', 'Pradera', 'Glaciar', 'Selva', 'Nebulosa', 'Cañón', 'Oasis'];
const COMPLEMENTS = ['de Cristal', 'del Alba', 'de Fuego', 'de Luna', 'del Trueno', 'de Miel', 'de Neón', 'del Sol',
  'de Hielo', 'de Jade', 'de Coral', 'del Viento', 'de Rubí', 'de Plata', 'de Estrellas', 'del Eco'];
const BOSS_NAMES = ['Desafío del Dragón', 'Trono de Hielo', 'Fortaleza Oscura', 'Corona Dorada', 'Tormenta Eléctrica',
  'Reino de Cristal', 'Furia Volcánica', 'Laberinto Eterno', 'GRAN FINAL CARES'];
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function genLevel(n) {
  const R = seeded(n * 9973 + 17);
  const d = (n - 21) / 79;                 // 0 → 1 según avanza
  const boss = n % 10 === 0;
  const i = n - 21;
  const name = boss ? BOSS_NAMES[n === 100 ? 8 : (n / 10) - 3] : `${NOUNS[i % 20]} ${COMPLEMENTS[(i % 20 + 5 * Math.floor(i / 20)) % 16]}`;
  let moves = Math.round(24 + d * 8 + (boss ? 4 : 0) + R() * 3);
  const g = Array.from({ length: 8 }, () => Array(8).fill('.'));
  const four = R() < 0.4;                  // simetría en cuatro partes o solo espejo
  const put = (r, c, ch) => { const pts = [[r, c], [r, 7 - c]]; if (four) pts.push([7 - r, c], [7 - r, 7 - c]); pts.forEach(([y, x]) => { g[y][x] = ch; }); };
  const count = (chs) => g.flat().filter((x) => chs.includes(x)).length;
  const placeMany = (target, rows, chFn) => {
    for (let guard = 0; guard < 300 && count('iIbB') - 0 < target + countBase; guard++) {
      const r = rows[0] + Math.floor(R() * (rows[1] - rows[0] + 1)), c = Math.floor(R() * 4);
      if (g[r][c] === '.') put(r, c, chFn());
    }
  };
  let countBase = 0;
  const addIce = () => { countBase = count('iIbB'); placeMany(Math.min(30, Math.round(10 + d * 16 + R() * 4)), [0, 7], () => (R() < 0.1 + d * 0.35 ? 'I' : 'i')); };
  const addBox = () => { countBase = count('iIbB'); placeMany(Math.min(16, Math.round(4 + d * 8 + R() * 2)), [1, 6], () => (R() < 0.1 + d * 0.4 ? 'B' : 'b')); };
  const colorGoals = (k, factor) => {
    const picks = []; while (picks.length < k) { const c = Math.floor(R() * 6); if (!picks.includes(c)) picks.push(c); }
    return picks.map((c) => ({ c, n: Math.max(8, Math.round(moves * factor * (0.9 + d * 0.3))) }));
  };
  let goals;
  if (boss) { addBox(); addIce(); goals = [{ box: 1 }, { ice: 1 }, ...colorGoals(1, 0.45)]; moves += 3; }
  else if (n % 7 === 0) { goals = [{ score: Math.round((moves * 170 * (1 + d * 0.3)) / 100) * 100 }]; }
  else {
    const mode = Math.floor(R() * 4);
    if (mode === 0) { const k = 1 + Math.floor(R() * 3); goals = colorGoals(k, k === 1 ? 0.95 : k === 2 ? 0.65 : 0.48); }
    else if (mode === 1) { addIce(); goals = [{ ice: 1 }, ...(R() < 0.5 ? colorGoals(1, 0.45) : [])]; }
    else if (mode === 2) { addBox(); goals = [{ box: 1 }, ...(R() < 0.5 ? colorGoals(1, 0.45) : [])]; }
    else { addBox(); addIce(); goals = [{ box: 1 }, { ice: 1 }]; moves += 2; }
  }
  const def = { name, moves, colors: 6, goals };
  if (g.flat().some((x) => x !== '.')) def.layout = g.map((row) => row.join(''));
  return def;
}
for (let n = LEVELS.length + 1; n <= 100; n++) LEVELS.push(genLevel(n));

// ---------- Guardado ----------
const defaultSave = () => ({
  unlocked: 1, stars: {}, best: {}, coins: 200,
  boosters: { hammer: 3, shuffle: 2, moves: 2 }, muted: false,
});
let S = loadSave();

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const s = Object.assign(defaultSave(), d);
      s.boosters = Object.assign(defaultSave().boosters, d.boosters || {});
      s.unlocked = Math.max(1, Math.min(LEVELS.length, s.unlocked | 0));
      return s;
    }
    const old = localStorage.getItem(OLD_SAVE_KEY);
    if (old) {
      const o = JSON.parse(old);
      const s = defaultSave();
      s.unlocked = Math.max(1, Math.min(LEVELS.length, o.maxLevelUnlocked | 0 || 1));
      if (typeof o.coins === 'number') s.coins = o.coins;
      if (o.settings && o.settings.sound === false) s.muted = true;
      return s;
    }
  } catch (e) { /* datos dañados: empezar de cero */ }
  return defaultSave();
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* almacenamiento lleno o bloqueado */ } }

// ---------- Utilidades ----------
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
const K = (r, c) => r * N + c;
const RC = (k) => [(k / N) | 0, k % N];
const rand = (n) => Math.floor(Math.random() * n);

// ================= SONIDO (Web Audio) =================
const Sound = {
  ctx: null, master: null, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      this.master = this.ctx.createGain();
      this.master.gain.value = S.muted ? 0 : 0.7;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.02); },
  ok() { return this.ctx && !S.muted; },
  env(g, t, v, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  },
  tone(f, d, o = {}) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + (o.delay || 0);
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    this.env(g, t, o.v ?? 0.2, o.a || 0.008, d);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + d + 0.05);
  },
  noise(d, o = {}) {
    if (!this.ok() || !this.noiseBuf) return;
    const t = this.ctx.currentTime + (o.delay || 0);
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = o.ft || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    const g = this.ctx.createGain();
    this.env(g, t, o.v ?? 0.15, o.a || 0.005, d);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + d + 0.05);
  },
};
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];
const sfx = {
  click() { Sound.tone(880, 0.06, { type: 'triangle', v: 0.1 }); },
  select() { Sound.tone(620, 0.08, { type: 'triangle', v: 0.12, to: 860 }); },
  swap() { Sound.tone(420, 0.12, { type: 'triangle', v: 0.13, to: 660 }); Sound.noise(0.08, { f: 3000, v: 0.04 }); },
  invalid() { Sound.tone(230, 0.11, { type: 'square', v: 0.05, to: 170 }); Sound.tone(210, 0.14, { type: 'square', v: 0.05, to: 150, delay: 0.12 }); },
  match(n) {
    const f = SCALE[Math.min(n - 1, SCALE.length - 1)];
    Sound.tone(f, 0.24, { type: 'sine', v: 0.18 });
    Sound.tone(f * 1.5, 0.18, { type: 'triangle', v: 0.07, delay: 0.04 });
    Sound.noise(0.1, { f: 5000, v: 0.05, ft: 'highpass' });
  },
  special() { [784, 988, 1175, 1568].forEach((f, i) => Sound.tone(f, 0.16, { type: 'triangle', v: 0.1, delay: i * 0.05 })); },
  rocket() { Sound.noise(0.4, { f: 700, to: 5000, v: 0.16 }); Sound.tone(900, 0.32, { type: 'sawtooth', v: 0.04, to: 200 }); },
  bomb() { Sound.tone(150, 0.5, { type: 'sine', v: 0.45, to: 35 }); Sound.noise(0.5, { f: 500, to: 80, v: 0.32, ft: 'lowpass' }); },
  rainbow() { for (let i = 0; i < 10; i++) Sound.tone(600 + i * 120, 0.12, { type: 'sine', v: 0.08, delay: i * 0.035 }); Sound.noise(0.6, { f: 6000, v: 0.05, ft: 'highpass' }); },
  ice() { Sound.noise(0.15, { f: 6000, v: 0.12, ft: 'highpass' }); Sound.tone(1900, 0.1, { type: 'sine', v: 0.06, to: 2500 }); },
  box() { Sound.noise(0.18, { f: 500, v: 0.25, ft: 'lowpass' }); Sound.tone(160, 0.15, { type: 'square', v: 0.05, to: 90 }); },
  shuffle() { for (let i = 0; i < 7; i++) Sound.tone(400 + Math.random() * 700, 0.08, { type: 'triangle', v: 0.06, delay: i * 0.05 }); },
  hammer() { Sound.tone(120, 0.2, { type: 'square', v: 0.1, to: 60 }); Sound.noise(0.2, { f: 900, v: 0.3, ft: 'lowpass' }); },
  tick(i) { Sound.tone(700 + i * 60, 0.08, { type: 'triangle', v: 0.1 }); },
  star(i) { const f = [784, 988, 1319][i] || 1319; Sound.tone(f, 0.4, { type: 'triangle', v: 0.16 }); Sound.tone(f * 2, 0.3, { type: 'sine', v: 0.05, delay: 0.05 }); },
  win() {
    const n = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const d = [0, 0.12, 0.24, 0.36, 0.52, 0.62, 0.74];
    n.forEach((f, i) => { Sound.tone(f, 0.3, { type: 'triangle', v: 0.14, delay: d[i] }); Sound.tone(f / 2, 0.3, { type: 'sine', v: 0.08, delay: d[i] }); });
  },
  lose() { [392, 349.2, 311.1, 261.6].forEach((f, i) => Sound.tone(f, 0.38, { type: 'triangle', v: 0.13, delay: i * 0.18 })); },
  coin() { Sound.tone(988, 0.08, { type: 'square', v: 0.05 }); Sound.tone(1319, 0.22, { type: 'square', v: 0.05, delay: 0.07 }); },
};

// ================= EFECTOS VISUALES =================
const FX = {
  cv: null, ctx: null, parts: [], running: false, dpr: 1,
  init() { this.cv = $('fx-canvas'); this.ctx = this.cv.getContext('2d'); this.resize(); },
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = innerWidth * this.dpr; this.cv.height = innerHeight * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },
  add(p) { this.parts.push(p); if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900); if (!this.running) { this.running = true; requestAnimationFrame(() => this.loop()); } },
  burst(x, y, color, n = 12, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (o.speed || 5) * (0.4 + Math.random());
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 1.5), g: o.g ?? 0.18, life: 1, decay: 0.018 + Math.random() * 0.02,
        size: (o.size || 4) * (0.5 + Math.random()), color, shape: o.shape || (Math.random() < 0.35 ? 'star' : 'dot'), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
    }
  },
  ring(x, y, color, max = 120) { this.add({ ring: true, x, y, r: 6, max, color, life: 1 }); },
  confetti() {
    const cols = ['#ffd23f', '#ff4fa3', '#38d6ff', '#2ee59d', '#8b5cff', '#ff8a3d'];
    for (let i = 0; i < 160; i++) {
      this.add({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.4, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, g: 0.05,
        life: 1, decay: 0.004 + Math.random() * 0.004, size: 6 + Math.random() * 6, color: cols[rand(cols.length)], shape: 'conf', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
  },
  loop() {
    const c = this.ctx;
    c.clearRect(0, 0, innerWidth, innerHeight);
    this.parts = this.parts.filter((p) => {
      p.life -= p.decay || 0.03;
      if (p.life <= 0) return false;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      if (p.ring) {
        p.r += (p.max - p.r) * 0.16;
        c.strokeStyle = p.color; c.lineWidth = 6 * p.life; c.shadowColor = p.color; c.shadowBlur = 20;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.stroke();
        p.decay = 0.045;
      } else {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.rot += p.vr;
        c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color;
        if (p.shape === 'star') { drawStar(c, p.size * 1.3); }
        else if (p.shape === 'conf') { c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
        else if (p.shape === 'shard') { c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); }
        else { c.beginPath(); c.arc(0, 0, p.size / 2, 0, Math.PI * 2); c.fill(); }
      }
      c.restore();
      return p.y < innerHeight + 40;
    });
    if (this.parts.length) requestAnimationFrame(() => this.loop());
    else { this.running = false; c.clearRect(0, 0, innerWidth, innerHeight); }
  },
};
function drawStar(c, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
function fxEl(cls, style, ms, html = '') {
  const el = document.createElement('div');
  el.className = cls; el.innerHTML = html;
  Object.assign(el.style, style);
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), ms);
  return el;
}
function popup(x, y, text, color = '#fff') { const el = fxEl('float-score', { left: x + 'px', top: y + 'px' }, 950, text); el.style.setProperty('--fc', color); }
function bigText(text, pink = false) { fxEl('combo-text' + (pink ? ' pink' : ''), {}, 1150, text); }
function shake(big) { const b = $('board'); b.classList.remove('shake', 'shake-big'); void b.offsetWidth; b.classList.add(big ? 'shake-big' : 'shake'); }
function boardRect() { return $('tiles').getBoundingClientRect(); }
function center(r, c) { const rc = boardRect(); const cs = rc.width / N; return { x: rc.left + (c + 0.5) * cs, y: rc.top + (r + 0.5) * cs, cs }; }
function beam(r, c, dir, color) {
  const rc = boardRect(), cs = rc.width / N;
  if (dir === 'h') fxEl('beam', { left: rc.left - 10 + 'px', width: rc.width + 20 + 'px', top: rc.top + (r + 0.2) * cs + 'px', height: cs * 0.6 + 'px', '--fc': color }, 500);
  else fxEl('beam v', { top: rc.top - 10 + 'px', height: rc.height + 20 + 'px', left: rc.left + (c + 0.2) * cs + 'px', width: cs * 0.6 + 'px', '--fc': color }, 500);
}
const lastFx = {};
function throttle(name, ms) { const now = performance.now(); if (lastFx[name] && now - lastFx[name] < ms) return false; lastFx[name] = now; return true; }
function flash() { if (throttle('flash', 350)) fxEl('flash', {}, 460); }

function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  $('toasts').appendChild(el); setTimeout(() => el.remove(), 2600);
}

// ================= ESTADO DEL JUEGO =================
let G = null;          // nivel en curso
let cells = [];        // [r][c] { box, ice }
let T = [];            // [r][c] ficha | null
let cellEls = [];
const tileEls = new Map();
let nextId = 1;
let busy = false, ended = false, selected = null, boosterMode = null, hintTimer = null;

const tilesEl = () => $('tiles');
function newTile(color, sp = null) { return { id: nextId++, c: color, sp }; }
function randColor() { return rand(G.colors); }

function colorAt(r, c) {
  if (!inB(r, c)) return -1;
  const t = T[r][c];
  if (!t || t.sp === 'rainbow' || cells[r][c].box) return -1;
  return t.c;
}

// ---------- Dibujo de fichas ----------
function makeEl(t) {
  const el = document.createElement('div');
  el.innerHTML = '<div class="gem"><span class="emo"></span></div>';
  tilesEl().appendChild(el);
  tileEls.set(t.id, el);
  paintTile(t);
  return el;
}
function paintTile(t) {
  const el = tileEls.get(t.id); if (!el) return;
  el.className = 'tile ' + (t.sp === 'rainbow' ? 'sp-rainbow' : 'c' + t.c + (t.sp ? ' sp-' + t.sp : ''));
  el.querySelector('.emo').textContent = t.sp === 'rainbow' ? '🌈' : COLORS[t.c];
}
function place(t, r, c, dur = 0) {
  const el = tileEls.get(t.id) || makeEl(t);
  el.style.setProperty('--t', dur + 'ms');
  el.style.transform = `translate(${c * 100}%, ${r * 100}%)`;
}
function removeTileEl(t) { const el = tileEls.get(t.id); if (el) el.remove(); tileEls.delete(t.id); }

let frostEls = [];
function renderCells() {
  const wrap = $('cells'), frost = $('frost'); wrap.innerHTML = ''; frost.innerHTML = ''; cellEls = []; frostEls = [];
  for (let r = 0; r < N; r++) {
    cellEls.push([]); frostEls.push([]);
    for (let c = 0; c < N; c++) {
      const d = document.createElement('div');
      d.className = 'cell' + ((r + c) % 2 ? ' alt' : '');
      const f = document.createElement('div'); f.className = 'fcell';
      wrap.appendChild(d); frost.appendChild(f); cellEls[r].push(d); frostEls[r].push(f); updateCell(r, c);
    }
  }
}
function updateCell(r, c) {
  const d = cells[r][c], el = cellEls[r][c], f = frostEls[r][c];
  el.classList.toggle('box', d.box > 0); el.classList.toggle('box2', d.box > 1);
  el.classList.toggle('ice', d.ice > 0); el.classList.toggle('ice2', d.ice > 1);
  f.classList.toggle('ice', d.ice > 0); f.classList.toggle('ice2', d.ice > 1);
}
function hitCell(r, c) { const el = cellEls[r][c]; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }

// ---------- Búsqueda de combinaciones ----------
function findGroups() {
  const runs = [];
  for (let r = 0; r < N; r++) {
    let c = 0;
    while (c < N) {
      const col = colorAt(r, c); let e = c + 1;
      if (col >= 0) while (e < N && colorAt(r, e) === col) e++;
      if (col >= 0 && e - c >= 3) { const cs = []; for (let x = c; x < e; x++) cs.push(K(r, x)); runs.push({ dir: 'h', color: col, cells: cs }); }
      c = e;
    }
  }
  for (let c = 0; c < N; c++) {
    let r = 0;
    while (r < N) {
      const col = colorAt(r, c); let e = r + 1;
      if (col >= 0) while (e < N && colorAt(e, c) === col) e++;
      if (col >= 0 && e - r >= 3) { const cs = []; for (let y = r; y < e; y++) cs.push(K(y, c)); runs.push({ dir: 'v', color: col, cells: cs }); }
      r = e;
    }
  }
  if (!runs.length) return [];
  const parent = runs.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map();
  runs.forEach((run, i) => run.cells.forEach((k) => { if (owner.has(k)) parent[find(i)] = find(owner.get(k)); else owner.set(k, i); }));
  const groups = new Map();
  runs.forEach((run, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, { cells: new Set(), color: run.color, maxLen: 0, hasH: false, hasV: false, dir: run.dir });
    const g = groups.get(root);
    run.cells.forEach((k) => g.cells.add(k));
    if (run.cells.length > g.maxLen) { g.maxLen = run.cells.length; g.dir = run.dir; }
    if (run.dir === 'h') g.hasH = true; else g.hasV = true;
  });
  return [...groups.values()];
}
function matchAt(r, c) {
  const col = colorAt(r, c); if (col < 0) return false;
  let h = 1; for (let x = c - 1; colorAt(r, x) === col; x--) h++; for (let x = c + 1; colorAt(r, x) === col; x++) h++;
  if (h >= 3) return true;
  let v = 1; for (let y = r - 1; colorAt(y, c) === col; y--) v++; for (let y = r + 1; colorAt(y, c) === col; y++) v++;
  return v >= 3;
}
function findMove() {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (!inB(r2, c2)) continue;
      const a = T[r][c], b = T[r2][c2]; if (!a || !b) continue;
      if (a.sp === 'rainbow' || b.sp === 'rainbow' || (a.sp && b.sp)) return [r, c, r2, c2];
      T[r][c] = b; T[r2][c2] = a;
      const ok = matchAt(r, c) || matchAt(r2, c2);
      T[r][c] = a; T[r2][c2] = b;
      if (ok) return [r, c, r2, c2];
    }
  }
  return null;
}
function mostCommonColor() {
  const cnt = new Array(6).fill(0);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const col = colorAt(r, c); if (col >= 0) cnt[col]++; }
  return cnt.indexOf(Math.max(...cnt));
}

// ---------- Área de cada pieza especial ----------
function specialArea(t, r, c) {
  const out = [];
  if (t.sp === 'h') for (let x = 0; x < N; x++) out.push(K(r, x));
  else if (t.sp === 'v') for (let y = 0; y < N; y++) out.push(K(y, c));
  else if (t.sp === 'bomb') { for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (inB(y, x)) out.push(K(y, x)); }
  else if (t.sp === 'rainbow') {
    const col = t.target ?? mostCommonColor(); t.usedColor = col; out.push(K(r, c));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (colorAt(y, x) === col) out.push(K(y, x));
  }
  return out;
}
function specialFx(f) {
  const { t, r, c, area } = f; const p = center(r, c);
  if (t.sp === 'h' || t.sp === 'v') { beam(r, c, t.sp, HEX[t.c]); if (throttle('rocket', 70)) sfx.rocket(); shake(false); }
  else if (t.sp === 'bomb') { FX.ring(p.x, p.y, HEX[t.c], p.cs * 2.2); FX.burst(p.x, p.y, '#ffd23f', 26, { speed: 8, size: 6 }); flash(); if (throttle('bomb', 90)) sfx.bomb(); shake(true); }
  else if (t.sp === 'rainbow') {
    sfx.rainbow(); shake(true);
    area.forEach((k) => { const [y, x] = RC(k); const q = center(y, x); FX.burst(q.x, q.y, HEX[t.usedColor] || '#fff', 6, { shape: 'star', speed: 3 }); });
    FX.ring(p.x, p.y, '#fff', p.cs * 4);
  }
}

// ---------- Explosión / limpieza ----------
async function blast(initial, opt = {}) {
  const keep = opt.keep || new Set();
  const mult = 1 + ((opt.cascade || 1) - 1) * 0.5;
  const queue = [...initial]; const done = new Set(); const boxHit = new Set(); const fired = [];
  if (opt.match) {
    for (const k of initial) {
      const [r, c] = RC(k);
      for (const [dr, dc] of DIRS) { const y = r + dr, x = c + dc; if (inB(y, x) && cells[y][x].box > 0) boxHit.add(K(y, x)); }
    }
  }
  while (queue.length) {
    const k = queue.shift(); if (done.has(k)) continue; done.add(k);
    const [r, c] = RC(k);
    if (cells[r][c].box > 0) { boxHit.add(k); continue; }
    const t = T[r][c]; if (!t) continue;
    if (t.sp && !keep.has(k)) { const area = specialArea(t, r, c); fired.push({ t, r, c, area }); area.forEach((x) => queue.push(x)); }
  }
  fired.forEach(specialFx);

  let pts = 0, sx = 0, sy = 0, n = 0, iceBroke = false, boxBroke = false;
  const toRemove = [];
  for (const k of done) {
    const [r, c] = RC(k);
    if (cells[r][c].box > 0) continue;
    const t = T[r][c]; if (!t) continue;
    if (t.sp !== 'rainbow') collect(t.c);
    pts += 20;
    const p = center(r, c); sx += p.x; sy += p.y; n++;
    if (cells[r][c].ice > 0) {
      cells[r][c].ice--; updateCell(r, c); pts += 40; iceBroke = true;
      FX.burst(p.x, p.y, '#cfefff', 10, { shape: 'shard', speed: 4, size: 5 });
      if (cells[r][c].ice === 0) goalDec('ice');
    }
    FX.burst(p.x, p.y, t.sp === 'rainbow' ? '#ffffff' : HEX[t.c], 9, { speed: 4.5 });
    const el = tileEls.get(t.id);
    if (!keep.has(k)) { if (el) el.classList.add('pop'); toRemove.push([r, c, t]); }
  }
  for (const k of boxHit) {
    const [r, c] = RC(k); const d = cells[r][c]; if (d.box <= 0) continue;
    d.box--; hitCell(r, c); pts += 60; boxBroke = true;
    const p = center(r, c);
    FX.burst(p.x, p.y, '#b0773f', 10, { shape: 'shard', speed: 4, size: 6 });
    if (d.box === 0) { goalDec('box'); pts += 60; FX.burst(p.x, p.y, '#e6b27a', 16, { shape: 'shard', speed: 6, size: 7 }); }
    updateCell(r, c);
  }
  pts = Math.round(pts * mult);
  if (pts) {
    addScore(pts);
    if (n) popup(sx / n, sy / n, '+' + pts, opt.color || '#fff');
  }
  if (opt.match) sfx.match(opt.cascade || 1);
  if (iceBroke) sfx.ice();
  if (boxBroke) sfx.box();
  updateHUD();
  await wait(fired.length ? 320 : 240);
  for (const [r, c, t] of toRemove) { removeTileEl(t); if (T[r][c] === t) T[r][c] = null; }
}

// ---------- Gravedad y relleno ----------
async function gravity() {
  let maxD = 0; const spawn = [];
  for (let c = 0; c < N; c++) {
    const slots = []; for (let r = N - 1; r >= 0; r--) if (cells[r][c].box === 0) slots.push(r);
    const existing = []; for (const r of slots) if (T[r][c]) existing.push({ t: T[r][c], r });
    for (const r of slots) T[r][c] = null;
    for (let i = 0; i < slots.length; i++) {
      const r = slots[i];
      if (i < existing.length) {
        const { t, r: fr } = existing[i]; T[r][c] = t;
        if (fr !== r) { const d = Math.min(150 + (r - fr) * 55, 560); place(t, r, c, d); maxD = Math.max(maxD, d); }
      } else {
        const j = i - existing.length; const t = newTile(randColor()); T[r][c] = t;
        const start = -1 - j; place(t, start, c, 0);
        const d = Math.min(150 + (r - start) * 55, 620); spawn.push([t, r, c, d]); maxD = Math.max(maxD, d);
      }
    }
  }
  if (spawn.length) { void tilesEl().offsetWidth; spawn.forEach(([t, r, c, d]) => place(t, r, c, d)); }
  if (maxD) await wait(maxD + 20);
}

// ---------- Resolución de cascadas ----------
const COMBO_WORDS = ['', '', '¡Bien!', '¡Genial!', '¡Increíble!', '¡Espectacular!', '¡CARES COMBO!'];
async function resolve(swap) {
  const MAX_CASCADES = 3;

  async function resolveStep(cascade, move) {
    // Cada paso cede el control antes de buscar y resolver la siguiente cascada.
    await wait(0);
    const groups = findGroups();
    if (!groups.length) return cascade - 1;

    const clear = new Set(); const creates = [];
    for (const g of groups) {
      g.cells.forEach((k) => clear.add(k));
      let type = null;
      if (g.maxLen >= 5) type = 'rainbow';
      else if (g.hasH && g.hasV) type = 'bomb';
      else if (g.maxLen === 4) type = move && cascade === 1 ? move.dir : (g.dir === 'h' ? 'v' : 'h');
      if (!type) continue;
      let pos = null;
      if (cascade === 1 && move) for (const [sr, sc] of move.cells) { const k = K(sr, sc); if (g.cells.has(k) && T[sr][sc] && !T[sr][sc].sp) { pos = k; break; } }
      if (pos === null) { const cand = [...g.cells].filter((k) => { const [r, c] = RC(k); return T[r][c] && !T[r][c].sp; }); if (cand.length) pos = cand[Math.floor(cand.length / 2)]; }
      if (pos !== null) creates.push({ k: pos, type, color: g.color });
    }
    if (cascade >= 2) bigText(COMBO_WORDS[Math.min(cascade, COMBO_WORDS.length - 1)], cascade >= 4);
    const firstColor = HEX[groups[0].color];
    await blast(clear, { match: true, keep: new Set(creates.map((x) => x.k)), cascade, color: firstColor });
    for (const cr of creates) {
      const [r, c] = RC(cr.k); const t = T[r][c]; if (!t) continue;
      t.sp = cr.type; paintTile(t);
      const el = tileEls.get(t.id); if (el) el.classList.add('spawn-special');
      const p = center(r, c); FX.ring(p.x, p.y, '#fff', p.cs * 0.9); FX.burst(p.x, p.y, '#fff', 14, { shape: 'star', speed: 3 });
      addScore(cr.type === 'rainbow' ? 300 : cr.type === 'bomb' ? 200 : 100);
      sfx.special();
      if (cr.type === 'rainbow') bigText('¡Arcoíris!', true);
    }
    await gravity();

    if (cascade < MAX_CASCADES) return resolveStep(cascade + 1, null);
    if (findGroups().length) {
      toast('Cascada larga: mezclando el tablero');
      await shuffleBoard();
    }
    return cascade;
  }

  return resolveStep(1, swap);
}

// ---------- Intercambio ----------
async function trySwap(r1, c1, r2, c2) {
  if (busy || ended || !inB(r2, c2) || !inB(r1, c1)) return;
  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
  const a = T[r1][c1], b = T[r2][c2];
  if (!a || !b) return;
  busy = true; clearHint(); deselect();
  T[r1][c1] = b; T[r2][c2] = a;
  place(a, r2, c2, 170); place(b, r1, c1, 170);
  sfx.swap();
  await wait(180);
  const special = a.sp === 'rainbow' || b.sp === 'rainbow' || (a.sp && b.sp);
  if (!special && !matchAt(r1, c1) && !matchAt(r2, c2)) {
    T[r1][c1] = a; T[r2][c2] = b;
    place(a, r1, c1, 170); place(b, r2, c2, 170);
    sfx.invalid();
    await wait(190);
    busy = false; scheduleHint();
    return;
  }
  G.moves--; updateHUD();
  if (special) { await comboActivate(a, [r2, c2], b, [r1, c1]); await gravity(); }
  await resolve({ cells: [[r2, c2], [r1, c1]], dir: r1 === r2 ? 'h' : 'v' });
  await afterTurn();
}

async function comboActivate(a, pa, b, pb) {
  const ka = K(...pa), kb = K(...pb);
  const [r, c] = pa; const p = center(r, c);
  if (a.sp === 'rainbow' && b.sp === 'rainbow') {
    a.sp = null; b.sp = null; flash(); sfx.rainbow(); sfx.bomb(); shake(true); bigText('¡SÚPER ARCOÍRIS!', true);
    FX.ring(p.x, p.y, '#fff', innerWidth); const all = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) all.push(K(y, x));
    await blast(all, {}); return;
  }
  if (a.sp === 'rainbow' || b.sp === 'rainbow') {
    const R = a.sp === 'rainbow' ? { t: a, k: ka } : { t: b, k: kb };
    const X = R.t === a ? { t: b, k: kb } : { t: a, k: ka };
    if (!X.t.sp) { R.t.target = X.t.c; await blast([R.k, X.k], {}); return; }
    const sp = X.t.sp, col = X.t.c; R.t.sp = null; const targets = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = T[y][x];
      if (t && colorAt(y, x) === col) {
        t.sp = sp === 'bomb' ? 'bomb' : (Math.random() < 0.5 ? 'h' : 'v'); paintTile(t);
        tileEls.get(t.id)?.classList.add('spawn-special'); targets.push(K(y, x));
        const q = center(y, x); FX.burst(q.x, q.y, '#fff', 6, { shape: 'star', speed: 2 });
      }
    }
    sfx.rainbow(); bigText('¡Combo Arcoíris!', true);
    await wait(500);
    await blast([R.k, ...targets], {}); return;
  }
  const types = [a.sp, b.sp]; a.sp = null; b.sp = null;
  const area = new Set([ka, kb]);
  const addRow = (y) => { if (y >= 0 && y < N) { for (let x = 0; x < N; x++) area.add(K(y, x)); beam(y, 0, 'h', '#fff'); } };
  const addCol = (x) => { if (x >= 0 && x < N) { for (let y = 0; y < N; y++) area.add(K(y, x)); beam(0, x, 'v', '#fff'); } };
  const bombs = types.filter((t) => t === 'bomb').length;
  if (bombs === 2) {
    for (let y = r - 2; y <= r + 2; y++) for (let x = c - 2; x <= c + 2; x++) if (inB(y, x)) area.add(K(y, x));
    FX.ring(p.x, p.y, '#ffd23f', p.cs * 4); flash(); sfx.bomb(); sfx.bomb(); shake(true); bigText('¡MEGA BOMBA!');
  } else if (bombs === 1) {
    for (let d = -1; d <= 1; d++) { addRow(r + d); addCol(c + d); }
    flash(); sfx.rocket(); sfx.bomb(); shake(true); bigText('¡Supercruz!');
  } else {
    addRow(r); addCol(c); sfx.rocket(); shake(true); bigText('¡Cruz!');
  }
  await blast([...area], {});
}

// ---------- Después de cada jugada ----------
async function afterTurn() {
  updateHUD();
  if (goalsDone()) { await winSequence(); return; }
  if (G.moves <= 0) { ended = true; busy = true; await wait(450); showLose(); return; }
  if (!findMove()) { toast('Sin jugadas posibles: ¡mezclando!'); await shuffleBoard(); }
  busy = false; scheduleHint();
}

async function shuffleBoard() {
  busy = true;
  const pos = [], tiles = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (T[r][c]) { pos.push([r, c]); tiles.push(T[r][c]); }
  let ok = false;
  for (let tries = 0; tries < 80 && !ok; tries++) {
    for (let i = tiles.length - 1; i > 0; i--) { const j = rand(i + 1); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    pos.forEach(([r, c], i) => { T[r][c] = tiles[i]; });
    ok = !findGroups().length && !!findMove();
    // No dejes que la búsqueda síncrona bloquee la vista previa o la interfaz.
    if (!ok) await wait(0);
  }
  if (!ok) {
    for (let guard = 0; guard < 50 && !ok; guard++) {
      pos.forEach(([r, c]) => { const t = T[r][c]; if (t.sp) return; t.c = safeColor(r, c, true); paintTile(t); });
      ok = !findGroups().length && !!findMove();
      if (!ok) await wait(0);
    }
  }
  pos.forEach(([r, c]) => place(T[r][c], r, c, 450));
  sfx.shuffle();
  await wait(480);
}

function safeColor(r, c, full) {
  let col, tries = 0;
  const same = (y, x, cl) => colorAt(y, x) === cl;
  do {
    col = randColor(); tries++;
  } while (tries < 30 && ((same(r, c - 1, col) && same(r, c - 2, col)) || (same(r - 1, c, col) && same(r - 2, c, col)) ||
    (full && ((same(r, c + 1, col) && same(r, c + 2, col)) || (same(r + 1, c, col) && same(r + 2, c, col)) || (same(r, c - 1, col) && same(r, c + 1, col)) || (same(r - 1, c, col) && same(r + 1, c, col))))));
  return col;
}

// ================= NIVEL =================
function starTargets(def) {
  const sg = def.goals.find((g) => g.score);
  if (sg) return [sg.score, Math.round(sg.score * 1.3), Math.round(sg.score * 1.7)];
  return [def.moves * 60, def.moves * 150, def.moves * 260];
}

async function startLevel(idx) {
  Sound.init();
  const def = LEVELS[idx];
  G = { idx, def, moves: def.moves, score: 0, colors: def.colors || 6, goals: [], s: starTargets(def) };
  ended = false; busy = true; selected = null; cancelBooster();
  cells = []; T = [];
  for (let r = 0; r < N; r++) {
    cells.push([]); T.push([]);
    const row = def.layout ? def.layout[r] : E;
    for (let c = 0; c < N; c++) {
      const ch = row[c] || '.';
      cells[r].push({ box: ch === 'b' ? 1 : ch === 'B' ? 2 : 0, ice: ch === 'i' ? 1 : ch === 'I' ? 2 : 0 });
      T[r].push(null);
    }
  }
  let ice = 0, box = 0;
  cells.flat().forEach((d) => { if (d.ice) ice++; if (d.box) box++; });
  G.goals = def.goals.map((g) => {
    if (g.ice) return { type: 'ice', left: ice, total: ice };
    if (g.box) return { type: 'box', left: box, total: box };
    if (g.score) return { type: 'score', left: g.score, total: g.score };
    return { type: 'c', c: g.c, left: g.n, total: g.n };
  });
  // tablero inicial sin combinaciones y con al menos una jugada
  for (let tries = 0; tries < 60; tries++) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) T[r][c] = null;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!cells[r][c].box) T[r][c] = newTile(safeColor(r, c, false));
    if (findMove()) break;
  }
  tileEls.forEach((el) => el.remove()); tileEls.clear();
  renderCells(); buildGoalsHUD(); updateHUD(); updateBoosters();
  $('hud-level-num').textContent = 'Nivel ' + (idx + 1);
  $('hud-level-name').textContent = def.name;
  showScreen('screen-game');
  await wait(60);
  // caída inicial escalonada
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const t = T[r][c]; if (t) place(t, r - N - 1, c, 0); }
  void tilesEl().offsetWidth;
  for (let r = N - 1; r >= 0; r--) for (let c = 0; c < N; c++) {
    const t = T[r][c]; if (!t) continue;
    const el = tileEls.get(t.id); el.style.transitionDelay = ((N - 1 - r) * 45 + c * 12) + 'ms';
    place(t, r, c, 520);
  }
  await wait(1000);
  tileEls.forEach((el) => { el.style.transitionDelay = ''; });
  busy = false; scheduleHint();
}

function collect(color) {
  G.goals.forEach((g, i) => { if (g.type === 'c' && g.c === color && g.left > 0) { g.left--; bumpGoal(i); } });
}
function goalDec(type) {
  G.goals.forEach((g, i) => { if (g.type === type && g.left > 0) { g.left--; bumpGoal(i); } });
}
function bumpGoal(i) { const el = $('hud-goals').children[i]; if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function addScore(n) { G.score += n; }
function goalsDone() { return G.goals.every((g) => (g.type === 'score' ? G.score >= g.total : g.left <= 0)); }

function goalIcon(g) { return g.type === 'c' ? COLORS[g.c] : g.type === 'ice' ? '🧊' : g.type === 'box' ? '📦' : '🏆'; }
function goalLabel(g) { return g.type === 'c' ? 'Recoge' : g.type === 'ice' ? 'Rompe el hielo' : g.type === 'box' ? 'Rompe las cajas' : 'Consigue puntos'; }
function buildGoalsHUD() {
  $('hud-goals').innerHTML = G.goals.map((g) => `<div class="goal"><span class="g-icon">${goalIcon(g)}</span><span class="g-left"></span></div>`).join('');
}
function updateHUD() {
  if (!G) return;
  $('hud-moves').textContent = G.moves;
  $('hud-moves').parentElement.classList.toggle('low', G.moves <= 5 && !ended);
  $('hud-score').textContent = G.score.toLocaleString('es');
  const max = G.s[2];
  $('score-fill').style.width = Math.min(100, (G.score / max) * 100) + '%';
  G.s.forEach((v, i) => {
    const m = $('star-mark-' + (i + 1));
    m.style.left = Math.min(96, (v / max) * 100) + '%';
    m.classList.toggle('on', G.score >= v);
  });
  const els = $('hud-goals').children;
  G.goals.forEach((g, i) => {
    const el = els[i]; if (!el) return;
    const left = g.type === 'score' ? Math.max(0, g.total - G.score) : g.left;
    el.querySelector('.g-left').textContent = left > 0 ? left.toLocaleString('es') : '✓';
    el.classList.toggle('done', left <= 0);
  });
}

// ---------- Ganar / perder ----------
async function winSequence() {
  if (!G || ended) return;
  ended = true;
  busy = true;
  clearHint();
  sfx.win();
  bigText('¡Nivel superado!');

  // Convierte los movimientos restantes en puntos sin iniciar otra cadena
  // de explosiones o gravedad después de que el objetivo ya se cumplió.
  if (G.moves > 0) {
    addScore(G.moves * 150);
    G.moves = 0;
    updateHUD();
  }

  await wait(700);
  finishWin();
}

function finishWin() {
  const id = G.idx + 1;
  const stars = G.score >= G.s[2] ? 3 : G.score >= G.s[1] ? 2 : 1;
  const prevStars = S.stars[id] || 0;
  const first = !prevStars;
  const coins = Math.max(0, stars - prevStars) * 15 + (first ? 25 : 5);
  S.stars[id] = Math.max(prevStars, stars);
  S.best[id] = Math.max(S.best[id] || 0, G.score);
  if (S.unlocked === id && id < LEVELS.length) S.unlocked = id + 1;
  S.coins += coins;
  persist(); refreshMeta();
  FX.confetti();
  const last = id >= LEVELS.length;
  showModal(`
    <div class="big-emoji">${stars === 3 ? '🏆' : '🎉'}</div>
    <h3>¡Nivel ${id} superado!</h3>
    <div class="result-stars"><span class="rs">★</span><span class="rs">★</span><span class="rs">★</span></div>
    <div class="result-score">${G.score.toLocaleString('es')}</div>
    <p>Mejor marca: ${S.best[id].toLocaleString('es')}</p>
    <div class="result-meta"><span class="pill">🪙 +${coins}</span></div>
    ${last ? '<p><b>¡Completaste CARES PLAY! Eres una leyenda.</b></p>' : ''}
    <div class="modal-actions">
      ${last ? '' : '<button class="btn btn-primary" data-act="next">Siguiente nivel ▶</button>'}
      <div class="modal-actions row" style="margin-top:0">
        <button class="btn btn-glass" data-act="retry">↻ Repetir</button>
        <button class="btn btn-glass" data-act="levels">🗺️ Niveles</button>
      </div>
    </div>`, {
    next: () => { hideModal(); openLevelIntro(G.idx + 1); },
    retry: () => { hideModal(); startLevel(G.idx); },
    levels: () => { hideModal(); goLevels(); },
  });
  const rs = document.querySelectorAll('.result-stars .rs');
  for (let i = 0; i < stars; i++) setTimeout(() => { rs[i].classList.add('on'); sfx.star(i); }, 350 + i * 380);
  setTimeout(() => sfx.coin(), 350 + stars * 380 + 100);
}

function showLose() {
  sfx.lose();
  const canBuy = S.boosters.moves > 0 || S.coins >= COST.moves;
  const label = S.boosters.moves > 0 ? `➕ Usar +5 movimientos (tienes ${S.boosters.moves})` : `➕ +5 movimientos (🪙 ${COST.moves})`;
  const left = G.goals.filter((g) => (g.type === 'score' ? G.score < g.total : g.left > 0))
    .map((g) => `<div class="goal"><span class="g-icon">${goalIcon(g)}</span><span class="g-left">${g.type === 'score' ? (g.total - G.score).toLocaleString('es') : g.left}</span></div>`).join('');
  showModal(`
    <div class="big-emoji">😵</div>
    <h3>¡Sin movimientos!</h3>
    <p>Te faltó muy poco. Esto quedó pendiente:</p>
    <div class="goal-preview">${left}</div>
    <div class="modal-actions">
      ${canBuy ? `<button class="btn btn-pink" data-act="more">${label}</button>` : ''}
      <button class="btn btn-primary" data-act="retry">↻ Reintentar</button>
      <button class="btn btn-glass" data-act="levels">🗺️ Niveles</button>
    </div>`, {
    more: () => {
      if (S.boosters.moves > 0) S.boosters.moves--; else S.coins -= COST.moves;
      persist(); refreshMeta(); updateBoosters();
      G.moves += 5; ended = false; busy = false; hideModal(); updateHUD(); sfx.special(); scheduleHint();
      toast('+5 movimientos. ¡Tú puedes!');
    },
    retry: () => { hideModal(); startLevel(G.idx); },
    levels: () => { hideModal(); goLevels(); },
  });
}

// ---------- Pista automática ----------
function scheduleHint() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    if (busy || ended || !G || !$('screen-game').classList.contains('active')) return;
    const m = findMove(); if (!m) return;
    [[m[0], m[1]], [m[2], m[3]]].forEach(([r, c]) => tileEls.get(T[r][c].id)?.classList.add('hint'));
  }, 6000);
}
function clearHint() { clearTimeout(hintTimer); document.querySelectorAll('.tile.hint').forEach((el) => el.classList.remove('hint')); }

// ---------- Selección y controles ----------
function select(r, c) { deselect(); selected = [r, c]; tileEls.get(T[r][c].id)?.classList.add('selected'); sfx.select(); }
function deselect() { if (selected) { const t = T[selected[0]][selected[1]]; if (t) tileEls.get(t.id)?.classList.remove('selected'); } selected = null; }
function cellFromEvent(e) {
  const rc = boardRect(); const cs = rc.width / N;
  const c = Math.floor((e.clientX - rc.left) / cs), r = Math.floor((e.clientY - rc.top) / cs);
  return inB(r, c) ? { r, c } : null;
}
function tapCell(r, c) {
  if (!T[r][c]) return;
  if (!selected) return select(r, c);
  const [sr, sc] = selected;
  if (sr === r && sc === c) { deselect(); return; }
  if (Math.abs(sr - r) + Math.abs(sc - c) === 1) { deselect(); trySwap(sr, sc, r, c); return; }
  select(r, c);
}
let ptr = null;
function bindBoard() {
  const el = tilesEl();
  el.addEventListener('pointerdown', (e) => {
    Sound.init();
    if (busy || ended || !G) return;
    const p = cellFromEvent(e); if (!p) return;
    clearHint();
    if (boosterMode === 'hammer') { useHammer(p.r, p.c); return; }
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, r: p.r, c: p.c, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!ptr || ptr.moved || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    const th = (boardRect().width / N) * 0.3;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
    ptr.moved = true;
    let r2 = ptr.r, c2 = ptr.c;
    if (Math.abs(dx) > Math.abs(dy)) c2 += Math.sign(dx); else r2 += Math.sign(dy);
    deselect(); trySwap(ptr.r, ptr.c, r2, c2);
  });
  const end = (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    if (!p.moved && e.type === 'pointerup') tapCell(p.r, p.c);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

// ---------- Potenciadores ----------
function updateBoosters() {
  Object.keys(COST).forEach((k) => {
    const el = $('bc-' + k); const n = S.boosters[k] || 0;
    el.textContent = n > 0 ? n : '+'; el.classList.toggle('buy', n <= 0);
  });
  document.querySelectorAll('.booster').forEach((b) => b.classList.toggle('active', b.dataset.booster === boosterMode));
}
function cancelBooster() { boosterMode = null; $('booster-banner').classList.add('hidden'); updateBoosters(); }
async function onBooster(type) {
  Sound.init(); sfx.click();
  if (!G || busy || ended) return;
  if (boosterMode === type) { cancelBooster(); return; }
  if ((S.boosters[type] || 0) <= 0) { offerBuy(type); return; }
  if (type === 'hammer') {
    boosterMode = 'hammer'; $('booster-banner').classList.remove('hidden'); deselect(); clearHint(); updateBoosters(); return;
  }
  S.boosters[type]--; persist(); updateBoosters();
  if (type === 'shuffle') { clearHint(); deselect(); await shuffleBoard(); busy = false; scheduleHint(); }
  if (type === 'moves') {
    G.moves += 5; updateHUD(); sfx.special();
    const r = $('hud-moves').getBoundingClientRect(); popup(r.left + r.width / 2, r.top, '+5', '#ff4fa3');
  }
}
function offerBuy(type) {
  const info = BOOSTER_INFO[type]; const cost = COST[type]; const can = S.coins >= cost;
  showModal(`
    <div class="big-emoji">${info.icon}</div>
    <h3>${info.name}</h3>
    <p>${can ? `¿Comprar 1 por <b>🪙 ${cost}</b>? Tienes 🪙 ${S.coins}.` : `Necesitas 🪙 ${cost} y tienes 🪙 ${S.coins}. Gana monedas superando niveles.`}</p>
    <div class="modal-actions row">
      ${can ? '<button class="btn btn-primary" data-act="buy">Comprar</button>' : ''}
      <button class="btn btn-glass" data-act="close">${can ? 'Cancelar' : 'Entendido'}</button>
    </div>`, {
    buy: () => { S.coins -= cost; S.boosters[type] = (S.boosters[type] || 0) + 1; persist(); refreshMeta(); updateBoosters(); sfx.coin(); hideModal(); toast(`${info.icon} ${info.name} comprado`); },
  });
}
async function useHammer(r, c) {
  if (!T[r][c] && !cells[r][c].box) return;
  S.boosters.hammer--; persist(); cancelBooster();
  busy = true; sfx.hammer(); shake(false);
  const p = center(r, c); FX.ring(p.x, p.y, '#ffd23f', p.cs); popup(p.x, p.y - p.cs * 0.4, '🔨', '#ffd23f');
  await blast([K(r, c)], {});
  await gravity(); await resolve(); await afterTurn();
}

// ================= PANTALLAS Y MENÚS =================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  if (id !== 'screen-game') { clearHint(); }
}
function totalStars() { return Object.values(S.stars).reduce((a, b) => a + b, 0); }
function refreshMeta() {
  $('menu-stars').textContent = totalStars();
  $('menu-stars-max').textContent = '/' + LEVELS.length * 3;
  $('menu-coins').textContent = S.coins;
  $('levels-coins').textContent = S.coins;
  $('btn-play-level').textContent = 'Nivel ' + S.unlocked;
}
function goLevels() {
  renderLevels(); showScreen('screen-levels');
  const cur = $('levels-grid').children[S.unlocked - 1];
  if (cur) cur.scrollIntoView({ block: 'center' });
}
function renderLevels() {
  const grid = $('levels-grid'); grid.innerHTML = '';
  LEVELS.forEach((def, i) => {
    const id = i + 1; const locked = id > S.unlocked; const st = S.stars[id] || 0;
    const card = document.createElement('button');
    card.className = 'level-card' + (locked ? ' locked' : '') + (id === S.unlocked && !st ? ' current' : '') + (id % 10 === 0 ? ' boss' : '');
    card.style.animationDelay = Math.max(0, Math.min(i - (S.unlocked - 12), 24)) * 25 + 'ms';
    card.innerHTML = locked
      ? `<span class="num">🔒</span><span class="lname">Nivel ${id}</span><span class="stars">★★★</span>`
      : `<span class="num">${id}</span><span class="lname">${def.name}</span><span class="stars">${[0, 1, 2].map((s) => `<span class="${s < st ? 'on' : ''}">★</span>`).join('')}</span>`;
    card.addEventListener('click', () => {
      Sound.init(); sfx.click();
      if (locked) { toast('Supera el nivel ' + (id - 1) + ' para desbloquearlo'); return; }
      openLevelIntro(i);
    });
    grid.appendChild(card);
  });
  refreshMeta();
}
function openLevelIntro(idx) {
  const def = LEVELS[idx];
  // contar hielo/cajas para mostrar el objetivo
  let ice = 0, box = 0;
  (def.layout || []).forEach((row) => { for (const ch of row) { if (ch === 'i' || ch === 'I') ice++; if (ch === 'b' || ch === 'B') box++; } });
  const goals = def.goals.map((g) => {
    if (g.ice) return { icon: '🧊', n: ice, l: 'hielo' };
    if (g.box) return { icon: '📦', n: box, l: 'cajas' };
    if (g.score) return { icon: '🏆', n: g.score.toLocaleString('es'), l: 'puntos' };
    return { icon: COLORS[g.c], n: g.n, l: '' };
  });
  const st = S.stars[idx + 1] || 0;
  showModal(`
    <div class="big-emoji">🎯</div>
    <h3>Nivel ${idx + 1}</h3>
    <p><b style="color:#fff">${def.name}</b></p>
    <div class="result-stars" style="margin:4px 0">${[0, 1, 2].map((s) => `<span class="rs ${s < st ? 'on' : ''}" style="font-size:1.6rem;transform:none;animation:none">★</span>`).join('')}</div>
    <p>Objetivos:</p>
    <div class="goal-preview">${goals.map((g) => `<div class="goal"><span class="g-icon">${g.icon}</span><span class="g-left">${g.n}</span></div>`).join('')}</div>
    <p>Tienes <b style="color:#fff">${def.moves} movimientos</b></p>
    <div class="modal-actions">
      <button class="btn btn-primary btn-xl" data-act="start">¡Jugar!</button>
      <button class="btn btn-glass" data-act="close">Volver</button>
    </div>`, {
    start: () => { hideModal(); startLevel(idx); },
  });
}
function showHowTo() {
  const mini = (cls, emo) => `<span class="tile hi-tile ${cls}" style="position:relative;transform:none;width:34px;height:34px"><span class="gem"><span class="emo" style="font-size:18px">${emo}</span></span></span>`;
  showModal(`
    <h3>Cómo jugar</h3>
    <div class="howto">
      <div><span class="hi">👆</span><span>Desliza una pieza o toca dos piezas vecinas para intercambiarlas.</span></div>
      <div><span class="hi">🍎</span><span>Junta 3 o más iguales en línea. Cumple los objetivos antes de quedarte sin movimientos.</span></div>
      <div>${mini('c1 sp-h', '💎')}<span><b>4 en línea</b>: rayo que limpia una fila o columna.</span></div>
      <div>${mini('c4 sp-bomb', '🍊')}<span><b>Forma de L o T</b>: bomba que explota a su alrededor.</span></div>
      <div>${mini('sp-rainbow', '🌈')}<span><b>5 en línea</b>: arcoíris. Cámbialo por una pieza para borrar todas las de ese tipo.</span></div>
      <div><span class="hi">✨</span><span>Intercambia dos piezas especiales entre sí para un combo enorme.</span></div>
      <div><span class="hi">🧊</span><span>Haz combinaciones encima del hielo para romperlo.</span></div>
      <div><span class="hi">📦</span><span>Combina junto a las cajas (o usa explosiones) para romperlas.</span></div>
      <div><span class="hi">⭐</span><span>Más puntos = más estrellas y monedas para comprar potenciadores.</span></div>
    </div>
    <div class="modal-actions"><button class="btn btn-primary" data-act="close">¡Entendido!</button></div>`);
}
function showPause() {
  if (!G || ended) return;
  sfx.click();
  showModal(`
    <div class="big-emoji">⏸️</div>
    <h3>Pausa</h3>
    <p>Nivel ${G.idx + 1} · ${G.def.name}</p>
    <div class="modal-actions">
      <button class="btn btn-primary" data-act="close">▶ Continuar</button>
      <button class="btn btn-glass" data-act="howto">❓ Cómo jugar</button>
      <div class="modal-actions row" style="margin-top:0">
        <button class="btn btn-glass" data-act="retry">↻ Reiniciar</button>
        <button class="btn btn-glass" data-act="levels">🗺️ Niveles</button>
      </div>
    </div>`, {
    howto: showHowTo,
    retry: () => { hideModal(); startLevel(G.idx); },
    levels: () => { hideModal(); G = null; goLevels(); },
  });
}

// ---------- Modal genérico ----------
let modalHandlers = {};
function showModal(html, handlers = {}) {
  modalHandlers = handlers;
  $('modal-body').innerHTML = html;
  $('modal').classList.remove('hidden');
}
function hideModal() { $('modal').classList.add('hidden'); modalHandlers = {}; }
function bindModal() {
  $('modal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    Sound.init(); sfx.click();
    const act = b.dataset.act;
    if (act === 'close') {
      hideModal();
      // Tras ganar o perder no hay tablero al que volver: ir a la lista de niveles.
      if (ended && $('screen-game').classList.contains('active')) goLevels();
      return;
    }
    const fn = modalHandlers[act]; if (fn) fn();
  });
}

// ---------- Sonido on/off ----------
function updateSoundBtn() {
  const b = $('btn-sound');
  b.textContent = S.muted ? '🔇' : '🔊';
  b.setAttribute('aria-label', S.muted ? 'Activar sonido' : 'Silenciar sonido');
}

// ================= PRIVACIDAD =================
function showPrivacy() {
  showModal(`
    <h3>Privacidad</h3>
    <div class="privacy">
      <p>CARES PLAY <b>no recoge, no guarda en servidores y no comparte</b> ningún dato tuyo.</p>
      <p>Tu progreso (niveles, estrellas, monedas y sonido) se guarda solo en este dispositivo. Se borra si desinstalas el juego o borras sus datos en los ajustes de Android.</p>
      <p>El juego funciona sin internet, no pide permisos, no muestra anuncios y no tiene compras con dinero real. Las monedas se ganan jugando.</p>
      <p>Contacto: cardonacarlosrestrepo@gmail.com</p>
    </div>
    <div class="modal-actions"><button class="btn btn-primary" data-act="close">Entendido</button></div>`);
}

// ================= BOTÓN ATRÁS DE ANDROID =================
// La app lo llama al tocar Atrás. Devuelve true si el juego ya hizo algo; si no, la app se cierra.
function handleBack() {
  if (!$('modal').classList.contains('hidden')) {
    if (ended) { hideModal(); goLevels(); } else hideModal();
    return true;
  }
  if (boosterMode) { cancelBooster(); return true; }
  if ($('screen-game').classList.contains('active')) { if (!busy) showPause(); return true; }
  if ($('screen-levels').classList.contains('active')) { refreshMeta(); showScreen('screen-menu'); return true; }
  return false;
}

// ================= ARRANQUE =================
function init() {
  FX.init();
  bindBoard(); bindModal();
  window.addEventListener('resize', () => FX.resize());
  updateSoundBtn(); refreshMeta();

  $('btn-play').addEventListener('click', () => { Sound.init(); sfx.click(); openLevelIntro(S.unlocked - 1); });
  $('btn-levels').addEventListener('click', () => { Sound.init(); sfx.click(); goLevels(); });
  $('btn-howto').addEventListener('click', () => { Sound.init(); sfx.click(); showHowTo(); });
  $('btn-privacy').addEventListener('click', () => { Sound.init(); sfx.click(); showPrivacy(); });
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { Sound.init(); sfx.click(); refreshMeta(); showScreen(b.dataset.go); }));
  $('btn-pause').addEventListener('click', () => { if (!busy) showPause(); });
  $('btn-cancel-booster').addEventListener('click', cancelBooster);
  document.querySelectorAll('.booster').forEach((b) => b.addEventListener('click', () => onBooster(b.dataset.booster)));
  $('btn-sound').addEventListener('click', () => {
    S.muted = !S.muted; persist(); Sound.init(); Sound.setMuted(S.muted); updateSoundBtn();
    if (!S.muted) sfx.select();
    toast(S.muted ? 'Sonido desactivado' : 'Sonido activado');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('modal').classList.contains('hidden')) { if (!ended) hideModal(); }
      else if (boosterMode) cancelBooster();
      else if ($('screen-game').classList.contains('active') && !busy) showPause();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && Sound.ctx) Sound.ctx.suspend(); });
  window.caresBack = handleBack;

  // Acceso para pruebas automáticas (no afecta al juego)
  window.CARES = { get state() { return { G, busy, ended, T, cells }; }, findMove, trySwap, startLevel, save: () => S,
    setSpecial: (r, c, sp) => { const t = T[r] && T[r][c]; if (t) { t.sp = sp; paintTile(t); } } };
}
init();
})();
