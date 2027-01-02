/* ИИ-консультант bahramovai.com - окно чата на странице.
   Подключение: <script src="/chat/konsultant.js" data-topic="registraciya|razblokirovka" defer></script>
   Ответы даёт сервер-посредник (scripts/konsultant/main.ts), ключ нейросети на сайте не лежит.
   Цели Метрики: ai_chat_open, ai_chat_message, ai_chat_telegram, ai_chat_golos.
   Микрофон с 25.12.2026 виден всем (слово Артёма); убрать у себя - ?mic=0, вернуть - ?mic=1. */
(function () {
  'use strict';
  if (window.__bhrChat) return;
  window.__bhrChat = true;

  var API = 'https://konsultant.bahramovai.com/chat';
  var TG = 'https://t.me/bahramovai';
  var COUNTER = 110081984;
  var MAX = 500;
  var STORE = 'bhr_chat_v1';
  var MAX_GOLOS = 1000;  // рассказывают длиннее, чем пишут
  var ZAPIS_MAX = 60000; // запись вопроса, мс
  var TISHINA = 2200;    // столько молчания после слов - вопрос закончен, уходит сам
  var HVOST = 500;       // после «Отправить» дописываем ещё чуть-чуть: люди жмут на последнем слове

  var me = document.currentScript;
  var topic = (me && me.getAttribute('data-topic')) || 'razblokirovka';
  try {
    // Проба с локальным сервером: localStorage.bhr_chat_api = 'http://localhost:8000/chat'
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('bhr_chat_api')) {
      API = localStorage.getItem('bhr_chat_api');
    }
  } catch (e) {}

  var CHIPS = {
    registraciya: [
      'Не приходит код при регистрации',
      'Пишет: создание учётной записи заблокировано',
      'Новый аккаунт заблокировали сразу',
      'Что в плане Прогрев за 999 ₽?'
    ],
    razblokirovka: [
      'Аккаунт отключили - что делать?',
      'Сколько стоит разблокировка?',
      'Взломали, сменили почту и номер',
      'Есть ли гарантия?'
    ],
    // Главная - по всем продуктам
    glavnaya: [
      'Заблокировали инстаграм - что делать?',
      'Взломали аккаунт - можно вернуть?',
      'Что умеет ИИ-агент и сколько стоит?',
      'Как работает трафик + воронка?',
      'Что входит в пакет СИСТЕМА?'
    ]
  };
  var HELLO = 'Здравствуйте 👋🏻 Я ИИ-консультант Артёма Бахрамова. Подскажу про регистрацию, блокировки и взломы инстаграма и телеграма, ИИ-агентов и чат-ботов, продвижение в инстаграме\n\nПароли и коды из СМС сюда не пишите';

  function goal(name) {
    try { if (typeof window.ym === 'function') window.ym(COUNTER, 'reachGoal', name); } catch (e) {}
  }

  // Номер разговора: случайный, живёт в этой вкладке. Уходит с вопросами на сервер и стоит в сообщении Артёму,
  // чтобы он видел, о чём человек уже спросил. Набор знаков - как KOD в scripts/konsultant/zapis.ts
  var CHATPLACE = 'https://chatplace.io/ru/mini-course?r=dfb0c074-f2b2-483c-a9e1-9d6475674c4d&amp;d=14';

  function novyjKod() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    try {
      var a = crypto.getRandomValues(new Uint8Array(6));
      for (var i = 0; i < 6; i++) out += abc.charAt(a[i] % 32);
    } catch (e) {}
    return out;
  }

  // Микрофон виден всем; ?mic=0 убирает его в этом браузере, ?mic=1 возвращает
  var micOn = true;
  try {
    var mq = (location.search.match(/[?&]mic=([01])/) || [])[1];
    if (mq) localStorage.setItem('bhr_mic', mq);
    micOn = localStorage.getItem('bhr_mic') !== '0';
  } catch (e) {}
  micOn = micOn && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  var state = { msgs: [], busy: false, opened: false, kod: '' };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (saved && Array.isArray(saved.msgs)) state.msgs = saved.msgs.slice(-30);
    if (saved && /^[A-HJ-NP-Z2-9]{6}$/.test(saved.kod || '')) state.kod = saved.kod;
  } catch (e) {}
  if (!state.kod) state.kod = novyjKod();
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ msgs: state.msgs.slice(-30), kod: state.kod })); } catch (e) {}
  }

  var css = '' +
    '.bhrc-btn{position:fixed;right:16px;bottom:16px;z-index:190;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 14px;' +
    'border:0;border-radius:100px;background:#f4672a;color:#000;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.45);transition:transform .28s ease,opacity .2s ease,bottom .28s ease;-webkit-tap-highlight-color:transparent}' +
    '.bhrc-btn:hover{background:#ff7a40}.bhrc-btn svg{width:22px;height:22px;flex:none}' +
    '.bhrc-btn.bhrc-hide{opacity:0;transform:translateY(140%);pointer-events:none}' +
    '.bhrc-btn.bhrc-alt{background:#0d0d0d;color:#fff;box-shadow:inset 0 0 0 1.5px #f4672a,0 6px 24px rgba(0,0,0,.45)}.bhrc-btn.bhrc-alt svg{color:#f4672a}' +
    '.bhrc-btn.bhrc-alt{width:48px;padding:0;justify-content:center}.bhrc-btn.bhrc-alt span{display:none}' +
    '.bhrc-panel{position:fixed;right:20px;bottom:20px;z-index:1000;width:380px;height:min(600px,calc(100vh - 40px));display:none;flex-direction:column;' +
    'background:#0d0d0d;color:#eee;border:1px solid rgba(255,255,255,.12);border-radius:18px;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,.6);' +
    'font:400 15px/1.5 Inter,system-ui,sans-serif}' +
    '.bhrc-panel.bhrc-open{display:flex}' +
    '.bhrc-head{display:flex;align-items:center;gap:10px;padding:14px 14px 12px 16px;border-bottom:1px solid rgba(255,255,255,.08)}' +
    '.bhrc-title{flex:1;min-width:0}.bhrc-title b{display:block;font:800 21px/1.1 "Fira Sans Extra Condensed",Inter,sans-serif;color:#fff}' +
    '.bhrc-title span{display:block;font-size:12.5px;color:#8f8f8f;margin-top:2px}' +
    '.bhrc-x{width:44px;height:44px;border:0;border-radius:100px;background:rgba(255,255,255,.06);color:#ddd;font-size:22px;line-height:1;cursor:pointer}' +
    '.bhrc-x:hover{background:rgba(255,255,255,.12)}' +
    '.bhrc-log{flex:1;overflow-y:auto;padding:14px 14px 6px;overscroll-behavior:contain}' +
    '.bhrc-m{max-width:88%;margin:0 0 10px;padding:10px 13px;border-radius:14px;white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word}' +
    '.bhrc-bot{background:#1a1a1a;color:#e8e8e8;border-top-left-radius:4px}' +
    '.bhrc-me{margin-left:auto;background:#f4672a;color:#000;border-top-right-radius:4px}' +
    '.bhrc-bot a{color:#f4672a;text-decoration:underline;text-underline-offset:2px}' +
    '.bhrc-bot a.bhrc-cp{color:#4da3ff}' +
    '.bhrc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 10px}' +
    '.bhrc-chip{border:1.5px solid rgba(244,103,42,.7);background:transparent;color:#f4f4f4;border-radius:100px;min-height:44px;padding:7px 14px;font:500 13.5px/1.3 Inter,system-ui,sans-serif;cursor:pointer;text-align:left}' +
    '.bhrc-chip:hover{background:#f4672a;color:#000}' +
    '.bhrc-dots{display:inline-flex;gap:4px}.bhrc-dots i{width:6px;height:6px;border-radius:50%;background:#8f8f8f;animation:bhrc 1s infinite}' +
    '.bhrc-dots i:nth-child(2){animation-delay:.15s}.bhrc-dots i:nth-child(3){animation-delay:.3s}' +
    '@keyframes bhrc{0%,60%,100%{opacity:.3}30%{opacity:1}}' +
    '.bhrc-tg{display:none;margin:0 14px 8px;align-self:flex-start;align-items:center;min-height:44px;padding:7px 16px;border:1.5px solid #f4672a;border-radius:100px;' +
    'color:#f4672a;font:600 14px/1.2 Inter,system-ui,sans-serif;text-decoration:none}' +
    '.bhrc-tg.bhrc-on{display:inline-flex}.bhrc-tg:hover{background:#f4672a;color:#000}' +
    '.bhrc-form{display:flex;gap:8px;align-items:flex-end;padding:8px 12px 6px;border-top:1px solid rgba(255,255,255,.08)}' +
    '.bhrc-in{flex:1;min-height:44px;max-height:120px;resize:none;padding:11px 13px;border:1px solid rgba(255,255,255,.14);border-radius:14px;' +
    'background:#151515;color:#fff;font:400 16px/1.4 Inter,system-ui,sans-serif;outline:none}' +
    '.bhrc-in:focus{border-color:#f4672a}' +
    '.bhrc-send{flex:none;width:44px;height:44px;border:0;border-radius:100px;background:#f4672a;color:#000;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.bhrc-send:disabled{opacity:.45;cursor:default}.bhrc-send svg{width:20px;height:20px}' +
    '.bhrc-mic{flex:none;width:44px;height:44px;border:0;border-radius:100px;background:#f4672a;color:#000;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.bhrc-mic svg{width:22px;height:22px}.bhrc-mic:disabled{opacity:.45;cursor:default}' +
    // Как в мессенджерах: поле пустое - микрофон, есть текст - стрелка
    '.bhrc-form.bhrc-pusto .bhrc-send,.bhrc-form.bhrc-tekst .bhrc-mic{display:none}' +
    '.bhrc-chip.bhrc-gol{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:50px;background:#f4672a;border-color:#f4672a;color:#000;font-weight:600;font-size:16px}' +
    '.bhrc-chip.bhrc-gol:hover{background:#ff7a40}.bhrc-gol svg{width:22px;height:22px;flex:none}' +
    '.bhrc-zap{display:none;padding:14px 14px 10px;border-top:1px solid rgba(255,255,255,.08);text-align:center}' +
    '.bhrc-zap.bhrc-on{display:block}.bhrc-zap b{display:block;font:600 19px/1.25 Inter,system-ui,sans-serif;color:#fff}' +
    '.bhrc-zap p{margin:4px 0 12px;font-size:14.5px;line-height:1.35;color:#b5b5b5}' +
    '.bhrc-volna{display:flex;align-items:center;justify-content:center;gap:5px;height:40px;margin-bottom:8px}' +
    '.bhrc-volna i{width:6px;height:36px;border-radius:3px;background:#f4672a;transform:scaleY(.14);transition:transform .1s linear}' +
    '.bhrc-zap.bhrc-zhdi .bhrc-volna i{background:#555}' +
    '.bhrc-knopki{display:flex;gap:8px}.bhrc-knopki button{min-height:50px;border-radius:100px;font:600 16px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.bhrc-otm{flex:1;border:1.5px solid rgba(255,255,255,.28);background:transparent;color:#eee}.bhrc-otp{flex:2;border:0;background:#f4672a;color:#000}' +
    '.bhrc-otp:disabled{opacity:.45;cursor:default}' +
    '.bhrc-note{padding:0 14px 10px;font-size:11.5px;line-height:1.4;color:#8a8a8a}' +
    '@media (max-width:600px){.bhrc-panel{right:0;bottom:0;left:0;top:0;width:auto;height:100%;height:100dvh;border-radius:0;border:0}' +
    '.bhrc-btn{right:12px;bottom:12px}}' +
    '@media (min-width:601px) and (max-width:768px){.bhrc-panel{bottom:calc(20px + var(--ck-h,0px));height:min(600px,calc(100vh - 40px - var(--ck-h,0px)))}}';

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  var ICON_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Ссылками становятся только свои адреса: сайт и Telegram Артёма
  // и слово ChatPlace: партнёрская ссылка Артёма (28.12), первая в ответе с пометкой
  function linkify(text) {
    var cp = 0;
    return esc(text).replace(/(chat\s?place(?!\w|\/|[.-]\w)|чат\s?-?плейс)|(https?:\/\/(?:www\.)?bahramovai\.com\/[^\s<]*|(?:https?:\/\/)?t\.me\/(?:bahramovai|bahramovartem_bot|artsiombahram)[^\s<]*)/gi, function (m, slovo) {
      if (slovo) return '<a class="bhrc-cp" href="' + CHATPLACE + '" target="_blank" rel="sponsored noopener">' + m + '</a>' + (cp++ ? '' : ' (партнёрская ссылка)');
      var tail = (m.match(/[.,;:!?)]+$/) || [''])[0];
      var url = m.slice(0, m.length - tail.length);
      var href = url.indexOf('http') === 0 ? url.replace(/^http:/, 'https:') : 'https://' + url;
      var ext = href.indexOf('t.me/') !== -1;
      return '<a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + url + '</a>' + tail;
    });
  }

  var btn, panel, log, input, send, tgLink, mic, form, zap;

  function tgHref() {
    var first = '';
    for (var i = 0; i < state.msgs.length; i++) if (state.msgs[i].role === 'user') { first = state.msgs[i].content; break; }
    var text = 'Здравствуйте, Артём! Пишу с сайта bahramovai.com' + (first && state.kod ? ', разговор ' + state.kod : '') + (first ? '. Вопрос: ' + first.slice(0, 300) : '');
    return TG + '?text=' + encodeURIComponent(text);
  }

  function addMsg(role, text) {
    var m = el('div', 'bhrc-m ' + (role === 'user' ? 'bhrc-me' : 'bhrc-bot'));
    if (role === 'user') m.textContent = text; else m.innerHTML = linkify(text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }

  function render() {
    log.innerHTML = '';
    addMsg('assistant', HELLO);
    if (!state.msgs.length) {
      var chips = el('div', 'bhrc-chips');
      if (micOn) {
        var g = el('button', 'bhrc-chip bhrc-gol', ICON_MIC + '<span>Спросить голосом</span>');
        g.type = 'button';
        g.addEventListener('click', nazhalMic);
        chips.appendChild(g);
      }
      (CHIPS[topic] || CHIPS.razblokirovka).forEach(function (q) {
        var c = el('button', 'bhrc-chip');
        c.type = 'button';
        c.textContent = q;
        c.addEventListener('click', function () { ask(q); });
        chips.appendChild(c);
      });
      log.appendChild(chips);
    }
    state.msgs.forEach(function (m) { addMsg(m.role, m.content); });
    updateTg();
  }

  function updateTg() {
    var answered = state.msgs.some(function (m) { return m.role === 'assistant'; });
    tgLink.href = tgHref();
    tgLink.classList.toggle('bhrc-on', answered);
  }

  // golosom - вопрос задан микрофоном, ответ ещё и звучит
  function ask(text, golosom) {
    text = String(text || '').trim();
    if (!text || state.busy) return;
    // Написал или нажал подсказку, пока шла запись: отвечаем на текст, запись бросаем
    if (!golosom) stopZapis(false);
    var predel = golosom ? MAX_GOLOS : MAX;
    if (text.length > predel) text = text.slice(0, predel);
    var chips = log.querySelector('.bhrc-chips');
    if (chips) chips.remove();
    state.msgs.push({ role: 'user', content: text });
    addMsg('user', text);
    input.value = '';
    autosize();
    goal('ai_chat_message');
    state.busy = true;
    send.disabled = true;
    if (mic) mic.disabled = true;
    if (!golosom) molchi();
    var wait = addMsg('assistant', '');
    wait.innerHTML = '<span class="bhrc-dots" aria-label="Печатает"><i></i><i></i><i></i></span>';

    var history = state.msgs.filter(function (m) { return !m.local; }).map(function (m) {
      return { role: m.role, content: m.content };
    });
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 35000);
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, page: location.pathname, kod: state.kod, golos: !!golosom }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; });
    }).then(function (d) {
      var reply = d && typeof d.reply === 'string' ? d.reply : '';
      if (!reply) throw new Error('empty');
      finish(reply, !!(d && d.limited));
    }).catch(function () {
      finish('Не получилось ответить. Попробуйте ещё раз или напишите Артёму в Telegram - кнопка ниже', true);
    }).then(function () { clearTimeout(timer); });

    function finish(reply, local) {
      wait.remove();
      // Служебные ответы (лимит, сбой) в историю для модели не идут
      state.msgs.push(local ? { role: 'assistant', content: reply, local: true } : { role: 'assistant', content: reply });
      addMsg('assistant', reply);
      state.busy = false;
      send.disabled = false;
      if (mic) mic.disabled = false;
      if (golosom && panel.classList.contains('bhrc-open')) skazhi(reply);
      updateTg();
      if (local) tgLink.classList.add('bhrc-on');
      save();
    }
  }

  // ---------- голос ----------
  var synth = window.speechSynthesis, rech = 0, zapis = null;

  function molchi() { rech++; try { if (synth) synth.cancel(); } catch (e) {} }

  // iPhone даёт говорить только после звука, начатого в самом нажатии: пустая фраза открывает доступ
  function razbudi() {
    try {
      if (!synth) return;
      synth.cancel();
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    } catch (e) {}
  }

  function dlyaSluha(t) {
    return t.replace(/https?:\/\/\S+|(^|\s)t\.me\/\S+/g, ' ')
      .replace(/@bahramov(?:artsiom|ai)(?![\w.])/g, 'Артёму')
      .replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, '$1')
      .replace(/₽\s*\/\s*мес\S*/g, 'рублей в месяц').replace(/₽/g, 'рублей').replace(/\$\s?(\d+)/g, '$1 долларов').replace(/%/g, ' процентов')
      .replace(/[\ud800-\udfff\u2190-\u2bff\ufe0f\u200d]/g, '').replace(/^\s*-\s+/gm, '')
      .replace(/[ \t]+/g, ' ').trim();
  }

  // По предложениям: длинный кусок Chrome обрывает на 15-й секунде
  function skazhi(text) {
    if (!synth || !window.SpeechSynthesisUtterance) return;
    molchi();
    var moya = rech;
    var chasti = dlyaSluha(text).split(/\n+|([^.!?]+[.!?]+)(?=\s|$)/).filter(function (x) { return x && /[a-zа-яё0-9]/i.test(x); });
    var golos = null;
    try {
      var ru = synth.getVoices().filter(function (v) { return /^ru/i.test(v.lang); });
      golos = ru.filter(function (v) { return /premium|enhanced|google|natural|улучш/i.test(v.name); })[0] || ru[0] || null;
    } catch (e) {}
    (function dalee(i) {
      if (moya !== rech || i >= chasti.length) return;
      var u = new SpeechSynthesisUtterance(chasti[i].trim());
      u.lang = 'ru-RU';
      if (golos) u.voice = golos;
      u.onend = function () { dalee(i + 1); };
      // Ссылку держим: без неё Chrome теряет onend
      skazhi.u = u;
      try { synth.speak(u); } catch (e) {}
    })(0);
  }

  function sluzhebnoe(text) { addMsg('assistant', text); }

  // Панель записи вместо поля ввода: крупно, что происходит сейчас и что будет дальше
  function zapVid(z, vid) {
    if (z.vid === vid) return;
    z.vid = vid;
    var t = {
      vkl: ['Включаю микрофон…', 'Секунду'],
      razreshite: ['Разрешите микрофон', 'Нажмите «Разрешить» в окошке браузера'],
      govorite: ['Говорите, я слушаю', 'Договорите и помолчите - отправлю сам'],
      ruchnoj: ['Говорите, я слушаю', 'Договорите и нажмите «Отправить»'],
      tiho: ['Вас не слышно', 'Говорите погромче, поближе к микрофону'],
      pauza: ['Отправляю…', 'Не договорили? Просто говорите дальше']
    }[vid];
    zap.tit.textContent = t[0];
    zap.pod.textContent = t[1];
    var zhdi = vid === 'vkl' || vid === 'razreshite';
    zap.classList.toggle('bhrc-zhdi', zhdi);
    zap.otp.disabled = zhdi;
  }
  function volna(gr) {
    // Корень - чтобы и тихая речь заметно двигала полоски
    var v = Math.min(1, Math.sqrt(gr) * 2.4), forma = [0.45, 0.75, 1, 0.75, 0.45];
    for (var i = 0; i < 5; i++) zap.pol[i].style.transform = 'scaleY(' + Math.max(0.14, v * forma[i] * (0.8 + Math.random() * 0.2)).toFixed(2) + ')';
  }
  function zapPokaz(on) {
    zap.classList.toggle('bhrc-on', on);
    form.style.display = on ? 'none' : '';
    if (on) { volna(0); log.scrollTop = log.scrollHeight; }
  }

  // Человек договорил: сразу видно, что его сообщение принято, текст встанет на место точек
  var puzyr = null;
  function razbirayu(on) {
    state.busy = on;
    send.disabled = mic.disabled = on;
    if (puzyr) { puzyr.remove(); puzyr = null; }
    if (on) {
      puzyr = addMsg('user', '');
      puzyr.innerHTML = 'Разбираю, что вы сказали <span class="bhrc-dots"><i style="background:#000"></i><i style="background:#000"></i><i style="background:#000"></i></span>';
    }
  }

  // Закончить запись: otpravit = false - выбросить (отмена, закрыли окно)
  function stopZapis(otpravit) {
    var z = zapis;
    if (!z) return;
    if (z.konec) { if (!otpravit) z.otpravit = false; return; }
    z.konec = true;
    z.otpravit = otpravit;
    clearTimeout(z.predel);
    clearTimeout(z.sprosi);
    clearInterval(z.sluh);
    zapPokaz(false);
    if (!z.rec || z.rec.state === 'inactive') { otpusti(z); return; }
    if (!otpravit) { z.rec.stop(); return; }
    razbirayu(true);
    setTimeout(function () { if (z.rec.state !== 'inactive') z.rec.stop(); }, HVOST);
  }
  function otpusti(z) {
    if (z.potok) z.potok.getTracks().forEach(function (t) { t.stop(); });
    if (z.ctx) { try { z.ctx.close(); } catch (e) {} z.ctx = null; }
    if (zapis === z) { zapis = null; zapPokaz(false); }
  }

  function nazhalMic() {
    if (zapis || state.busy) return;
    molchi();
    razbudi();
    // Соединение с сервером открываем, пока человек говорит: потом не ждать лишние полсекунды
    try { fetch(API.replace(/\/chat$/, '/'), { credentials: 'omit' }).catch(function () {}); } catch (e) {}
    var z = zapis = { konec: false, otpravit: true, kuski: [], slyshal: false, ctx: null };
    // Звуковой разбор создаём в самом нажатии: иначе iPhone держит его на паузе
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { z.ctx = new AC(); if (z.ctx.resume) z.ctx.resume(); } } catch (e) {}
    zapVid(z, 'vkl');
    zapPokaz(true);
    z.sprosi = setTimeout(function () { zapVid(z, 'razreshite'); }, 900);
    // Шумоподавление браузера съедает тихие слова и начало фразы, а Whisper шум терпит сам. Громкость пусть выравнивает
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } }).then(function (potok) {
      z.potok = potok;
      clearTimeout(z.sprosi);
      if (z.konec) { otpusti(z); return; }
      zapVid(z, 'vkl');
      var tip = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].filter(function (t) {
        return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t);
      })[0];
      var opt = { audioBitsPerSecond: 32000 };
      if (tip) opt.mimeType = tip;
      z.rec = new MediaRecorder(potok, opt);
      z.rec.ondataavailable = function (e) { if (e.data && e.data.size) z.kuski.push(e.data); };
      z.rec.onstop = function () {
        var tipZ = z.rec.mimeType || tip || 'audio/webm';
        // Микрофон пропал сам (выдернули наушники, звонок) - таймеры ещё живы
        z.konec = true;
        clearTimeout(z.predel);
        clearInterval(z.sluh);
        otpusti(z);
        if (z.otpravit) raspoznaj(new Blob(z.kuski, { type: tipZ }));
        else if (puzyr) razbirayu(false);
      };
      z.rec.start();
      z.predel = setTimeout(function () { stopZapis(true); }, ZAPIS_MAX);
      slushaj(z);
    }).catch(function (e) {
      var otmenil = z.konec;
      z.konec = true;
      clearTimeout(z.sprosi);
      clearTimeout(z.predel);
      clearInterval(z.sluh);
      otpusti(z);
      if (otmenil) return;
      var n = e && e.name;
      sluzhebnoe(n === 'NotAllowedError' || n === 'SecurityError'
        ? 'Микрофон не разрешён. Разрешите его для этого сайта в настройках браузера или напишите вопрос текстом'
        : n === 'NotFoundError' ? 'Микрофон не найден. Напишите вопрос текстом' : 'Микрофон не включился. Напишите вопрос текстом');
    });
  }

  // Следит за громкостью: «Говорите» - только когда звук пошёл, замолчал - отправляет сам
  function slushaj(z) {
    var an = null, buf, nachalo = Date.now(), gotov = 0, tiho = 0, gromko = 0, okno = [];
    if (z.ctx && z.ctx.createAnalyser) try {
      an = z.ctx.createAnalyser();
      an.fftSize = 4096; // ~85 мс: почти без дыр между замерами
      z.ctx.createMediaStreamSource(z.potok).connect(an);
      buf = an.getFloatTimeDomainData ? new Float32Array(an.fftSize) : new Uint8Array(an.fftSize);
    } catch (e) { an = null; }
    z.sluh = setInterval(function () {
      var now = Date.now();
      if (!an || z.ctx.state !== 'running') {
        // Громкость браузер не отдаёт: запись идёт, но закончить её может только человек
        if (z.ctx && z.ctx.resume && z.ctx.state !== 'closed') z.ctx.resume();
        if (now - nachalo > 700) zapVid(z, 'ruchnoj');
        tiho = 0;
        return;
      }
      var s = 0, i, d;
      if (buf instanceof Float32Array) { an.getFloatTimeDomainData(buf); for (i = 0; i < buf.length; i++) s += buf[i] * buf[i]; }
      else { an.getByteTimeDomainData(buf); for (i = 0; i < buf.length; i++) { d = (buf[i] - 128) / 128; s += d * d; } }
      var gr = Math.sqrt(s / buf.length);
      if (!gotov) {
        // Пока микрофон просыпается, он отдаёт нули
        if (gr === 0 && now - nachalo < 1500) return;
        gotov = tiho = now;
        zapVid(z, 'govorite');
        try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
      }
      volna(gr);
      // Шум комнаты - самое тихое за последние 3 секунды: между словами всегда есть просветы
      if (gr > 0) { okno.push(gr); if (okno.length > 30) okno.shift(); }
      var shum = okno.length ? Math.min.apply(null, okno) : 0;
      if (gr > Math.max(0.006, Math.min(shum * 2.5, 0.04))) {
        tiho = now;
        // Один щелчок - ещё не речь
        if (++gromko > 1) z.slyshal = true;
        if (z.slyshal) zapVid(z, 'govorite');
        return;
      }
      gromko = 0;
      var molchit = now - tiho;
      if (z.slyshal) {
        if (molchit > TISHINA) stopZapis(true);
        else if (molchit > 1200) zapVid(z, 'pauza');
      } else if (molchit > 10000) stopZapis(true);
      else if (molchit > 4000) zapVid(z, 'tiho');
    }, 100);
  }

  function raspoznaj(blob) {
    if (!puzyr) razbirayu(true);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(API.replace(/\/chat$/, '/voice'), {
      method: 'POST', headers: { 'Content-Type': blob.type || 'audio/webm' }, body: blob, signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (d) { return d || {}; }, function () { return {}; }).then(function (d) {
      clearTimeout(timer);
      razbirayu(false);
      if (!panel.classList.contains('bhrc-open')) return;
      if (d.text) { goal('ai_chat_golos'); ask(d.text, true); }
      else sluzhebnoe(d.reply || 'Голос сейчас не распознаётся, напишите вопрос текстом');
    });
  }

  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    if (mic) {
      form.classList.toggle('bhrc-pusto', !input.value.trim());
      form.classList.toggle('bhrc-tekst', !!input.value.trim());
    }
  }

  var lockScroll = '';
  function open() {
    panel.classList.add('bhrc-open');
    btn.classList.add('bhrc-hide');
    if (window.matchMedia('(max-width:600px)').matches) {
      lockScroll = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    if (!state.opened) { state.opened = true; goal('ai_chat_open'); }
    log.scrollTop = log.scrollHeight;
    // На телефоне клавиатура сама не выскакивает: человек сначала видит подсказки
    if (!window.matchMedia('(max-width:600px)').matches) input.focus();
  }
  function close() {
    stopZapis(false);
    molchi();
    panel.classList.remove('bhrc-open');
    document.documentElement.style.overflow = lockScroll;
    placeBtn();
    btn.focus();
  }

  // Кнопка не закрывает блок покупки Прогрева и кнопки заявки страницы, встаёт над липкой кнопкой заявки на телефоне
  var trip = null;
  // Футер - блоком целиком: в конце страницы прокрутить дальше нельзя, а по отдельным ссылкам кнопка мигала бы
  // 20.10: и кнопки-таблетки со стилем в самом теге (в статьях), вопросы FAQ и карточки «Читайте также» -
  // кнопка лежала на «Подключить трафик», вплотную к «Прислать скриншот» и закрывала «+» у вопросов.
  // .svc-pick - кнопки выбора проблемы, [data-offer-box] - «Все услуги и цены →» под кнопкой предложения;
  // на главной - «Забрать бонусы», «кейсы» и «портфолио», видеоотзывы, карточки услуг и публикаций
  var AVOID = '.svc-btns a, .svc-pick a, .conv-pick a, [data-offer-box] a, .btn-primary, .btn-ghost, .btn-outline, .svx-extra a, .case-link, ' +
    'a[style*="border-radius:100px"], a[style*="border-radius: 100px"], summary, .related-card, .sf-nav, footer, ' +
    '.cta-bonus a, .proof-links a, .vrev-play, .svx-card, .trust-item, .svc-note a, .kl-card, .sit a, .btn-dark, .btn-line, .tar-note, .tar-more, .svx-fair, .more-rev';
  // Ложится ли кнопка на кнопку заявки (на телефоне - «Написать - разбор бесплатно» на первом экране /uslugi/) или на футер.
  // Место считаем по углу экрана, а не по getBoundingClientRect: спрятанная кнопка уехала вниз
  // Низ - куда кнопка встанет, а не где она сейчас: bottom плавно едет 0,28 с, и посреди хода кнопка заявки
  // под ней не находилась (20.10: «Обсудить мой случай» на /uslugi/razblokirovka-instagram). 12 и 16 - как в css выше
  function overCta(lift) {
    var cs = getComputedStyle(btn), pad = 8;
    var base = window.matchMedia('(max-width:600px)').matches ? 12 : 16;
    var right = document.documentElement.clientWidth - parseFloat(cs.right) + pad;
    var bottom = document.documentElement.clientHeight - (lift || base) + pad;
    var left = right - btn.offsetWidth - 2 * pad, top = bottom - btn.offsetHeight - 2 * pad;
    var els = document.querySelectorAll(AVOID);
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.width && r.right > left && r.left < right && r.bottom > top && r.top < bottom) return true;
    }
    return false;
  }
  function placeBtn() {
    if (panel.classList.contains('bhrc-open')) return;
    // Пока на экране хоть край блока покупки - кнопки нет
    var r = trip && trip.getBoundingClientRect();
    var overTrip = !!r && r.bottom > 0 && r.top < window.innerHeight;
    var cta = document.querySelector('.mobile-cta.visible, .conv-sticky.on');
    var hasCta = !!(cta && cta.offsetHeight);
    // Плашка cookie на телефоне (scripts/cookie-bar.py): липкое поднимается над ней на --ck-h
    var ck = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ck-h')) || 0;
    var lift = hasCta ? cta.offsetHeight + 10 + ck : (ck ? ck + 8 : 0);
    btn.style.bottom = lift ? lift + 'px' : '';
    // Над липкой оранжевой кнопкой заявки - кружок в рамке: не спорит с ней и не закрывает текст (27.12)
    btn.classList.toggle('bhrc-alt', hasCta);
    btn.classList.toggle('bhrc-hide', overTrip || !shown || overCta(lift));
  }

  var shown = false;
  function build() {
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);

    btn = el('button', 'bhrc-btn bhrc-hide', ICON_CHAT + '<span>Спросить ИИ</span>');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Открыть чат с ИИ-консультантом');
    btn.addEventListener('click', open);

    panel = el('div', 'bhrc-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'ИИ-консультант');
    var head = el('div', 'bhrc-head', '<div class="bhrc-title"><b>ИИ-консультант</b><span>Артём Бахрамов · отвечает нейросеть</span></div>');
    var x = el('button', 'bhrc-x', '&times;');
    x.type = 'button';
    x.setAttribute('aria-label', 'Закрыть чат');
    x.addEventListener('click', close);
    head.appendChild(x);

    log = el('div', 'bhrc-log ym-hide-content');
    log.setAttribute('aria-live', 'polite');
    log.addEventListener('click', function (e) {
      // ссылку ChatPlace в чате считаем здесь, счётчик главной её пропускает (:not(.bhrc-cp))
      if (e.target.closest && e.target.closest('a.bhrc-cp')) { goal('ref_chatplace_click'); return; }
      var a = e.target.closest && e.target.closest('a[href*="t.me/bahramovai"]');
      if (a) { a.href = tgHref(); goal('ai_chat_telegram'); }
    });

    tgLink = el('a', 'bhrc-tg', 'Написать Артёму в Telegram →');
    tgLink.target = '_blank';
    tgLink.rel = 'noopener noreferrer';
    tgLink.href = TG;
    tgLink.addEventListener('click', function () { goal('ai_chat_telegram'); });

    form = el('form', 'bhrc-form');
    input = el('textarea', 'bhrc-in ym-disable-keys ym-hide-content');
    input.rows = 1;
    input.maxLength = MAX;
    input.placeholder = 'Ваш вопрос';
    input.setAttribute('aria-label', 'Ваш вопрос');
    send = el('button', 'bhrc-send', ICON_SEND);
    send.type = 'submit';
    send.setAttribute('aria-label', 'Отправить');
    form.appendChild(input);
    if (micOn) {
      mic = el('button', 'bhrc-mic', ICON_MIC);
      mic.type = 'button';
      mic.setAttribute('aria-label', 'Спросить голосом');
      mic.addEventListener('click', nazhalMic);
      form.appendChild(mic);
      form.classList.add('bhrc-pusto');
      zap = el('div', 'bhrc-zap', '<div class="bhrc-volna" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div role="status"><b></b><p></p></div><div class="bhrc-knopki"><button type="button" class="bhrc-otm">Отмена</button>' +
        '<button type="button" class="bhrc-otp">Отправить</button></div>');
      zap.tit = zap.querySelector('b');
      zap.pod = zap.querySelector('p');
      zap.pol = zap.querySelectorAll('i');
      zap.otp = zap.querySelector('.bhrc-otp');
      zap.otp.addEventListener('click', function () { stopZapis(true); });
      zap.querySelector('.bhrc-otm').addEventListener('click', function () { stopZapis(false); });
      // Список голосов Chrome грузит не сразу: спрашиваем заранее
      try { if (synth) synth.getVoices(); } catch (e) {}
      window.addEventListener('pagehide', function () { stopZapis(false); molchi(); });
    }
    form.appendChild(send);
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    input.addEventListener('input', autosize);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
    });

    var note = el('div', 'bhrc-note', 'Отвечает нейросеть, она может ошибаться. Ваш случай разберёт Артём - бесплатно, в Telegram. Вопросы сохраняем без контактов. Напишете Артёму по кнопке - он увидит этот разговор. Пароли сюда не пишите' +
      (micOn ? '. Голос переводит в текст сервис Groq, запись мы не храним' : ''));

    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(tgLink);
    panel.appendChild(form);
    if (zap) panel.appendChild(zap);
    panel.appendChild(note);
    document.body.appendChild(btn);
    document.body.appendChild(panel);
    trip = document.querySelector('[data-tripwire]');
    render();

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('bhrc-open')) close();
    });

    // Кнопка появляется после первой прокрутки или через 3 секунды - первый экран чистый
    function reveal() { if (shown) return; shown = true; placeBtn(); }
    window.addEventListener('scroll', function () { reveal(); placeBtn(); }, { passive: true });
    window.addEventListener('resize', placeBtn);
    setTimeout(reveal, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
