// Экран 21 «Что умеет». mountBento(el, t, {lang, still}) → {destroy}
// t(key) отдает текст из словаря. still: true или «уменьшить движение» в системе: неподвижный кадр как в Figma.
import { curve } from './curves.js';
import { MODES, rng, value } from './blink.js';

const A = new URL('./assets/', import.meta.url).href;
const MAC = 'https://github.com/vishnevskyoleg/glowrim/releases/latest/download/Glowrim.dmg', WIN = 'https://github.com/vishnevskyoleg/glowrim/releases/download/windows-latest/Glowrim-Setup.exe';
const TICK = 1 / 15;                       // программа обновляет яркость огней 15 раз в секунду
const PT = 0.3926;                         // pt экрана на px детали: 106 pt / 270 px
const P = 4680;                            // периметр экрана 1440×900 pt

// Участки гирлянды на тех же местах, что в макете: деталь программы, x, y, масштаб (единицы Figma)
const LAY = {
  t1: { w: 996.518, h: 294.188, s: [['spruce-s0', -184.4, -12.9, .707], ['spruce-s1', 345.9, -12.9, .707], ['spruce-s2', 936.6, -12.9, .707]] },
  t5: { w: 587.114, h: 230.331, s: [['spruce-s0', -292.9, -11.7, .6016], ['spruce-s1', 158.7, -11.7, .6016]] },
  fir: ['fir-s0', -133.4], cedar: ['cedar-s0', -119], spruce: ['spruce-s2', -210.8], snowsilver: ['snowsilver-s1', -91.4], whitesnow: ['whitesnow-s0', -84.2], cluster: ['sprucecluster-s1', -63.5],
};
const SIX = ['fir', 'cedar', 'spruce', 'snowsilver', 'whitesnow', 'cluster'];
for (const k of SIX) LAY[k] = { w: 362.198, h: 155.51, s: [[LAY[k][0], LAY[k][1], 6.3, .7043]] };

// Сколько слов в первой строке заголовка: переносы для каждого языка свои
const BREAK = {
  'features.asks_for_nothing': { ru: 1, en: 2 }, 'features.makes_way_for_zoom_teams': { ru: 1, en: 3 },
  'features.off_without_a_ladder': { ru: 1, en: 2 }, 'features.calms_down_while_you_type': { ru: 2, en: 2 },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const ramp = (e, a, d) => smooth((e - a) / d);         // 0 → 1, начиная с секунды a, за d секунд
const pulse = (e, a, b) => e >= a && e < b;
const out = x => 1 - (1 - clamp(x)) ** 3;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const images = new Map();
const image = n => {
  if (!images.has(n)) images.set(n, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = A + n; }));
  return images.get(n);
};
let infoP;
const info = () => infoP ??= fetch(A + 'garlands.json').then(r => r.json());

function fitCanvas(c, w, h) {
  const d = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d));
  if (c.width === W && c.height === H) return false;
  c.width = W; c.height = H;
  return true;
}

