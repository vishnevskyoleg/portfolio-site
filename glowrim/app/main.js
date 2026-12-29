import { snowfall } from './snow.js?v=winter4';
import { Clip, canDecode } from './clip.js';
import { SCENES, FINAL } from './scenes.js';
import { makeChats } from './chat.js';
import { phoneScenes, viewport, narrow, CROP } from './phone.js';

const $ = (s, r = document) => r.querySelector(s), qs = new URLSearchParams(location.search);
const T = JSON.parse($('#dict').textContent), t = k => T[k] ?? k, ROOT = document.documentElement.dataset.root;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.has('reduce');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out3 = x => 1 - (1 - clamp(x)) ** 3, smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const mix = (a, b, x) => a + (b - a) * x;
if (calm) document.documentElement.classList.add('calm');

let vw, vh, u, tall;
function measure() {
  vw = document.documentElement.clientWidth; vh = innerHeight; tall = vw / vh < .8; if (tall) vh = viewport(vh); else document.documentElement.style.setProperty('--sb', '0px');
  u = Math.min(vw / 1920, vh / 950);
  const s = document.documentElement.style;
  s.setProperty('--u', u + 'px'); s.setProperty('--m', vw / 1080 + 'px'); s.setProperty('--vh', vh + 'px');
  document.documentElement.classList.toggle('tall', tall);
}

