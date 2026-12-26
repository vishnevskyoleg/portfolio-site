// Режимы света Glowrim. Перенос Blink.swift: те же уровни, периоды и инерция накала, скорость «Обычно».
export const MODES = ['twinkle', 'steady', 'candle', 'breathe', 'wave', 'sparks', 'chase', 'festive'];
const PI2 = Math.PI * 2, wrap = (x, m) => x - m * Math.floor(x / m), frac = x => x - Math.floor(x);

export function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function bake(period, target, { power = .8, attack = .06, decay = .16 } = {}) {
  const rate = 24, sub = 5, points = Math.max(2, Math.round(period * rate)), n = points * sub, dt = period / n;
  const up = 1 - Math.exp(-dt / attack), down = 1 - Math.exp(-dt / decay), v = new Float32Array(points + 1);
  let L = target(0);
  const step = i => { const T = target(i * dt); L += (T - L) * (T > L ? up : down); };
  for (let i = Math.max(0, n - rate * sub * 2); i < n; i++) step(i);          // разгон: цикл замыкается без скачка
  for (let i = 0; i < n; i++) { step(i); if (i % sub === 0) v[i / sub] = power === 1 ? L : Math.max(0, L) ** power; }
  v[points] = v[0];
  return { v, period };
}

const curve = {
  steady(i) { const p = 5 + i * .8; return bake(p, t => 1 - .06 * (.5 - .5 * Math.cos(PI2 * t / p))); },
  breathe() {
    const lo = .42, ease = v => v * v * (3 - 2 * v);
    return bake(4, t => { const x = t / 4; return x < .4 ? lo + (1 - lo) * ease(x / .4) : x < .4625 ? 1 : x < .9375 ? 1 - (1 - lo) * ease((x - .4625) / .475) : lo; });
  },
  chase() { const p = 1500 / 160, head = 350 / 1500; return bake(p, t => { const x = t / p / head; return x < 1 ? 1 - .5 * x : .42; }, { attack: .05, decay: .18 }); },
  wave() { return bake(4, t => .42 + .58 * (.5 - .5 * Math.cos(PI2 * t / 4)) ** 1.5); },
  twinkle(i) {
    const len = [23, 29, 31, 37][i % 4], r = rng(1000 + i * 7919), ev = [];
    for (let t = r() * 3; t < len - 1;) { const dip = r() < .75, d = dip ? .5 + r() * .6 : .18; ev.push([t, t + d, dip ? .38 + r() * .07 : 1]); t += Math.max(.6, -Math.log(1 - r() * .999) * 1.1) + d; }
    return bake(len, x => { for (const e of ev) if (x >= e[0] && x < e[1]) return e[2]; return .88; }, { attack: .05, decay: .09 });
  },
  sparks(i) { const at = rng(5000 + i * 104729)() * 12; return bake(14, x => x >= at && x < at + .3 ? 1 : .55 + .03 * Math.sin(2 * PI2 * x / 14), { attack: .03, decay: .12 }); },
  candle(i) {
    const len = 23, r = rng(9000 + i * 31337), a = r() * PI2, b = r() * PI2, c = r() * PI2, d = r() * len / 3;
    return bake(len, x => { const k = wrap(x - d, len / 3); return k < .6 ? .4 : Math.min(1, .7 + .22 * Math.sin(PI2 * x / 2.3 + a) + .08 * Math.sin(PI2 * 28 * x / len + b) + .03 * Math.sin(PI2 * 56 * x / len + c)); }, { attack: .08, decay: .25 });
  },
  festive(i) {
    // шесть программ сменяют друг друга, 4 канала через один вдоль провода
    const progs = [[16, 0], [14, 1], [18, 2], [13, 3], [17, 4], [15, 5]], ch = i >> 4, pos = ((i & 15) + .5) / 16, lo = .08, r = rng(777 + ch * 31 + (i & 15) * 131), sp = Array.from({ length: 10 }, (_, k) => 2 * k + .5 + r());
    const val = (p, t) => {
      if (p === 0) { const c = wrap(t, 1.333); return c < .36 ? (ch % 2 ? lo : 1) : c < .667 ? lo : c < 1.027 ? (ch % 2 ? 1 : lo) : lo; }
      if (p === 1) return wrap(t / 3.75 - pos, 1) < .33 ? 1 : ch === Math.floor(wrap(t, 1) / .25) ? .4 : lo;
      if (p === 2) return lo + (1 - lo) * (.5 + .5 * Math.cos(PI2 * t / 2.5 + (ch % 2 ? Math.PI / 2 : 0)));
      if (p === 3) return .15 + .85 * (.5 + .5 * Math.cos(PI2 * t / 1.6));
      if (p === 4) { if (wrap(t, 1) > .75) return lo; const k = Math.floor(wrap(t, 1) / .25); return ch === k || ch === (k + 1) % 4 ? 1 : lo; }
      return wrap(t, 2) < .25 || sp.some(s => t >= s && t < s + .16) ? 1 : .2;
    };
    return bake(93, x => {
      let acc = 0;
      for (let n = 0; n < 6; n++) {
        const [d, p] = progs[n];
        if (x < acc + d) { const t = x - acc, a = val(p, t); if (t <= d - .45) return a; const k = (t - d + .45) / .45; return Math.max(a * (1 - k) + val(progs[(n + 1) % 6][1], t - d) * k, .5 * Math.sin(Math.PI * k)); }
        acc += d;
      }
      return 1;
    }, { power: 1, attack: .035, decay: .08 });
  },
};

// какая кривая и какая фаза достается огню; u.P = 0 — ряд ламп в плитке «Восемь режимов»
const waves = (u, len, min) => u.P ? Math.max(min, Math.round(u.P / len)) : min;
const pick = {
  steady: u => [Math.floor(u.j * 6) % 6, u.r],
  breathe: u => [0, .075 * (1 - Math.cos(PI2 * u.along)) + (u.r - .5) * .08],
  chase: u => [0, u.along * waves(u, 1500, 2) + (u.r - .5) * .06],
  wave: u => [0, u.along * waves(u, 950, 2)],
  twinkle: u => [Math.imul(u.family, 2654435761 | 0) >>> 0 & 0xffff, frac(u.family * .618) + u.j * .003],
  sparks: u => [Math.floor(u.r * 16) % 16, u.j],
  candle: u => [Math.imul(u.family, 2654435761 | 0) >>> 0 & 0xffff, 0],
  festive: u => [u.ch * 16 + Math.min(15, Math.floor(wrap(u.along * waves(u, 600, 1), 1) * 16)), 0],
};
const cache = new Map();
/** Яркость огня u в режиме m на секунде t. */
export function value(m, u, t) {
  const c = (u.c ??= {})[m] ??= (() => { let [i, ph] = pick[m](u); if (m === 'twinkle' || m === 'candle') i %= 24; const k = m + i; if (!cache.has(k)) cache.set(k, curve[m](i)); return [cache.get(k), ph]; })();
  const n = c[0].v.length - 1, x = frac(t / c[0].period - c[1]) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  return c[0].v[i] * (1 - f) + c[0].v[i + 1] * f;
}
