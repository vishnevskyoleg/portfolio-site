// Telegram и рабочий стол: настоящие слои, размеры из Figma (экраны 08, 13, 14). Сообщения приходят по прокрутке.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out3 = x => 1 - (1 - clamp(x)) ** 3, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, x) => a + (b - a) * x;
const M08 = [['sorry_didnt_mean_to_scare', 0, '22:16', -1], ['you_were_at_my_window', 1, '22:16', .1], ['i_was_waving', 0, '22:17', .28], ['how_did_you_get_up', 1, '22:17', .46], ['long_story', 0, '22:17', .68]];
const MD = [['long_story', 0, '22:17', -9], ['so_what_do_you_want', 1, '22:18', -9], ['build_me_a_snow_woman', 0, '22:18', .01], ['a_woman_at_this_hour', 1, '22:18', .07], ['i_work_nights_do_it', 0, '22:19', .13],
  ['nice_so_what_kind_of', 1, '22:21', .56], ['a_snow_one_extra_snow', 0, '22:21', .63], ['and_the_face', 1, '22:21', .70], ['carrot_nose_straight_and_she', 0, '22:22', .77], ['my_ex_left_in_march', 0, '22:22', .86]];
// переносы строк из Figma: сколько слов в каждой строке
const RU = { you_were_at_my_window: [6], how_did_you_get_up: [], i_work_nights_do_it: [5, 4], a_snow_one_extra_snow: [3], carrot_nose_straight_and_she: [2], my_ex_left_in_march: [4] };
const KDIVE = [.26, .43], KG = [.14, .24, .40, .62]; // наезд; гирлянда: старт, поза экрана 13, снова в путь, замкнулась

