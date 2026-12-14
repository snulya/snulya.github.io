(function () {
  var C = window.DonateCalc, S = window.DonateStore, I18N = window.DONATE_I18N;
  var cfg = S.config();
  var qs = new URLSearchParams(location.search);
  var chId = qs.get('c') || Object.keys(cfg.channels)[0];
  var ch = cfg.channels[chId];
  var navLang = (navigator.language || 'ru').slice(0, 2);
  var state = {
    lang: I18N[qs.get('lang')] ? qs.get('lang') : (navLang === 'uk' ? 'uk' : navLang === 'en' ? 'en' : 'ru'),
    country: null, currency: null, amount: 0, method: null, network: 'USDT_TON'
  };
  var ICON = { privat_link: '💳', donatello: '🎁', ramp_card: '💳', nowpayments: '🔁', crypto_direct: '👛' };
  var $ = function (id) { return document.getElementById(id); };
  function t(k) { return I18N[state.lang][k] || k; }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    return e;
  }

  if (!ch) { $('main').classList.add('hidden'); $('notFound').classList.remove('hidden'); applyText(); return; }
  document.documentElement.style.setProperty('--accent', ch.color || '#7c5cff');
  if (!qs.get('country')) state.country = state.lang === 'uk' ? 'UA' : 'OTHER'; else state.country = qs.get('country');
  state.currency = qs.get('cur') && cfg.rates[qs.get('cur')] ? qs.get('cur') : defaultCurrency(state.country);
  state.amount = C.nicePreset(5, state.currency, cfg.rates);

  function defaultCurrency() { return 'USD'; } // всё в $ по умолчанию; UAH/EUR/KZT/BYN — по выбору зрителя

  // способ-ссылка показывается, только если у канала есть сама ссылка
  function hasLink(m) { return m.kind !== 'link' || !!(ch.links && ch.links[m.urlKey]); }
  function availableMethods() {
    return ch.methods.filter(function (id) { var m = cfg.methods[id]; return m && hasLink(m) && C.isAvailable(m, state.country); });
  }

  function applyText() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i')); });
    document.querySelectorAll('[data-ph]').forEach(function (n) { n.placeholder = t(n.getAttribute('data-ph')); });
    document.querySelectorAll('#langs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-l') === state.lang); });
    document.title = t('title') + (ch ? ' — ' + ch.name : '');
  }

  function renderHeader() {
    $('chName').textContent = ch.name;
    $('chTag').textContent = (ch.tagline && ch.tagline[state.lang]) || '';
    $('avatar').textContent = (ch.name.replace(/[^A-Za-zА-Яа-яЁёІіЇїЄє0-9]/g, '')[0] || '★').toUpperCase();
    $('watch').textContent = '▶ ' + t('watch'); $('watch').href = ch.youtube || '#';
  }

  function renderCountries() {
    var box = $('countries'); box.innerHTML = '';
    ['UA', 'KZ', 'BY', 'OTHER'].forEach(function (c) {
      var b = el('button', { class: 'chip' + (c === state.country ? ' on' : ''), type: 'button' }, I18N[state.lang].countries[c]);
      b.onclick = function () {
        state.country = c; state.currency = defaultCurrency(c);
        state.amount = C.nicePreset(5, state.currency, cfg.rates); state.method = null; render();
      };
      box.appendChild(b);
    });
    $('byNote').classList.toggle('hidden', state.country !== 'BY');
  }

  function renderAmount() {
    var p = $('presets'); p.innerHTML = '';
    cfg.presetsUsd.forEach(function (usd) {
      var v = C.nicePreset(usd, state.currency, cfg.rates);
      var b = el('button', { class: 'chip' + (Math.abs(v - state.amount) < 1e-9 ? ' on' : ''), type: 'button' }, S.fmtMoney(v, state.currency));
      b.onclick = function () { state.amount = v; $('amount').value = v; render(); };
      p.appendChild(b);
    });
    var sel = $('currency');
    if (!sel.options.length) cfg.currencies.forEach(function (c) { sel.appendChild(el('option', { value: c }, c)); });
    sel.value = state.currency;
    if (document.activeElement !== $('amount')) $('amount').value = state.amount;
  }

  function renderMethods() {
    var box = $('methods'); box.innerHTML = '';
    var avail = availableMethods();
    if (!state.method || avail.indexOf(state.method) === -1) {
      // по умолчанию — первый способ, который подходит для текущей суммы (например, Donatello требует от 5 €)
      state.method = avail.filter(function (id) {
        return C.quote({ config: cfg, methodId: id, amount: state.amount, currency: state.currency, country: state.country, network: id === 'crypto_direct' ? state.network : null }).ok;
      })[0] || avail[0] || null;
    }
    ch.methods.forEach(function (id) {
      var m = cfg.methods[id]; if (!m || !hasLink(m)) return;
      var ok = avail.indexOf(id) !== -1;
      var b = el('button', { class: 'method' + (id === state.method ? ' on' : ''), type: 'button', 'data-m': id });
      if (!ok) b.disabled = true;
      b.appendChild(el('div', { class: 'ico' }, ICON[id] || '•'));
      var body = el('div');
      body.appendChild(el('b', null, t('m_' + id)));
      // для прямых переводов показываем только сети, для которых у канала есть адрес
      var nets = id === 'crypto_direct' ? Object.keys(cfg.networks).filter(function (n) { return ch.wallets[n]; }) : null;
      var netLabels = nets && nets.map(function (n) { return cfg.networks[n].label.replace(' · ', ' (').replace(/$/, ')').replace(/^(\w+)\)$/, '$1'); });
      body.appendChild(el('small', null, nets ? netLabels.join(', ') + ' — ' + t('zeroFee') : t('m_' + id + '_d')));
      var bd = el('div', { class: 'badges' });
      (nets ? netLabels : m.badges).forEach(function (x) { bd.appendChild(el('span', { class: 'badge' }, x)); });
      bd.appendChild(el('span', { class: 'badge' }, t('payoutIn') + ': ' + (m.payout === 'as sent' ? nets.map(function (n) { return n.split('_')[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join('/') : m.payout)));
      if (!ok) bd.appendChild(el('span', { class: 'badge na' }, t('unavailable')));
      body.appendChild(bd);
      b.appendChild(body);
      b.onclick = function () { state.method = id; render(); };
      box.appendChild(b);
    });
    var isCrypto = state.method === 'crypto_direct';
    $('netsBox').classList.toggle('hidden', !isCrypto);
    if (isCrypto) {
      if (!ch.wallets[state.network]) state.network = Object.keys(ch.wallets).filter(function (n) { return ch.wallets[n]; })[0];
      var nets = $('nets'); nets.innerHTML = '';
      Object.keys(cfg.networks).forEach(function (n) {
        if (!ch.wallets[n]) return;
        var b = el('button', { class: 'chip' + (n === state.network ? ' on' : ''), type: 'button' }, cfg.networks[n].label);
        b.onclick = function () { state.network = n; render(); };
        nets.appendChild(b);
      });
    }
  }

  function currentQuote() {
    if (!state.method) return null;
    return C.quote({ config: cfg, methodId: state.method, amount: state.amount, currency: state.currency,
                     country: state.country, network: state.method === 'crypto_direct' ? state.network : null });
  }

  function money(usd) {
    var local = C.fromUsd(usd, state.currency, cfg.rates);
    return state.currency === 'USD' ? '$' + usd.toFixed(2) : S.fmtMoney(local, state.currency) + ' · $' + usd.toFixed(2);
  }

  function renderBreakdown() {
    var tb = $('breakdown'); tb.innerHTML = '';
    var w = $('warnings'); w.innerHTML = '';
    var q = currentQuote();
    if (!q) { w.appendChild(el('div', { class: 'warn bad' }, t('w_unavailable'))); $('go').disabled = true; return; }
    function row(label, val, cls) { var tr = el('tr', cls ? { class: cls } : null); tr.appendChild(el('td', null, label)); tr.appendChild(el('td', null, val)); tb.appendChild(tr); }
    row(t('donation'), state.currency === 'USD' ? money(q.usd) : S.fmtMoney(state.amount, state.currency) + ' · $' + q.usd.toFixed(2));
    row(t('payerFee'), q.payerFeeUsd ? '+ ' + money(q.payerFeeUsd) : '0');
    row(t('networkFee'), q.networkUsd ? '+ ' + t('approx') + ' ' + money(q.networkUsd) : '0');
    row(t('youPay'), t('approx') + ' ' + money(q.payerTotalUsd), 'total');
    row(t('authorFee'), q.authorFeeUsd ? '− ' + money(q.authorFeeUsd) : '0');
    var payout = q.payout === 'as sent' ? (/^USDT_/.test(state.network) ? 'USDT' : (cfg.networks[state.network] || {}).label) : q.payout;
    row(t('authorGets'), t('approx') + ' $' + q.authorGetsUsd.toFixed(2) + ' → ' + payout, 'get');
    row(t('min'), '$' + q.minUsd.toFixed(2) + (q.maxUsd ? ' – $' + q.maxUsd.toFixed(2) : ''));
    q.warnings.forEach(function (k) {
      w.appendChild(el('div', { class: 'warn' + (k === 'below_min' || k === 'above_max' || k === 'unavailable' ? ' bad' : '') }, t('w_' + k)));
    });
    $('go').disabled = !q.ok;
  }

  function render() { applyText(); renderHeader(); renderCountries(); renderAmount(); renderMethods(); renderBreakdown(); }

  $('amount').addEventListener('input', function () {
    state.amount = parseFloat(String(this.value).replace(',', '.')) || 0; renderAmount(); renderBreakdown();
  });
  $('currency').addEventListener('change', function () {
    var usd = C.toUsd(state.amount, state.currency, cfg.rates);
    state.currency = this.value; state.amount = C.round2(C.fromUsd(usd, state.currency, cfg.rates)); $('amount').value = state.amount; render();
  });
  document.querySelectorAll('#langs button').forEach(function (b) {
    b.onclick = function () {
      state.lang = b.getAttribute('data-l');
      var u = new URL(location.href); u.searchParams.set('lang', state.lang); history.replaceState(null, '', u);
      render();
    };
  });

  /* ---------- режим: demo (локально) или live (опубликованный сайт, только прямые переводы) ---------- */
  var LIVE = cfg.mode === 'live';
  if (LIVE) {
    $('demoBanner').classList.add('hidden');
    $('name').closest('section').classList.add('hidden');      // в live нет сервера — имя/сообщение некуда сохранять
    var adm = document.querySelector('footer a[href="admin.html"]'); if (adm) adm.remove();
    document.querySelector('[data-i="rateNote"]').setAttribute('data-i', 'rateNoteLive');
  }

  /* ---------- модальное окно ---------- */
  function openModal() {
    var q = currentQuote(); if (!q || !q.ok) return;
    var info = $('payInfo'); info.innerHTML = '';
    if (state.method === 'crypto_direct') {
      var addr = ch.wallets[state.network] || '';
      var label = cfg.networks[state.network].label;
      info.appendChild(el('div', { class: 'note' }, t('sendOnly') + ' ' + label));
      var a = el('div', { class: 'addr' }); a.appendChild(el('span', null, addr));
      var cb = el('button', { class: 'btn', type: 'button' }, t('copy'));
      cb.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(addr) : Promise.reject()).then(function () { cb.textContent = t('copied'); }, function () {}); };
      a.appendChild(cb); info.appendChild(a);
      if (/^DEMO_/.test(addr)) info.appendChild(el('div', { class: 'warn bad' }, t('demoAddr')));
    } else if (cfg.methods[state.method].kind === 'link') {
      var url = ch.links[cfg.methods[state.method].urlKey];
      var pc = cfg.methods[state.method].payCurrency || 'UAH';
      var payAmt = Math.ceil(C.fromUsd(q.usd, pc, cfg.rates));
      info.appendChild(el('div', { class: 'note' }, t('enterAmount') + ' ' + (state.currency === pc ? S.fmtMoney(state.amount, pc) : t('approx') + ' ' + S.fmtMoney(payAmt, pc) + ' ($' + q.usd.toFixed(2) + ')')));
      var go = el('a', { class: 'cta', href: url, target: '_blank', rel: 'noopener noreferrer', style: 'display:block;text-align:center;text-decoration:none;margin-top:8px' }, t('goPay') + ' →');
      info.appendChild(go);
    } else {
      info.appendChild(el('div', { class: 'note' }, (cfg.methods[state.method].provider) + ' · ' + t('youPay') + ' ' + t('approx') + ' ' + money(q.payerTotalUsd)));
    }
    $('voluntary').checked = false; $('simulate').disabled = true;
    if (LIVE) {
      var isLink = cfg.methods[state.method].kind === 'link';
      document.querySelector('#modal [data-i="demoTitle"]').textContent = t(isLink ? 'linkTitle' : 'liveTitle');
      document.querySelector('#modal [data-i="demoText"]').textContent = isLink ? t('linkText').replace('{p}', cfg.methods[state.method].provider) : t('liveText');
      $('simulate').textContent = t('done');
      info.classList.add('hidden');                              // адрес показываем после подтверждения добровольности
    }
    $('okMsg').classList.add('hidden'); $('simulate').classList.remove('hidden');
    $('modal').classList.add('show');
  }
  function closeModal() { $('modal').classList.remove('show'); }
  $('go').onclick = openModal;
  $('cancel').onclick = closeModal;
  $('modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  $('voluntary').onchange = function () { $('simulate').disabled = !this.checked; if (LIVE) $('payInfo').classList.toggle('hidden', !this.checked); };
  $('simulate').onclick = function () {
    if (!$('voluntary').checked) return;
    if (LIVE) { $('okMsg').textContent = t('thanksLive'); $('simulate').classList.add('hidden'); $('okMsg').classList.remove('hidden'); setTimeout(closeModal, 2500); return; }
    var q = currentQuote();
    var d = {
      id: 'demo_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), demo: true,
      channel: chId, channelName: ch.name, amount: state.amount, currency: state.currency, usd: q.usd,
      method: state.method, methodLabel: I18N.ru['m_' + state.method] + (state.method === 'crypto_direct' ? ' · ' + cfg.networks[state.network].label : ''),
      network: state.method === 'crypto_direct' ? state.network : null, country: state.country,
      payerFeeUsd: q.payerFeeUsd, networkUsd: q.networkUsd, authorFeeUsd: q.authorFeeUsd, authorGetsUsd: q.authorGetsUsd, payout: q.payout,
      name: $('name').value.trim().slice(0, 40), message: $('message').value.trim().slice(0, 200), lang: state.lang
    };
    S.addDonation(d);
    $('simulate').classList.add('hidden'); $('okMsg').classList.remove('hidden');
    setTimeout(closeModal, 1600);
  };

  render();
})();
