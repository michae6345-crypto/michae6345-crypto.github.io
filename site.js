(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header hairline once the page scrolls under it
  var ticking = false;
  function onScroll() {
    ticking = false;
    root.classList.toggle('is-scrolled', window.scrollY > 4);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // "Now" list: show the newest N, fold the rest behind a toggle
  document.querySelectorAll('ol.updates[data-visible]').forEach(function (list) {
    var limit = parseInt(list.getAttribute('data-visible'), 10) || 5;
    var items = Array.prototype.slice.call(list.children);
    var older = items.slice(limit);
    if (!older.length) return;
    older.forEach(function (li) { li.classList.add('is-older'); });
    list.classList.add('is-collapsed');
    if (!list.id) list.id = 'updates-list';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'updates-toggle';
    button.setAttribute('aria-controls', list.id);
    var label = function (open) {
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Show fewer' : 'Show ' + older.length + ' older';
    };
    label(false);
    button.addEventListener('click', function () {
      var open = list.classList.toggle('is-collapsed') === false;
      older.forEach(function (li) { li.classList.toggle('is-revealed', open); });
      label(open);
    });
    list.insertAdjacentElement('afterend', button);
  });

  // animated folds
  // the state a fold is heading to; details.open lags behind while closing
  function isOpening(details) {
    return details._target !== undefined ? details._target : details.open;
  }
  function setFold(details, opening) {
    details._target = opening;
    var summary = details.querySelector('summary');
    var hint = summary.querySelector('span');
    summary.setAttribute('aria-expanded', String(opening));
    if (hint) hint.textContent = opening ? 'click to close' : 'click to expand';
    if (reduceMotion || !details.animate) {
      details.open = opening;
      return;
    }
    var start = details.getBoundingClientRect().height;
    if (opening) details.open = true;
    var end = opening ? details.scrollHeight : summary.getBoundingClientRect().height;
    if (details._anim) details._anim.cancel();
    var anim = details.animate(
      [{ height: start + 'px', overflow: 'hidden' }, { height: end + 'px', overflow: 'hidden' }],
      { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    );
    details._anim = anim;
    anim.onfinish = function () {
      if (details._anim !== anim) return;
      if (!opening) details.open = false;
      details._anim = null;
    };
    return anim;
  }
  document.querySelectorAll('details.fold').forEach(function (details) {
    var summary = details.querySelector('summary');
    summary.setAttribute('aria-expanded', String(details.open));
    summary.addEventListener('click', function (event) {
      event.preventDefault();
      setFold(details, !isOpening(details));
    });
  });

  // landing on #awards or #more-about-me opens that fold
  // (and scrolls to it once open, since the fold was still closed when the browser jumped)
  function openHashFold() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (!target || !target.matches('details.fold') || isOpening(target)) return;
    var anim = setFold(target, true);
    var go = function () { target.scrollIntoView({ block: 'start' }); };
    if (anim && anim.finished) anim.finished.then(go).catch(function () {}); else go();
  }
  openHashFold();
  window.addEventListener('hashchange', openHashFold);

  // in-page links that point at a fold open it first
  document.querySelectorAll('a[data-open-fold]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var target = document.getElementById(link.getAttribute('data-open-fold'));
      if (!target) return;
      event.preventDefault();
      history.pushState(null, '', '#' + target.id);
      var anim = isOpening(target) ? null : setFold(target, true);
      var go = function () { target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); };
      if (anim && anim.finished) anim.finished.then(go).catch(function () {}); else go();
    });
  });
})();