/** Гирлянда: ветки, живые огни и отсвет из ресурсов программы. */
class Garland {
  constructor(box, lay, seed, halo = 1) { this.halo = halo; this.box = box; this.lay = lay; this.seed = seed; this.c = box.appendChild(document.createElement('canvas')); this.base = document.createElement('canvas'); }
  async load() {
    const inf = await info(), names = this.lay.s.map(s => s[0]);
    const img = await Promise.all(names.flatMap(n => [image(n + '.webp'), image(n + '-lights.webp'), image(n + '-glow.webp')]));
    const r = rng(this.seed), items = this.lay.s.map(([n, x, y, k], i) => ({ i: inf[n], x, y, k, base: img[i * 3], lights: img[i * 3 + 1], glow: img[i * 3 + 2] }));
    this.lamps = []; let wire = 0;
    items.forEach((it, q) => {
      const fam = Math.floor(r() * 1e6);
      it.i.lamps.forEach((l, i) => {
        const [lx, ly, ox, oy, ex, ey, ew, eh, cx, cy, cw, ch, dx, dy, f] = l, X = it.x + lx * it.k, Y = it.y + ly * it.k;
        // лампа под хвоей соседнего участка не видна, как в программе
        const hid = items.slice(q + 1).some(o => { const u = (X - o.x) / o.k / 12, v = (Y - o.y) / o.k / 12; return o.i.cover[Math.floor(v)]?.[Math.floor(u)] === '1'; });
        const s = X / it.k * PT;
        const L = { it, X, e: [ex, ey, ew, eh, it.x + ox * it.k, it.y + oy * it.k, ew * it.k, eh * it.k], c: [cx, cy, cw, ch, it.x + (ox + dx) * it.k, it.y + (oy + dy) * it.k, cw * it.k, ch * it.k],
          u: { along: s / P, P, family: fam + f, j: r(), r: r(), ch: (wire + i) % 4 }, g: .88 + r() * .12, pos: clamp(X / this.lay.w) };
        if (!hid && X > -80 && X < this.lay.w + 80) this.lamps.push(L);
      });
      wire += it.i.lamps.length;
    });
    this.items = items; this.ready = true;
  }
  size() {
    const w = this.box.clientWidth, h = this.box.clientHeight;
    if (!this.ready || !w) return false;
    const fresh = fitCanvas(this.c, w, h);
    if (fresh) {
      this.base.width = this.c.width; this.base.height = this.c.height;
      const g = this.base.getContext('2d'); this.s = this.c.width / this.lay.w;
      g.scale(this.s, this.s); g.imageSmoothingQuality = 'high';
      for (const it of this.items) g.drawImage(it.base, it.x, it.y, it.i.w * it.k, it.i.h * it.k);
    }
    return true;
  }
  /** f(лампа) → яркость 0…1 */
  draw(f) {
    if (!this.size()) return;
    const g = this.c.getContext('2d'), v = this.lamps.map(f);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, this.c.width, this.c.height);
    g.setTransform(this.s, 0, 0, this.s, 0, 0);
    for (const it of this.items) {
      let sum = 0, n = 0; this.lamps.forEach((l, i) => { if (l.it === it) { sum += v[i]; n++; } });
      const pad = it.i.pad * it.k; g.globalAlpha = clamp(sum / (n || 1));
      g.drawImage(it.glow, it.x - pad, it.y - pad, it.i.w * it.k + 2 * pad, it.i.h * it.k + 2 * pad);
    }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.base, 0, 0); g.setTransform(this.s, 0, 0, this.s, 0, 0);
    this.lamps.forEach((l, i) => { if (v[i] > .01) { g.globalAlpha = v[i] * this.halo; g.drawImage(l.it.lights, ...l.e); g.globalAlpha = v[i]; g.drawImage(l.it.lights, ...l.c); } });
  }
}
const lit = (mode, e) => l => value(mode, l.u, e) * l.g;
// Неподвижный кадр плитки «Восемь режимов»: яркость ламп из макета, 0…9
const STILL_ROWS = ['9488888888984849448484', '9999999999999999999999', '8787856855464854558878', '6666666666666666666666', '4456899865444568998654', '5555955555555559555555', '7884444444445677889444', '9191919191919191919191'];
const STILL = l => .976 * l.g;

const title = (t, k, lang) => {
  const w = String(t(k)).trim().split(/\s+/), n = BREAK[k]?.[lang];
  return `<h3>${(n ? [w.slice(0, n), w.slice(n)] : [w]).map(l => `<span>${curve(l.join(' '), esc)}</span>`).join(' ')}</h3>`;
};