// Лента экранов: стоит, пока играет сцена, потом едет до следующей, как обычная страница.
class Film {
  constructor(el, list) {
    this.el = el; this.stage = $('.stage', el); this.cv = $('canvas', el); this.g = this.cv.getContext('2d', { alpha: false });
    this.s = list.map(o => {
      const s = { ...o, own: o, el: $(`[data-s="${o.id}"]`, el) };
      s.keys = !!$('a,button', s.el); if (s.keys) { s.el.style.visibility = 'visible'; s.el.style.transform = 'translate3d(0,200vh,0)'; } // ссылки всегда доступны с клавиатуры
      if (s.still || s.id === '01') { s.img = new Image(); s.img.onload = () => { s.img.ok = true; this.dirty = 1; }; s.src = `${ROOT}public/img/${s.id === '01' ? 'city-clear3' : s.id === '02' ? 'house-clear3' : s.still}.webp`; }
      else if (!s.dom) s.clip = new Clip(ROOT, s.id, () => this.dirty = 1);
      return s;
    });
    this.pos = -1; this.dirty = 1;
  }
  layout() {
    const dpr = Math.min(devicePixelRatio || 1, vw > 1500 ? 1.25 : 1.5, 2400 / vw); this.dpr = dpr;
    this.cv.width = Math.round(vw * dpr); this.cv.height = Math.round(vh * dpr);
    const m = narrow(vw, vh); // телефон: свои настройки сцен и легкие клипы, при повороте меняются
    if (m !== this.m || tall !== this.tall) this.s.forEach(s => {
      Object.assign(s, { split: undefined, base: undefined }, s.own, tall ? s.phone : {});
      if (s.clip && m !== !!this.m) { s.clip.closed = true; s.clip.rest(); s.clip = new Clip(ROOT, (m && s.id !== '19' ? 'm/' : '') + s.id, () => this.dirty = 1); }
    });
    this.m = m; this.tall = tall;
    let T0 = 0, S = 0;
    this.s.forEach((s, i) => {
      s.H = tall && s.id === '19' ? Math.round(vw * .88) : tall || s.h === 1080 ? vh : Math.min(vh, Math.round(s.h * vw / 1920)); s.rest = Math.round((vh - s.H) / 2); s.T = T0; T0 += s.H;
      const p = this.s[i - 1]; if (p) S += s.enter = s.T - s.rest - (p.T - p.rest);
      s.a = S; S += (calm ? .35 * s.hold : tall ? s.m ?? .8 * s.hold : s.hold) * vh; s.b = S;
      s.el.style.height = s.H + 'px'; s.el.style.setProperty('--ex', s.H - s.h * u + 'px');
    });
    this.len = S; this.el.style.height = S + vh + 'px'; this.top = this.el.offsetTop; this.dirty = 1;
  }
  cam(p) { // где сейчас лента
    let c = 0;
    for (const s of this.s) { if (p <= s.a) return s.T - s.rest - (s.a - p); c = s.T - s.rest; if (p <= s.b) return c; }
    return c;
  }
  target() { return clamp(scrollY - this.top, 0, this.len); }
  tick(dt, now) {
    const near = scrollY > this.top - vh * 1.5 && scrollY < this.top + this.len + vh * 1.5; if (!near) return;
    const t1 = this.target(); if (this.pos < 0 || calm || still) this.pos = t1;
    this.pos += (t1 - this.pos) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(t1 - this.pos) < .3) this.pos = t1;
    const dir = Math.sign(this.pos - this.drawn) || 1, moved = this.pos !== this.drawn;
    if (!moved && !this.dirty && !this.live) return;
    this.dirty = 0; this.live = false; this.drawn = this.pos; this.draw(this.pos, dir, now);
  }
  draw(p, dir, now) {
    const { g, dpr } = this, c = this.cam(p); let act = 0;
    this.s.forEach((s, i) => { if (p >= s.a - (s.enter || 0) * (s.early || .5)) act = i; }); this.act = act;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#05070c'; g.fillRect(0, 0, vw, vh);
    this.s.forEach((s, i) => {
      const y = s.T - c, vis = y < vh - .5 && y + s.H > .5, d = Math.abs(i - act);
      if (vis !== s.vis) { s.vis = vis; s.el.style.visibility = vis || s.keys ? 'visible' : 'hidden'; if (s.keys && !vis) s.el.style.transform = `translate3d(0,${y < 0 ? -2 * vh : 2 * vh}px,0)`; }
      const free = d === 0 || !this.s[act].clip || this.s[act].clip.n || calm || !canDecode; // сначала текущая сцена, потом соседи
      if (s.clip && !s.clip.cache.size && (i === act || vis || (i > act && i <= act + 2 && scrollY > 4 && !this.s[act].clip?.waits))) s.clip.still(i > act ? 0 : i < act ? 2 : clamp(Math.floor((p - s.a) / (s.b - s.a) * 3), 0, 2)); // сначала легкий кадр, потом клип
      if (s.clip) { if (!free || (this.m && d && scrollY < 4)) {} else if (d <= 1 || (i > act && i <= act + 2) || (vis && d <= 2)) canDecode && !calm ? (d || !s.clip.waits) && s.clip.load() : [0, 1, 2].forEach(k => s.clip.still(k)); else if (s.clip.cache.size) s.clip.rest(); else s.clip.drop(); }
      if (s.src && i <= act + 2) { s.img.src = s.src; s.src = 0; }
      if (!vis) return;
      const lead = i ? Math.min(s.enter, vh) * .45 : 0, tail = Math.min(vh * .35, 400), q = calm ? .6 : clamp((p - s.a + lead) / (s.b - s.a + lead + tail)), k = clamp((p - s.a) / (s.b - s.a)), sec = calm ? s.t : p < s.a ? (p - s.a) / vh : k * s.t;
      s.el.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
      if (s.clip) { s.clip.seek(Math.round(q * ((s.clip.n || 1) - 1)), dir); }
      this.picture(s, y, q, sec, now);
      this.titles(s, sec, k);
      if (s.dom || s.id === '08') this.live = chats.draw(s, { sec, k, p, now, vw, vh, u, tall, calm, H: s.H }) || this.live;
      const off = s.lit ? 0 : Math.abs(y - s.rest) / vh, dim = i === act ? 0 : clamp(off * 1.6) * .72; // соседи тише
      if (dim) { g.fillStyle = `rgba(5,7,12,${dim})`; g.fillRect(0, y, vw, s.H); }
      if (s.dim !== dim) { s.dim = dim; s.el.style.setProperty('--dim', dim.toFixed(3)); }
    });
    document.body.classList.toggle('first', this.s[act].id === '01'); document.body.classList.toggle('no-ui', ['20', '22'].includes(this.s[act].id));
  }
  picture(s, y, q, sec) {
    const im = s.clip ? s.clip.get(q) : s.img?.ok && s.img; if (!im) return;
    const { g } = this, ih = s.ih || 1080, frame = tall ? ih : s.h;
    const hit = calm ? 0 : (HIT[s.id] || 0) * Math.exp(-Math.max(sec, 0) * 9) * (sec >= 0);
    const split = tall && s.split; // телефон: герой сверху, текст на черном под ним, как в вертикальном ролике
    let k = split ? s.H * split / ih * (s.base || 1) : Math.max(vw / 1920, s.H / frame) * (s.base || 1) * (s.zoom ? s.zoom(calm ? .3 : q) : 1) * (1 + .03 * hit);
    const cx = tall && s.id === '19' ? .61 : tall ? (s.pan ? mix(s.pan[0], s.pan[1], smooth((q - .6) / .14)) : s.v[0]) : s.at ? s.at[0] : .5;
    const w = 1920 * k, h = ih * k, a = s.at || [.5, .5];
    let x = tall ? vw / 2 - cx * w : (vw - 1920 * k) * a[0], yy;
    if (tall || s.h === 1080) yy = (s.H - h) * (tall ? .5 : .5); else { const k0 = vw / 1920; yy = (s.y || 0) * k0 - (h - ih * k0) * a[1] + (s.base ? (h - ih * k0) * (a[1] - .5) : 0); }
    const c = this.m && s.id !== '19' && s.clip && CROP[s.id] || [0, 1];
    x = clamp(x, vw - (c[0] + c[1]) * w, -c[0] * w); yy = split ? Math.min(0, s.H * split - h) : clamp(yy, s.H - h, 0);
    x += hit * 10 * Math.sin(sec * 62) * (w > vw + 20); 
    g.save(); g.beginPath(); g.rect(0, y, vw, s.H); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(im, x + c[0] * w, y + yy, c[1] * w, h); g.restore();
    s.projection = { x, y: y + yy, w, h };
    if (s.snow) s.light = { x: x + a[0]*w, y: y + yy + a[1]*h, radius: h*.18 };
  }
  titles(s, sec, k) {
    s.sl ||= [...s.el.querySelectorAll('[data-at]')].map(el => ({ el, at: +el.dataset.at, out: +(el.dataset.out || 99), kind: el.dataset.k || 'slam', keys: el.matches('a') || !!$('a', el), last: '' }));
    for (const o of s.sl) {
      const x = sec - o.at; let a = 1, z = 1;
      if (!calm) { a = o.kind === 'slam' ? clamp(x / .1) : clamp(x / .25); if (o.kind === 'slam') z = 1.35 - .35 * out3(x / .24); if (sec > o.out) a *= 1 - clamp((sec - o.out) / .2); }
      else { const end = s.id === '22'; a = end ? +(k < .5 ? o.at < 1 : o.at > 1) : 1; }
      const v = a.toFixed(3) + z.toFixed(4); if (v === o.last) continue; o.last = v;
      o.el.style.opacity = a; o.el.style.transform = z === 1 ? '' : `scale(${z})`; o.el.style.visibility = a || o.keys ? '' : 'hidden'; if (o.keys) o.el.style.pointerEvents = a ? '' : 'none';
    }
  }
}
const HIT = { '04': 1, '06': 0, '09': .3, '10': .5, '11': .8, '12': 1, '17': 1, '18': 1 };

