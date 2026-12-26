/* Elephant on a chopper. Painted sprites; wheels, chassis, head, ears and trunk are separate layers. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  // name: [atlas x, y, w, h, css x, css y]   (css origin = ground, midway between the contacts)
  var A = {
    bike: [0, 0, 547, 299, -103.572, -106.191],
    trum: [549, 0, 161, 187, -64.29, -143.558],
    wheel: [0, 301, 160, 160, -26.508, -26.508],
    blur: [162, 301, 160, 160, -26.508, -26.508],
    head: [324, 301, 136, 127, -60.776, -123.437],
    ear0: [462, 301, 102, 125, -79.3, -111.94],
    ear2: [566, 301, 144, 120, -96.227, -111.62],
    ear3: [0, 463, 122, 106, -84.729, -109.704],
    t10: [124, 463, 69, 106, -24.687, -125.353],
    t9: [195, 463, 69, 93, -24.368, -120.882],
    ear1: [266, 463, 141, 88, -93.033, -108.107],
    t7: [409, 463, 69, 81, -24.049, -117.05],
    t8: [480, 463, 69, 81, -24.049, -117.05],
    t3: [551, 463, 71, 80, -24.049, -116.73],
    t5: [624, 463, 70, 80, -24.049, -116.73],
    t6: [696, 463, 69, 80, -24.049, -116.73],
    t4: [0, 571, 69, 79, -24.049, -116.411],
    t1: [71, 571, 72, 78, -24.049, -116.092],
    t2: [145, 571, 72, 78, -24.049, -116.092],
    t0: [219, 571, 72, 77, -24.049, -115.772],
    far: [293, 571, 107, 51, -86.646, -118.647],
    lid: [402, 571, 40, 36, -40.337, -109.065]
  };
  var Q = 1 / 3.0, C = 0.319372, MID = 106.6063, GY = 420;
  var R = 25.294, REAR = -74.254, FRONT = 74.254, HUB = -R;
  function X(x) { return x * C - MID; }
  function Y(y) { return (y - GY) * C; }
  var NECKX = X(205), NECKY = Y(158), EARX = X(177), EARY = Y(100), EAR2X = X(167), EAR2Y = Y(101), FARX = X(160), FARY = Y(84);
  var PIPES = [[X(12), Y(334)], [X(20), Y(360)]];
  // trunk frames t0..t8 swing -0.14..0.14 rad around the painted pose, t9/t10 reach up for the trumpet
  var TRUNK = ['t8', 't7', 't6', 't5', 't4', 't3', 't2', 't1', 't0'];
  var TAU = Math.PI * 2, DEG = Math.PI / 180;
  var img = new Image(), lastDist = null, spinR = 0, spinF = 0;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function bump(x) { return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI); }
  function put(ctx, n) { var a = A[n]; ctx.drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2] * Q, a[3] * Q); }
  function turn(ctx, x, y, r) { ctx.translate(x, y); ctx.rotate(r); ctx.translate(-x, -y); }

  function wheel(ctx, x, y, ang, blur) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    if (blur < 1) put(ctx, 'wheel');
    if (blur > 0) { ctx.globalAlpha *= blur; put(ctx, 'blur'); }
    ctx.restore();
  }

  // 0 -> 1 -> 0 lift of the wheelie; the squat before and after is suspension
  function lift(p) {
    var u;
    if (p < 0.05) return 0;
    if (p < 0.34) { u = (p - 0.05) / 0.29; return 1.04 * smooth(Math.pow(u, 0.9)); }
    if (p < 0.66) { u = (p - 0.34) / 0.32; return 1.04 - 0.04 * smooth(u * 3) - 0.035 * Math.sin(u * TAU) * (1 - u); }
    if (p < 0.92) { u = (p - 0.66) / 0.26; return 1 - u * u * (2.2 - 1.2 * u); }
    return 0;
  }

  function puffs(ctx, s, A0, ca, sa) {
    var i, f, age, q, dx, dy, x, y, r, a0 = ctx.globalAlpha, life = 0.95, v = Math.min(Math.abs(s.v), 420);
    ctx.fillStyle = '#a9a49e';
    for (i = 0; i < 4; i++) {
      f = s.t / life + i / 4; f -= Math.floor(f);
      age = f * life;
      q = PIPES[i & 1]; dx = q[0] - REAR; dy = q[1] - HUB;
      x = REAR + dx * ca + dy * sa; y = HUB - dx * sa + dy * ca;
      x -= 2 + (10 + v * 0.13) * (1 - Math.pow(1 - f, 1.7));
      y -= 7 * f * f + Math.sin(i * 2.1 + age * 4) * 0.8 * f;
      r = 1.1 + 3.1 * Math.sqrt(f);
      ctx.globalAlpha = a0 * 0.42 * Math.min(1, f * 9) * (1 - f) * (1 - f * 0.4);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.moveTo(x + r * 0.35, y - r * 0.35); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.7, 0, TAU);
      ctx.moveTo(x - r * 0.05, y + r * 0.35); ctx.arc(x - r * 0.7, y + r * 0.35, r * 0.65, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = a0;
  }

  function draw(ctx, s) {
    if (!E.ready) return;
    var t = s.t, v = Math.abs(s.v), wh = s.trick === 'wheelie', p = wh ? s.p : 0;
    var up = wh ? lift(p) : 0, ang = 0.45 * up, ca = Math.cos(ang), sa = Math.sin(ang);
    var d, fast = smooth((v - 200) / 380), blur = smooth((v - 380) / 420), roar, k, n, a;

    // wheels roll by distance; off the ground the front one coasts down
    if (lastDist === null) { lastDist = s.dist; spinR = spinF = s.dist / R; }
    d = (s.dist - lastDist) / R; lastDist = s.dist;
    spinR = (spinR + d) % TAU;
    spinF = (spinF + d * (1 - 0.62 * clamp(up * 4))) % TAU;

    // suspension: chassis pivots on the front axle, so the rear sags or lifts
    var road = Math.sin(s.dist * 0.041) * 0.45 + Math.sin(s.dist * 0.097 + 1.3) * 0.25;
    var sag = road * Math.min(1, v / 90) + 3 * s.land - 1.1 * bump(s.k)
      + (wh ? 1.6 * bump(p / 0.16) + 2.6 * bump((p - 0.9) / 0.1) : 0);
    var shx = Math.sin(t * 57) * 0.13, shy = Math.sin(t * 71 + 1) * 0.2;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    puffs(ctx, s, ang, ca, sa);
    wheel(ctx, REAR, HUB, spinR + 2.2, blur);

    // wheelie: everything else turns about the rear axle, the tyre stays planted on its contact
    if (ang) turn(ctx, REAR, HUB, -ang);
    wheel(ctx, FRONT, HUB, spinF + ang, blur);
    turn(ctx, FRONT, HUB, -sag / (FRONT - REAR));
    ctx.translate(shx, shy);

    // trumpet pose sits inside the wheelie; head tips back into it and out of it
    roar = wh && p > 0.2 && p < 0.76;
    var tip = wh ? (roar ? 4.5 * (1 - smooth((p - 0.2) / 0.07)) + 4.5 * smooth((p - 0.7) / 0.06)
      : p <= 0.2 ? -5 * smooth((p - 0.09) / 0.11) : -5 * (1 - smooth((p - 0.76) / 0.12))) : 0;
    var nod = Math.sin(t * 2.3) * 0.75 + Math.sin(t * 1.07 + 2) * 0.55 + 1.6 * s.land - 1.2 * bump(s.k);
    if (roar) nod = Math.sin(t * 19) * 0.45;
    var hy = Math.sin(t * 2.3 + 0.8) * 0.28 + 0.5 * s.land;

    // ear angle in degrees: 0 hangs down, 16 half out, 36 streams back
    k = (t % 5.3) / 0.85;
    var ear = 2.2 * Math.sin(t * 2.3 - 0.9) + 1.2 * Math.sin(t * 5.1) + road * 1.5;
    if (k < 1) ear += 19 * Math.pow(Math.sin(k * TAU), 2) * (1 - 0.35 * k);
    ear += 15 * bump(s.k) - 5 * s.land;
    ear = ear * (1 - fast) + fast * (36 + 2.6 * Math.sin(t * 23) + 1.4 * Math.sin(t * 14.3));
    if (wh) ear += (18 - ear) * smooth(p < 0.5 ? p / 0.15 : (1 - p) / 0.15);

    if (ear > 27 && !roar) {
      ctx.save();
      turn(ctx, NECKX, NECKY, (nod + tip) * DEG); ctx.translate(0, hy);
      turn(ctx, FARX, FARY, ((ear - 36) * (ear < 34 ? 7 : 1) - (ear < 34 ? -12 : 0)) * DEG);
      put(ctx, 'far');
      ctx.restore();
    }
    put(ctx, 'bike');
    turn(ctx, NECKX, NECKY, (nod + tip) * DEG); ctx.translate(0, hy);
    if (roar) {
      put(ctx, 'trum');
      turn(ctx, EAR2X, EAR2Y, (3.5 * Math.sin(t * 13) + 1) * DEG);
      put(ctx, 'ear2');
    } else {
      put(ctx, 'head');
      a = t % 3.7;
      if ((wh && p > 0.17 && p < 0.79) || a < 0.13 || (a > 0.27 && a < 0.38 && t % 7.4 > 3.7)) put(ctx, 'lid');
      if (wh && p > 0.16 && p < 0.8) n = 't10';
      else if (wh && p > 0.115 && p < 0.84) n = 't9';
      else {
        a = 0.085 * Math.sin(t * 1.9) + 0.05 * Math.sin(t * 3.3 + 1) + (wh ? -0.12 * smooth(p * 8) : 0) - 0.07 * s.land + 0.05 * fast;
        n = TRUNK[Math.max(0, Math.min(8, Math.round(a / 0.035 + 4)))];
      }
      put(ctx, n);
      if (ear < 8) { n = 'ear0'; a = ear; } else if (ear < 27) { n = 'ear3'; a = ear - 16; } else { n = 'ear1'; a = ear - 36; }
      turn(ctx, EARX, EARY, a * DEG);
      put(ctx, n);
    }
    ctx.restore();
  }

  var E = Crew.elephant = {
    ready: false, back: -74.3, front: 74.3, top: 122, halfW: 100,
    tricks: ['wheelie'], draw: draw
  };
  img.onload = function () {
    if (img.decode) img.decode().then(ok, ok); else ok();
  };
  function ok() { E.ready = true; }
  img.src = Crew.src('elephant.webp');
})();
