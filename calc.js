/* Расчёт сумм и комиссий. Чистые функции: работают в браузере и в Node (тесты). */
(function (root) {
  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }

  function toUsd(amount, currency, rates) {
    var r = rates[currency];
    if (!r || !(amount > 0)) return 0;
    return amount / r;
  }

  function fromUsd(usd, currency, rates) { return usd * (rates[currency] || 1); }

  /* Пресет $N в выбранной валюте, округлённый «красиво». */
  function nicePreset(usd, currency, rates) {
    var v = fromUsd(usd, currency, rates);
    if (v >= 1000) return Math.ceil(v / 50) * 50;
    if (v >= 100) return Math.ceil(v / 10) * 10;
    if (v >= 10) return Math.ceil(v);
    return Math.ceil(v * 10) / 10;
  }

  function isAvailable(method, country) {
    return method.countries.indexOf(country) !== -1;
  }

  /* Возвращает прозрачную раскладку: сколько платит зритель, сколько уходит на комиссии и сколько получает автор (в USD). */
  function quote(opts) {
    var cfg = opts.config, m = cfg.methods[opts.methodId];
    if (!m) throw new Error('unknown method ' + opts.methodId);
    var usd = toUsd(opts.amount, opts.currency, cfg.rates);
    var f = m.fee;
    var payerFee = f.payerPct > 0 ? Math.max(usd * f.payerPct / 100, f.payerMinUsd) : 0;
    var network = f.networkUsd;
    if (m.kind === 'crypto' && opts.network) network = (cfg.networks[opts.network] || {}).networkUsd || 0;
    var authorFee = usd * f.authorPct / 100;
    var minUsd = Math.max(cfg.minUsd, m.minUsd);
    var warnings = [];
    if (usd < minUsd) warnings.push('below_min');
    if (m.maxUsd && usd > m.maxUsd) warnings.push('above_max');
    if (network > 0 && usd > 0 && network / usd >= 0.25) warnings.push('network_heavy');
    if (payerFee > 0 && usd > 0 && payerFee / usd >= 0.25) warnings.push('fee_heavy');
    if (opts.country && !isAvailable(m, opts.country)) warnings.push('unavailable');
    return {
      usd: round2(usd),
      payerFeeUsd: round2(payerFee),
      networkUsd: round2(network),
      payerTotalUsd: round2(usd + payerFee + network),
      authorFeeUsd: round2(authorFee),
      authorGetsUsd: round2(usd - authorFee),
      minUsd: minUsd,
      payout: m.payout,
      ok: warnings.indexOf('below_min') === -1 && warnings.indexOf('above_max') === -1 && warnings.indexOf('unavailable') === -1 && usd > 0,
      maxUsd: m.maxUsd || null,
      warnings: warnings
    };
  }

  /* Мягкая проверка формата публичных адресов (не гарантирует, что адрес существует). */
  var TON_RE = /^(?:[EU]Q[A-Za-z0-9_-]{46}|-?\d:[0-9a-fA-F]{64})$/;
  var ADDR = {
    USDT_TON: TON_RE,
    USDT_TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    TON: TON_RE,
    SOL: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    BTC: /^(?:bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/
  };
  function validAddress(network, addr) {
    if (!addr) return false;
    var re = ADDR[network];
    return re ? re.test(addr) : false;
  }
  /* Похоже ли на приватный ключ / seed-фразу — такое сохранять нельзя. */
  function looksSecret(text) {
    if (!text) return false;
    var words = String(text).trim().split(/\s+/);
    if (words.length >= 12 && words.every(function (w) { return /^[a-z]+$/.test(w); })) return true; // seed
    if (/^(0x)?[0-9a-fA-F]{64}$/.test(text.trim())) return true;                                  // hex key
    if (/^[1-9A-HJ-NP-Za-km-z]{85,90}$/.test(text.trim())) return true;                            // sol secret
    if (/^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(text.trim())) return true;                       // btc WIF
    return false;
  }

  var api = { round2: round2, toUsd: toUsd, fromUsd: fromUsd, nicePreset: nicePreset, isAvailable: isAvailable,
              quote: quote, validAddress: validAddress, looksSecret: looksSecret };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DonateCalc = api;
})(this);
