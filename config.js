/* Конфигурация демо-донатов. Здесь НЕТ секретов: только публичные данные.
   Адреса кошельков — заглушки DEMO_..., реальные публичные адреса вписывает владелец.
   Приватные ключи и seed-фразы НИКОГДА сюда не вписывать. */
window.DONATE_CONFIG = {
  mode: 'demo',                 // 'demo' — платежи не выполняются; 'live' — только после одобрения владельца
  minUsd: 1,                    // общий минимум, эквивалент $1
  // Демо-курсы: сколько единиц валюты за 1 USD. В live-режиме курс берётся у провайдера в момент оплаты.
  rates: { USD: 1, UAH: 41.5, EUR: 0.93, KZT: 515, BYN: 3.3 },
  ratesNote: 'demo',
  currencies: ['USD', 'UAH', 'EUR', 'KZT', 'BYN'],   // по умолчанию всегда USD (решение владельца 14.12.2026),
  presetsUsd: [1, 3, 5, 10, 25],

  /* Способы оплаты. fee — оценки по RESEARCH.md (проверять перед запуском).
     payerPct/payerMinUsd — сверх суммы платит плательщик; authorPct — удерживается из суммы автора. */
  methods: {
    /* Ссылка Приват24 на пополнение карты (Apple Pay / Google Pay, без доп. комиссии банка — новость ПриватБанка 12.11.2026).
       kind 'link': кнопка появляется, только если у канала задана ссылка links[urlKey]. Номер карты не храним — только ссылку. */
    privat_link: {
      kind: 'link', urlKey: 'privat', provider: 'ПриватБанк (Приват24)', badges: ['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'],
      countries: ['UA', 'KZ', 'OTHER'], payout: 'UAH', payCurrency: 'UAH', minUsd: 1,
      fee: { payerPct: 0, payerMinUsd: 0, authorPct: 0, networkUsd: 0 }
    },
    /* Donatello — украинская платформа донатов. На странице автора (14.12.2026): только карты банков ЕС, 5–50 €.
       Комиссия — по тарифу Donatello (оценка, уточнить в кабинете). */
    donatello: {
      kind: 'link', urlKey: 'donatello', provider: 'Donatello', badges: ['Visa/Mastercard (EU)', '5–50 €'],
      countries: ['UA', 'KZ', 'OTHER'], payout: 'UAH', payCurrency: 'EUR', minUsd: 5.4, maxUsd: 53.7,
      fee: { payerPct: 0, payerMinUsd: 0, authorPct: 5, networkUsd: 0 }
    },
    ramp_card: {
      kind: 'card', provider: 'Ramp Network (on-ramp)', badges: ['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'],
      countries: ['UA', 'KZ', 'OTHER'], payout: 'USDT TRC20', minUsd: 10,
      fee: { payerPct: 3.9, payerMinUsd: 2.7, authorPct: 0, networkUsd: 0 }
    },
    nowpayments: {
      kind: 'gateway', provider: 'NOWPayments', badges: ['100+ crypto', '→ USDT TRC20'],
      countries: ['UA', 'KZ', 'OTHER'], payout: 'USDT TRC20', minUsd: 2,
      fee: { payerPct: 0, payerMinUsd: 0, authorPct: 1, networkUsd: 0.5 }
    },
    crypto_direct: {
      kind: 'crypto', provider: 'wallet', badges: ['USDT (TON)', 'USDT (TRC20)', 'TON', 'SOL', 'BTC'],
      countries: ['UA', 'KZ', 'BY', 'OTHER'], payout: 'as sent', minUsd: 1,
      fee: { payerPct: 0, payerMinUsd: 0, authorPct: 0, networkUsd: 0 }
    }
  },
  // Оценка сетевой комиссии для отправителя (USD), зависит от кошелька и загрузки сети.
  networks: {
    USDT_TON:   { label: 'USDT · TON', networkUsd: 0.1 },
    USDT_TRC20: { label: 'USDT · TRON (TRC20)', networkUsd: 1.5 },
    TON:        { label: 'TON', networkUsd: 0.02 },
    SOL:        { label: 'SOL · Solana', networkUsd: 0.01 },
    BTC:        { label: 'BTC · Bitcoin', networkUsd: 1.5 }
  },

  channels: {
    creatoraisubplz: {
      name: 'С НУЛЯ | AI-сериал',
      youtube: 'https://www.youtube.com/@CreatorAISUBplz',
      color: '#7c5cff',
      tagline: { ru: 'Оригинальные AI-мультсериалы каждый день', uk: 'Оригінальні AI-мультсеріали щодня', en: 'Original AI cartoon series every day' },
      methods: ['privat_link', 'donatello', 'ramp_card', 'nowpayments', 'crypto_direct'],
      // Ссылки на оплату картой (вписывает владелец): privat — из Приват24 «Дані картки → Посилання», donatello — https://donatello.to/<ник>
      links: { privat: '', donatello: 'https://donatello.to/AI-creator.0' },
      // Реальный публичный адрес владельца (TON-кошелёк): принимает и USDT в сети TON, и TON.
      wallets: {
        USDT_TON: 'UQBcmJnD1ZrXstZXFcg9Gvn6hMWwsgItGncgVzYylEcgTLq2',
        TON: 'UQBcmJnD1ZrXstZXFcg9Gvn6hMWwsgItGncgVzYylEcgTLq2',
        USDT_TRC20: '',
        SOL: '',
        BTC: ''
      }
    },
    demo: {
      name: 'Второй канал (пример)',
      youtube: 'https://www.youtube.com/',
      color: '#00b894',
      tagline: { ru: 'Пример второго канала', uk: 'Приклад другого каналу', en: 'Second channel example' },
      methods: ['ramp_card', 'nowpayments', 'crypto_direct'],
      wallets: { USDT_TON: '', USDT_TRC20: 'DEMO_TRC20_ADDRESS_NOT_REAL', TON: '', SOL: '', BTC: '' }
    }
  }
};

/* --- публичная сборка (build_public.py): рабочий режим, только прямые переводы --- */
(function (c) {
  c.mode = 'live';
  var ch = c.channels.creatoraisubplz;
  // публикуем только то, что реально работает: ссылки на оплату картой (если заданы) и прямые переводы
  var keep = ch.methods.filter(function (id) {
    var m = c.methods[id];
    return id === 'crypto_direct' || (m && m.kind === 'link' && ch.links && ch.links[m.urlKey]);
  });
  var methods = {}; keep.forEach(function (id) { methods[id] = c.methods[id]; });
  c.methods = methods; ch.methods = keep;
  c.channels = { creatoraisubplz: ch };
})(window.DONATE_CONFIG);