// slime: clicking a button squishes it and flings gooey blobs that split apart
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'slime-defs');
  svg.setAttribute('aria-hidden', 'true');
  var filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', 'slime-goo');
  filter.setAttribute('x', '-50%'); filter.setAttribute('y', '-50%');
  filter.setAttribute('width', '200%'); filter.setAttribute('height', '200%');
  var blur = document.createElementNS(NS, 'feGaussianBlur');
  blur.setAttribute('in', 'SourceGraphic'); blur.setAttribute('stdDeviation', '4'); blur.setAttribute('result', 'b');
  var matrix = document.createElementNS(NS, 'feColorMatrix');
  matrix.setAttribute('in', 'b'); matrix.setAttribute('mode', 'matrix');
  matrix.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8');
  filter.appendChild(blur); filter.appendChild(matrix);
  var defs = document.createElementNS(NS, 'defs');
  defs.appendChild(filter); svg.appendChild(defs);
  document.body.appendChild(svg);

  var SEL = 'a.chip, .nav-cta, .quick-links a, .card-link, .view-all, .updates-toggle, button, summary';
  function inkOf(el) {
    var bg = getComputedStyle(el).backgroundColor;
    var m = bg.match(/[\d.]+/g);
    var opaque = m && (m.length < 4 || +m[3] > 0.6);
    var light = m && (+m[0] + +m[1] + +m[2]) > 600;
    return opaque && !light ? bg : getComputedStyle(document.documentElement).getPropertyValue('--strong') || '#111';
  }
  function rand(a, b) { return a + Math.random() * (b - a); }

  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.matches('a[data-resume]')) return; // the resume picker runs its own goop
    el.animate([
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.12, .84)', offset: .25 },
      { transform: 'scale(.92, 1.1)', offset: .5 },
      { transform: 'scale(1.04, .97)', offset: .75 },
      { transform: 'scale(1, 1)' }
    ], { duration: 520, easing: 'ease-out' });

    var ink = inkOf(el);
    var layer = document.createElement('div');
    layer.className = 'slime';
    layer.style.left = e.clientX + 'px';
    layer.style.top = e.clientY + 'px';
    document.body.appendChild(layer);

    function blob(size, frames, opts) {
      var b = document.createElement('i');
      b.style.width = b.style.height = size + 'px';
      b.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
      b.style.background = ink;
      layer.appendChild(b);
      return b.animate(frames, opts);
    }
    // the mother blob swells, then gets pulled apart
    blob(42, [
      { transform: 'scale(.3)' }, { transform: 'scale(1.15)', offset: .3 }, { transform: 'scale(0)' }
    ], { duration: 620, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
    // drops stretch off it and split again on the way out
    var n = 5 + Math.floor(Math.random() * 3), last;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + rand(-.4, .4);
      var d = rand(55, 100), dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      var dur = rand(700, 950);
      [[1, rand(17, 25)], [rand(.55, .75), rand(11, 16)]].forEach(function (part) {
        var k = part[0];
        last = blob(part[1], [
          { transform: 'translate(0,0) scale(.6)' },
          { transform: 'translate(' + dx * .35 * k + 'px,' + dy * .35 * k + 'px) scale(1.1)', offset: .3 },
          { transform: 'translate(' + dx * .8 * k + 'px,' + (dy * .8 * k + 12) + 'px) scale(.85)', offset: .7 },
          { transform: 'translate(' + dx * k + 'px,' + (dy * k + 26) + 'px) scale(0)' }
        ], { duration: dur * (k < 1 ? .85 : 1), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      });
    }
    setTimeout(function () { layer.remove(); }, 1100);
  }, { passive: true });
})();

