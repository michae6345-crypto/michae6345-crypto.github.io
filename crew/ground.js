/* The hill the crew rides on: painted turf warped along y(x), plus the blades that stand in front of wheels and paws. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  var LAP = 2720, TAU = Math.PI * 2, BASE = 250;
  var TILE_LINE = 20;            // row in ground.webp (2x) that sits exactly on y(x)
  var LIFT = 40;                 // room above the highest crest for tall plants
  var TOP = 163 - LIFT;          // css y of the prebuilt lap's first row
  var PAD = 4;                   // css px of lap repeated at the end so the wrap never shows a seam
  var A = {oak:[2,2,196,206],w0:[201,2,60,80],p2:[264,2,44,74],fence:[2,211,428,72],s0:[433,211,36,66],w1:[2,286,48,65],p3:[53,286,46,63],d2:[102,286,30,62],p1:[135,286,42,58],b2:[180,286,30,55],w2:[213,286,42,55],s1:[258,286,36,54],T1:[297,286,56,53],d1:[356,286,26,48],q0:[385,286,26,46],p0:[414,286,34,44],b1:[451,286,22,44],T0:[2,354,40,43],c1:[45,354,42,42],T2:[90,354,38,41],d0:[131,354,30,39],c0:[164,354,34,38],q1:[201,354,24,36],b0:[228,354,28,35],c2:[259,354,34,32],t3:[296,354,40,30],t1:[339,354,34,29],t0:[376,354,30,27],t4:[409,354,20,23],t2:[432,354,22,20]};
  var FENCE = 1196, OAK = 1606;  // where along the lap the fence starts and the oak stands
  // hand-placed behind the ridge: sprite, x, root depth, size
  var RIDGE = [
    ['w0', 600, 7, 1], ['w1', 618, 7, 0.95], ['p2', 640, 7, 0.9], ['w2', 583, 7, 0.9], ['p1', 652, 7, 0.85], ['s0', 632, 7, 0.95],
    ['w1', 1188, 7, 0.95], ['s0', 1204, 7, 0.9], ['w2', 1418, 7, 1], ['d2', 1408, 7, 0.85], ['s1', 1570, 7, 0.9], ['d1', 1640, 7, 0.85],
    ['w0', 2486, 7, 0.95], ['w2', 2506, 7, 1], ['p2', 2466, 7, 0.85], ['d2', 2524, 7, 0.85], ['w1', 60, 7, 0.9], ['s0', 76, 7, 0.9], ['w2', 1960, 7, 0.95]
  ];
  var turf = new Image(), bits = new Image(), left = 2;
  var laps = [], PARTS = 2, PART = LAP / PARTS, S = 2, plants = [];   // the lap is kept in two halves: phones refuse very wide canvases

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

  var start = 0;                 // where on the lap the half being painted begins

  // a sprite with its foot at (x, y), repeated across the lap's ends
  function plant(g, name, x, foot, k, flip) {
    var r = A[name], w = r[2] / 2 * k, h = r[3] / 2 * k, i;
    for (i = -1; i <= 1; i++) {
      var px = x + i * LAP;
      if (px < start - 40 || px > start + PART + PAD + 40) continue;
      g.save();
      g.translate(px - start, foot - TOP);
      if (flip) g.scale(-1, 1);
      g.drawImage(bits, r[0], r[1], r[2], r[3], -w / 2, -h, w, h);
      g.restore();
    }
  }

  // paints half the lap. It is a list of small jobs, each a few milliseconds, so that nothing on the page stutters
  function build(part) {
    var W = (PART + PAD) * S, H = (BASE - TOP) * S, c = document.createElement('canvas'), g, at = part * PART, STEP = 512, a, jobs = [];
    c.width = W; c.height = H;
    g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (turf) for (a = 0; a < W; a += STEP) jobs.push(turfs.bind(null, g, at, a, Math.min(W, a + STEP)));
    else jobs.push(plain.bind(null, g, at));
    jobs.push(light.bind(null, g, at));
    if (bits) jobs.push(behind.bind(null, g, at), scatter.bind(null, g, at));
    jobs.push(function () { laps[part] = c; });
    return jobs;
  }

  // the painting didn't arrive: a plain green hill
  function plain(g, at) {
    g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = '#a9bf86'; g.beginPath(); g.moveTo(0, BASE - TOP);
    for (var x = 0; x <= PART + PAD; x += 4) g.lineTo(x, y(at + x) - TOP);
    g.lineTo(PART + PAD, BASE - TOP); g.fill();
  }

  function turfs(g, at, i, end) {

    // turf: one device column at a time, so the curve has no steps
    g.setTransform(1, 0, 0, 1, 0, 0);
    var tw = turf.width, th = turf.height, sc = S / 2, cw = 2 / S;
    for (; i < end; i++) {
      g.drawImage(turf, ((i + at * S) * cw) % tw, 0, cw, th, i, (y(at + (i + 0.5) / S) - TOP) * S - TILE_LINE * sc, 1, th * sc);
    }
  }

  function light(g, at) {
    var i, x, n, k, grad, rnd = stream(77);
    g.setTransform(S, 0, 0, S, 0, 0);

    // light: sun on the crests, cool shade in the dips
    g.globalCompositeOperation = 'source-atop';
    grad = g.createLinearGradient(-at, 0, LAP - at, 0);
    for (i = 0; i <= 136; i++) {
      k = crest(i * 20) - 0.5;
      grad.addColorStop(i / 136, k > 0 ? 'rgba(250,244,190,' + (k * 0.34).toFixed(3) + ')' : 'rgba(46,78,70,' + (-k * 0.36).toFixed(3) + ')');
    }
    g.fillStyle = grad; g.fillRect(0, 0, PART + PAD, BASE - TOP);
    // and broad, soft sweeps that follow the slope, so the meadow rolls toward you
    for (n = 0; n < 46; n++) {
      x = (n + rnd() * 0.8) * LAP / 46; k = 26 + rnd() * 66; i = 60 + rnd() * 80;
      var lit = n % 2, r = n % 4 < 2 ? 0.2 : 0.14;
      for (var e = -1; e <= 1; e++) {
        g.save(); g.translate(x + e * LAP - at, y(x) + k - TOP); g.rotate(slope(x)); g.scale(i, 9 + k * 0.16);
        grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        grad.addColorStop(0, (lit ? 'rgba(236,236,160,' : 'rgba(52,88,66,') + r + ')'); grad.addColorStop(1, lit ? 'rgba(236,236,160,0)' : 'rgba(52,88,66,0)');
        g.fillStyle = grad; g.fillRect(-1, -1, 2, 2); g.restore();
      }
    }
    seeds = rnd;

    // the worn line they ride along
    g.lineCap = 'butt';
    for (n = 0; n < 4; n++) {
      g.beginPath();
      for (x = -4; x <= PART + PAD + 4; x += 4) g[x > -4 ? 'lineTo' : 'moveTo'](x, y(at + x) + 5 - TOP);
      g.lineWidth = 10 - n * 2.4; g.strokeStyle = 'rgba(244,236,186,0.075)'; g.stroke();
    }
  }

  function behind(g, at) {
    var i, n, x, k, rnd = seeds;
    start = at;
    g.globalCompositeOperation = 'destination-over';
    // what stands behind the ridge line: tufts in patches, a few flowers, then the fence
    g.setTransform(S, 0, 0, S, 0, 0);
    for (x = 6; x < LAP; x += 8 + rnd() * 20) {
      k = 0.5 + 0.5 * Math.sin(x * TAU * 11 / LAP + 2) * Math.sin(x * TAU * 5 / LAP);
      if (rnd() < k * 0.8) plant(g, 'T' + (rnd() * 3 | 0), x, y(x) + 14, 0.6 + k * 0.26 + rnd() * 0.12, rnd() < 0.5);
      if (rnd() < 0.09) plant(g, 'bdbdb'.charAt(rnd() * 5) + (rnd() * 2 | 0), x + 7, y(x + 7) + 12, 0.8 + rnd() * 0.15, rnd() < 0.5);
    }
    for (i = 0; i < RIDGE.length; i++) { n = RIDGE[i]; plant(g, n[0], n[1], y(n[1]) + n[2], n[3], i % 2); }
    n = A.fence;
    for (i = 0; i < n[2] * S / 2; i++) {   // bent along the hill a column at a time, so the posts stay upright
      g.drawImage(bits, n[0] + i * 2 / S, n[1], 2 / S, n[3], FENCE + i / S - at, y(FENCE + i / S) + 6 - n[3] / 2 - TOP, 1 / S, n[3] / 2);
    }
    g.globalCompositeOperation = 'source-over';
    seeds = rnd;
  }

  var seeds;
  function scatter(g, at) {
    var i, x, n, k, rnd = seeds;
    start = at;
    // the slope, back to front: loose drifts of one flower at a time, small near the ridge and larger near the eye
    var beds = [], far = 11, near = 84, kinds = 'pdbpdbdpb';
    function bed(px, deep, name, s) { beds.push([mod(px), deep, name, s, rnd() < 0.5]); }
    for (x = 40, i = 0; x < LAP - 60; x += 74 + rnd() * 66, i++) {
      var kind = kinds.charAt(i % 9), many = 3 + rnd() * 5 | 0, mid = 24 + rnd() * 40;
      for (n = 0; n < many; n++) {
        var dx = (rnd() + rnd() - 1) * 62, deep = Math.min(near, Math.max(kind === 'p' ? 20 : far, mid + (rnd() + rnd() - 1) * 34));
        bed(x + dx, deep, kind === 'p' && rnd() < 0.2 ? 'q' + (rnd() * 2 | 0) : kind + (rnd() * (kind === 'p' ? 4 : 3) | 0), 1);
      }
    }
    for (x = 0; x < LAP; x += 26 + rnd() * 44) {
      k = rnd();
      bed(x, 40 + rnd() * 44, k < 0.34 ? 'c' + (rnd() * 3 | 0) : k < 0.72 ? 'T' + (rnd() * 3 | 0) : k < 0.84 ? 's' + (rnd() * 2 | 0) : 'd0', k < 0.34 ? 0.6 : 0.9);
    }
    beds.sort(function (a, b) { return a[1] - b[1]; });
    for (i = 0; i < beds.length; i++) {
      n = beds[i]; k = n[3] * (0.62 + n[1] / near * 0.5); x = y(n[0]) + n[1];
      if (n[2].charAt(0) !== 'T' && x - A[n[2]][3] / 2 * k > BASE - 17) continue;   // no flower is cut through by the bottom edge
      plant(g, n[2], n[0], x, k, n[4]);
    }
  }

  // front row: root depth below y(x), sprite, sway phase, size
  function sow() {
    var rnd = stream(4021), x = 3, r, bare = false;
    while (x < LAP - 6) {
      r = bare ? 1 : rnd();
      var name = r < 0.035 ? 'd0' : r < 0.07 ? 'b0' : 't' + (rnd() * 5 | 0);   // nothing red here: it reads as another wheel
      var flower = name.charAt(0) !== 't', b = A[name], k = flower ? 0.72 : 0.72 + rnd() * 0.26;
      var h = b[3] / 2 * k, above = flower ? 7.5 + rnd() * 1.5 : 6.6 + rnd() * 3;
      plants.push({ x: x, y: y(x) + h - above, r: b, w: b[2] / 2 * k, h: h, f: rnd() < 0.5 ? -1 : 1, p: rnd() * TAU, a: flower ? 0.1 : 0.14 });
      if (flower) { x += 3 + rnd() * 2; bare = true; continue; }   // blades always stand by a flower
      bare = false;
      x += rnd() < 0.2 ? 16 + rnd() * 12 : 6 + rnd() * 9;
    }
  }

  function loaded() {
    if (--left) return;
    var jobs = [], i;
    S = (window.devicePixelRatio || 1) > 1.25 ? 2 : 1;
    for (i = 0; i < PARTS; i++) jobs = jobs.concat(build(i));
    if (bits) jobs.push(sow);
    jobs.push(function () { G.ready = true; });
    jobs.forEach(function (j) { if (Crew.slow) Crew.slow(j); else j(); });
  }

  function draw(ctx, W, H, dist, t) {
    if (!G.ready) return;
    var d = mod(Math.round(dist * S) / S), x = 0, w, h = BASE - TOP, i, lap;
    if (d >= LAP) d -= LAP;
    i = Math.floor(d / PART); d -= i * PART;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (bits) for (h = A.oak, w = OAK - i * PART - d - LAP; w < W + 60; w += LAP) {   // the oak, rooted behind the crest
      if (w > -60) ctx.drawImage(bits, h[0], h[1], h[2], h[3], w - h[2] / 4, y(OAK) + 6 - h[3] / 2, h[2] / 2, h[3] / 2);
    }
    h = BASE - TOP;
    ctx.imageSmoothingEnabled = Math.abs(ctx.getTransform().a - S) > 0.002; ctx.imageSmoothingQuality = 'high';   // pixel for pixel when it can be
    while (x < W) {
      lap = laps[i % PARTS]; i++;
      w = Math.min(PART + PAD - d, W - x);
      ctx.drawImage(lap, d * S, 0, w * S, lap.height, x, TOP, w, h);
      if (H > BASE) ctx.drawImage(lap, d * S, lap.height - 2, w * S, 1, x, BASE - 0.5, w, H - BASE + 0.5);
      x += PART - d; d = 0;
    }
    butterflies(ctx, W, mod(dist), t || 0);   // before the riders, so they pass behind
    ctx.restore();
  }

  function front(ctx, W, H, dist, t) {
    if (!G.ready) return;
    var d = mod(Math.round(dist * S) / S), i, n, p, x, lean;
    t = t || 0;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    for (i = 0, n = plants.length; i < n; i++) {
      p = plants[i]; if (Crew.lite && i % 2 && p.a < .12 === false) continue; // half the blades on a slow machine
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

  // For phones: the hill, the oak and the front row of blades as still pictures for scene.js to slide
  function strips() {
    var fronts = [], i, j, p, c, g, r = A.oak, tree = null;
    for (i = 0; i < PARTS && bits; i++) {
      c = document.createElement('canvas'); c.width = laps[i].width; c.height = laps[i].height; g = c.getContext('2d');
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      for (j = 0; j < plants.length * 2; j++) {
        p = plants[j % plants.length]; var x = p.x + (j < plants.length ? 0 : LAP) - i * PART, lean = p.a * (Math.sin(p.x * .013) * .8 + Math.sin(p.p) * .35);
        if (x < -20 || x > PART + PAD + 20) continue;
        g.setTransform(p.f * S, 0, -lean * S, S, x * S, (p.y - TOP) * S);
        g.drawImage(bits, p.r[0], p.r[1], p.r[2], p.r[3], -p.w / 2, -p.h, p.w, p.h);
      }
      fronts.push(c);
    }
    if (bits) {
      tree = document.createElement('canvas'); tree.width = r[2]; tree.height = r[3];
      tree.getContext('2d').drawImage(bits, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
      tree = { c: tree, x: OAK - r[2] / 4, y: y(OAK) + 6 - r[3] / 2, w: r[2] / 2, h: r[3] / 2 };
    }
    return { hill: { tiles: laps, w: PART, wide: PART + PAD, top: TOP, h: BASE - TOP }, blades: { tiles: fronts, w: PART, wide: PART + PAD, top: TOP, h: BASE - TOP }, tree: tree };
  }

  // two pairs of butterflies, each keeping to its own patch: home x, height over the grass, phase, colour
  var FLIES = [[730, 34, 0, '#fbfaf2'], [752, 44, 2.1, '#f3dc83'], [1470, 32, 4, '#f3dc83'], [2560, 38, 1.2, '#fbfaf2'], [2584, 30, 5.2, '#fbfaf2']];
  function butterflies(ctx, W, d, t) {
    ctx.lineWidth = 0.55; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = '#6b7366';
    for (var i = 0; i < FLIES.length; i++) {
      var f = FLIES[i], q = t * 0.55 + f[2], wx = f[0] + 20 * Math.sin(q) + 7 * Math.sin(q * 2.7), x = mod(wx - d + 20) - 20;
      if (x > W + 10) continue;
      var up = y(wx) - f[1] - 7 * Math.sin(q * 1.7) - 2 * Math.sin(q * 6), open = 0.22 + 0.78 * Math.abs(Math.sin(t * 7.5 + f[2])), s;
      ctx.save(); ctx.translate(x, up); ctx.rotate(0.35 * Math.cos(q)); ctx.fillStyle = f[3];
      for (s = -1; s <= 1; s += 2) {
        ctx.beginPath(); ctx.moveTo(0, 0.3);
        ctx.bezierCurveTo(s * 1.6 * open, -4.6, s * 5.6 * open, -4.8, s * 4.9 * open, -1.6);
        ctx.quadraticCurveTo(s * 4.2 * open, 0.2, s * 0.4, 0.5);
        ctx.bezierCurveTo(s * 3.6 * open, 0.6, s * 4 * open, 3.4, s * 2 * open, 3.6);
        ctx.quadraticCurveTo(s * 0.7 * open, 3, 0, 0.9); ctx.fill(); ctx.stroke();
      }
      ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -1.6); ctx.lineTo(0, 2.4); ctx.stroke(); ctx.lineWidth = 0.55;
      ctx.restore();
    }
  }

  var G = Crew.ground = { ready: false, LAP: LAP, y: y, slope: slope, draw: draw, front: front, strips: strips, flies: function (ctx, W, dist, t) { ctx.save(); butterflies(ctx, W, mod(dist), t); ctx.restore(); } };
  [turf, bits].forEach(function (m) {
    m.onload = function () { if (m.decode) m.decode().then(loaded, loaded); else loaded(); };
  });
  turf.onerror = function () { turf = null; loaded(); };
  bits.onerror = function () { bits = null; loaded(); };
  turf.src = Crew.src('ground.webp');
  bits.src = Crew.src('ground-bits.webp');
})();
