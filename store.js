/* Хранилище демо: localStorage этого браузера. Ничего не отправляется на сервер.
   В live-режиме журнал ведёт Cloudflare Worker (см. ../worker/worker.js). */
(function () {
  var K = { channels: 'donate.channels', log: 'donate.log', tg: 'donate.telegram', notes: 'donate.notifications', settings: 'donate.settings' };
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  function config() {
    var base = window.DONATE_CONFIG;
    var cfg = JSON.parse(JSON.stringify(base));
    var ch = read(K.channels, null);
    if (ch) cfg.channels = ch;
    var s = read(K.settings, null);
    if (s) { if (s.rates) cfg.rates = s.rates; if (s.minUsd) cfg.minUsd = s.minUsd; }
    return cfg;
  }

  function fmtMoney(v, cur) {
    var digits = (cur === 'KZT' || Number.isInteger(Number(v))) ? 0 : 2;
    return Number(v).toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + ' ' + cur;
  }

  function telegramText(d) {
    return '💸 Новый донат (ДЕМО)\n' +
      'Канал: ' + d.channelName + '\n' +
      'Сумма: ' + fmtMoney(d.amount, d.currency) + ' (≈ $' + d.usd.toFixed(2) + ')\n' +
      'Способ: ' + d.methodLabel + '\n' +
      'Автору: ≈ ' + d.authorGetsUsd.toFixed(2) + ' USDT\n' +
      (d.name ? 'От: ' + d.name + '\n' : '') +
      (d.message ? 'Сообщение: ' + d.message + '\n' : '') +
      'ID: ' + d.id;
  }

  /* Отправка в Telegram выполняется ТОЛЬКО если владелец сам ввёл токен бота и включил тест-режим в админке. */
  function notify(d) {
    var tg = read(K.tg, {});
    var text = telegramText(d);
    var notes = read(K.notes, []);
    var entry = { ts: Date.now(), text: text, status: 'stub' };
    notes.unshift(entry);
    write(K.notes, notes.slice(0, 50));
    if (!(tg.enabled && tg.token && tg.chatId)) return Promise.resolve('stub');
    return fetch('https://api.telegram.org/bot' + encodeURIComponent(tg.token) + '/sendMessage', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: tg.chatId, text: text })
    }).then(function (r) { return r.json(); }).then(function (j) {
      entry.status = j.ok ? 'sent' : 'error: ' + (j.description || 'unknown');
      var n = read(K.notes, []); if (n[0] && n[0].ts === entry.ts) { n[0] = entry; write(K.notes, n); }
      return entry.status;
    }).catch(function (e) { return 'error: ' + e.message; });
  }

  function addDonation(d) {
    var log = read(K.log, []);
    log.unshift(d);
    write(K.log, log.slice(0, 1000));
    return notify(d);
  }

  window.DonateStore = { K: K, read: read, write: write, config: config, addDonation: addDonation,
                         notify: notify, telegramText: telegramText, fmtMoney: fmtMoney };
})();
