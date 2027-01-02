/* Проба «бот или личка» (08.12-28.12.2026) остановлена словом Артёма 28.12: все кнопки «написать» ведут сразу в личку
   @bahramovai, бот остаётся отдельной ссылкой «Бонусы». Ниже только учёт переходов из статей.
   Прежний код - git show 6860a98:chat/ab-bot.js, итог - docs/proba-bot-ili-lichka.md. */

(() => {
  const articles = {
    "digesto__instagram_block": "https://digesto.ru/post/385",
    "digesto__telegram_recovery": "https://digesto.ru/post/419",
    "digesto__reviews_check": "https://digesto.ru/post/423",
    "digesto__booking_test": "https://digesto.ru/post/428",
    "digesto__wa_review": "https://digesto.ru/post/491",
    "teletype__telegram_hijack": "https://teletype.in/@bahramartem/vzlomali-telegram-prosyat-dengi-u-klientov",
    "teletype__ai_visibility_test": "",
    "teletype__print_order": "https://teletype.in/@bahramartem/kak-proverit-ii-menedzhera-v-telegram",
    "teletype__telegram_lost_phone": "",
    "teletype__wa_screen": "https://teletype.in/@bahramartem/ne-mogu-vojti-v-whatsapp-blokirovka-ili-kod",
    "setka__geo_compare": "https://setka.ru/posts/01a2caaa-d468-7920-b79a-902b0089e887",
    "setka__instagram_handover": "https://setka.ru/posts/01a2caa8-6eac-7d30-9b68-cf7c70050c92",
    "setka__telegram_invoice": "https://setka.ru/posts/01a2caf1-e0aa-7661-9492-6e953c6673dd",
    "setka__wa_orders": "https://setka.ru/posts/01a2cb89-9b7e-7361-9059-9e343e472966",
    "setka__whatsapp_shift": "https://setka.ru/posts/01a2cac0-5aef-72d2-8188-0a7c13261945",
    "tenchat__invoice_handoff": "",
    "tenchat__instagram_appeal": ""
  };
  if (typeof window.ym !== 'function') return;
  const q = new URLSearchParams(location.search);
  if (q.has('yclid') || q.has('gclid') || q.has('msclkid')) return;
  if (q.has('utm_medium') && (q.getAll('utm_medium').length !== 1 || q.get('utm_medium') !== 'referral')) return;
  let key;
  if (q.has('utm_source') || q.has('utm_campaign')) {
    if (q.getAll('utm_source').length !== 1 || q.getAll('utm_campaign').length !== 1) return;
    const source = q.get('utm_source');
    if (!/^[a-z0-9]+$/.test(source)) return;
    key = source + '__' + q.get('utm_campaign');
    if (!Object.prototype.hasOwnProperty.call(articles, key)) return;
  } else if (document.referrer && !Array.from(q.keys()).some(k => k.startsWith('utm_'))) {
    let ref;
    try { ref = new URL(document.referrer); } catch { return; }
    const page = ref.origin + ref.pathname.replace(/\/$/, '');
    key = Object.keys(articles).find(k => articles[k] === page);
  }
  if (key) window.ym(110081984, 'params', {external_article: key});
})();