function html(t, lang) {
  const T = k => esc(t(k)), txt = (h, p) => `<div class="b-txt">${title(t, h, lang)}<p>${T(p)}</p></div>`;
  const g = '<div class="b-g"></div>', shade = '<div class="b-shade"></div>';
  const tile = (n, pic, h, p) => `<article class="b-tile b-t${n}"><div class="b-pic" aria-hidden="true">${pic}</div>${txt(h, p)}</article>`;
  const F = 'features.', M = 'menu.', D = 'desktop.';
  return `<div class="bento">
<h2>${curve(String(t(F + 'christmas_lights_for_your_mac')).trim().split(/\s+/).join(' '), esc)}</h2>
<div class="b-gets"><a class="b-get" href="${MAC}">${T('site.get_mac')}</a><a class="b-get" href="${WIN}">${T('site.get_win')}</a></div>
${tile(1, `<div class="b-desk"></div><div class="b-win"><button class="b-send" type="button" tabindex="-1">${T(F + 'send')}</button><b>${T(D + '2026_results')}</b><i>${T(D + 'q4_revenue_184m_vs_20m')}</i></div>${g}<img class="b-cur" src="${A}cursor.svg" alt="">${shade}`, F + 'clicks_go_straight_through', F + 'branches_fade_under_your_cursor')}
${tile(6, `<div class="b-modes">${MODES.map((m, i) => `<span style="grid-row:${i + 1}">${T(F + m)}</span>`).join('')}<div class="b-lamps"><canvas></canvas></div></div>`, F + 'eight_light_patterns', F + 'festive_calms_down_on_its')}
${tile(3, `<div class="b-desk"></div><div class="b-call"><img class="b-face" src="${A}call.webp" alt=""><div class="b-ctl"><span><img src="${A}mic.svg" alt=""></span><span><img src="${A}cam.svg" alt=""></span><span><img src="${A}end.svg" alt=""></span></div><div class="b-you">${T(F + 'you')}</div></div>${g}${shade}`, F + 'makes_way_for_zoom_teams', F + 'facetime_too_whenever_the_app')}
${tile(4, `<div class="b-desk"></div>${g}<div class="b-bar"><img src="${A}glowrim.svg" alt=""><img src="${A}battery.svg" alt=""><img src="${A}wifi.svg" alt=""><img src="${A}cc.svg" alt=""><span>${T(D + 'wed_dec_30')}</span><b>${T(D + 'time_2220')}</b></div>
<div class="b-menubox"><div class="b-menu"><div>${T(M + 'lights_are_on')}<img src="${A}switch.svg" alt=""></div><hr><div class="it">${T(M + 'hide_lights')}<span>${T(M + 'g')}</span></div><div class="it">${T(M + 'hide_for_1_hour_until')}</div><div class="it">${T(M + 'hide_until_morning_until_0900')}</div><div class="it">${T(M + 'calmer_for_an_hour')}</div><hr></div></div>
<div class="b-keys">${[...String(t(M + 'g'))].map(c => `<span>${esc(c)}</span>`).join('')}</div>${shade}`, F + 'off_without_a_ladder', F + 'press_g_or_use_the')}
${tile(5, `${g}<div class="b-line"><span>${T(F + 'warehouse_moved_in_n')}</span><i></i></div>`, F + 'calms_down_while_you_type', F + 'after_3_seconds_of_typing')}
${tile(2, `<div class="b-six">${g.repeat(6)}</div>`, F + 'six_garlands', F + 'fir_spruce_and_cedar_some')}
${tile(7, `<img class="b-snow" src="${A}snowman.webp" alt="">${shade}<div class="b-dots">${'<span></span>'.repeat(9)}<i></i></div><div class="b-say">${T(F + 'not_peeking')}</div>`, F + 'asks_for_nothing', F + 'no_screen_or_keyboard_access')}
</div>`;
}

// ---------- плитки: update(e, dt) получает секунды с появления плитки на экране, draw — такт огней ----------

function tile1(el, t) {
  const g = new Garland(el.querySelector('.b-g'), LAY.t1, 11), cur = el.querySelector('.b-cur'), send = el.querySelector('.b-send'), pic = el.querySelector('.b-pic');
  const from = [330, 250], to = [715.55, 118.21], LOOP = 8.6;
  let hole = 0, hx = 726, user = null, sentAt = -9, now = 0, label = '';
  const say = k => { if (k !== label) { label = k; send.textContent = t(k); } };
  const unit = () => pic.clientWidth / 996.518;
  const move = ev => { if (ev.pointerType === 'mouse') { const r = pic.getBoundingClientRect(), k = unit(); user = [(ev.clientX - r.left) / k, (ev.clientY - r.top) / k]; } };
  const leave = () => { user = null; api.restart = true; };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  send.addEventListener('click', () => { sentAt = now; });
  const api = {
    g: [g],
    update(e, dt, still) {
      now = e;
      const k = unit(), x = still ? 2.4 : e % LOOP;
      // курсор приходит в правый нижний угол кнопки: ее ширина зависит от языка
      if (label === 'features.send' && k) to[0] = (send.parentNode.offsetLeft + send.offsetLeft + send.offsetWidth) / k - 24;
      let p, over;
      if (user && !still) {
        p = user; over = p[1] < 215; cur.style.opacity = 0;
        send.classList.toggle('down', send.matches(':active')); say(e - sentAt < 2 && e >= sentAt ? 'features.sent' : 'features.send');
      } else {
        const a = ramp(x, .3, 1.5) - ramp(x, 6, 1.4), b = out(a);
        p = [from[0] + (to[0] - from[0]) * a, from[1] + (to[1] - from[1]) * (.35 * a + .65 * b)]; over = p[1] < 215; cur.style.opacity = 1;
        send.classList.toggle('down', pulse(x, 2.9, 3.05)); say(pulse(x, 3.05, 6.6) ? 'features.sent' : 'features.send');
        cur.style.transform = `translate(${p[0] * k}px,${p[1] * k}px)`;
      }
      if (over) hx = user ? p[0] : p[0] + 10.5;
      hole = still ? 1 : clamp(hole + (over ? dt / .2 : -dt / .35));
      g.box.style.setProperty('--hx', hx.toFixed(1)); g.box.style.setProperty('--hole', (1 - .875 * smooth(hole)).toFixed(3));
    },
    draw(e, still) { g.draw(still ? STILL : lit('twinkle', e)); },
  };
  return api;
}

