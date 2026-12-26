(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  var names = ['valley-far.webp', 'valley-mid.webp', 'valley-near.webp'], img = [], left = 3;
  var V = Crew.valley = { ready: false, draw: draw };
  names.forEach(function (n, i) {
    var m = img[i] = new Image();
    m.onload = function () {
      function done() { if (!--left) V.ready = true; }
      if (m.decode) m.decode().then(done, done); else done();
    };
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

  var strip = null;
  function far(ctx, W, d) {
    /* one continuous strip read at a sliding offset, so no join is ever drawn */
    var tile = img[0].width, i, g, n = Math.ceil(W / FAR_Z / tile) + 1;
    if (!strip || strip.width < n * tile) {
      strip = document.createElement('canvas');
      strip.width = n * tile;
      strip.height = img[0].height;
      g = strip.getContext('2d');
      for (i = 0; i < n; i++) g.drawImage(img[0], i * tile, 0);
    }
    ctx.drawImage(strip, mod(d / FAR_Z, tile), 0, W / FAR_Z, strip.height, 0, FAR_Y, W, strip.height * FAR_Z);
  }
  function mids(ctx, W, d) {
    var a = Math.floor((d - 340) / MID_GAP), b = Math.ceil((d + W + 340) / MID_GAP), i, r, s, z;
    for (i = a; i <= b; i++) {
      s = MID[mod(i, 2)]; r = hash(i, 1);
      z = MID_Z * (0.9 + 0.22 * hash(i, 2));
      hill(ctx, img[1], s[0], s[1], s[2], i * MID_GAP + (r - 0.5) * 90 - d, 112 + 8 * hash(i, 3), z, hash(i, 4) > 0.5);
    }
  }
  function nears(ctx, W, d) {
    var m = img[2], a = Math.floor((d - 460) / NEAR_GAP), b = Math.ceil((d + W + 460) / NEAR_GAP), pass, i, z;
    for (pass = 0; pass < 2; pass++) for (i = a; i <= b; i++) {
      if (mod(i, 2) !== pass) continue;
      z = NEAR_Z * (0.9 + 0.24 * hash(i, 5));
      hill(ctx, m, 0, m.width, m.height, i * NEAR_GAP + (hash(i, 6) - 0.5) * 110 - d, 126 + 9 * hash(i, 7) + pass * 4, z, hash(i, 8) > 0.5);
    }
  }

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
  function mist(ctx, W, d) {
    var gap = 330, a = Math.floor((d - 260) / gap), b = Math.ceil((d + W + 260) / gap), i, w;
    for (i = a; i <= b; i++) {
      w = 260 + 200 * hash(i, 11);
      ctx.drawImage(puff, i * gap + (hash(i, 12) - 0.5) * 160 - d - w / 2, 131 + 12 * hash(i, 13), w, 34);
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

  function draw(ctx, W, H, dist, t) {
    if (!V.ready) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    far(ctx, W, dist * 0.06);
    birds(ctx, W, dist * 0.05, t || 0);
    mids(ctx, W, dist * 0.14);
    mist(ctx, W, dist * 0.17 - (t || 0) * 3);
    nears(ctx, W, dist * 0.3);
    ctx.restore();
  }
})();
