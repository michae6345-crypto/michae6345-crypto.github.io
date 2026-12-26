/* The hill the crew rides on: painted turf warped along y(x), plus the blades that stand in front of wheels and paws. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  var LAP = 2720, TAU = Math.PI * 2, BASE = 250;
  var TILE_LINE = 20;            // row in ground.webp (2x) that sits exactly on y(x)
  var LIFT = 40;                 // room above the highest crest for tall plants
  var TOP = 163 - LIFT;          // css y of the prebuilt lap's first row
  var PAD = 4;                   // css px of lap repeated at the end so the wrap never shows a seam
  var A = {p2:[2,2,52,79],d2:[57,2,52,72],p1:[112,2,52,70],b2:[167,2,52,61],T1:[2,84,60,60],d1:[65,84,52,60],p0:[120,84,52,57],T0:[175,84,52,56],T2:[2,147,44,52],b1:[49,147,52,51],d0:[104,147,52,49],c1:[159,147,48,45],b0:[2,202,52,43],c0:[57,202,40,41],t3:[100,202,44,36],c2:[147,202,38,35],t0:[188,202,32,34],t1:[2,248,40,34],t2:[45,248,28,30],t4:[76,248,24,28]};
  var turf = new Image(), bits = new Image(), left = 2;
  var lap = null, S = 2, plants = [];

  function y(x) { return 190 + 20 * Math.sin(TAU * 3 * x / LAP) + 7 * Math.sin(TAU * 7 * x / LAP + 1.3); }
  function slope(x) {
    return Math.atan(20 * TAU * 3 / LAP * Math.cos(TAU * 3 * x / LAP) + 7 * TAU * 7 / LAP * Math.cos(TAU * 7 * x / LAP + 1.3));
  }
  // 0 in the dips, 1 on the crests
  function crest(x) { var c = (217 - y(x)) / 54; return c < 0 ? 0 : c > 1 ? 1 : c; }
  function mod(a) { return ((a % LAP) + LAP) % LAP; }

  // small repeatable random stream: the meadow is the same on every visit
  function stream(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  // a sprite with its foot at (x, y), repeated across the lap's ends
  function plant(g, name, x, foot, k, flip) {
    var r = A[name], w = r[2] / 2 * k, h = r[3] / 2 * k, i;
    for (i = -1; i <= 1; i++) {
      var px = x + i * LAP;
      if (px < -40 || px > LAP + PAD + 40) continue;
      g.save();
      g.translate(px, foot - TOP);
      if (flip) g.scale(-1, 1);
      g.drawImage(bits, r[0], r[1], r[2], r[3], -w / 2, -h, w, h);
      g.restore();
    }
  }

  function build() {
    var W = (LAP + PAD) * S, H = (BASE - TOP) * S, c = document.createElement('canvas'), g, i, x, grad, n, k, rnd = stream(77);
    c.width = W; c.height = H;
    g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';

    // turf: one device column at a time, so the curve has no steps
    g.setTransform(1, 0, 0, 1, 0, 0);
    var tw = turf.width, th = turf.height, sc = S / 2, cw = 2 / S;
    for (i = 0; i < W; i++) {
      g.drawImage(turf, (i * cw) % tw, 0, cw, th, i, (y((i + 0.5) / S) - TOP) * S - TILE_LINE * sc, 1, th * sc);
    }
    g.setTransform(S, 0, 0, S, 0, 0);

    // light: sun on the crests, cool shade in the dips
    g.globalCompositeOperation = 'source-atop';
    grad = g.createLinearGradient(0, 0, LAP, 0);
    for (i = 0; i <= 136; i++) {
      k = crest(i * 20) - 0.5;
      grad.addColorStop(i / 136, k > 0 ? 'rgba(250,244,190,' + (k * 0.34).toFixed(3) + ')' : 'rgba(46,78,70,' + (-k * 0.36).toFixed(3) + ')');
    }
    g.fillStyle = grad; g.fillRect(0, 0, LAP + PAD, BASE - TOP);

    // the worn line they ride along
    g.lineCap = 'butt';
    for (n = 0; n < 4; n++) {
      g.beginPath();
      for (x = 0; x <= LAP + PAD; x += 4) g[x ? 'lineTo' : 'moveTo'](x, y(x) + 5 - TOP);
      g.lineWidth = 10 - n * 2.4; g.strokeStyle = 'rgba(244,236,186,0.075)'; g.stroke();
    }
    g.globalCompositeOperation = 'destination-over';
    // tall tufts and flowers that stand behind the ridge line, thickest on the crests
    g.setTransform(S, 0, 0, S, 0, 0);
    for (x = 6; x < LAP; x += 9 + rnd() * 26) {
      k = crest(x);
      if (rnd() < 0.18 + k * 0.62) plant(g, 'T' + (rnd() * 3 | 0), x, y(x) + 13, 0.62 + k * 0.3 + rnd() * 0.14, rnd() < 0.5);
      if (rnd() < 0.05 + k * 0.2) plant(g, 'pdbdb'.charAt(rnd() * 5) + (1 + (rnd() * 2 | 0)), x + 7, y(x + 7) + 12, 0.85 + rnd() * 0.15, rnd() < 0.5);
    }
    g.globalCompositeOperation = 'source-over';

    // scattered through the slope, back to front
    var beds = [];
    for (x = 0; x < LAP; x += 15 + rnd() * 30) {
      var deep = 18 + rnd() * rnd() * 62, kind = rnd();
      beds.push([x, deep, kind < 0.22 ? 'c' + (rnd() * 3 | 0) : kind < 0.52 ? 'd' + (rnd() * 3 | 0) : kind < 0.8 ? 'b' + (rnd() * 3 | 0) : kind < 0.9 ? 'p' + (rnd() * 3 | 0) : 't' + (rnd() * 5 | 0), rnd()]);
    }
    beds.sort(function (a, b) { return a[1] - b[1]; });
    for (i = 0; i < beds.length; i++) {
      n = beds[i];
      k = n[2].charAt(0) === 'c' ? 0.5 + n[3] * 0.16 : 0.84 + n[1] / 80 * 0.2;
      plant(g, n[2], n[0], y(n[0]) + n[1], k, n[3] < 0.5);
    }

    lap = c;
  }

  // front row: root depth below y(x), sprite, sway phase, size
  function sow() {
    var rnd = stream(4021), x = 3, r, bare = false;
    while (x < LAP - 6) {
      r = bare ? 1 : rnd();
      var name = r < 0.055 ? 'd0' : r < 0.11 ? 'b0' : r < 0.13 ? 'p0' : 't' + (rnd() * 5 | 0);
      var flower = name.charAt(0) !== 't', b = A[name], k = flower ? 0.78 : 0.72 + rnd() * 0.26;
      var h = b[3] / 2 * k, above = flower ? 8.5 + rnd() * 2 : 6.6 + rnd() * 3;
      plants.push({ x: x, y: y(x) + h - above, r: b, w: b[2] / 2 * k, h: h, f: rnd() < 0.5 ? -1 : 1, p: rnd() * TAU, a: flower ? 0.1 : 0.14 });
      if (flower) { x += 3 + rnd() * 2; bare = true; continue; }   // blades always stand by a flower
      bare = false;
      x += rnd() < 0.2 ? 16 + rnd() * 12 : 6 + rnd() * 9;
    }
  }

  function loaded() {
    if (--left) return;
    S = (window.devicePixelRatio || 1) > 1.25 ? 2 : 1;
    build(); sow();
    G.ready = true;
  }

  function draw(ctx, W, H, dist) {
    if (!lap) return;
    var d = mod(Math.round(dist * S) / S), x = 0, w, h = lap.height / S;
    if (d >= LAP) d -= LAP;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    while (x < W) {
      w = Math.min(LAP + PAD - d, W - x);
      ctx.drawImage(lap, d * S, 0, w * S, lap.height, x, TOP, w, h);
      if (H > BASE) ctx.drawImage(lap, d * S, lap.height - 2, w * S, 1, x, BASE - 0.5, w, H - BASE + 0.5);
      x += LAP - d; d = 0;
    }
    ctx.restore();
  }

  function front(ctx, W, H, dist, t) {
    if (!lap) return;
    var d = mod(Math.round(dist * S) / S), i, n, p, x, lean;
    t = t || 0;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    for (i = 0, n = plants.length; i < n; i++) {
      p = plants[i];
      x = p.x - d; if (x < -20) x += LAP;
      for (; x < W + 20; x += LAP) {
        // a slow breeze crossing the hill, with a little flutter; the foot stays put, the tip leans
        lean = p.a * (Math.sin(t * 1.5 - p.x * 0.013) * 0.8 + Math.sin(t * 2.9 + p.p) * 0.35);
        ctx.transform(p.f, 0, -lean, 1, x, p.y);
        ctx.drawImage(bits, p.r[0], p.r[1], p.r[2], p.r[3], -p.w / 2, -p.h, p.w, p.h);
        ctx.transform(p.f, 0, lean * p.f, 1, -x * p.f - lean * p.f * p.y, -p.y);
      }
    }
    ctx.restore();
  }

  var G = Crew.ground = { ready: false, LAP: LAP, y: y, slope: slope, draw: draw, front: front };
  turf.onload = bits.onload = loaded;
  turf.src = Crew.src('ground.webp');
  bits.src = Crew.src('ground-bits.webp');
})();
