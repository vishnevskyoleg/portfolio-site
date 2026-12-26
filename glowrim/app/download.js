const strings = JSON.parse(document.querySelector('#dict').textContent);
const t = key => strings['site.' + key];
const platform = navigator.userAgentData?.platform || navigator.platform || '';
const mobile = /android|iphone|ipad|ipod/i.test(platform + ' ' + navigator.userAgent) ||
  (/mac/i.test(platform) && navigator.maxTouchPoints > 1) ||
  (!/win/i.test(platform) && matchMedia('(hover:none) and (pointer:coarse)').matches);
const groups = [...document.querySelectorAll('.get')];
const files = [...groups[0].querySelectorAll('.row a')].map(a => a.href);
function el(tag, cls, label) {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = label;
  return n;
}
function choose(os, active) {
  for (const g of groups) {
    const row = el('div','row','');
    const notice = el('p','fine','');
    if (os) {
      const primary = el('a','btn w',t('get_' + os));
      primary.href = files[os === 'mac' ? 0 : 1];
      row.append(primary);
      const help = el('a','',t(os + '_help'));
      help.href = t(os === 'mac' ? 'warn_url' : 'win_url');
      notice.append(t(os + '_note') + ' ',help);
    }
    for (const key of ['mac','win']) if (os !== key) {
      const option = el('button',os ? 'btn alt' : 'btn w',t(key));
      option.onclick = () => choose(key,g);
      row.append(option);
    }
    g.replaceChildren(row,notice);
    if (active === g) row.firstChild.focus({preventScroll:true});
  }
}
function phone(g) {
  const url = document.querySelector('link[rel=canonical]').href;
  const copy = el('button',navigator.share ? 'btn alt' : 'btn w',t('copy'));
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
  g.replaceChildren(el('p','phone-note',t('computer_only')),row,status,manual);
}
if (mobile) {
  document.documentElement.classList.add('phone-share');
  groups.forEach(phone);
} else choose(/mac/i.test(platform) ? 'mac' : /win/i.test(platform) ? 'win' : '');
