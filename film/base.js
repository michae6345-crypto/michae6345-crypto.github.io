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

// home: the header name only shows once the big name has scrolled away (so it is never on screen twice)
(function () {
  var h1 = document.querySelector('.home .hero h1');
  if (!h1 || !('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  new IntersectionObserver(function (entries) {
    root.classList.toggle('past-hero', !entries[0].isIntersecting);
  }, { rootMargin: '-56px 0px 0px 0px' }).observe(h1);
})();

// sections ease in as they scroll into view
(function () {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var items = document.querySelectorAll('.home main > section:not(.hero), .home main > details');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) {
    if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('reveal'); io.observe(el); }
  });
})();

// hero scene: a figure walks into the laptop, the screen opens up into a map of the work
(function () {
  var fig = document.getElementById('scene');
  if (!fig) return;
  var svg = fig.querySelector('svg');
  var laptop = svg.querySelector('.scene-laptop');
  var glow = svg.querySelector('.scene-glow');
  var walker = svg.querySelector('.scene-walker');
  var map = svg.querySelector('.scene-map');
  var route = svg.querySelector('.scene-route');
  var stations = Array.prototype.slice.call(svg.querySelectorAll('.station'));
  var traveler = svg.querySelector('.scene-traveler');
  var replay = fig.querySelector('.scene-replay');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  var len = route.getTotalLength();
  // where along the route each station sits
  var stops = stations.map(function (st) {
    var c = st.querySelector('circle'), cx = +c.getAttribute('cx'), best = 0, bestD = 1e9;
    for (var l = 0; l <= len; l += 2) {
      var p = route.getPointAtLength(l), d = Math.abs(p.x - cx) + Math.abs(p.y - +c.getAttribute('cy'));
      if (d < bestD) { bestD = d; best = l; }
    }
    return best;
  });
  var anims = [], raf = 0;
  function play(a) { anims.push(a); return a; }
  function stop() {
    anims.forEach(function (a) { a.cancel(); }); anims = [];
    cancelAnimationFrame(raf);
  }
  function placeTraveler(l) {
    var p = route.getPointAtLength(l);
    traveler.setAttribute('cx', p.x); traveler.setAttribute('cy', p.y);
  }
  function finalState() {
    fig.classList.add('is-map');
    route.style.strokeDashoffset = '0';
    stations.forEach(function (st) { st.classList.add('is-lit'); });
    placeTraveler(len);
    replay.hidden = false;
  }
  function run() {
    stop();
    fig.classList.remove('is-map');
    replay.hidden = true;
    stations.forEach(function (st) { st.classList.remove('is-lit'); });
    if (reduce) { finalState(); return; }
    var E = 'cubic-bezier(.22,1,.36,1)';
    route.style.strokeDasharray = len; route.style.strokeDashoffset = len;
    placeTraveler(0);
    // 1. walk in from the left with a little bounce in the step
    var steps = [];
    for (var i = 0; i <= 12; i++) {
      var t = i / 12;
      steps.push({ transform: 'translate(' + (20 + t * 280) + 'px,' + (176 - (i % 2 ? 6 : 0)) + 'px)', offset: t });
    }
    play(walker.animate(steps, { duration: 1500, easing: 'linear', fill: 'forwards' }));
    // 2. hop into the middle of the screen and get pulled in
    play(walker.animate([
      { transform: 'translate(300px,176px) scale(1)' },
      { transform: 'translate(312px,96px) scale(.8)', offset: .5 },
      { transform: 'translate(320px,112px) scale(0)' }
    ], { duration: 520, delay: 1500, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' }));
    play(glow.animate([{ opacity: .15 }, { opacity: 1, offset: .5 }, { opacity: .15 }],
      { duration: 700, delay: 1850, easing: 'ease-out', fill: 'both' }));
    // 3. dive through the screen: the laptop swells past the edges and fades, the map comes up
    play(laptop.animate([
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(4.2)', opacity: 0 }
    ], { duration: 700, delay: 2300, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' }));
    play(map.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 650, delay: 2650, easing: E, fill: 'both' }));
    // 4. draw the route and walk the dot along it, lighting each stop as it passes
    var start = performance.now() + 3000, dur = 2600;
    function tick(now) {
      var t = Math.min(Math.max((now - start) / dur, 0), 1);
      var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var l = e * len;
      route.style.strokeDashoffset = String(len - l);
      placeTraveler(l);
      stations.forEach(function (st, i) { if (l >= stops[i] - 1) st.classList.add('is-lit'); });
      if (t < 1) raf = requestAnimationFrame(tick); else finalState();
    }
    raf = requestAnimationFrame(tick);
  }
  replay.addEventListener('click', run);
  // start when the scene is on screen
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: .35 });
    io.observe(fig);
  } else run();
})();

// resume links: a gooey blob splits in two, and the halves settle into round "Short" and "Long" buttons
(function () {
  var links = document.querySelectorAll('a[href$="resume.pdf"]');
  if (!links.length) return;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  var NS = 'http://www.w3.org/2000/svg';
  if (!reduceMotion) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'slime-defs'); svg.setAttribute('aria-hidden', 'true');
    var filter = document.createElementNS(NS, 'filter');
    filter.setAttribute('id', 'slime-goo');
    filter.setAttribute('x', '-50%'); filter.setAttribute('y', '-50%');
    filter.setAttribute('width', '200%'); filter.setAttribute('height', '200%');
    var blur = document.createElementNS(NS, 'feGaussianBlur');
    blur.setAttribute('in', 'SourceGraphic'); blur.setAttribute('stdDeviation', '7'); blur.setAttribute('result', 'b');
    var matrix = document.createElementNS(NS, 'feColorMatrix');
    matrix.setAttribute('in', 'b'); matrix.setAttribute('mode', 'matrix');
    matrix.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10');
    filter.appendChild(blur); filter.appendChild(matrix);
    var defs = document.createElementNS(NS, 'defs');
    defs.appendChild(filter); svg.appendChild(defs);
    document.body.appendChild(svg);
  }
  var base = links[0].getAttribute('href').replace(/resume\.pdf$/, '');
  var CHOICES = [
    { label: 'Short', sub: '1 page', href: base + 'resume.pdf' },
    { label: 'Long', sub: '2 pages', href: base + 'resume-long.pdf' }
  ];
  var SIZE = 72, open = null, lastLink = null;

  function close() {
    if (!open) return;
    var o = open; open = null;
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', close);
    o.pills.forEach(function (p) {
      if (reduceMotion) { p.remove(); return; }
      p.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' },
                 { opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }],
                { duration: 180, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { p.remove(); };
    });
    if (o.layer) o.layer.remove();
  }
  function onOutside(e) { if (!e.target.closest('.resume-pick')) close(); }
  function onKey(e) { if (e.key === 'Escape') { close(); if (lastLink) lastLink.focus(); } }

  // the colours of the button that was clicked: a dark button makes dark blobs, a light one light blobs
  function paletteOf(el) {
    var cs = getComputedStyle(el), m = cs.backgroundColor.match(/[\d.]+/g);
    var opaque = m && (m.length < 4 || +m[3] > .5);
    var dark = opaque && (+m[0] + +m[1] + +m[2]) < 300;
    return dark ? { ink: cs.backgroundColor, cls: 'is-dark' } : { ink: '#e6e6e6', cls: 'is-light' };
  }

  function show(link) {
    close();
    lastLink = link;
    var r = link.getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    // open sideways toward the roomier side, one circle up and one down the diagonal
    var side = (vw - r.right) >= r.left ? 1 : -1;
    var gapX = r.width / 2 + SIZE / 2 + 14, gapY = SIZE / 2 + 8;
    var cx = x + side * gapX;
    cx = Math.min(Math.max(cx, SIZE / 2 + 8), vw - SIZE / 2 - 8);
    var top = y - gapY, bottom = y + gapY;
    var shift = Math.max(0, SIZE / 2 + 8 - top) - Math.max(0, bottom - (vh - SIZE / 2 - 8));
    top += shift; bottom += shift;
    var targets = [[cx, top], [cx + side * 18, bottom]];
    var pal = paletteOf(link);
    var o = { pills: [], layer: null };
    open = o;

    if (!reduceMotion) {
      link.animate([
        { transform: 'scale(1, 1)' }, { transform: 'scale(1.1, .88)', offset: .3 },
        { transform: 'scale(.96, 1.05)', offset: .6 }, { transform: 'scale(1, 1)' }
      ], { duration: 600, easing: 'cubic-bezier(.3,.7,.4,1)' });
      var layer = document.createElement('div');
      layer.className = 'slime';
      document.body.appendChild(layer);
      layer.style.left = x + 'px'; layer.style.top = y + 'px';
      o.layer = layer;
      var blob = function (size, frames, opts) {
        var b = document.createElement('i');
        b.style.width = b.style.height = size + 'px';
        b.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
        b.style.background = pal.ink;
        layer.appendChild(b);
        return b.animate(frames, opts);
      };
      var D = 760;
      // the mother blob swells out of the button, then is drawn out toward both targets and thins away
      blob(SIZE * .8, [
        { transform: 'scale(.2)' },
        { transform: 'scale(1)', offset: .25 },
        { transform: 'translate(' + side * gapX * .35 + 'px,0) scale(.9, 1.15)', offset: .5 },
        { transform: 'translate(' + side * gapX * .5 + 'px,0) scale(0)' }
      ], { duration: D, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
      targets.forEach(function (t, i) {
        var dx = t[0] - x, dy = t[1] - y;
        // each half stretches along its diagonal, overshoots a touch, and settles into a circle
        blob(SIZE, [
          { transform: 'translate(0,0) scale(.25)' },
          { transform: 'translate(' + dx * .3 + 'px,' + dy * .3 + 'px) scale(.75, .6)', offset: .35 },
          { transform: 'translate(' + dx * 1.06 + 'px,' + dy * 1.06 + 'px) scale(1.08, .92)', offset: .72 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1)' }
        ], { duration: D, delay: 60 + i * 40, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
        // a bridge droplet that snaps back toward the button as the halves tear apart
        blob(SIZE * .32, [
          { transform: 'translate(0,0) scale(.6)' },
          { transform: 'translate(' + dx * .55 + 'px,' + dy * .55 + 'px) scale(1)', offset: .45 },
          { transform: 'translate(' + dx * .2 + 'px,' + dy * .2 + 'px) scale(0)' }
        ], { duration: D * .8, delay: 80, easing: 'ease-out', fill: 'forwards' });
      });
    }

    CHOICES.forEach(function (c, i) {
      var a = document.createElement('a');
      a.className = 'resume-pick ' + pal.cls;
      a.href = c.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', c.label + ' resume, ' + c.sub + ' (PDF)');
      var strong = document.createElement('strong'); strong.textContent = c.label;
      var span = document.createElement('span'); span.textContent = c.sub;
      a.appendChild(strong); a.appendChild(span);
      a.style.left = targets[i][0] + 'px';
      a.style.top = targets[i][1] + 'px';
      a.addEventListener('click', function () { setTimeout(close, 0); });
      document.body.appendChild(a);
      o.pills.push(a);
      if (!reduceMotion) {
        // the real button fades in exactly over the settled blob, then the goo goes away
        a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 700 + i * 40, easing: 'ease-out', fill: 'backwards' });
        strong.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, delay: 780 + i * 40, easing: 'ease-out', fill: 'backwards' });
        span.animate([{ opacity: 0 }, { opacity: .7 }], { duration: 260, delay: 840 + i * 40, fill: 'backwards' });
      }
    });
    if (o.layer) setTimeout(function () {
      if (!o.layer) return;
      var l = o.layer; o.layer = null;
      l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).onfinish = function () { l.remove(); };
    }, 960);
    o.pills[0].focus({ preventScroll: true });
    setTimeout(function () {
      if (open !== o) return;
      document.addEventListener('pointerdown', onOutside, true);
      document.addEventListener('keydown', onKey);
      window.addEventListener('scroll', close, { passive: true });
    }, 0);
  }

  links.forEach(function (link) {
    link.setAttribute('aria-haspopup', 'true');
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new-tab clicks go straight to the PDF
      e.preventDefault();
      if (open && lastLink === link) { close(); return; }
      show(link);
    });
  });
})();
