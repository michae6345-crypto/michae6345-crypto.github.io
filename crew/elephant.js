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
    h3: [0, 463, 109, 118, -63.651, -140.045, 0.5],
    h2: [111, 463, 110, 109, -63.012, -135.893, 0.5],
    ear3: [223, 463, 122, 106, -84.729, -109.704],
    t10: [347, 463, 69, 106, -24.687, -125.353],
    h1: [418, 463, 110, 102, -62.054, -132.38, 0.5],
    h0: [530, 463, 117, 95, -61.415, -128.866, 0.5],
    t9: [649, 463, 69, 93, -24.368, -120.882],
    ear1: [0, 583, 141, 88, -93.033, -108.107],
    t7: [143, 583, 69, 81, -24.049, -117.05],
    t8: [214, 583, 69, 81, -24.049, -117.05],
    t3: [285, 583, 71, 80, -24.049, -116.73],
    t5: [358, 583, 70, 80, -24.049, -116.73],
    t6: [430, 583, 69, 80, -24.049, -116.73],
    t4: [501, 583, 69, 79, -24.049, -116.411],
    e22: [572, 583, 93, 79, -93.672, -111.62, 0.5],
    t1: [667, 583, 72, 78, -24.049, -116.092],
    t2: [0, 673, 72, 78, -24.049, -116.092],
    t0: [74, 673, 72, 77, -24.049, -115.772],
    e00: [148, 673, 70, 77, -80.577, -110.662, 0.5],
    e21: [220, 673, 90, 75, -90.797, -110.343, 0.5],
    e01: [312, 673, 74, 73, -82.494, -110.024, 0.5],
    e20: [388, 673, 85, 73, -87.604, -110.024, 0.5],
    e30: [475, 673, 84, 67, -86.646, -109.065, 0.5],
    tB: [561, 673, 46, 66, -24.368, -123.118, 0.5],
    e31: [609, 673, 89, 64, -88.881, -108.746, 0.5],
    e32: [0, 753, 91, 62, -90.797, -108.427, 0.5],
    tA: [93, 753, 46, 59, -24.368, -118.966, 0.5],
    far: [141, 753, 107, 51, -86.646, -118.647],
    lid: [250, 753, 40, 36, -40.337, -109.065]
  };
  var Q = 1 / 3.0, C = 0.319372, MID = 106.6063, GY = 420;
  var R = 25.294, REAR = -74.254, FRONT = 74.254, HUB = -R;
  function X(x) { return x * C - MID; }
  function Y(y) { return (y - GY) * C; }
  var NECKX = X(205), NECKY = Y(158), EARX = X(177), EARY = Y(100), EAR2X = X(167), EAR2Y = Y(101), FARX = X(160), FARY = Y(84);
  var PIPES = [[X(12), Y(334)], [X(20), Y(360)]];
  // trunk frames t0..t8 swing -0.14..0.14 rad around the painted pose, t9/t10 reach up for the trumpet
  var TRUNK = ['t8', 't7', 't6', 't5', 't4', 't3', 't2', 't1', 't0'];
  // ears: [angle it was painted at, sprite]; the ones between the paintings are bent from their neighbours
  var EARS = [[0, 'ear0'], [5.3, 'e00'], [10.7, 'e01'], [16, 'ear3'], [21, 'e30'], [26, 'e31'], [31, 'e32'], [36, 'ear1']];
  // the trumpet: grin and trunk open up over a handful of in-betweens
  var SHOUT = ['', 'h0', 'h1', 'h2', 'h3', 'trum'], SHOUTEAR = ['ear3', 'e20', 'e21', 'e21', 'e22', 'ear2'];
  var TAU = Math.PI * 2, DEG = Math.PI / 180;
  var img = new Image(), lastDist = null, spinR = 0, spinF = 0, clouds = null;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function bump(x) { return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI); }
  function put(ctx, n) { var a = A[n]; ctx.drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2] * (a[6] || Q), a[3] * (a[6] || Q)); }
  function turn(ctx, x, y, r) { ctx.translate(x, y); ctx.rotate(r); ctx.translate(-x, -y); }

  function wheel(ctx, x, y, ang, blur) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    if (blur < 1) put(ctx, 'wheel');
    if (blur > 0) { ctx.globalAlpha *= blur; put(ctx, 'blur'); }
    ctx.restore();
  }

  // three little inked clouds, drawn once
  function cloud(n) {
    var c = document.createElement('canvas'), x, i, p, B = [
      [[0, 0, 7], [-6, 2, 5], [6, 2, 5.4], [1, -5, 5], [-3, 5, 4]],
      [[0, 1, 7], [-6, -1, 5.4], [5, -3, 5], [6, 4, 4.4], [-2, 6, 4.4]],
      [[0, 0, 6.6], [-5, -4, 4.8], [4, -5, 4.8], [7, 1, 4.6], [-6, 4, 4.6], [2, 5, 5]]][n];
    c.width = c.height = 96; x = c.getContext('2d'); x.translate(48, 48); x.scale(3.6, 3.6);
    function blobs(grow, dx, dy, col) {
      x.fillStyle = col; for (i = 0; i < B.length; i++) { p = B[i]; x.beginPath(); x.arc(p[0] + dx, p[1] + dy, p[2] + grow, 0, TAU); x.fill(); }
    }
    blobs(.55, 0, 0, '#6b645e'); blobs(-.25, 0, 0, '#cfc7bd'); x.globalCompositeOperation = 'source-atop'; blobs(-1.7, -.7, -1.2, '#f1ece3');
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(107,100,94,.6)'; x.lineWidth = .6; x.lineCap = 'round';
    p = B[0]; x.beginPath(); x.arc(p[0] - 1, p[1] + 1, 3.6, .5, 2.6); x.stroke();
    return c;
  }

  // Exhaust: each puff pops out of a pipe, swells, tumbles and is left behind on the road.
  function puffs(ctx, s) {
    var i, n, f, age, q, x, y, r, a0 = ctx.globalAlpha, life = 1.05, v = Math.min(Math.abs(s.v), 460);
    if (!clouds) clouds = [cloud(0), cloud(1), cloud(2)];
    for (i = 0; i < 4; i++) {
      f = s.t / life + i / 4; n = Math.floor(f); f -= n; age = f * life;
      q = PIPES[i & 1]; x = q[0]; y = q[1];
      x -= 3 + (15 + v * .16) * (1 - Math.pow(1 - f, 1.7));
      y -= 11 * f * f + Math.sin(i * 2.1 + age * 4) * .8 * f;
      r = (1.9 + 5.2 * Math.sqrt(f)) * (1 + .18 * Math.sin(n * 2.4 + i));
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(n + i * 1.7) * .8 - age * .7);
      ctx.globalAlpha = a0 * .92 * Math.min(1, f * 12) * Math.min(1, (1 - f) * 1.9);
      ctx.drawImage(clouds[(n + i) % 3], -r, -r, 2 * r, 2 * r); ctx.restore();
    }
  }

  // The turbo: ink-edged fire out of both pipes. s.fire says which colour came up, s.boost how hard it burns (0..1)
  var FIRE = [
    { ink: '#5a1a12', c: ['#cf3a1e', '#f58a1f', '#ffe48c'], len: 42, w: 12.5 },
    { ink: '#15295c', c: ['#2459cf', '#4cabf2', '#e2f7ff'], len: 52, w: 14 },
    { ink: '#331254', c: ['#6b28bd', '#b75cf0', '#fdeaff'], len: 66, w: 16 }];
  function tongue(ctx, len, w, t, n) {
    var a = Math.sin(t * 31 + n * 2.1) * w * .22, b = Math.sin(t * 23 + n * 3.7) * w * .34;
    ctx.beginPath(); ctx.moveTo(1, -w * .28);
    ctx.bezierCurveTo(-len * .2, -w * .78, -len * .42, -w * .5 + a, -len * .58, -w * .3 + a);
    ctx.quadraticCurveTo(-len * .72, -w * .52 + a, -len * .84, -w * .42 + b);   // an upper lick peels off
    ctx.quadraticCurveTo(-len * .74, -w * .16 + a, -len, b * .8);
    ctx.quadraticCurveTo(-len * .7, w * .22 + a, -len * .76, w * .5 + a);         // and a lower one
    ctx.quadraticCurveTo(-len * .52, w * .24 + a, -len * .36, w * .5);
    ctx.bezierCurveTo(-len * .24, w * .68, -len * .1, w * .5, 1, w * .28); ctx.closePath();
  }
  function fire(ctx, s) {
    var f = FIRE[s.fire], t = s.t, k = s.boost, i, j, q, len, w, u, r, z;
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    for (i = 0; i < 2; i++) {
      q = PIPES[i]; len = f.len * k * (i ? .82 : 1) * (1 + .1 * Math.sin(t * 41 + i * 2) + .07 * Math.sin(t * 67 + i)); w = f.w * (.45 + .55 * k) * (i ? .85 : 1);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(.05 + .03 * Math.sin(t * 17 + i));
      tongue(ctx, len, w, t, i); ctx.strokeStyle = f.ink; ctx.lineWidth = 1.5; ctx.stroke();
      for (j = 0; j < 3; j++) { tongue(ctx, len * [1, .7, .4][j], w * [1, .66, .36][j], t + j * .05, i); ctx.fillStyle = f.c[j]; ctx.fill(); }
      ctx.restore();
    }
    // sparks thrown behind; the rare one throws little stars
    ctx.strokeStyle = f.ink; ctx.lineWidth = .6;
    for (i = 0; i < 5 + s.fire * 3; i++) {
      u = t * (2.1 + i % 3 * .4) + i * .37; j = Math.floor(u); u -= j; z = Math.sin(j * 12.9 + i * 78.2) * 43758.5; z -= Math.floor(z);
      r = (1 - u) * (1.1 + z * 1.2) * k; if (r < .25) continue;
      ctx.save(); ctx.translate(PIPES[0][0] - f.len * .5 - u * (34 + z * 40), PIPES[0][1] + 3 + (z - .5) * 20 - u * 9 * z);
      ctx.fillStyle = f.c[1 + (i & 1)]; ctx.beginPath();
      if (s.fire === 2) { ctx.rotate(u * 4 + i); for (j = 0; j < 8; j++) ctx.lineTo(Math.cos(j * TAU / 8) * r * (j & 1 ? .8 : 2.4), Math.sin(j * TAU / 8) * r * (j & 1 ? .8 : 2.4)); ctx.closePath(); }
      else ctx.arc(0, 0, r, 0, TAU);
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  function draw(ctx, s) {
    if (!E.ready) return;
    var t = s.t, v = Math.abs(s.v), burn = s.boost || 0;
    var d, fast = smooth((v - 200) / 380), blur = smooth((v - 380) / 420), roar, m, k, n, a, e;

    // wheels roll by distance
    if (lastDist === null) { lastDist = s.dist; spinR = spinF = s.dist / R; }
    d = (s.dist - lastDist) / R; lastDist = s.dist;
    spinR = (spinR + d) % TAU;
    spinF = (spinF + d) % TAU;

    // suspension: chassis pivots on the front axle, so the rear sags or lifts
    var road = Math.sin(s.dist * 0.041) * 0.45 + Math.sin(s.dist * 0.097 + 1.3) * 0.25;
    var sag = road * Math.min(1, v / 90) * (1 - .5 * fast) + 3 * s.land - 1.1 * bump(s.k) + 2.4 * burn;   // it squats under power
    var shx = Math.sin(t * 57) * (0.13 + .3 * burn), shy = Math.sin(t * 71 + 1) * 0.2;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (burn < .15) puffs(ctx, s);
    wheel(ctx, REAR, HUB, spinR + 2.2, blur);

    wheel(ctx, FRONT, HUB, spinF, blur);
    turn(ctx, FRONT, HUB, -sag / (FRONT - REAR));
    ctx.translate(shx, shy);

    if (burn > .02) fire(ctx, s);

    // the rarest fire is worth a trumpet: 0 shut, 1 full blast
    roar = s.fire === 2 ? smooth((burn - .35) / .5) : 0;
    m = Math.round(roar * 5);
    var nod = Math.sin(t * 2.3) * 0.75 + Math.sin(t * 1.07 + 2) * 0.55 + 1.6 * s.land - 1.2 * bump(s.k);
    nod = nod * (1 - roar) + roar * Math.sin(t * 19) * 0.45;
    var hy = Math.sin(t * 2.3 + 0.8) * 0.28 + 0.5 * s.land;

    // ear angle in degrees: 0 hangs down, 16 half out, 36 streams back
    k = (t % 5.3) / 0.85;
    var ear = 2.2 * Math.sin(t * 2.3 - 0.9) + 1.2 * Math.sin(t * 5.1) + road * 1.5;
    if (k < 1) ear += 19 * Math.pow(Math.sin(k * TAU), 2) * (1 - 0.35 * k);
    ear += 15 * bump(s.k) - 5 * s.land;
    ear = ear * (1 - fast) + fast * (36 + 2.6 * Math.sin(t * 23) + 1.4 * Math.sin(t * 14.3));
    ear += (18 - ear) * roar;

    if (ear > 27 && !m) {
      ctx.save();
      turn(ctx, NECKX, NECKY, nod * DEG); ctx.translate(0, hy);
      turn(ctx, FARX, FARY, ((ear - 36) * (ear < 34 ? 7 : 1) - (ear < 34 ? -12 : 0)) * DEG);
      put(ctx, 'far');
      ctx.restore();
    }
    put(ctx, 'bike');
    turn(ctx, NECKX, NECKY, nod * DEG); ctx.translate(0, hy);
    if (m) {
      put(ctx, SHOUT[m]);
      a = m / 5;
      turn(ctx, EARX + (EAR2X - EARX) * a, EARY + (EAR2Y - EARY) * a, ((ear - 16) * (1 - a) + a * (3.5 * Math.sin(t * 13) + 1)) * DEG);
      put(ctx, SHOUTEAR[m]);
    } else {
      put(ctx, 'head');
      // blink: lid half way for a frame or two on the way down and up
      a = t % 3.7; e = a < 0.15 ? Math.min(a, 0.15 - a) : t % 7.4 > 3.7 && a > 0.28 && a < 0.42 ? Math.min(a - 0.28, 0.42 - a) : -1;
      if (e >= 0) {
        if (e < 0.03) {
          k = A.lid; a = k[5] + k[3] * Q * 0.4;
          ctx.save(); ctx.beginPath(); ctx.rect(k[4], k[5], k[2] * Q, a - k[5]); ctx.clip(); put(ctx, 'lid'); ctx.restore();
          ctx.strokeStyle = '#1e1720'; ctx.lineWidth = 0.65; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(k[4] + 3.2, a + 0.6); ctx.quadraticCurveTo(k[4] + 6.4, a - 1, k[4] + 9.6, a + 0.2); ctx.stroke();
        } else put(ctx, 'lid');
      }
      if (s.fire === 2 && burn > .12) n = burn < .2 ? 'tA' : burn < .28 ? 't9' : burn < .34 ? 'tB' : 't10';
      else {
        a = 0.085 * Math.sin(t * 1.9) + 0.05 * Math.sin(t * 3.3 + 1) - 0.07 * s.land + 0.05 * fast;
        n = TRUNK[Math.max(0, Math.min(8, Math.round(a / 0.035 + 4)))];
      }
      put(ctx, n);
      for (k = 0; k < 7 && ear > (EARS[k][0] + EARS[k + 1][0]) / 2; k++);
      turn(ctx, EARX, EARY, (ear - EARS[k][0]) * DEG);
      put(ctx, EARS[k][1]);
    }
    ctx.restore();
  }

  var E = Crew.elephant = {
    ready: false, back: -74.3, front: 74.3, top: 122, halfW: 100,
    draw: draw
  };
  img.onload = function () {
    if (img.decode) img.decode().then(ok, ok); else ok();
  };
  function ok() { E.ready = true; }
  img.src = Crew.src('elephant.webp');
})();
