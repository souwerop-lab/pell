// Pell Studio: меню, лента фото, фильтр проектов, переключатели кейса, форма заявки.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var STATIC = /[?&]static\b/.test(location.search);
  if (STATIC) document.documentElement.classList.add('static');
  var reduce = STATIC || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- меню (как в карточке: оверлей, панель, очередь ссылок, блокировка прокрутки) ---------- */
  var drawer = $('#drawer'), burger = $('[data-menu-open]');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { drawer.removeAttribute('inert'); setTimeout(function () { var c = $('.close', drawer); if (c) c.focus(); }, 60); }
    else { drawer.setAttribute('inert', ''); }
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () { setMenu(true); });
    $$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { setMenu(false); burger.focus(); }); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); burger.focus(); return; }
      if (e.key === 'Tab') {
        var f = $$('a[href], button', drawer).filter(function (x) { return x.tabIndex !== -1; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var lastW = innerWidth;
    addEventListener('resize', function () { if (innerWidth !== lastW) { lastW = innerWidth; if (document.body.classList.contains('menu-open')) setMenu(false); } });
  }

  /* ---------- шапка: подложка после прокрутки ---------- */
  var topbar = $('.top');
  if (topbar) { var onS = function () { topbar.classList.toggle('scrolled', scrollY > 24); }; onS(); addEventListener('scroll', onS, { passive: true }); }

  /* ---------- лента фото: rAF, 0.8 px/кадр, перетаскивание с инерцией (затухание 0.95), бесшовный повтор ---------- */
  var track = $('[data-marquee]');
  if (track) {
    var SPEED = reduce ? 0 : 0.8, offset = 0, vel = 0, dragging = false, startX = 0, startOff = 0, lastX = 0, lastT = 0, half = 0, visible = true, last = 0;
    var measure = function () { half = track.scrollWidth / 2; };
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    $$('img', track).forEach(function (i) { i.addEventListener('load', measure); });
    track.addEventListener('pointerdown', function (e) {
      dragging = true; vel = 0; startX = lastX = e.clientX; startOff = offset; lastT = performance.now();
      track.classList.add('drag');
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now(), dt = Math.max(now - lastT, 1);
      vel = ((e.clientX - lastX) / dt) * 16;
      lastX = e.clientX; lastT = now;
      offset = startOff + (e.clientX - startX);
    });
    var up = function () { dragging = false; track.classList.remove('drag'); };
    track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(track.parentNode);
    var tick = function (t) {
      var k = last ? Math.min((t - last) / 16.667, 3) : 1; last = t;
      if (visible && half) {
        if (!dragging) {
          if (Math.abs(vel) > 0.1) { offset += vel * k; vel *= Math.pow(0.95, k); }
          else { vel = 0; offset -= SPEED * k; }
        }
        if (offset <= -half) offset += half;
        if (offset > 0) offset -= half;
        track.style.transform = 'translate3d(' + offset.toFixed(2) + 'px,0,0)';
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- фильтр проектов ---------- */
  var fbox = $('[data-filter]');
  if (fbox) {
    var rows = $$('.prow');
    var apply = function (f) {
      $$('button', fbox).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === f ? 'true' : 'false'); });
      rows.forEach(function (r) { r.hidden = !(f === 'all' || r.dataset.kind === f); });
      try { history.replaceState(null, '', f === 'all' ? location.pathname : '#' + f); } catch (_) {}
    };
    $$('button', fbox).forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.f); }); });
    var fromHash = function () { var h = location.hash.slice(1); apply(['apartment', 'house', 'commercial'].indexOf(h) > -1 ? h : 'all'); };
    if (location.hash) fromHash();
    addEventListener('hashchange', fromHash);
  }

  /* ---------- кейс: свет и отделка, схема до/после ---------- */
  var viewer = $('[data-viewer]');
  if (viewer) {
    var figs = $$('.stage-img', viewer), btns = $$('[data-view-btn]', viewer), now = $('[data-viewer-now]', viewer);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = +b.dataset.viewBtn;
        figs.forEach(function (f, i) { f.classList.toggle('on', i === k); });
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (now) now.textContent = b.textContent;
      });
    });
  }
  var pbox = $('[data-plan-box]');
  if (pbox) {
    var plans = $$('[data-plan]', pbox);
    $$('[data-plan-btn]', pbox).forEach(function (b) {
      b.addEventListener('click', function () {
        plans.forEach(function (p) { p.classList.toggle('on', p.dataset.plan === b.dataset.planBtn); });
        $$('[data-plan-btn]', pbox).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
  }

  /* ---------- шторка «до / после» ---------- */
  $$('[data-cmp]').forEach(function (c) {
    var r = $('input', c);
    var set = function () { c.style.setProperty('--pos', r.value + '%'); };
    var prev = null;
    r.addEventListener('pointerdown', function () { prev = r.value; });
    r.addEventListener('pointercancel', function () { if (prev !== null) { r.value = prev; set(); } });
    r.addEventListener('input', function () { r.setAttribute('aria-valuetext', r.value + '%, before on the left, after on the right'); set(); }); set();
  });

  /* ---------- форма заявки: проверка полей и состояние «отправлено» ---------- */
  var form = $('[data-form]');
  if (form) {
    var sent = $('[data-sent]'), submitted = false;
    var rules = {
      type: function () { return form.elements.type.value ? '' : 'Choose a property type.'; },
      area: function (v) { if (!v) return 'Enter the size of the space.'; if (!/^[0-9][0-9,]*(\.[0-9]+)?$/.test(v.trim())) return 'Enter the size as a number, for example 900.'; var n = Number(v.replace(/,/g, '')); return n > 0 && n < 100000 ? '' : 'Enter the size as a number, for example 900.'; },
      budget: function (v) { return v ? '' : 'Choose a budget range, or “Not sure yet”.'; },
      timing: function (v) { return v ? '' : 'Choose when you want to start.'; },
      city: function (v) { return v.trim() ? '' : 'Enter the neighbourhood or town.'; },
      name: function (v) { return v.trim() ? '' : 'Enter your name.'; },
      email: function (v) { if (!v.trim()) return 'Enter your email address.'; return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email, like name@example.com.'; },
      phone: function (v) { if (!v.trim()) return ''; var d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 15 ? '' : 'Enter a phone number with 10 digits, like 416 555 0100.'; },
      consent: function () { return form.elements.consent.checked ? '' : 'Tick the box so we can reply to you.'; }
    };
    var setErr = function (name, msg) {
      var out = $('[data-err="' + name + '"]', form); if (out) out.textContent = msg;
      var el = form.elements[name]; var list = el && el.length && !el.tagName ? Array.prototype.slice.call(el) : [el];
      list.forEach(function (x) { if (!x) return; if (msg) { x.setAttribute('aria-invalid', 'true'); x.classList.add('bad'); } else { x.removeAttribute('aria-invalid'); x.classList.remove('bad'); } });
    };
    var check = function (name) { var f = form.elements[name]; var v = f && f.value !== undefined ? String(f.value) : ''; var m = rules[name](v); setErr(name, m); return !m; };
    Object.keys(rules).forEach(function (n) {
      var f = form.elements[n]; var items = f && f.length && !f.tagName ? Array.prototype.slice.call(f) : [f];
      items.forEach(function (x) {
        x.addEventListener('input', function () { if (submitted) check(n); });
        x.addEventListener('change', function () { if (submitted) check(n); });
        x.addEventListener('blur', function () { if (x.value && n !== 'type' && n !== 'consent') check(n); });
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); submitted = true;
      var firstBad = null;
      Object.keys(rules).forEach(function (n) { if (!check(n) && !firstBad) firstBad = n; });
      if (firstBad) { var el = form.elements[firstBad]; (el.length && !el.tagName ? el[0] : el).focus(); return; }
      var d = function (k) { return String(form.elements[k].value || '').trim(); };
      var map = { name: d('name'), email: d('email'), type: form.elements.type.value, size: d('area') + ' ' + d('unit'), budget: d('budget'), timing: d('timing'), city: d('city') };
      Object.keys(map).forEach(function (k) { $$('[data-s="' + k + '"]', sent).forEach(function (s) { s.textContent = map[k]; }); });
      var eb = $('[data-edit]'); if (eb) { eb.disabled = true; setTimeout(function () { eb.disabled = false; }, 700); }
      form.hidden = true; sent.hidden = false; sent.focus(); sent.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    });
    var edit = $('[data-edit]');
    if (edit) edit.addEventListener('click', function () { sent.hidden = true; form.hidden = false; var n = form.elements.name; if (n) n.focus(); });
  }
})();

/* Окно открыто: страница под ним заблокирована (html/body {overflow:hidden}), полоса прокрутки исчезает, вёрстка не должна ехать.
   Пока блокировка включена, вместо полосы ставим отступ справа такой же ширины. Следит за class/style у html и body,
   поэтому работает с любым способом блокировки (стиль, класс). Источник: tools/site/scroll-lock-pad.snippet.js (2026-12-14). */
(function () {
  var h = document.documentElement, b, sw = 0, on = false;
  function locked() { return /hidden|clip/.test(getComputedStyle(h).overflowY) || /hidden|clip/.test(getComputedStyle(b).overflowY); }
  function measure() { if (!on) sw = Math.max(0, innerWidth - h.clientWidth); }
  function sync() {
    var l = locked();
    if (l && !on) { on = true; h.style.paddingRight = sw ? sw + 'px' : ''; }
    else if (!l && on) { on = false; h.style.paddingRight = ''; measure(); }
  }
  function start() {
    b = document.body; measure();
    var mo = new MutationObserver(sync), cfg = { attributes: true, attributeFilter: ['class', 'style'] };
    mo.observe(h, cfg); mo.observe(b, cfg);
    addEventListener('resize', measure);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
