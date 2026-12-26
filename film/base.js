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
