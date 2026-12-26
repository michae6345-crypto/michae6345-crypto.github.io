/* Fox: a cut-out rig baked from one painted sheet. Upper body is a single fixed drawing (so the head never
   jitters), the legs are 48 baked phases per stride drawn twice half a stride apart, scarf and tail trail behind. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  /* each record: atlas x, y, w, h, then left/top from the hip, all in atlas px (2 per CSS px) */
  var D = {"b":[[2,2,144,118,-32.53,-89.89]],"t":[[288,770,98,64,-112.44,-44.02],[562,770,98,63,-112.44,-43.02],[663,770,98,63,-112.44,-42.02],[204,843,98,62,-112.44,-41.02],[305,843,98,62,-112.44,-41.02],[406,843,98,62,-112.44,-41.02],[507,843,98,62,-112.44,-41.02],[764,770,98,63,-112.44,-42.02],[865,770,98,63,-112.44,-43.02],[2,843,98,63,-112.44,-43.02],[103,843,98,63,-112.44,-44.02],[389,770,98,64,-112.44,-44.02]],"s":[[391,909,74,41,-36.82,-66.68],[236,909,74,42,-36.82,-67.68],[2,909,75,44,-37.82,-68.68],[80,909,75,44,-37.82,-68.68],[608,843,75,45,-37.82,-69.68],[686,843,76,45,-38.82,-69.68],[765,843,76,45,-38.82,-69.68],[844,843,76,45,-38.82,-69.68],[923,843,75,45,-37.82,-69.68],[158,909,75,44,-37.82,-68.68],[313,909,75,42,-37.82,-66.68],[468,909,74,40,-36.82,-65.68],[622,909,74,39,-36.82,-64.68],[699,909,74,39,-36.82,-64.68],[776,909,74,39,-36.82,-64.68],[545,909,74,40,-36.82,-65.68]],"k":[[853,909,20,22,76.47,-52.89]],"l":[[639,2,54,105,-18.3,-9.8],[848,2,52,104,-19.3,-9.8],[151,123,50,102,-20.3,-9.8],[482,123,49,100,-21.3,-9.8],[676,123,48,99,-22.3,-9.8],[277,230,49,97,-24.3,-9.8],[665,230,49,96,-26.3,-9.8],[717,230,51,96,-29.3,-9.8],[771,230,52,96,-32.3,-9.8],[826,230,53,96,-35.3,-9.8],[329,230,55,97,-38.3,-9.8],[62,230,56,98,-40.3,-9.8],[727,123,57,99,-43.3,-9.8],[421,123,58,101,-45.3,-9.8],[204,123,58,102,-46.3,-9.8],[903,2,59,104,-48.3,-9.8],[509,2,60,106,-49.3,-9.8],[445,2,61,107,-50.3,-9.8],[149,2,62,108,-51.3,-9.8],[214,2,65,108,-55.3,-9.8],[282,2,73,108,-65.3,-9.8],[358,2,84,108,-76.3,-9.8],[2,123,90,104,-81.3,-9.8],[121,230,95,98,-86.3,-9.8],[285,332,97,93,-88.3,-9.8],[517,430,99,87,-89.3,-9.8],[116,522,101,83,-91.3,-9.8],[519,609,97,77,-86.3,-9.8],[348,693,90,73,-78.3,-9.8],[851,693,81,71,-67.3,-9.8],[2,770,70,70,-54.3,-9.8],[644,693,62,72,-41.3,-9.8],[2,693,64,74,-28.3,-9.8],[619,609,68,76,-18.3,-9.8],[374,609,75,78,-16.3,-10.8],[715,522,77,81,-14.3,-13.8],[565,522,81,82,-13.3,-14.8],[795,522,94,81,-13.3,-14.8],[892,522,103,81,-12.3,-13.8],[2,522,111,84,-12.3,-12.8],[619,430,115,87,-12.3,-11.8],[2,430,116,89,-12.3,-11.8],[515,332,113,92,-11.3,-11.8],[2,332,108,95,-11.3,-10.8],[787,123,102,99,-12.3,-10.8],[265,123,92,102,-13.3,-9.8],[696,2,79,105,-15.3,-9.8],[572,2,64,106,-16.3,-9.8],[95,123,53,104,-19.3,-9.8],[387,230,51,97,-22.3,-9.8],[113,332,52,95,-30.3,-9.8],[219,230,55,98,-38.3,-9.8],[360,123,58,102,-43.3,-9.8],[778,2,67,105,-55.3,-9.8],[892,123,86,99,-76.3,-9.8],[293,609,78,79,-64.3,-9.8],[441,693,64,73,-25.3,-9.8],[2,609,77,81,-14.3,-13.8],[121,430,102,89,-13.3,-10.8],[441,230,91,97,-13.3,-9.8],[2,230,57,99,-18.3,-9.8],[227,332,55,94,-21.3,-9.8],[631,332,55,92,-27.3,-9.8],[168,332,56,95,-34.3,-9.8],[535,230,59,97,-37.3,-9.8],[534,123,61,100,-44.3,-9.8],[598,123,75,100,-62.3,-9.8],[220,522,70,83,-53.3,-9.8],[709,693,64,72,-23.3,-9.8],[147,609,75,80,-15.3,-12.8],[226,430,87,89,-14.3,-9.8],[882,230,78,96,-14.3,-9.8],[385,332,61,93,-18.3,-9.8],[316,430,60,89,-20.3,-9.8],[379,430,59,88,-24.3,-9.8],[826,332,60,90,-29.3,-9.8],[762,332,61,91,-30.3,-9.8],[449,332,63,93,-35.3,-9.8],[597,230,65,97,-48.3,-9.8],[293,522,64,83,-41.3,-9.8],[935,693,64,71,-20.3,-9.8],[690,609,73,76,-15.3,-10.8],[441,430,73,88,-15.3,-9.8],[689,332,70,92,-15.3,-9.8],[737,430,65,85,-18.3,-9.8],[649,522,63,82,-19.3,-9.8],[82,609,62,81,-21.3,-9.8],[360,522,62,83,-24.3,-9.8],[425,522,63,83,-25.3,-9.8],[805,430,64,85,-27.3,-9.8],[889,332,64,90,-35.3,-9.8],[225,609,65,80,-31.3,-9.8],[75,770,66,69,-19.3,-9.8],[776,693,72,72,-16.3,-9.8],[491,522,71,83,-16.3,-9.8],[872,430,70,85,-16.3,-9.8],[766,609,67,75,-18.3,-9.8],[69,693,66,74,-18.3,-9.8],[508,693,65,73,-19.3,-9.8],[138,693,65,74,-20.3,-9.8],[206,693,66,74,-21.3,-9.8],[836,609,66,75,-21.3,-9.8],[452,609,64,78,-23.3,-9.8],[576,693,65,73,-22.3,-9.8],[217,770,68,67,-19.3,-9.8],[144,770,70,68,-17.3,-9.8],[275,693,70,74,-17.3,-9.8],[905,609,69,75,-17.3,-9.8],[490,770,69,64,-18.3,-9.8]]};
  var S = 0.305, TAU = Math.PI * 2;
  var STRIDE = 250 * S;       /* CSS px per full cycle (two steps): the planted foot moves exactly with the ground */
  var DUTY = 0.38;            /* share of the cycle each foot is planted */
  var MAXHZ = 3.4;            /* fastest leg cycle, so travelling does not strobe */
  var NP = 48, NB = 12, NS = 16, NT = 12;
  var CX = 5, CY = -56;           /* centre of the body, the pivot of the flip */
  var img = new Image(), far = null, phase = 0, lastT = NaN, lastD = 0, wind = 0;

  function hipH(p) { return S * (149 - 11 * Math.cos(2 * TAU * (p - 0.16))); }
  function smooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function wrap(p) { return p - Math.floor(p); }
  function put(ctx, src, r, x, y) { ctx.drawImage(src, r[0], r[1], r[2], r[3], x + r[4] / 2, y + r[5] / 2, r[2] / 2, r[3] / 2); }

  function step(s) {
    var dt = s.t - lastT, dd = s.dist - lastD;
    if (dt === 0 && dd === 0) return phase;
    if (!(dt > 0 && dt < 0.3) || Math.abs(dd) > 500) phase = wrap(s.dist / STRIDE);
    else phase = wrap(phase + dd / STRIDE * Math.min(1, MAXHZ * dt * STRIDE / Math.max(Math.abs(dd), 1e-6)));
    if (dt > 0 && dt < 0.3) wind = wrap(wind + dt * (1.9 + Math.min(1.6, Math.abs(s.v) / 500)));
    lastT = s.t; lastD = s.dist;
    return phase;
  }

  /* one leg; tuck 0..1 folds it. hip = height of the hip above the ground now */
  function leg(ctx, src, p, tuck, hip, off) {
    var i, f, l, dx = 0, y = -hip;
    if (tuck < 1 / 12) {
      f = p * NP; i = Math.round(f) % NP;
      if (p < DUTY) { dx = -(f - Math.round(f)) / NP * STRIDE; }
      if (tuck === 0) y = -hipH(i / NP);
    } else {
      dx = off * tuck; y -= off * tuck * 0.4;
      l = Math.round(tuck * 6);
      i = l > 5 ? NP + 5 * NB : NP + (l - 1) * NB + Math.round(p * NB) % NB;
    }
    put(ctx, src, D.l[i], dx, y);
  }

  function draw(ctx, s) {
    if (!fox.ready) return;
    var p = step(s), air = s.k > 0, k = air ? s.k : 0, flip = s.trick === 'front flip' || s.trick === 'flip';
    var tuck = 0, turn = 0, hip, sq = s.land > 0 ? s.land : 0, lean;
    var fast = Math.min(1, Math.max(0, (Math.abs(s.v) - 118) / 700)), t = s.t, a;
    if (air) {
      if (flip) { tuck = smooth(k / 0.24) * smooth((1 - k) / 0.24); turn = TAU * smooth((k - 0.06) / 0.88); }
      else tuck = 0.5 * smooth(k / 0.25) * smooth((1 - k) / 0.25);
    }
    hip = hipH(p);
    /* the ground tilts him with the hill; he leans into a climb and sits back on a descent */
    lean = -0.6 * (s.slope || 0) * (air ? 0.5 : 1) + 0.05 * fast;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (sq) { a = sq * sq * Math.sin(Math.min(1, (1 - sq) * 3 + 0.35) * Math.PI / 2); ctx.scale(1 + 0.09 * a, 1 - 0.15 * a); }
    /* the scene halves the tilt in the air: ease between the two so take-off and landing do not snap */
    if (air) ctx.rotate(0.5 * (s.slope || 0) * (1 - smooth(k / 0.22) * smooth((1 - k) / 0.22)));
    if (turn) { ctx.translate(CX, CY); ctx.rotate(turn); ctx.translate(-CX, -CY); }

    /* tail: trails the bob by a quarter step, curls under in the tuck */
    ctx.save();
    ctx.translate(-10.6, -hip - 3.6);
    ctx.rotate(0.5 * lean + 0.045 * Math.sin(2 * TAU * (p - 0.2)) + 0.02 * Math.sin(t * 2.3) + 0.05 * fast - 0.7 * (flip ? tuck : 0) - (air ? Math.max(-0.12, Math.min(0.12, (s.vy || 0) / 4000)) : 0));
    put(ctx, img, D.t[Math.floor(wrap(2 * p + 0.35) * NT) % NT], 10.6, 3.6);
    ctx.restore();

    leg(ctx, far, wrap(p + 0.5), tuck, hip, 5);
    leg(ctx, img, p, tuck, hip, 0);

    /* upper body: only the bob and a hint of pitch */
    ctx.translate(0, -hip);
    ctx.rotate(lean + 0.028 * Math.sin(2 * TAU * (p - 0.12)) + (flip ? 0.1 * tuck : 0));
    put(ctx, img, D.s[Math.floor(wind * NS) % NS], 0, 0);
    put(ctx, img, D.b[0], 0, 0);
    a = t % 3.7;
    if (a > 3.56 || (a > 1.3 && a < 1.42 && Math.floor(t / 3.7) % 3 === 1)) put(ctx, img, D.k[0], 0, 0);
    ctx.restore();
  }

  var fox = Crew.fox = { ready: false, back: 12, front: 24, top: 94, halfW: 56, tricks: ['front flip'], draw: draw };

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
