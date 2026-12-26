/* Проба 08.12.2026 (Артём кнопкой): половина посетителей - кнопки «написать в личку» ведут в бота
   @bahramovartem_bot?start=sajt (2 вопроса и кнопка в личку), половина - в личку как раньше. Итог ~22.12.
   Адрес меняется только в момент нажатия, после старых целей Метрики (lead, klik_*): их цифры не рвутся. */
(function () {
  var KEY = 'bhr_ab_bot', BOT = 'https://t.me/bahramovartem_bot?start=sajt', v;
  try { v = localStorage.getItem(KEY); } catch (e) {}
  if (v !== 'bot' && v !== 'lichka') {
    v = Math.random() < 0.5 ? 'bot' : 'lichka';
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }
  window.bhrAbBot = v;
  function ym_() { return typeof window.ym === 'function' ? window.ym : null; }
  var sent = false;
  function params() { var y = ym_(); if (y && !sent) { sent = true; try { y(110081984, 'params', { ab_bot: v }); } catch (e) {} } }
  if (document.readyState === 'complete') setTimeout(params, 1500); else window.addEventListener('load', function () { setTimeout(params, 1500); });
  window.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!/t\.me\/(bahramovartsiom(\/|\?|$)|m\/)/.test(h)) return;
    if (a.closest('.bhrc-panel')) return; // ИИ-помощник передаёт в личку весь разговор - его не трогаем
    if (a.hasAttribute('data-lichka')) return; // кнопка первого экрана главной - всегда в личку, вне пробы (Артём 24.12)
    var y = ym_();
    params();
    if (y) { try { y(110081984, 'reachGoal', v === 'bot' ? 'ab_bot_klik' : 'ab_lichka_klik'); } catch (e) {} }
    if (v === 'bot') { a.setAttribute('href', BOT); setTimeout(function () { a.setAttribute('href', h); }, 500); }
  }, false);
})();
