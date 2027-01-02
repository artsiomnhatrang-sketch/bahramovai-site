// Навигация длинных страниц. Без JS логотип и ссылки в <details> остаются обычными якорями.
(() => {
  'use strict';
  const root = document.documentElement;
  const menu = document.querySelector('details.section-menu');
  if (menu) {
    const closeOutside = e => { if (!menu.contains(e.target)) menu.open = false; };
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('click', closeOutside);
    menu.addEventListener('click', e => {
      if (e.target.closest('a')) menu.open = false;
    });
    document.addEventListener('keydown', e => {
      if (menu.open && e.key === 'Escape') {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }

  const en = root.lang.startsWith('en');
  const button = document.createElement('button');
  button.id = 'nv-top';
  button.type = 'button';
  button.hidden = true;
  button.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg><span></span>';
  const css = document.createElement('style');
  css.textContent = `
    #nv-top {
      position:fixed; z-index:190; left:calc(16px + env(safe-area-inset-left,0px));
      bottom:calc(var(--nv-gap,16px) + env(safe-area-inset-bottom,0px));
      display:inline-flex; align-items:center; justify-content:center; gap:6px;
      min-width:48px; height:48px; padding:0 16px 0 12px; margin:0; box-sizing:border-box;
      background:#101010; color:#ff854b; border:1.5px solid #f4672a; border-radius:100px;
      font:600 14px/1 Inter,system-ui,sans-serif; cursor:pointer; touch-action:manipulation;
    }
    #nv-top[hidden], #nv-top.nv-obscures { display:none; }
    body:has(.vz-sheet.on,.bhrc-panel.bhrc-open,dialog[open],.section-menu[open]) #nv-top { display:none; }
    #nv-top.back svg { transform:rotate(180deg); }
    #nv-top:focus-visible { outline:2px solid white; outline-offset:2px; }
    @media (hover:hover) { #nv-top:hover { background:#f4672a; color:black; } }
    @media (max-width:768px) {
      #nv-top { left:calc(12px + env(safe-area-inset-left,0px)); width:48px; padding:0; }
      #nv-top span { display:none; }
      body.nv-long > footer { padding-bottom:calc(74px + env(safe-area-inset-bottom,0px)); }
      .nv-dock > #nv-top { position:absolute; top:11px; bottom:auto; left:12px; }
      body .nv-dock > a {
        width:calc(100% - 56px); margin-left:56px; min-height:50px; padding:9px 8px;
        text-align:center; white-space:normal; line-height:1.25; box-sizing:border-box;
      }
    }
    html.ck-open :is(.mobile-cta,.conv-sticky) { transition:none !important; }
    @media (prefers-reduced-motion:reduce) {
      html { scroll-behavior:auto !important; }
      .mobile-cta, .conv-sticky { transition:none !important; }
    }
    @media print { #nv-top { display:none; } }
  `;
  document.head.append(css);
  document.body.append(button);

  const cta = document.querySelector('.mobile-cta,.conv-sticky');
  const mobile = matchMedia('(max-width:768px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function reserve() {
    document.body.classList.toggle('nv-long', root.scrollHeight > innerHeight * 2);
  }
  reserve();
  addEventListener('load', reserve);
  addEventListener('resize', reserve);
  let saved = null;
  function mode(y) {
    saved = y;
    const back = y !== null;
    const text = back ? (en ? 'Back down' : 'Обратно') : (en ? 'Back to top' : 'Наверх');
    button.classList.toggle('back', back);
    button.querySelector('span').textContent = text;
    button.title = text;
    button.setAttribute('aria-label', back ? (en ? 'Back down to previous position' : 'Обратно к месту чтения') : text);
  }
  mode(null);

  function render() {
    const far = scrollY >= innerHeight - 1;
    if (saved !== null && scrollY > 100) mode(null);
    const show = far || saved !== null;
    if (button.hidden === show) button.hidden = !show;
    // На телефоне стрелка занимает своё место в строке заявки и не лежит поверх текста.
    const dock = show && mobile.matches && cta && cta.matches('.visible,.on');
    const parent = dock ? cta : document.body;
    if (parent !== button.parentElement) {
      const focused = document.activeElement === button;
      cta.classList.toggle('nv-dock', !!dock);
      parent.append(button);
      if (focused && show) button.focus({preventScroll:true});
    }
    if (!show || dock) {
      button.classList.remove('nv-obscures');
      return;
    }
    const cookie = document.querySelector('.ck');
    const gap = cookie ? innerHeight - cookie.getBoundingClientRect().top + 10 : (mobile.matches ? 12 : 16);
    button.style.setProperty('--nv-gap', gap + 'px');
    const active = document.activeElement || document.body;
    const r = active.getBoundingClientRect();
    button.classList.toggle('nv-obscures', active !== button && active !== document.body &&
      r.left < (mobile.matches ? 64 : 158) && r.bottom > innerHeight - gap - 52 && r.top < innerHeight - gap);
  }
  let pending = false;
  function queue() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; render(); });
  }
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', queue);
  addEventListener('focusin', queue);
  addEventListener('focusout', queue);
  addEventListener('pageshow', queue);

  // Большие расстояния проходим без долгого пролистывания. История браузера не пополняется.
  function toStart() {
    const instant = reduced.matches || scrollY > innerHeight * 3;
    window.scrollTo({top:0, behavior:instant ? 'instant' : 'smooth'});
  }
  function up(remember) {
    const y = scrollY;
    const first = document.querySelector('a.nav-logo, header a, nav a, h1');
    if (first) {
      if (!first.matches('a,[tabindex]')) first.tabIndex = -1;
      first.focus({preventScroll:true});
    }
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    if (remember) window.scrollTo({top:0, behavior:'instant'});
    else toStart();
    mode(remember ? y : null);
    queue();
  }
  // Двойной щелчок не должен тут же отменять переход. Клавиатуру не задерживаем.
  let lastPointer = -Infinity;
  button.addEventListener('click', e => {
    if (e.detail > 0) {
      const now = performance.now();
      if (now - lastPointer < 280) return;
      lastPointer = now;
    }
    if (saved === null) up(true);
    else {
      const y = saved;
      mode(null);
      window.scrollTo({top:y, behavior:'instant'});
      render();
    }
  });
  const logo = document.querySelector('a.nav-logo[href="#top"]');
  if (logo) logo.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    up(false);
  });
  render();
})();