function tile6(el) {
  const c = el.querySelector('canvas'), N = 22, r = rng(6);
  const rows = MODES.map(() => Array.from({ length: N }, (_, i) => ({ along: i / N, P: 0, family: i * 7 + 3, j: r(), r: r(), ch: i % 4 })));
  // 25 ступеней яркости: цвета и прозрачность ламп из макета
  const T = [[.08, .286, .239, .02], [.45, .5, .466, .14], [.9, .893, .886, .36], [1, 1, 1, .42]];
  const at = L => { L = clamp(L, .08, 1); const i = Math.max(1, T.findIndex(q => L <= q[0])), a = T[i - 1], b = T[i], k = (L - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k); };
  let sprites, R;
  function bake(s) {
    R = 19.8 * s;
    sprites = Array.from({ length: 25 }, (_, i) => {
      const [, a, b, d] = at(i / 24), q = document.createElement('canvas'); q.width = q.height = Math.ceil(R * 2);
      const g = q.getContext('2d'), G = g.createRadialGradient(R, R, 0, R, R, R), m = clamp((a - .3) / .7);
      G.addColorStop(0, `rgba(255,${Math.round(199 + 43 * m)},${Math.round(116 + 106 * m)},${a})`); G.addColorStop(.2, `rgba(255,199,107,${b})`); G.addColorStop(.34, `rgba(255,153,51,${d})`); G.addColorStop(1, 'rgba(255,128,26,0)');
      g.fillStyle = G; g.fillRect(0, 0, q.width, q.height); return q;
    });
  }
  return {
    g: [], update() { },
    draw(e, still) {
      const w = c.parentNode.clientWidth, h = c.parentNode.clientHeight; if (!w) return;
      const fresh = fitCanvas(c, w, h), sx = c.width / 527.885, step = c.height / (8 * 42.231 + 7 * 3.959), s = Math.min(sx * 1.25, step);
      if (fresh || !sprites) bake(s);
      const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
      MODES.forEach((m, y) => rows[y].forEach((u, i) => {
        const L = still ? STILL_ROWS[y][i] / 9 : value(m, u, e);
        g.drawImage(sprites[Math.round(clamp(L) * 24)], (25.07 + 22.435 * i) * sx - R, (21.115 + 46.19 * y) * step - R);
      }));
    },
  };
}

function tile3(el) {
  const g = new Garland(el.querySelector('.b-g'), LAY.t5, 33), call = el.querySelector('.b-call'), end = el.querySelector('.b-ctl span:last-child'), LOOP = 10;
  // созвон впереди → гирлянда уходит; трубку положили → возвращается
  return {
    g: [g],
    update(e, dt, still) {
      const x = still ? 4 : e % LOOP, first = e < LOOP && !still;
      const open = (first ? 1 : ramp(x, 0, .3)) - ramp(x, 6.7, .25), gone = ramp(x, 1.5, .5) - ramp(x, 7, .4);
      call.style.opacity = open; call.style.transform = `scale(${.94 + .06 * open})`;
      end.classList.toggle('down', pulse(x, 6.45, 6.62));
      g.box.style.opacity = 1 - gone;
    },
    draw(e, still) {
      const x = still ? 4 : e % LOOP;
      if (x > 2.1 && x < 6.9) return;
      const f = lit('twinkle', e);
      g.draw(l => f(l) * (1 - smooth((x - .9 - .6 * l.pos) / .2) + smooth((x - 7.3 - .9 * l.pos) / .25)));
    },
  };
}

