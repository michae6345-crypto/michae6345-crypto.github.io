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
