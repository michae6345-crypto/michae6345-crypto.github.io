/* The load-in. A training run is plotted across the page: the axes go up, the loss falls, the words
   sharpen as it does, and the curve flattens out into the road the beaver skates on.
   Meanwhile a detector throws out guesses around the name until they agree on one box. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('load')) return;
  var h1 = document.querySelector('h1'), box = document.querySelector('.box'), intro = document.querySelector('.intro'), scene = document.getElementById('scene');
  var rows = Array.prototype.slice.call(intro.querySelectorAll(':scope > p'));
  var RED = '#a31f34', GREY = '#b9b9b9', MONO = '500 10px "JetBrains Mono", monospace';
  var cv = document.createElement('canvas'), c = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.id = 'run'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);

  intro.querySelectorAll('svg path').forEach(function (p) { p.setAttribute('pathLength', 1); });

  // headline letters arrive one by one, then go back to being plain text
  var count = 0, words = [];
  h1.querySelectorAll('.tx').forEach(function (s) {
    words.push([s, s.textContent]);
    var all = s.textContent; s.textContent = '';
    all.split(/(\s+)/).forEach(function (w) {
      var hold = document.createElement('span'); hold.style.whiteSpace = 'nowrap';
      w.split('').forEach(function (l) { var e = document.createElement('span'); e.className = 'ch'; e.textContent = l; e.style.setProperty('--c', count++); hold.appendChild(e); });
      s.appendChild(hold);
    });
  });

  var W, H, x0, top, road, name;
  function measure() {
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    var a = intro.getBoundingClientRect(), r = scene.getBoundingClientRect(), n = box.getBoundingClientRect();
    x0 = Math.max(12, a.left - Math.min(70, a.left * .55)); top = Math.max(16, H * .07);
    road = r.height ? r.top + 206 * r.height / 250 : H - 14; name = n;
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { v = clamp(v); return 1 - Math.pow(1 - v, 3); }
  function glide(v) { v = clamp(v); return v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; }

  // one run = smooth decay plus noise that dies down with it
  function Run(seed, rate, floor) {
    var s = seed, k = [];
    for (var i = 0; i < 260; i++) { s = (s * 16807) % 2147483647; k.push(s / 2147483647 - .5); }
    return function (u) {
      var i = Math.floor(u * 240), f = u * 240 - i, e = Math.exp(-rate * u);
      var v = e + floor * (1 - e) + (k[i] * (1 - f) + k[i + 1] * f) * .2 * Math.exp(-3.2 * u) * Math.min(1, u * 30);
      return Math.min(1, u > .8 ? v + (floor - v) * glide((u - .8) / .16) : v);
    };
  }
  var main = Run(4241, 5.4, 0), others = [Run(91, 3.1, .13), Run(777, 4.2, .07), Run(1313, 2.3, .22)];

  function trace(run, from, to) {
    c.beginPath();
    for (var x = x0 + (W - x0) * from, end = x0 + (W - x0) * to, first = true; x < end; x += 3) {
      var y = road - (road - top) * run((x - x0) / (W - x0));
      if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y);
    }
    c.stroke();
  }

  // the detector's guesses: [dx, dy, dw, dh] in widths and heights of the real box
  var guesses = [[-.62, -.5, .1, .9, 'person 0.31'], [.3, .42, .2, .5, 'text 0.44'], [-.2, .9, -.35, 1.1, 'dog 0.12'], [.52, -.75, -.3, .4, 'michael 0.58']];

  var T = { draw: 1750, box: 950, snap: 1650, out: 1850, end: 2500 }, t0 = 0, done = false;
  function frame(t) {
    if (done) return;
    t0 = t0 || t; t -= t0;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    var grow = ease(t / 520), out = glide((t - T.out) / 520), p = glide((t - 120) / T.draw);

    // axes
    var up = road - (road - top + 8) * grow * (1 - out), right = x0 + (W - x0) * grow;
    c.strokeStyle = '#8d8d8d'; c.lineWidth = 1; c.fillStyle = '#8d8d8d'; c.font = MONO; c.textBaseline = 'middle';
    c.beginPath(); c.moveTo(x0, road); c.lineTo(x0, up); c.stroke();
    c.globalAlpha = 1 - out;
    c.beginPath(); c.moveTo(x0, road); c.lineTo(right, road);
    for (var i = 0; i <= 5; i++) { var y = road - (road - top) * i / 5; if (y >= up) { c.moveTo(x0 - 5, y); c.lineTo(x0, y); } }
    for (var x = x0, n = 0; x < right; x += 48, n++) { c.moveTo(x, road); c.lineTo(x, road + (n % 5 ? 4 : 8)); }
    c.stroke();
    // dotted gridlines
    c.save(); c.setLineDash([1, 7]); c.strokeStyle = '#cfcfcf'; c.beginPath();
    for (i = 1; i <= 5; i++) { y = road - (road - top) * i / 5; if (y >= up) { c.moveTo(x0, y); c.lineTo(x0 + (W - x0) * ease((t - 120 - i * 50) / 700), y); } }
    c.stroke(); c.restore();
    if (grow > .9) { c.textAlign = 'left'; c.fillText('loss', x0 + 8, top - 4); }

    // earlier runs, then the good one
    c.strokeStyle = '#dedede'; c.lineWidth = 1.2;
    others.forEach(function (r, i) { trace(r, 0, clamp(p * 1.12 - .05 * i)); });
    c.globalAlpha = 1; c.strokeStyle = RED; c.lineWidth = 2.2;
    trace(main, out, p);
    var hx = x0 + (W - x0) * p, l = main(p), hy = road - (road - top) * l;
    if (p > 0 && p < .995) {
      c.fillStyle = RED; c.beginPath(); c.arc(hx, hy, 4.5, 0, 7); c.fill();
      var txt = (l * 2.29 + .02).toFixed(2), left = hx > W - 60;
      c.fillRect(left ? hx - 46 : hx + 10, hy - 22, 36, 16); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(txt, left ? hx - 28 : hx + 28, hy - 13.5);
    }
    scene.style.clipPath = 'inset(0 ' + Math.max(0, W - (p >= 1 ? W : hx)) + 'px 0 0)';

    // boxes around the name
    if (t > T.box && t < T.snap + 260) {
      var q = glide((t - T.snap + 330) / 330), gone = t > T.snap;
      c.font = MONO; c.textAlign = 'left';
      guesses.forEach(function (g, i) {
        if (t < T.box + i * 90 || gone) return;
        var k = 1 - q, w = name.width * (1 + g[2] * k), h = name.height * (1 + g[3] * k), bx = name.left + name.width * g[0] * k * .6, by = name.top + name.height * g[1] * k;
        c.globalAlpha = .75; c.strokeStyle = c.fillStyle = i === 3 ? RED : GREY; c.lineWidth = 1.2; c.strokeRect(bx, by, w, h);
        if (k > .3) c.fillText(g[4], bx + 2, by - 7);
      });
      c.globalAlpha = 1;
    }

    if (t > 380) h1.classList.add('lit');
    rows.forEach(function (r, i) { if (t > 780 + i * 130) r.classList.add('lit'); });
    if (t > 900) root.classList.add('sky-on');
    if (t > T.snap) box.classList.add('lit');
    if (t > T.end) finish(); else requestAnimationFrame(frame);
  }
  function finish() {
    if (done) return;
    done = true;
    words.forEach(function (w) { w[0].textContent = w[1]; });
    root.classList.remove('load', 'sky-on'); scene.style.clipPath = '';
    [h1, box].concat(rows).forEach(function (e) { e.classList.remove('lit'); });
    cv.remove();
  }
  // anyone in a hurry can skip it
  ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, finish, { once: true, capture: true }); });
  window.addEventListener('resize', function () { if (go && !done) measure(); }); // phones fire this as the address bar settles

  // wait for the real font (briefly) so nothing is measured against a fallback
  var go = false;
  function start() { if (go || done) return; go = true; measure(); requestAnimationFrame(frame); }
  if (document.fonts && document.fonts.load) document.fonts.load('17px Trocchi').then(start, start);
  setTimeout(start, 700);
})();