function tile4(el) {
  const g = new Garland(el.querySelector('.b-g'), LAY.t5, 44), box = el.querySelector('.b-menubox'), it = [...el.querySelectorAll('.it')], keys = el.querySelector('.b-keys'), LOOP = 10.4;
  g.box.style.top = 'calc(var(--u)*57.8)';
  return {
    g: [g],
    update(e, dt, still) {
      const x = still ? 2 : e % LOOP, blink = pulse(x, 3, 3.08);
      const on = x < .5 || x > 9.5 ? 0 : x < 1.1 ? 1 : 2;
      it.forEach((d, i) => d.classList.toggle('on', i === on && !blink));
      box.style.opacity = 1 - ramp(x, 3.2, .16) + ramp(x, 9.7, .12);
      const k = ramp(x, 6, .25) - ramp(x, 7.6, .3);
      keys.style.opacity = k; keys.classList.toggle('down', pulse(x, 6.7, 6.95));
      g.box.style.opacity = still ? 0 : 1 - ramp(x, 4.4, .5) + ramp(x, 6.8, .3);
    },
    draw(e) {
      const x = e % LOOP; if (x > 5 && x < 6.7) return;
      const f = lit('twinkle', e);
      g.draw(l => f(l) * (1 - smooth((x - 3.5 - .8 * l.pos) / .2) + smooth((x - 7 - .9 * l.pos) / .25)));
    },
  };
}

function tile5(el, t) {
  const g = new Garland(el.querySelector('.b-g'), LAY.t5, 55), line = el.querySelector('.b-line'), span = line.firstChild, caret = line.lastChild, LOOP = 11;
  const text = [...String(t('features.warehouse_moved_in_n'))], r = rng(5), when = []; let at = .8;
  // набор длится чуть больше трех секунд: на третьей секунде программа уходит в «Дыхание»
  const beats = text.map(c => (c === ' ' ? 1.5 : 1) * (.75 + r() * .5)), sum = beats.reduce((a, b) => a + b, 0);
  for (const b of beats) { at += b / sum * 3.4; when.push(at); }
  let shown = -1;
  return {
    g: [g],
    update(e, dt, still) {
      const x = still ? 8 : e % LOOP, n = x < 10.4 ? when.filter(w => w <= x).length : 0;
      if (n !== shown) { shown = n; span.textContent = text.slice(0, n).join(''); }
      span.style.opacity = 1 - ramp(x, 10, .3);
      caret.style.opacity = still || pulse(x, .8, when.at(-1) + .4) || (x % 1.06) < .55 ? 1 : 0;
    },
    draw(e, still) {
      if (still) return g.draw(l => .45 * l.g);
      const x = e % LOOP, calm = ramp(x, 3.8, 1) - ramp(x, 10, .8) , a = lit('festive', x), b = lit('breathe', e);
      g.draw(l => a(l) * (1 - calm) + b(l) * calm);
    },
  };
}

