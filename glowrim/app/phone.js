// Телефон: настройки сцен и кнопка «отправить ссылку себе». Общий код берет отсюда числа, стили лежат в phone.css.
const PAGE = document.querySelector('link[rel=canonical]')?.href || location.href.split('#')[0];
// m: сколько высот экрана стоит сцена на телефоне. Остальные ключи заменяют то, что main.js читает только при tall.
const PHONE = {
  '01': { m: .7 }, '02': { m: .4 }, '03': { m: .35 }, '04': { m: .6 }, '05': { m: .5 }, '06': { m: 1 }, '07': { m: 1 },
  '08': { m: 2.2, split: .49, v: [.27, .4], base: 1.06 }, '09': { m: .35 }, '10': { m: .5 }, '11': { m: .4 }, '12': { m: .5 }, desk: { m: 3.8 },
  '15': { m: .35 }, '16': { m: .6 }, '17': { m: .4 }, '18': { m: .9 }, '19': { m: .6 }, '20': { m: .8 }, '22': { m: 1.2, split: innerWidth < 600 && innerHeight < 700 ? .47 : .54 }
};
export const phoneScenes = list => list.map(s => ({ ...s, phone: PHONE[s.id] || {} }));
// легкие клипы: из кадра 1920 вырезан столбец с героем [левый край, ширина] в долях исходника. Хватает до ширины 0.62 от высоты.
export const CROP = /*CROP*/{"01": [0.32083, 0.35833], "03": [0.0, 0.35833], "04": [0.58542, 0.35833], "05": [0.07083, 0.35833], "06": [0.34167, 0.65833], "07": [0.05833, 0.84167], "08": [0.0, 0.66667], "09": [0.42083, 0.35833], "10": [0.55, 0.35833], "11": [0.15, 0.35833], "12": [0.44062, 0.35833], "15": [0.47083, 0.35833], "16": [0.18021, 0.35833], "17": [0.44062, 0.35833], "18": [0.32083, 0.35833], "19": [0.26042, 0.35833], "20": [0.32083, 0.35833], "22": [0.325, 0.675]};
export const narrow = (vw, vh) => vw / vh <= .62;
// Высота сцены на телефоне: по экрану со спрятанной адресной строкой, иначе снизу появляется черная полоса.
// --sb: насколько низ сцены закрыт, пока строка видна. На столько поднимаем кнопки и чат.
let probe;
export function viewport(ih) {
  if (!probe) { probe = document.createElement('i'); probe.style.cssText = 'position:fixed;top:0;width:0;visibility:hidden;height:100vh;height:100lvh'; document.body.append(probe); }
  const big = Math.max(ih, Math.min(probe.offsetHeight, ih + 160)) + (+new URLSearchParams(location.search).get('bars') || 0);
  document.documentElement.style.setProperty('--sb', big - ih + 'px'); return big;
}

// На телефон Glowrim не поставить, поэтому вместо скачивания предлагаем отправить ссылку себе.
export function phoneUI(t) {
  if (!(matchMedia('(hover: none) and (pointer: coarse)').matches)) return;
  document.documentElement.classList.add('touch');
  for (const g of document.querySelectorAll('.get:not([data-ready])')) {
    g.dataset.ready = '';
    const a = document.createElement('a'); a.className = 'btn ' + (g.id === 'b22' ? 'r' : 'w'); a.href = PAGE; a.textContent = t('site.send_link'); a.setAttribute('role', 'button'); a.addEventListener('click', e => send(e, a, t));
    const p = document.createElement('p'); p.className = 'note'; p.textContent = t('site.computer_only');
    g.prepend(a, p);
  }
}
async function send(e, a, t) {
  if (navigator.share) {
    e.preventDefault();
    try { return void await navigator.share({ title: 'Glowrim', url: PAGE }); } catch (x) { if (x.name === 'AbortError') return; }
  }
  if (!navigator.clipboard) return e.defaultPrevented ? void (location.href = PAGE) : undefined; // ничего не вышло: обычная ссылка
  e.preventDefault();
  try { await navigator.clipboard.writeText(PAGE); a.setAttribute('aria-live', 'polite'); a.textContent = t('site.link_copied'); setTimeout(() => a.textContent = t('site.send_link'), 2600); } catch { location.href = PAGE; }
}
