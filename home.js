/* Home page: hover focus, preview cards, the tile menus and the detection box. */
(function () {
  /* ── one screen: the words sit in the middle of it, clear of the scene. The type shrinks if they can't ── */
  var root = document.documentElement, intro = document.querySelector('.intro');
  function fit() {
    // first with the skater, then without (a phone on its side), then give up and scroll
    var ok = ['', 'flat'].some(function (mode) {
      root.classList.remove('flat', 'scrolls');
      if (mode) root.classList.add(mode);
      var tall = intro.parentNode.clientHeight, scene = mode ? 0 : document.getElementById('scene').clientHeight;
      for (var size = 16; size >= (mode || window.innerWidth <= 600 ? 11 : 12.5); size -= .5) {
        root.style.fontSize = size + 'px';
        var mine = intro.offsetHeight, top = Math.min((tall - mine) / 2, tall - scene - mine - 14);
        if (top >= (mode ? 24 : 34)) { intro.style.marginTop = Math.round(top) + 'px'; return true; }
      }
    });
    if (!ok) { root.style.fontSize = ''; intro.style.marginTop = '34px'; root.classList.add('scrolls'); }
  }

  /* ── inky lettering goes on the words only, so links can still rise above the blur ── */
  (function ink(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (k) {
      if (k.nodeType === 3 && k.data.trim()) { var s = document.createElement('span'); s.className = 'tx'; el.replaceChild(s, k); s.appendChild(k); }
      else if (k.nodeType === 1 && !/box-tag|sr|trip-line/.test(k.getAttribute('class') || '') && k.tagName !== 'svg') ink(k);
    });
  })(intro);
  fit();
  root.classList.add('placed');
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  var stage = document.querySelector('.stage'), card = document.querySelector('.card');
  var links = Array.prototype.slice.call(document.querySelectorAll('.lk'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var active = null, tray = null, closing = 0, raf = 0, touch = false;

  /* ── attention weights ── */
  var rest = links.map(function (a) { return parseFloat(a.getAttribute('data-w')); });
  var now = rest.slice();
  var labels = links.map(function (a) {
    var s = document.createElement('span');
    s.className = 'lk-w'; s.setAttribute('aria-hidden', 'true');
    a.querySelector('.lk-t').appendChild(s);
    return s;
  });
  function show() { labels.forEach(function (s, i) { s.textContent = now[i].toFixed(2).replace(/^0/, ''); }); }
  function attend(link) {
    var k = links.indexOf(link);
    var goal = rest.map(function (w, i) { return k < 0 ? w : i === k ? .92 : .08 * w / (1 - rest[k]); });
    cancelAnimationFrame(raf);
    if (reduce) { now = goal; show(); return; }
    var from = now.slice(), t0 = performance.now();
    (function step(t) {
      var p = Math.max(0, Math.min(1, (t - t0) / 320)), e = 1 - Math.pow(1 - p, 3);
      now = from.map(function (v, i) { return v + (goal[i] - v) * e; });
      show();
      if (p < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  show();

  /* ── preview cards ── */
  var drawn = {};
  function picture(key) {
    if (drawn[key]) return drawn[key];
    var el;
    if (key === 'miyagi') {
      el = new Image(); el.src = 'icons/miyagi-card.webp'; el.alt = '';
    } else {
      var NS = 'http://www.w3.org/2000/svg', pen = window.Sketch.Pen(key.length * 31 + 5);
      window.Sketch.cards[key](pen);
      el = document.createElementNS(NS, 'svg'); el.setAttribute('viewBox', '0 0 240 126');
      pen.ops.forEach(function (o) {
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', o.d); p.setAttribute('fill', o.f || 'none'); p.setAttribute('stroke', o.s || 'none');
        p.setAttribute('stroke-width', o.w); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
        el.appendChild(p);
      });
    }
    return (drawn[key] = el);
  }

  // centre a popup on the link, keep it on screen, and flip it under the link when there's no room above
  function place(el, link, gap) {
    var s = stage.getBoundingClientRect(), r = link.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    var x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8));
    var below = r.top - h - gap < 4;
    el.classList.toggle('below', below);
    el.style.left = (x - s.left) + 'px';
    el.style.top = ((below ? r.bottom + gap + 8 : r.top - h - gap) - s.top) + 'px';
  }

  /* ── tile menus ── */
  function tilesOf(t) { return Array.prototype.slice.call(t.querySelectorAll('.tile')); }
  function pick(tile) {
    tilesOf(tray).forEach(function (t) { t.classList.toggle('pick', t === tile); });
    // keep long names inside the window
    var name = tile.querySelector('.tile-name'), r = tile.getBoundingClientRect();
    var mid = r.left + r.width / 2, half = name.offsetWidth / 2 + 10, vw = document.documentElement.clientWidth;
    tile.style.setProperty('--nudge', Math.max(half - mid, Math.min(0, vw - half - mid)) + 'px');
  }

  function open(link) {
    clearTimeout(closing);
    if (active === link) return;
    shut(true);
    active = link;
    link.classList.add('on'); stage.classList.add('busy');
    attend(link);
    var id = link.getAttribute('data-tray'), key = link.getAttribute('data-card');
    if (id) {
      tray = document.getElementById('tray-' + id);
      tray.hidden = false;
      link.setAttribute('aria-expanded', 'true');
      var tiles = tilesOf(tray);
      tiles.forEach(function (t, i) { t.classList.remove('pick'); t.style.setProperty('--i', i); });
      tray.style.setProperty('--n', tiles.length);
      tiles[0].classList.add('pick');
      // hold the full row width (one big tile, the rest small) so it never shrinks mid-animation
      var css = getComputedStyle(tray), size = tiles[tiles.length - 1].offsetWidth, gap = parseFloat(css.columnGap) || 0;
      tray.style.minWidth = Math.ceil(size * (tiles.length + .36) + gap * (tiles.length - 1) + parseFloat(css.paddingLeft) * 2) + 'px';
      place(tray, link, -8);
      pick(tiles[0]);
    } else if (key) {
      card.textContent = '';
      card.appendChild(picture(key));
      var p = document.createElement('p'); p.textContent = link.getAttribute('data-caption'); card.appendChild(p);
      card.style.setProperty('--tilt', (links.indexOf(link) % 2 ? 1.2 : -1.2) + 'deg');
      place(card, link, 10);
      card.classList.add('on');
    }
  }
  function shut(swap) {
    clearTimeout(closing);
    if (!active) return;
    active.classList.remove('on');
    if (tray) { tray.hidden = true; active.setAttribute('aria-expanded', 'false'); tray = null; }
    card.classList.remove('on');
    active = null;
    if (!swap) { stage.classList.remove('busy'); attend(null); }
  }
  function later() { clearTimeout(closing); closing = setTimeout(shut, 160); }

  document.addEventListener('pointerdown', function (e) {
    touch = e.pointerType !== 'mouse';
    if (active && !e.target.closest('.lk, .tray')) shut();
  }, true);
  document.addEventListener('keydown', function (e) {
    touch = false;
    if (e.key === 'Escape' && active) { var l = active; l.focus(); shut(); }
  });

  links.forEach(function (link) {
    var menu = link.hasAttribute('data-tray');
    if (menu) { link.setAttribute('aria-haspopup', 'true'); link.setAttribute('aria-expanded', 'false'); }
    link.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(link); });
    link.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') later(); });
    link.addEventListener('focus', function () { if (link.matches(':focus-visible') && !touch) open(link); });
    link.addEventListener('blur', function (e) { if (!tray || !tray.contains(e.relatedTarget)) { if (!touch) later(); } });
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (menu) {
        e.preventDefault(); open(link);
        if (e.detail === 0) tilesOf(tray)[0].focus(); // opened from the keyboard
      } else if (touch && active !== link) { e.preventDefault(); open(link); } // first tap previews, second goes
    });
  });

  document.querySelectorAll('.tray').forEach(function (t) {
    t.addEventListener('pointerenter', function () { clearTimeout(closing); });
    t.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') later(); });
    var tiles = tilesOf(t);
    tiles.forEach(function (tile, i) {
      tile.addEventListener('pointerenter', function (e) { if (tray === t && e.pointerType === 'mouse') pick(tile); });
      tile.addEventListener('focus', function () { clearTimeout(closing); if (tray === t && !touch) pick(tile); });
      tile.addEventListener('blur', function (e) { if (!touch && !t.contains(e.relatedTarget)) later(); });
      tile.addEventListener('click', function (e) {
        if (touch && !tile.classList.contains('pick')) { e.preventDefault(); pick(tile); }
      });
      tile.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); tiles[(i + d + tiles.length) % tiles.length].focus(); }
      });
    });
  });
  var width = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth !== width) { width = window.innerWidth; shut(); } });

  /* ── the box around the name: click to copy the email. At rest it keeps re-detecting what it sees ── */
  var box = document.querySelector('.box'), tag = box.querySelector('.box-tag'), said = document.getElementById('copied');
  var sees = ['michael 0.99', 'researcher 0.97', 'founder 0.96', 'freshman 0.98'], turn = 0, timer = 0, busy = 0;
  var NOISE = 'abcdefghijkmnopqrstuvwxyz0123456789';
  // letters settle left to right out of noise
  function write(text) {
    clearInterval(timer);
    if (reduce) { tag.textContent = text; return; }
    var n = 0, steps = Math.max(10, Math.round(text.length * .8));
    timer = setInterval(function () {
      n++;
      var fixed = Math.floor(n / steps * text.length), out = text.slice(0, fixed);
      for (var i = fixed; i < text.length; i++) out += text[i] === ' ' ? ' ' : NOISE[Math.floor(Math.random() * NOISE.length)];
      tag.textContent = out;
      if (n >= steps) { tag.textContent = text; clearInterval(timer); }
    }, 32);
  }
  function idle() { return !busy && !box.matches(':hover'); }
  write(sees[0]);
  if (!reduce) setInterval(function () { if (idle() && !root.classList.contains('load') && !document.hidden && !active) write(sees[turn = (turn + 1) % sees.length]); }, 5000);
  box.addEventListener('pointerenter', function (e) { if (!busy && e.pointerType === 'mouse') write(box.getAttribute('data-email')); });
  box.addEventListener('pointerleave', function () { if (!busy) write(sees[turn = 0]); });

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return old(text); });
    return old(text);
  }
  function old(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.className = 'sr';
    document.body.appendChild(t); t.select();
    var ok = document.execCommand('copy'); t.remove();
    return ok ? Promise.resolve() : Promise.reject();
  }
  box.addEventListener('click', function (e) {
    if (e.detail) box.blur(); // a mouse click shouldn't leave the space bar stuck on the name
    var mail = box.getAttribute('data-email');
    clearTimeout(busy);
    copy(mail).then(function () { write('email copied'); said.textContent = 'Email copied'; }, function () { write(mail); });
    busy = setTimeout(function () { busy = 0; said.textContent = ''; write(box.matches(':hover') ? box.getAttribute('data-email') : sees[turn = 0]); }, 2600);
  });
})();