let still = qs.has('still');

measure();
const chats = makeChats(t, ROOT, $, () => films.forEach(f => f.dirty = 1));
const films = [new Film($('#film'), phoneScenes(SCENES)), new Film($('#final'), phoneScenes(FINAL))];
const weather = qs.has('reduce') ? null : snowfall(films[0], films[1], matchMedia('(prefers-reduced-motion: reduce)'));
function relayout(keep) {
  // при повороте и смене размера остаемся на той же сцене
  const at = keep && films.map(f => { const p = scrollY - f.top, i = f.s.findIndex(s => p <= s.b); return p >= 0 && i >= 0 ? [f, i, (p - f.s[i].a) / (f.s[i].b - f.s[i].a)] : 0; }).find(Boolean);
  measure(); chats.layout({ vw, vh, u, tall }); films.forEach(f => f.layout()); films.forEach(f => f.top = f.el.offsetTop); weather?.layout(vw, vh);
  if (at) { const [f, i, k] = at, s = f.s[i]; scrollTo(0, f.top + s.a + clamp(k, -.5) * (s.b - s.a)); f.pos = -1; }
}
relayout();
let lw = innerWidth, lh = innerHeight;
addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 120 && tall) return; lw = innerWidth; lh = innerHeight; relayout(true); }); // адресная строка телефона не дергает верстку
document.fonts.ready.then(() => relayout(true));