// resume links: the goop splits diagonally into two blobs that land as "Long" and "Short"
(function () {
  var links = document.querySelectorAll('a[href$="resume.pdf"]');
  if (!links.length) return;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  var base = links[0].getAttribute('href').replace(/resume\.pdf$/, '');
  var CHOICES = [
    { label: 'Short', sub: '1 page', href: base + 'resume.pdf' },
    { label: 'Long', sub: '2 pages', href: base + 'resume-long.pdf' }
  ];
  var open = null;

  function close() {
    if (!open) return;
    var o = open; open = null;
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', close);
    o.pills.forEach(function (p) {
      if (reduceMotion) { p.remove(); return; }
      var a = p.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' },
                         { opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }],
                        { duration: 160, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = function () { p.remove(); };
    });
    if (o.layer) o.layer.remove();
  }
  function onOutside(e) { if (!e.target.closest('.resume-pick')) close(); }
  function onKey(e) { if (e.key === 'Escape') { close(); if (open === null && lastLink) lastLink.focus(); } }
  var lastLink = null;

  function show(link, x, y) {
    close();
    lastLink = link;
    var vw = window.innerWidth, vh = window.innerHeight;
    var down = y < vh / 2;
    var spread = 78, rise = 64;
    var targets = [-1, 1].map(function (side) {
      var tx = Math.min(Math.max(x + side * spread, 56), vw - 56);
      var ty = y + (down ? rise : -rise);
      return [tx, ty];
    });
    // keep the two pills apart when clamping pushed them together
    if (targets[1][0] - targets[0][0] < 104) {
      var mid = (targets[0][0] + targets[1][0]) / 2;
      mid = Math.min(Math.max(mid, 108), vw - 108);
      targets[0][0] = mid - 52; targets[1][0] = mid + 52;
    }
    var o = { pills: [], layer: null };
    open = o;

    var ink = getComputedStyle(document.documentElement).getPropertyValue('--strong').trim() || '#000';
    if (!reduceMotion) {
      link.animate([
        { transform: 'scale(1, 1)' }, { transform: 'scale(1.14, .82)', offset: .25 },
        { transform: 'scale(.9, 1.12)', offset: .5 }, { transform: 'scale(1.04, .97)', offset: .75 },
        { transform: 'scale(1, 1)' }
      ], { duration: 520, easing: 'ease-out' });
      var layer = document.createElement('div');
      layer.className = 'slime slime-wide';
      document.body.appendChild(layer);
      layer.style.left = x + 'px'; layer.style.top = y + 'px';
      o.layer = layer;
      var blob = function (size, frames, opts) {
        var b = document.createElement('i');
        b.style.width = b.style.height = size + 'px';
        b.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
        b.style.background = ink;
        layer.appendChild(b);
        return b.animate(frames, opts);
      };
      // mother blob swells, stretches along the split, then is pulled in two
      blob(46, [
        { transform: 'scale(.3)' }, { transform: 'scale(1.2)', offset: .28 },
        { transform: 'scale(1.5, .7)', offset: .5 }, { transform: 'scale(0)' }
      ], { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
      targets.forEach(function (t) {
        var dx = t[0] - x, dy = t[1] - y;
        blob(38, [
          { transform: 'translate(0,0) scale(.4)' },
          { transform: 'translate(' + dx * .25 + 'px,' + dy * .25 + 'px) scale(1.05, .9)', offset: .35 },
          { transform: 'translate(' + dx * 1.08 + 'px,' + dy * 1.08 + 'px) scale(1.25, .8)', offset: .75 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.5, .95)' }
        ], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
        // a trailing droplet that snaps back, so the split reads as goo tearing
        blob(16, [
          { transform: 'translate(0,0) scale(.8)' },
          { transform: 'translate(' + dx * .5 + 'px,' + dy * .5 + 'px) scale(1)', offset: .45 },
          { transform: 'translate(' + dx * .3 + 'px,' + dy * .3 + 'px) scale(0)' }
        ], { duration: 560, easing: 'ease-out', fill: 'forwards' });
      });
    }

    CHOICES.forEach(function (c, i) {
      var a = document.createElement('a');
      a.className = 'resume-pick';
      a.href = c.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', c.label + ' resume, ' + c.sub + ' (PDF)');
      a.innerHTML = '<strong></strong><span></span>';
      a.firstChild.textContent = c.label;
      a.lastChild.textContent = c.sub;
      a.style.left = targets[i][0] + 'px';
      a.style.top = targets[i][1] + 'px';
      a.addEventListener('click', function () { setTimeout(close, 0); });
      document.body.appendChild(a);
      o.pills.push(a);
      if (!reduceMotion) {
        a.animate([
          { opacity: 0, transform: 'translate(-50%,-50%) scale(.5, .7)' },
          { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12, .92)', offset: .55 },
          { opacity: 1, transform: 'translate(-50%,-50%) scale(.96, 1.05)', offset: .8 },
          { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }
        ], { duration: 420, delay: 380, easing: 'ease-out', fill: 'backwards' });
      }
    });
    if (o.layer) setTimeout(function () { if (o.layer) { o.layer.remove(); o.layer = null; } }, 1000);
    o.pills[0].focus({ preventScroll: true });
    setTimeout(function () {
      if (open !== o) return;
      document.addEventListener('pointerdown', onOutside, true);
      document.addEventListener('keydown', onKey);
      window.addEventListener('scroll', close, { passive: true });
    }, 0);
  }

  links.forEach(function (link) {
    link.setAttribute('data-resume', '');
    link.setAttribute('aria-haspopup', 'true');
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // let new-tab clicks through
      e.preventDefault();
      var r = link.getBoundingClientRect();
      var x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
      show(link, x, y);
    });
  });
})();
