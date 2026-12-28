const strings = JSON.parse(document.querySelector('#dict').textContent);
const t = key => strings['site.' + key];
const platform = navigator.userAgentData?.platform || navigator.platform || '';
const mobile = /android|iphone|ipad|ipod/i.test(platform + ' ' + navigator.userAgent) ||
  (/mac/i.test(platform) && navigator.maxTouchPoints > 1) ||
  (!/win/i.test(platform) && matchMedia('(hover:none) and (pointer:coarse)').matches);
const groups = [...document.querySelectorAll('.get')];
function el(tag, cls, label) {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = label;
  return n;
}
// На Windows первой и белой становится кнопка для Windows. Обе кнопки качают сразу.
function windowsFirst(g) {
  const row = g.querySelector('.row'), mac = row.querySelector('[data-os=mac]'), win = row.querySelector('[data-os=win]');
  mac.className = 'btn o';
  win.className = 'btn w';
  mac.textContent = t('mac');
  mac.setAttribute('aria-label', t('get_mac'));
  win.textContent = t('get_win');
  win.removeAttribute('aria-label');
  row.prepend(win);
}
function phone(g) {
  const url = document.querySelector('link[rel=canonical]').href;
  const copy = el('button',navigator.share ? 'btn o' : 'btn w',t('copy'));
  const status = el('div','share-status','');
  status.setAttribute('role','status');
  const manual = el('input','manual','');
  manual.readOnly = true;
  manual.value = url;
  manual.hidden = true;
  manual.setAttribute('aria-label',t('manual'));
  const row = el('div','row','');
  if (navigator.share) {
    const share = el('button','btn w',t('send_link'));
    share.onclick = async () => {
      try { await navigator.share({title:document.title,url}); }
      catch (e) { if (e.name !== 'AbortError') copy.focus(); }
    };
    row.append(share);
  }
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(url); status.textContent = t('link_copied'); manual.hidden = true; }
    catch { status.textContent = t('manual'); manual.hidden = false; manual.focus(); manual.select(); }
  };
  row.append(copy);
  g.replaceChildren(el('p','phone-note',t('computer_only')),row,status,manual,g.querySelector('.repo-link'));
}
if (mobile) {
  document.documentElement.classList.add('phone-share');
  groups.forEach(phone);
} else if (/win/i.test(platform)) groups.forEach(windowsFirst);