let last = performance.now();
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; for (const f of films) f.tick(dt, window.__now ?? now / 1000); weather?.tick(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);

// язык: остаемся на том же месте истории
const where = () => { for (const f of films) { const p = scrollY - f.top; if (p >= 0 && p <= f.len + vh * .5) { const s = f.s.findLast(s => p >= s.a) || f.s[0]; return s.id + ':' + clamp((p - s.a) / (s.b - s.a)).toFixed(3); } } return ''; };
document.querySelectorAll('.lang').forEach(a => a.addEventListener('click', e => { const w = where(); if (w && w !== '01:0.000') e.currentTarget.href = e.currentTarget.href.split('#')[0] + '#' + w; }));
// список языков закрывается по Esc, по нажатию мимо и при прокрутке
const langs = $('.langs'), shut = () => { langs.open = false; };
addEventListener('pointerdown', e => { if (!langs.contains(e.target)) shut(); });
addEventListener('scroll', shut, { passive: true });
langs.addEventListener('keydown', e => { if (e.key === 'Escape' && langs.open) { shut(); $('summary', langs).focus(); } });
langs.addEventListener('focusout', e => { if (e.relatedTarget && !langs.contains(e.relatedTarget)) shut(); });
export function go(id, k = 0) { for (const f of films) { const s = f.s.find(s => s.id === id); if (s) { scrollTo(0, f.top + s.a + k * (s.b - s.a)); return true; } } }
const h = decodeURIComponent(location.hash.slice(1)).split(':'); if (h[1] !== undefined) { document.fonts.ready.then(() => { go(h[0], +h[1]); history.replaceState(null, '', location.pathname + location.search); }); }

// кнопки прячутся, пока листаешь вниз
let sy = scrollY; addEventListener('scroll', () => { const d = scrollY - sy; if (Math.abs(d) > 6) { document.body.classList.toggle('down', d > 0 && scrollY > vh * .5); sy = scrollY; } }, { passive: true });

const snd = $('.sound'); let au;
snd.addEventListener('click', () => {
  if (!au) { au = new Audio(`${ROOT}public/sound.mp4`); au.loop = true; au.volume = .6; }
  const on = au.paused; if (on) au.play().catch(() => set(false)); else au.pause(); set(on);
});
const set = on => { snd.setAttribute('aria-pressed', on); snd.setAttribute('aria-label', t(on ? 'site.sound_off' : 'site.sound_on')); };
document.addEventListener('visibilitychange', () => { if (document.hidden && au && !au.paused) { au.pause(); set(false); } });

// экран 21 делает отдельный модуль
import(`../bento/bento.js?v=e59a5d66f2`).then(m => m.mountBento($('#bento'), t, { lang: document.documentElement.lang, still: calm })).then(() => {  relayout(true); }).catch(() => {});
if (window.ResizeObserver) new ResizeObserver(() => films.forEach(f => f.top = f.el.offsetTop)).observe($('#bento'));
// фокус с клавиатуры: страница сама доезжает до экрана с этой ссылкой
let tabAt = -1e9; addEventListener('keydown', e => { if (e.key === 'Tab') tabAt = performance.now(); }, true);
document.addEventListener('focusin', e => { const s = e.target.closest?.('.sc[data-s]'); if (!s || !e.target.matches(':focus-visible')) return; s.closest('.stage').scrollTop = 0; if (performance.now() - tabAt > 400) return; go(s.dataset.s, s.dataset.s === '22' ? .3 : 0); });
window.__film = { go, films, chats };