function tile2(el) {
  const boxes = [...el.querySelectorAll('.b-g')], g = boxes.map((b, i) => new Garland(b, LAY[SIX[i]], 20 + i, .5)), lvl = boxes.map(() => 1);
  let hover = -1;
  boxes.forEach((b, i) => { b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') hover = i; }); b.addEventListener('pointerleave', () => { hover = -1; }); });
  return {
    g,
    update(e, dt, still) {
      // зажигаются одна за другой, потом свет по очереди остается на одной из шести
      const n = e > 5 ? Math.floor((e - 5) / 2.2) % 8 : 7, pick = hover >= 0 ? hover : n < 6 ? n : -1;
      lvl.forEach((v, i) => { const to = still || pick < 0 || pick === i ? 1 : 0; lvl[i] = v + clamp(to - v, -dt / .6, dt / .6); boxes[i].firstChild.style.opacity = .5 + .5 * smooth(lvl[i]); });
    },
    draw(e, still) {
      g.forEach((q, i) => { const f = lit('twinkle', e + i * 3); q.draw(still ? STILL : l => f(l) * smooth((e - .2 - i * .45 - .5 * l.pos) / .25) * (.12 + .88 * smooth(lvl[i]))); });
    },
  };
}

function tile7(el) {
  const say = el.querySelector('.b-say'), dots = el.querySelector('.b-dots'), d = [...dots.querySelectorAll('span')], LOOP = 9;
  // видно, что печатают, но не что именно: вместо букв точки
  return {
    g: [], draw() { },
    update(e, dt, still) {
      const x = still ? 6 : e % LOOP;
      d.forEach((s, i) => { s.hidden = false; s.style.display = x > .5 + i * .2 ? '' : 'none'; });
      dots.style.opacity = still ? 0 : ramp(x, .15, .2) - ramp(x, 2.7, .2);
      const a = out((x - 3) / .28) - ramp(x, 8.5, .3);
      say.style.opacity = a; say.style.transform = `scale(${.86 + .14 * a})`;
    },
  };
}

export function mountBento(el, t, opts = {}) {
  const lang = (opts.lang || el.closest('[lang]')?.lang || document.documentElement.lang || 'en').slice(0, 2);
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  let still = !!opts.still || rm.matches, dead = false, raf = 0, last = 0;
  if (!document.querySelector('link[href*="bento.css"]')) {       // стили подключаются сами, если их нет на странице
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./bento.css', import.meta.url).href });
    el.style.visibility = 'hidden'; l.onload = l.onerror = () => { el.style.visibility = ''; resize(); };
    document.head.append(l);
  }
  el.classList.add('bento-host'); el.innerHTML = html(t, lang);
  const q = n => el.querySelector('.b-t' + n);
  const tiles = [[1, tile1], [6, tile6], [3, tile3], [4, tile4], [5, tile5], [2, tile2], [7, tile7]].map(([n, f]) => ({ el: q(n), n, e: 0, tick: 1, on: false, ...{ api: f(q(n), t) } }));

  const paint = (s, dt) => { s.api.update(s.e, dt, still); if ((s.tick += dt) >= TICK || still) { s.tick = still ? 0 : s.tick % TICK; s.api.draw(s.e, still); } };
  function frame(now) {
    raf = 0; if (dead) return;
    const dt = Math.min(.1, last ? (now - last) / 1000 : 0); last = now;
    let busy = false;
    for (const s of tiles) if (s.on && s.ready) { if (s.api.restart) { s.api.restart = false; s.e = 0; } s.e += dt; paint(s, dt); busy = true; }
    if (busy && !still) raf = requestAnimationFrame(frame); else last = 0;
  }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };

  // картинки плитки грузятся за экран до нее, анимация идет только пока плитка видна
  const near = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return; near.unobserve(x.target);
    const s = tiles.find(s => s.el === x.target);
    Promise.all(s.api.g.map(g => g.load())).then(() => { s.ready = true; if (!dead) { paint(s, 0); wake(); } }).catch(err => console.error('bento', s.n, err));
  }), { rootMargin: '100% 0px' });
  const seen = new IntersectionObserver(es => es.forEach(x => {
    const s = tiles.find(s => s.el === x.target), on = x.intersectionRatio >= .25;
    if (on && !s.on && s.n !== 6) { s.e = 0; s.tick = 1; }
    s.on = on; s.el.dataset.run = on && !still ? 1 : 0; if (on) wake();
  }), { threshold: [0, .25, .5] });
  tiles.forEach(s => { s.api.update(0, 0, still); near.observe(s.el); seen.observe(s.el); });

  // длинный перевод: заголовок уменьшается, пока строка не войдет в плитку
  const fit = () => el.querySelectorAll('.b-txt').forEach(b => {
    const h = b.querySelector('h3'); h.style.removeProperty('--fit');
    const w = Math.max(...[...h.children].map(s => s.getBoundingClientRect().width)); if (w > b.clientWidth + 1) h.style.setProperty('--fit', (b.clientWidth / w * .995).toFixed(4));
  });
  const resize = () => { if (dead) return; fit(); for (const s of tiles) if (s.ready) { s.tick = 1; paint(s, 0); } wake(); };
  const ro = new ResizeObserver(resize); ro.observe(el); document.fonts?.ready.then(resize); document.fonts?.addEventListener('loadingdone', resize);
  const motion = () => { still = !!opts.still || rm.matches; for (const s of tiles) { s.e = 0; s.tick = 1; } resize(); };
  rm.addEventListener('change', motion);
  return { destroy() { dead = true; cancelAnimationFrame(raf); near.disconnect(); seen.disconnect(); ro.disconnect(); document.fonts?.removeEventListener('loadingdone', resize); rm.removeEventListener('change', motion); el.innerHTML = ''; el.classList.remove('bento-host'); } };
}