export function makeChats(t, ROOT, $, redraw) {
  const ru = document.documentElement.lang === 'ru', c = k => t('chat.' + k), lines = k => { const w = c(k).split(' '), o = []; for (const n of (ru && RU[k]) || []) o.push(w.splice(0, n).join(' ')); return [...o, w.join(' ')].join('\n'); }, d = k => t('desktop.' + k), img = n => `${ROOT}public/img/${n}.webp`;
  const ava = (z = '') => `<i class="ava ${z}" style="background-image:url(${img('ava')})"></i>`, dots = '<span class="dots"><i></i><i></i><i></i></span>';
  const row = (n, p, tm, b, a) => `<div class="row"><i class="ava" style="${a[0] === '#' ? `background:linear-gradient(${a})` : `background-image:url(${img(a)})`}">${b[1] || ''}</i><div><p><b>${d(n)}</b><time>${tm}</time></p><p><span>${d(p)}</span>${b[0] ? `<em>${b[0]}</em>` : ''}</p></div></div>`;
  const list = `<aside><div class="find">${dots}<span>${d('search')}</span></div><div class="row on">${ava()}<div><p><b>${d('drift')}</b><time data-lt></time></p><p><span data-lm></span></p></div></div>` +
    row('neighbors', 'greg_whose_snowmen', '22:15', ['12', d('n')], '#6fbf73,#3b834e') + row('mom', 'what_time_are_you_coming', '21:58', ['1'], 'mom') + row('sales_team', 'lena_so_is_the_final', '21:40', ['3'], 'office') +
    row('sam', 'send_me_the_party_pics', '19:15', [''], 'sasha') + row('delivery', '30_ft_garland_arriving_jan', '18:04', ['', d('d')], '#ffb454,#e8743a') + row('grandma', 'voice_message', '17:26', ['1', d('g')], '#e57bb0,#b9489a') + '</aside>';
  const tg = (rows, l) => `${l ? list : ''}<section><header>${l ? '' : dots}${ava()}<div><b>${d('drift')}</b><span>${d('online')}</span></div></header><div class="msgs" role="log" aria-live="off">` +
    rows.map(([k, me, tm]) => `<div class="msg ${me ? 'me' : ''} ${ru && RU[k] ? 'set' : ''}">${me ? '' : ava()}<p><span>${lines(k)}</span><time>${tm}</time></p></div>`).join('') +
    `</div><footer>${l ? '<svg viewBox="0 0 24 24"><path d="M20.5 11.5 12 20a5.7 5.7 0 0 1-8-8l8.6-8.6a3.8 3.8 0 0 1 5.4 5.4L9.4 17.400a1.9 1.9 0 0 1-2.700-2.700l7.900-7.900"/></svg>' : ''}<span>${d('message')}</span></footer></section>`;

  const w08 = $('#chat08'), w = $('#tg'), root = $('#desk');
  w08.innerHTML = tg(M08); w.innerHTML = tg(MD, 1);
  const bind = (el, rows) => { const m = [...el.querySelectorAll('.msg')].map((e, i) => ({ e, at: rows[i][3], last: -1 })); return { el, rows, m, box: $('.msgs', el), last: -1, lt: $('[data-lt]', el), lm: $('[data-lm]', el) }; };
  const A = bind(w08, M08), B = bind(w, MD);

  // ровные строки: сжимаем пузырь до самой узкой ширины при том же числе строк
  function even(o) {
    for (const x of o.m) {
      const p = x.e.lastElementChild, s = p.firstElementChild; p.style.width = ''; if (x.e.classList.contains('set')) { x.h = x.e.offsetHeight; x.last = -1; continue; } const h = s.offsetHeight, one = parseFloat(getComputedStyle(s).lineHeight) * 1.5;
      if (h > one) { let a = p.offsetWidth * .5, b = p.offsetWidth; for (let i = 0; i < 9; i++) { const q = (a + b) / 2; p.style.width = q + 'px'; if (s.offsetHeight > h || s.scrollWidth > s.clientWidth + 1) a = q; else b = q; } p.style.width = Math.ceil(b) + 1 + 'px'; }
      x.h = x.e.offsetHeight; x.last = -1;
    }
    o.gap = parseFloat(getComputedStyle(o.box).rowGap) || 8;
  }
  function play(o, k, calm) {
    let y = 0, last = 0;
    for (let i = o.m.length - 1; i >= 0; i--) {
      const x = o.m[i], e = calm ? 1 : out3((k - x.at) / .03); if (e > 0 && !last) last = i;
      const v = y + '|' + e; y += (x.h + o.gap) * e; if (v === x.last) continue; x.last = v;
      x.e.style.transform = `translate3d(0,${-y / Math.max(e, .001) * (e ? 1 : 0) + (e ? (y / e - y) : 0)}px,0)`; x.e.style.opacity = e; x.e.style.visibility = e ? '' : 'hidden';
    }
    if (o.lt && last !== o.last) { o.last = last; o.lt.textContent = o.rows[last][2]; o.lm.textContent = c(o.rows[last][0]); clock.textContent = o.rows[last][2]; }
  }

  // ---- рабочий стол
  const clock = $('#clock'), cam = $('#cam'), desk = $('.desk', root), inst = $('.inst', root), gc = $('#garl'), lc = $('#lamps'), g = gc.getContext('2d'), l = lc.getContext('2d'), wall = $('.wall', root), dock = $('.dock', root), bar = $('.bar', root);
  const im = {}, need = ['garland', 'light']; let ready = 0, started = 0, G, L, mask, D, lastG = -1, tick = 0;
  function start() { if (started) return; started = 1; root.classList.add('on'); need.forEach(n => { const x = im[n] = new Image(); x.onload = () => { if (++ready === 2) build(); }; x.src = img(n); }); }
  const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });

  // гирлянда под любой экран: углы из слоя, стороны наращены самой веткой
  function fit(src, W, H, black) {
    const s0 = src.width / 1920, S = D.gs, w = W / S, h = H / S, o = cv(W * D.r, H * D.r), x = o.getContext('2d'), f = 40; if (black) { x.fillStyle = '#000'; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'lighter'; }
    const q = D.r * S;
    const part = (sx, sy, sw, sh, dx, dy, fade) => { // fade: стороны с мягким краем
      const p = cv(sw * q, sh * q), c = p.getContext('2d'); c.drawImage(src, sx * s0, sy * s0, sw * s0, sh * s0, 0, 0, p.width, p.height); c.globalCompositeOperation = 'destination-in';
      const F = f * q, gr = (a, b, c1, d1) => { const z = c.createLinearGradient(a, b, c1, d1); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(1, '#000'); c.fillStyle = z; c.fillRect(0, 0, p.width, p.height); };
      if (fade.includes('l')) gr(0, 0, F, 0); if (fade.includes('r')) gr(p.width, 0, p.width - F, 0); if (fade.includes('t')) gr(0, 0, 0, F); if (fade.includes('b')) gr(0, p.height, 0, p.height - F); x.drawImage(p, dx * q, dy * q);
    };
    const hw = w / 2 + f / 2, IH = 1037, top = Math.min(h / 2, 560), bot = Math.min(h / 2, 420), full = w >= 1919;
    const cols = full ? [[0, 1920, 0, '']] : [[0, hw, 0, 'r'], [1920 - hw, hw, w - hw, 'l']];
    for (const [sx, sw, dx, e] of cols) {
      part(sx, 0, sw, top + f / 2, dx, 0, e + 'b'); part(sx, IH - bot - f / 2, sw, bot + f / 2, dx, h - bot - f / 2, e + 't');
      for (let y = top; y < h - bot - 1; y += 380) { const n = Math.min(380, h - bot - y); part(sx, 180 - f / 2, sw, n + f, dx, y - f / 2, e + 'tb'); }
    }
    return o;
  }
  function build() {
    if (ready < 2 || !D) return;
    const W = D.W, H = D.H - D.bar; G = fit(im.garland, W, H); const base = fit(im.light, W, H, 1), bx = base.getContext('2d'); bx.globalCompositeOperation = 'difference'; bx.globalAlpha = 1; bx.fillStyle = '#000'; bx.fillRect(0, 0, base.width, base.height);
    // четыре группы ламп дышат вразнобой
    L = [0, 1, 2, 3].map(j => { const o = cv(base.width, base.height), x = o.getContext('2d'), n = 9, m = Math.ceil(n * base.height / base.width), s = base.width / n; x.fillStyle = '#fff';
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) if ((a * 7 + b * 5 + a * b * 3) % 4 === j) { const X = (a + .5) * s, Y = (b + .5) * s, z = x.createRadialGradient(X, Y, 0, X, Y, s * 1.05); z.addColorStop(0, '#fff'); z.addColorStop(1, '#fff0'); x.fillStyle = z; x.fillRect(X - s * 1.1, Y - s * 1.1, s * 2.2, s * 2.2); } x.globalCompositeOperation = 'source-in'; x.drawImage(base, 0, 0); return o; });
    for (const c of [gc, lc]) { c.width = G.width; c.height = G.height; c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.top = D.bar + 'px'; } mask = cv(G.width, G.height); lastG = -1; redraw();
  }
  function grow(p) { // по часовой от левого верхнего угла, как на экране 13
    const x = mask.getContext('2d'), W = mask.width, H = mask.height, B = 235 * D.r * D.gs, soft = 90 * D.r; x.clearRect(0, 0, W, H); x.fillStyle = '#000'; if (p <= 0) return; if (p >= 1) return x.fillRect(0, 0, W, H);
    let s = p * (2 * W + 2 * H + soft);
    const seg = (len, draw) => { const a = clamp(s, 0, len + soft); if (a > 0) draw(a, len); s -= len; };
    const strip = (rx, ry, rw, rh, x0, y0, x1, y1) => { const z = x.createLinearGradient(x0, y0, x1, y1); z.addColorStop(0, '#000'); z.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = z; x.fillRect(rx, ry, rw, rh); };
    seg(W, a => strip(0, 0, Math.min(a, W), B, a - soft, 0, a, 0));
    { const c0 = 95 * D.r * D.gs, z = x.createLinearGradient(0, c0, 0, B * .8); z.addColorStop(0, '#0000'); z.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = z; x.fillRect(0, c0, B * .8, B); x.globalCompositeOperation = 'source-over'; } // левый угол ждет свою сторону
    seg(H, a => strip(W - B, B * .5, B, Math.min(a, H) - B * .5, 0, a - soft, 0, a));
    seg(W, a => strip(Math.max(0, W - a), H - B, Math.min(a, W) - B * .5, B, W - a + soft, 0, W - a, 0)); seg(H, a => strip(0, Math.max(0, H - a), B, Math.min(a, H) - B * .5, 0, H - a + soft, 0, H - a));
  }
  function lamps(now, boost, gr, calm) {
    if (!G) return;
    if (Math.abs(gr - lastG) > .0004) { lastG = gr; grow(gr); g.globalCompositeOperation = 'copy'; g.drawImage(G, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); }
    else if (tick++ % 2) return;
    l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.fillStyle = '#000'; l.fillRect(0, 0, lc.width, lc.height); l.globalCompositeOperation = 'lighter';
    L.forEach((c, j) => { l.globalAlpha = clamp((calm ? .9 : .66 + .34 * Math.sin(now * 2.6 + j * 1.7)) * boost); l.drawImage(c, 0, 0); });
    l.globalCompositeOperation = 'destination-in'; l.globalAlpha = 1; l.drawImage(mask, 0, 0);
  }

  let R;
  function layout(o) {
    R = o; const { vw, vh, tall } = o; root.classList.toggle('tall', tall);
    const W = tall ? 860 : 1920, H = W * vh / vw; D = { W, H, bar: tall ? 58 : 43, gs: tall ? 1.15 : 1, r: Math.min(1, Math.max(.6, vw / W * Math.min(devicePixelRatio, 1.25))) };
    desk.style.width = W + 'px'; bar.style.height = D.bar + 'px'; even(A); even(B); build();
  }
  function draw(s, { sec, k, p, now, calm, H }) {
    if (s.id === '08') { play(A, calm ? 1 : k, calm); return false; }
    start(); const { vw, vh, tall, u } = R, kk = calm ? 1 : k;
    // камера: ноутбук с экрана 13 плавно становится рабочим столом экрана 14
    const e = tall ? smooth((kk - .22) / .15) : smooth((kk - KDIVE[0]) / (KDIVE[1] - KDIVE[0]));
    if (tall) root.style.setProperty('--e', e.toFixed(3));
    const f = tall ? vw / 1240 * .98 : Math.max(vw / 1920, vh / 1080), x0 = tall ? vw * .01 : vw / 2 - 620 * f, y0 = tall ? vh * .5 - 775 * f * .5 : (vh - 1080 * f) / 2 + 60 * f, w0 = 1240 * f;
    const z = (vw / w0) ** e, w1 = w0 * z, r = (z - 1) / (vw / w0 - 1 || 1), X = x0 * (1 - r), Y = y0 * (1 - r);
    cam.style.transform = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) scale(${(w1 / 1240).toFixed(5)})`; cam.style.visibility = e < 1 ? '' : 'hidden';
    const sk = w1 / D.W, h13 = tall ? D.W * .625 : 1200, h = tall ? mix(h13, D.H, e) : Math.min(Math.max(1200, D.H * e), Math.max(D.H, (vh - Y) / sk)); // высота стола в его точках
    desk.style.height = h.toFixed(1) + 'px'; desk.style.transform = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) scale(${(w1 / D.W).toFixed(5)})`; desk.style.borderRadius = e < 1 ? '5px' : 0;
    if (tall) { const s0 = .68, s1 = .98, cy = mix(590, 530, e), sc = mix(s0, s1, e); inst.style.transform = `translate(${mix(-560, -1195 * s1 + D.W / 2, e)}px,${mix(20, D.H / 2 - 540 * s1, e)}px) scale(${sc})`; if (e === 0) inst.style.transform = `translate(${D.W / 2 - 1300 * s0}px,${h13 / 2 - cy * s0}px) scale(${s0})`; else inst.style.transform = `translate(${D.W / 2 - mix(1300, 1395, e) * sc}px,${h / 2 - cy * sc}px) scale(${sc})`; }
    else { const sc = mix(1, .66, e); inst.style.transform = `translate(${344 * e}px,${(183 + (D.H - 1080) / 2) * e}px) scale(${sc})`; }
    play(B, calm ? 2 : kk, calm);
    const g13 = tall ? .5 : (1920 + 520) / (2 * 1920 + 2 * (D.H - D.bar)), gr = calm ? 1 : kk < KG[2] ? g13 * smooth((kk - KG[0]) / (KG[1] - KG[0])) : mix(g13, 1, smooth((kk - KG[2]) / (KG[3] - KG[2])));
    const hit = kk > KG[3] ? Math.exp(-(kk - KG[3]) * 26) : 0; lamps(now, 1 + .9 * hit, gr, calm);
    return !calm;
  }
  return { layout, draw };
}
