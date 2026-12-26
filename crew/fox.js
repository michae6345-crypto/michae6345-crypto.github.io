/* Fox: a cut-out rig baked from one painted sheet. Upper body is a single fixed drawing (so the head never
   jitters), the legs are 32 baked phases per stride drawn twice half a stride apart, scarf and tail trail behind. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  /* each record: atlas x, y, w, h, then left/top from the hip, all in atlas px (2 per CSS px) */
  var D = {"b":[[2,2,144,118,-32.53,-89.89]],"t":[[351,472,98,63,-112.44,-42.31]],"s":[[235,547,74,41,-36.82,-66.68],[80,547,74,42,-36.82,-67.68],[845,472,75,44,-37.82,-68.68],[923,472,75,44,-37.82,-68.68],[452,472,75,45,-37.82,-69.68],[530,472,76,45,-38.82,-69.68],[609,472,76,45,-38.82,-69.68],[688,472,76,45,-38.82,-69.68],[767,472,75,45,-37.82,-69.68],[2,547,75,44,-37.82,-68.68],[157,547,75,42,-37.82,-66.68],[312,547,74,40,-36.82,-65.68],[466,547,74,39,-36.82,-64.68],[543,547,74,39,-36.82,-64.68],[620,547,74,39,-36.82,-64.68],[389,547,74,40,-36.82,-65.68]],"k":[[697,547,20,22,76.47,-52.89]],"l":[[336,2,76,98,-25.3,-9.8],[700,2,70,96,-24.3,-9.8],[828,2,66,94,-24.3,-9.8],[2,123,61,93,-24.3,-9.8],[349,123,56,92,-24.3,-9.8],[408,123,54,92,-25.3,-9.8],[66,123,54,93,-26.3,-9.8],[897,2,52,94,-26.3,-9.8],[773,2,52,96,-27.3,-9.8],[559,2,54,97,-29.3,-9.8],[216,2,56,99,-30.3,-9.8],[275,2,58,99,-31.3,-9.8],[149,2,64,100,-44.3,-9.8],[616,2,81,97,-63.3,-9.8],[804,123,92,88,-75.3,-9.8],[531,219,96,83,-79.3,-9.8],[829,219,98,80,-81.3,-9.8],[113,392,92,76,-75.3,-9.8],[692,392,84,73,-66.3,-9.8],[914,392,74,72,-55.3,-9.8],[2,472,64,72,-42.3,-9.8],[557,392,64,74,-29.3,-9.8],[208,392,68,76,-18.3,-9.8],[178,309,71,79,-17.3,-11.8],[930,219,73,80,-16.3,-12.8],[467,309,91,78,-17.3,-10.8],[698,309,104,77,-18.3,-9.8],[805,309,109,77,-19.3,-9.8],[2,392,108,77,-19.3,-9.8],[2,309,104,80,-19.3,-9.8],[142,219,99,86,-21.3,-9.8],[123,123,88,93,-23.3,-9.8],[415,2,64,98,-23.3,-9.8],[679,123,61,90,-22.3,-9.8],[743,123,58,89,-23.3,-9.8],[465,123,57,91,-24.3,-9.8],[214,123,60,93,-26.3,-9.8],[482,2,74,98,-56.3,-9.8],[525,123,85,91,-67.3,-9.8],[561,309,67,78,-46.3,-9.8],[779,392,64,73,-21.3,-9.8],[252,309,71,79,-17.3,-10.8],[244,219,88,86,-18.3,-9.8],[899,123,85,87,-19.3,-9.8],[613,123,63,91,-21.3,-9.8],[400,219,63,84,-20.3,-9.8],[630,219,62,83,-21.3,-9.8],[466,219,62,84,-22.3,-9.8],[335,219,62,85,-22.3,-9.8],[952,2,63,94,-41.3,-9.8],[277,123,69,93,-48.3,-9.8],[631,309,64,78,-34.3,-9.8],[69,472,65,70,-19.3,-9.8],[279,392,70,75,-17.3,-9.8],[2,219,67,87,-18.3,-9.8],[72,219,67,87,-19.3,-9.8],[109,309,66,80,-19.3,-9.8],[352,392,66,75,-19.3,-9.8],[624,392,65,74,-19.3,-9.8],[421,392,65,75,-19.3,-9.8],[489,392,65,75,-19.3,-9.8],[695,219,64,83,-26.3,-9.8],[762,219,64,83,-28.3,-9.8],[846,392,65,73,-23.3,-9.8],[209,472,67,67,-18.3,-9.8],[137,472,69,70,-17.3,-9.8],[326,309,68,79,-18.3,-9.8],[397,309,67,79,-18.3,-9.8],[279,472,69,64,-18.3,-9.8]]};
  var S = 0.305, TAU = Math.PI * 2;
  var STRIDE = 250 * S;       /* CSS px per full cycle (two steps): the planted foot moves exactly with the ground */
  var DUTY = 0.34;            /* share of the cycle each foot is planted */
  var MAXHZ = 3.4;            /* fastest leg cycle, so travelling does not strobe */
  var NP = 32, NB = 12, NS = 16;
  var CX = 5, CY = -56;           /* centre of the body, the pivot of the flip */
  var img = new Image(), far = null, phase = 0, lastT = NaN, lastD = 0;

  function hipH(p) { return S * (140 - 7.5 * Math.cos(2 * TAU * (p - 0.14))); }
  function smooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function wrap(p) { return p - Math.floor(p); }
  function put(ctx, src, r, x, y) { ctx.drawImage(src, r[0], r[1], r[2], r[3], x + r[4] / 2, y + r[5] / 2, r[2] / 2, r[3] / 2); }

  function step(s) {
    var dt = s.t - lastT, dd = s.dist - lastD;
    if (dt === 0 && dd === 0) return phase;
    if (!(dt > 0 && dt < 0.3) || Math.abs(dd) > 500) phase = wrap(s.dist / STRIDE);
    else phase = wrap(phase + dd / STRIDE * Math.min(1, MAXHZ * dt * STRIDE / Math.max(Math.abs(dd), 1e-6)));
    lastT = s.t; lastD = s.dist;
    return phase;
  }

  /* one leg; tuck 0..1 folds it. hip = height of the hip above the ground now */
  function leg(ctx, src, p, tuck, hip, off) {
    var i, f, l, dx = 0, y = -hip;
    if (tuck < 0.125) {
      f = p * NP; i = Math.round(f) % NP;
      if (p < DUTY) { dx = -(f - Math.round(f)) / NP * STRIDE; }
      if (tuck === 0) y = -hipH(i / NP);
    } else {
      dx = off * tuck; y -= off * tuck * 0.4;
      l = Math.round(tuck * 4);
      i = l > 3 ? NP + 3 * NB : NP + (l - 1) * NB + Math.round(p * NB) % NB;
    }
    put(ctx, src, D.l[i], dx, y);
  }

  function draw(ctx, s) {
    if (!fox.ready) return;
    var p = step(s), air = s.k > 0, k = air ? s.k : 0, flip = s.trick === 'front flip' || s.trick === 'flip';
    var tuck = 0, turn = 0, hip, sq = s.land > 0 ? s.land : 0, bob = Math.cos(2 * TAU * (p - 0.2));
    var fast = Math.min(1, Math.max(0, (Math.abs(s.v) - 118) / 700)), t = s.t, a;
    if (air) {
      if (flip) { tuck = smooth(k / 0.24) * smooth((1 - k) / 0.24); turn = TAU * smooth((k - 0.06) / 0.88); }
      else tuck = 0.5 * smooth(k / 0.25) * smooth((1 - k) / 0.25);
    }
    hip = hipH(p);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (sq) { a = sq * sq * Math.sin(Math.min(1, (1 - sq) * 3 + 0.35) * Math.PI / 2); ctx.scale(1 + 0.07 * a, 1 - 0.11 * a); }
    if (turn) { ctx.translate(CX, CY); ctx.rotate(turn); ctx.translate(-CX, -CY); }

    /* tail: trails the bob by a quarter step, curls under in the tuck */
    ctx.save();
    ctx.translate(-10.6, -hip - 3.6);
    ctx.rotate(0.055 * Math.sin(2 * TAU * (p - 0.2)) + 0.02 * Math.sin(t * 2.3) + 0.05 * fast - 0.7 * (flip ? tuck : 0) - (air ? Math.max(-0.12, Math.min(0.12, (s.vy || 0) / 4000)) : 0));
    put(ctx, img, D.t[0], 10.6, 3.6);
    ctx.restore();

    leg(ctx, far, wrap(p + 0.5), tuck, hip, 5);
    leg(ctx, img, p, tuck, hip, 0);

    /* upper body: only the bob and a hint of pitch */
    ctx.translate(0, -hip);
    ctx.rotate(0.012 * bob + (flip ? 0.1 * tuck : 0));
    a = wrap(t * (1.9 + 0) + 0.15);
    put(ctx, img, D.s[Math.floor(a * NS) % NS], 0, 0);
    put(ctx, img, D.b[0], 0, 0);
    a = t % 3.7;
    if (a > 3.56 || (a > 1.3 && a < 1.42 && Math.floor(t / 3.7) % 3 === 1)) put(ctx, img, D.k[0], 0, 0);
    ctx.restore();
  }

  var fox = Crew.fox = { ready: false, back: 12, front: 24, top: 90, halfW: 56, tricks: ['front flip'], draw: draw };

  img.onload = function () {
    /* the far leg is the same art in shade */
    var c = document.createElement('canvas'), x;
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(66,28,16,0.3)';
    x.fillRect(0, 0, c.width, c.height);
    far = c;
    fox.ready = true;
  };
  img.src = Crew.src('fox.webp');
})();
