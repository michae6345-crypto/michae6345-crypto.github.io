(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  var names = ['valley-far.webp', 'valley-mid.webp', 'valley-near.webp'], img = [], left = 3;
  var V = Crew.valley = { ready: false, draw: draw, warm: warm, strip: strip, birds: birds };
  names.forEach(function (n, i) {
    var m = img[i] = new Image();
    function ready() { V.ready = true; }
    function done() { if (!--left) { if (Crew.slow) Crew.slow(ready); else ready(); } }
    m.onload = function () { if (m.decode) m.decode().then(done, done); else done(); };
    m.onerror = function () { img[i] = null; done(); }; // one missing row of hills: show the others
    m.src = Crew.src(n);
  });

  /* 0..1, stable for a hill's index however far we travel */
  function hash(i, k) {
    var n = Math.imul((i | 0) ^ (k * 374761393), 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function mod(a, n) { return ((a % n) + n) % n; }

  /* One hill from an image strip; x is its centre, y its top edge */
  function hill(ctx, m, sy, sw, sh, x, y, z, flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -z : z, z);
    ctx.drawImage(m, 0, sy, sw, sh, -sw / 2, 0, sw, sh);
    ctx.restore();
  }

  var FAR_Z = 0.74, FAR_Y = 88;
  /* mid strips: source y, width, height */
  var MID = [[0, 786, 156], [160, 975, 246]], MID_Z = 0.56, MID_GAP = 430;
  var NEAR_Z = 0.5, NEAR_GAP = 500;

  /* Each row of hills moves as one flat picture: it is painted once at screen size, a little wider than the view,
     then slid along and only repainted when the view runs off its end. */
  var TOP = 80, FOOT = 236, SPARE = 320;       /* css: the band the hills live in (grass covers the rest), and the extra width */
  function row(paint, n) {
    var c = null, g, key = '', k = 1, wide = 0, from = 0, was = 0;
    return function (ctx, W, d, only) {
      if (!img[n]) return;
      var z = ctx.getTransform().a, id = z + ' ' + W, back = d < was, x;
      was = d;
      if (id !== key || d < from || d + W > from + wide) {
        if (!c) { c = document.createElement('canvas'); g = c.getContext('2d'); }
        k = z; key = id; wide = Math.ceil((W + SPARE) * k) / k;
        from = Math.floor((back ? d - SPARE + 24 : d - 8) * k) / k;
        c.width = Math.round(wide * k); c.height = Math.ceil((FOOT - TOP) * k);     /* also wipes it */
        g.setTransform(k, 0, 0, k, 0, -TOP * k);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        paint(g, wide, from);
      }
      if (only) return;
      /* on a machine that can't keep up, whole pixels only: four times cheaper, and a hair less smooth */
      x = (d - from) * k; ctx.imageSmoothingEnabled = !Crew.lite;
      ctx.drawImage(c, Crew.lite ? Math.round(x) : x, 0, W * k, c.height, 0, TOP, W, c.height / k);
    };
  }

  function far(ctx, W, d) {
    /* one continuous strip, so no join is ever drawn */
    var m = img[0], tile = m.width, x = d / FAR_Z, i = Math.floor(x), w = Math.ceil(W / FAR_Z) + 2, s = document.createElement('canvas'), g, a;
    s.width = w; s.height = m.height; g = s.getContext('2d');
    for (a = -mod(i, tile); a < w; a += tile) g.drawImage(m, a, 0);
    ctx.drawImage(s, x - i, 0, W / FAR_Z, m.height, 0, FAR_Y, W, m.height * FAR_Z);
  }
  function mids(ctx, W, d, loop, gap) {   /* loop: repeat after this many hills */
    gap = gap || MID_GAP;
    var a = Math.floor((d - 340) / gap), b = Math.ceil((d + W + 340) / gap), i, r, s, z, n;
    for (n = a; n <= b; n++) {
      i = loop ? mod(n, loop) : n; s = MID[mod(i, 2)]; r = hash(i, 1);
      z = MID_Z * (0.9 + 0.22 * hash(i, 2));
      hill(ctx, img[1], s[0], s[1], s[2], n * gap + (r - 0.5) * 90 - d, 112 + 8 * hash(i, 3), z, hash(i, 4) > 0.5);
    }
  }
  function nears(ctx, W, d, loop, gap) {
    gap = gap || NEAR_GAP;
    var m = img[2], a = Math.floor((d - 460) / gap), b = Math.ceil((d + W + 460) / gap), pass, i, z, n;
    for (pass = 0; pass < 2; pass++) for (n = a; n <= b; n++) {
      i = loop ? mod(n, loop) : n;
      if (mod(i, 2) !== pass) continue;
      z = NEAR_Z * (0.9 + 0.24 * hash(i, 5));
      hill(ctx, m, 0, m.width, m.height, n * gap + (hash(i, 6) - 0.5) * 110 - d, 126 + 9 * hash(i, 7) + pass * 4, z, hash(i, 8) > 0.5);
    }
  }

  var farRow = row(far, 0), midRow = row(mids, 1), nearRow = row(nears, 2);

  /* a soft white puff, drawn once */
  var puff = document.createElement('canvas');
  puff.width = puff.height = 128;
  (function () {
    var p = puff.getContext('2d'), g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(0.45, 'rgba(255,255,255,.42)');
    g.addColorStop(0.8, 'rgba(255,255,255,.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
  })();
  function mist(ctx, W, d, loop, gap) {
    gap = gap || 330;
    var n, a = Math.floor((d - 260) / gap), b = Math.ceil((d + W + 260) / gap), i, w;
    for (n = a; n <= b; n++) {
      i = loop ? mod(n, loop) : n; w = 260 + 200 * hash(i, 11);
      ctx.drawImage(puff, n * gap + (hash(i, 12) - 0.5) * 160 - d - w / 2, 131 + 12 * hash(i, 13), w, 34);
    }
  }
  /* three far birds that cross now and then */
  function birds(ctx, W, d, t) {
    var span = Math.max(W, 900) + 260, x = mod(t * 11 - d + 420, span) - 80, i, bx, by, f, s;
    if (x > W + 60) return;
    ctx.strokeStyle = 'rgba(84,102,108,.5)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    for (i = 0; i < 3; i++) {
      s = 3.6 - i * 0.5;
      bx = x - i * 15 + (i === 2 ? 5 : 0);
      by = 74 + [0, 6, -4][i] + Math.sin(t * 0.7 + i * 1.9) * 1.6;
      f = Math.sin(t * (6.2 + i * 0.5) + i * 2) * Math.max(0.15, Math.sin(t * 0.6 + i));
      ctx.moveTo(bx - s, by - s * (0.35 + 0.5 * f));
      ctx.quadraticCurveTo(bx - s * 0.45, by - s * (0.45 + 0.2 * f), bx, by);
      ctx.quadraticCurveTo(bx + s * 0.45, by - s * (0.45 + 0.2 * f), bx + s, by - s * (0.35 + 0.5 * f));
    }
    ctx.stroke();
  }

  /* For phones: row n (0 far, 1 mid with its mist, 2 near) as a loop of still pictures for scene.js to slide.
     k: canvas pixels per unit. fit: turns a length into one that is a whole number of screen pixels. */
  function strip(n, W, k, fit) {
    if (!img[n]) return null;
    var gap = n ? fit(n === 1 ? MID_GAP : NEAR_GAP) : 0, w = n ? gap : fit(img[0].width * FAR_Z / 2), count = n ? Math.max(4, 2 * Math.ceil((W / gap + 1) / 2)) : 2, i, c, g, tiles = [], z;
    while (!n && w * count < W + w) count += 2;
    for (i = 0; i < count; i++) {
      c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.ceil((FOOT - TOP) * k); g = c.getContext('2d');
      g.setTransform(c.width / w, 0, 0, k, 0, -TOP * k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if (!n) { z = img[0].width / (2 * w); g.drawImage(img[0], (i % 2) * w * z, 0, w * z, img[0].height, 0, FAR_Y, w, img[0].height * FAR_Z); }
      else if (n === 1) { mids(g, w, i * w, count, gap); z = 2 * Math.round(count * gap / 660); mist(g, w, i * w, z, count * gap / z); }
      else nears(g, w, i * w, count, gap);
      tiles.push(c);
    }
    return { tiles: tiles, w: w, wide: w, top: TOP, h: c.height / k };
  }

  /* paint one row ahead of time */
  function warm(ctx, W, dist, i) { [farRow, midRow, nearRow][i](ctx, W, dist * [0.06, 0.14, 0.3][i], true); }

  function draw(ctx, W, H, dist, t) {
    if (!V.ready) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';           /* everything here is already at screen size */
    farRow(ctx, W, dist * 0.06);
    birds(ctx, W, dist * 0.05, t || 0);
    midRow(ctx, W, dist * 0.14); ctx.imageSmoothingEnabled = true;
    mist(ctx, W, dist * 0.17 - (t || 0) * 3);
    nearRow(ctx, W, dist * 0.3);
    ctx.restore();
  }
})();
