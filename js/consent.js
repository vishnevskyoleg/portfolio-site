/* Basic consent mode. Never queue events or request Google resources before opt-in. */
(function () {
  var id = document.currentScript && document.currentScript.dataset.ga;
  window.LFtrack = function () {};
  if (!id) return;
  var key = 'lf-consent', ttl = 180 * 86400000;
  var disable = 'ga-disable-' + id, started = false;
  var words = {
    en: ['Allow Google Analytics cookies to measure visits and see which work people open?', 'Accept', 'Decline', 'Cookie settings', 'Withdraw consent'],
    ru: ['Разрешить Google Analytics использовать куки, чтобы считать посещения и узнавать, какие работы открывают?', 'Принять', 'Отклонить', 'Настройки куки', 'Отозвать согласие']
  };
  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(key));
      if (data && data.version === 2 && Date.now() - data.t >= 0 && Date.now() - data.t < ttl &&
          (data.v === 'yes' || data.v === 'no')) return data.v;
    } catch (_) {}
    return null;
  }
  function expireCookies() {
    var names = ['_ga', '_ga_' + id.slice(2)];
    names.forEach(function (name) {
      ['', '; Domain=' + location.hostname, '; Domain=lovelyfriendly.com'].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + domain;
      });
    });
  }
  function enable() {
    if (started) return;
    started = true;
    window[disable] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    gtag('js', new Date());
    gtag('config', id, {cookie_expires: ttl / 1000, cookie_update: false, allow_google_signals:false, allow_ad_personalization_signals:false});
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(script);
    window.LFtrack = function (name, params) { gtag('event', name, params || {}); };
  }
  var choice = read();
  function element(tag, cls, parent) {
    var el = document.createElement(tag);
    el.className = cls;
    if (tag === 'button') el.type = 'button';
    parent.appendChild(el);
    return el;
  }
  var box = element('aside', 'consent is-on', document.body);
  var question = element('p', 'consent__text', box);
  var row = element('div', 'consent__row', box);
  var yes = element('button', 'consent__btn', row);
  var no = element('button', 'consent__btn', row);
  var settings = element('button', 'cookie-settings', document.body);
  function translate() {
    var t = words[document.documentElement.lang] || words.en;
    box.setAttribute('aria-label', t[3]);
    question.textContent = t[0];
    yes.textContent = t[1];
    no.textContent = t[2];
    settings.textContent = choice === 'yes' ? t[4] : t[3];
  }
  function apply(value) {
    choice = value;
    box.hidden = !!choice;
    settings.hidden = !choice;
    translate();
    if (value === 'yes') enable();
    else {
      window[disable] = true;
      window.LFtrack = function () {};
      expireCookies();
      if (started) location.reload();
    }
  }
  function save(value) {
    try { localStorage.setItem(key, JSON.stringify({version:2, v:value, t:Date.now()})); } catch (_) {}
    apply(value);
    settings.focus({preventScroll:true});
  }
  yes.onclick = function () { save('yes'); };
  no.onclick = function () { save('no'); };
  settings.onclick = function () {
    if (choice === 'yes') { save('no'); return; }
    settings.hidden = true;
    box.hidden = false;
    yes.focus({preventScroll:true});
  };
  new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  window.addEventListener('storage', function (e) { if (!e.key || e.key === key) apply(read()); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) apply(read()); });
  apply(choice);
})();
