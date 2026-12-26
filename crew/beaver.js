/* The beaver: inked poses cut from one sheet, on a board whose roll was modelled from the painted one.
   Riding is a small paper puppet (tail, legs, shirt, head). A jump is another: drawn bodies over one pair of legs
   that never leave the deck, with arms that swing from the shoulder. It crouches on the ground, pops, floats, lands. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  // name: [x, y, w, h, origin x, origin y] in the atlas, two pixels to one CSS pixel
  var A = {A1:[1,1,180,177,99.87,173.54],B2:[183,1,181,171,100.86,166.5],A2:[366,1,181,170,99.87,166.54],D:[549,1,193,167,102.82,165.8],B1:[744,1,181,164,99.86,159.5],D1:[1,180,179,164,101.82,162.8],D2:[182,180,169,161,100.82,159.8],B:[353,180,182,156,99.86,152.5],u5:[537,180,161,153,91.51,157.44],u4:[700,180,166,149,93.51,156.44],u3:[1,346,171,146,95.51,155.44],u2:[174,346,171,145,95.86,154.5],u1:[347,346,176,141,97.86,153.5],u0:[525,346,182,138,99.86,152.5],head:[709,346,101,103,21.62,181.04],legs:[812,346,97,75,48.69,70.83],front:[911,346,86,72,38.33,70.83],torso:[1,494,142,72,62.96,117.57],fC:[145,494,62,70,5.38,60.01],aC:[209,494,70,66,57.06,52.61],shin:[281,494,47,63,43.76,68.86],legsB:[330,494,90,57,48.18,53.61],tail:[422,494,79,55,99.86,72.8],f4:[503,494,171,53,85.56,23.7],f10:[676,494,171,53,85.56,29.7],f16:[849,494,171,53,85.56,29.7],f22:[1,568,171,53,85.56,23.7],f3:[174,568,171,52,85.56,23.7],f9:[347,568,171,52,85.56,28.7],f15:[520,568,171,52,85.56,28.7],f21:[693,568,171,52,85.56,23.7],f5:[1,623,171,51,85.56,23.7],f17:[174,623,171,51,85.56,27.7],f8:[347,623,171,50,85.56,26.7],f11:[520,623,171,50,85.56,27.7],f20:[693,623,171,50,85.56,23.7],f23:[1,676,171,50,85.56,22.7],f2:[174,676,171,49,85.56,22.7],f14:[347,676,171,49,85.56,26.7],f6:[520,676,171,47,85.56,22.7],f18:[693,676,171,47,85.56,24.7],f12:[1,728,171,46,85.56,24.7],aD:[174,728,81,44,69.85,28.03],board:[257,728,171,44,85.68,42.6],f1:[430,728,171,44,85.56,21.7],f7:[603,728,171,44,85.56,22.7],f13:[776,728,171,44,85.56,22.7],f19:[1,776,171,44,85.56,21.7],hip:[174,776,43,41,39.34,68.86],fD:[219,776,65,31,8.35,16.7],shut:[286,776,25,26,-33.49,151.01],foot:[313,776,36,20,48.69,15.71],wheel:[351,776,18,18,9.19,9.19]};
  var DECK = 13.7, AXLE = 24.2, WHEEL = 4.25, PIVOT = 11.7;
  var img = new Image(), me = Crew.beaver = { ready: false, back: 24.2, front: 24.2, top: 104, halfW: 50, tricks: ['ollie', 'kickflip'], draw: draw };

  function put(c, n) { var a = A[n]; c.drawImage(img, a[0], a[1], a[2], a[3], -a[4] / 2, -a[5] / 2, a[2] / 2, a[3] / 2); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function ramp(x, a, b) { return ease((x - a) / (b - a)); }

  // a pose track: names, and the moment each is fully itself; swaps fall halfway between neighbours
  function track(list) { var n = [], k = [], i; for (i = 0; i < list.length; i += 2) { n.push(list[i]); k.push(list[i + 1]); } return { n: n, k: k }; }
  var TUCK = track(['A', 0, 'A1', .25, 'A2', .5, 'B2', .5, 'B1', .75, 'B', 1]);
  A.A = [0, 0, 0, 0, 0, 181.04];

  function pose(c, tr, u, sx, sy, s) {
    var k = tr.k, n = tr.n, i = 0, f, a, b, h, q;
    while (i < k.length - 2 && u >= k[i + 1]) i++;
    f = clamp((u - k[i]) / ((k[i + 1] - k[i]) || 1), 0, 1); a = n[i]; b = n[i + 1];
    h = A[a][5] + (A[b][5] - A[a][5]) * f; a = f < .5 ? a : b; q = h / A[a][5];
    c.save(); c.scale(sx / Math.sqrt(q), sy * q);
    if (a === 'A') ride(c, s, pushing(s) >= 0 || s.v > 240);
    else { c.rotate(leaning(s) * .8 * (1 - u)); if (a.charAt(0) === 'B') arm(c, 'fC', 15.7, -31.7 - (h - A.B[5]) * .4, LOW + .815, FORE); put(c, a); }
    c.restore();
  }
  function leaning(s) { return clamp(-s.slope * .42, -.16, .16); }

  // Arms are held as the direction they point: DOWN behind him, or LOW in front, and from there up and out.
  var DOWN = 2.43, LOW = .61, FORE = .66, HIP = 25.8;
  function arm(c, n, x, y, turn, len) {
    c.save(); c.translate(x, y); c.rotate(turn);
    if (len !== 1) { c.rotate(-.815); c.scale(len, .5 + len / 2); c.rotate(.815); }
    put(c, n); c.restore();
  }
  function reach(a) { return FORE + (1 - FORE) * clamp((LOW - a) / .7, 0, 1); }
  // m: 0 the crouch, 1 the cheer. leg: how far the legs are stretched or folded. tip: how the shoulders lean.
  function rider(c, m, leg, near, far, tip) {
    var n = m < .125 ? 'u0' : m < .375 ? 'u1' : m < .5 ? 'u2' : m < .625 ? 'u3' : m < .875 ? 'u4' : 'u5', wide = 1 / Math.sqrt(leg), q;
    c.save(); c.translate(0, -HIP * (leg - 1)); c.translate(-2, -HIP); c.rotate(tip); c.translate(2, HIP);
    q = 1 + (leg - 1) * .25; c.translate(0, -HIP); c.scale(1 / Math.sqrt(q), q * (A.u0[5] + (A.u5[5] - A.u0[5]) * m) / A[n][5]); c.translate(0, HIP);
    arm(c, 'fC', 15.7 + 3.2 * m, -31.7 - 4.5 * m, far + .815, reach(far)); put(c, n);
    c.restore();
    c.save(); c.scale(wide, leg); put(c, 'legsB'); c.restore();
    if (m >= .5) { c.save(); c.translate(0, -HIP * (leg - 1)); c.translate(-2, -HIP); c.rotate(tip); c.translate(2, HIP); arm(c, 'aC', -8.1 - 2.2 * m, -40.3 - 1.3 * m, near - 3.852, 1); c.restore(); }
  }
  // the leap over a spinning board. d: .5 nearly gathered, 1 at full stretch
  function leap(c, d, near, far, tip) {
    var n = d < .625 ? 'D2' : d < .875 ? 'D1' : 'D', h = (A.D2[5] + (A.D[5] - A.D2[5]) * (d * 2 - 1)) / A[n][5];
    c.save(); c.translate(0, -HIP); c.rotate(tip); c.translate(0, HIP); c.scale(1, h);
    arm(c, 'fD', 15.7 + 5.2 * d, -31.7 - 17 * d, far + .17, .7 + .3 * reach(far)); put(c, n);
    arm(c, 'aD', -8.1 - 5.7 * d, -40.3 - 7.4 * d, near - 3.37, 1); c.restore();
  }

  function wheels(c, s) {
    var i, fade = clamp((s.v - 260) / 420, 0, 1), a = s.dist / WHEEL % 6.2832;
    for (i = -1; i < 2; i += 2) {
      c.save(); c.translate(i * AXLE + .1, -WHEEL); c.globalAlpha *= 1 - fade * .8; c.rotate(a + i); put(c, 'wheel'); c.restore();
    }
  }
  function board(c, s, roll) {
    var f = Math.round(roll * 24) % 24;
    if (f) { c.save(); c.translate(0, -PIVOT); put(c, 'f' + f); c.restore(); } else { put(c, 'board'); wheels(c, s); }
  }

  // One push now and then, driven by distance so that the planted foot stays where it lands.
  var EVERY = 1240, FROM = 760, SET = 58, STEP = 17, BACK = 74, REACH = 12.7, missed = -1;
  function pushing(s) {
    if (s.v > 240 || s.v < 30) return -1;
    var x = s.dist % EVERY - FROM; return x > 0 && x < SET + STEP + BACK ? x : -1;
  }

  // still: a jump or a landing passing through. A foot caught on the ground hurries back, and that push is not taken up again.
  function ride(c, s, still) {
    var t = s.t, x = pushing(s), lean = leaning(s) + Math.sin(t * 1.3) * .012, dip = .9 + Math.sin(t * 3.1) * .8 + Math.abs(s.slope) * 5,
      dx = 0, dy = 0, turn = 0, f, g, w = 0;
    if (still) missed = Math.floor(s.dist / EVERY);
    if (x >= 0 && missed === Math.floor(s.dist / EVERY) && !(still && s.air > 0)) x = -1;
    if (x >= 0) {
      w = Math.min(ramp(x, 0, SET * .85), 1 - ramp(x, SET + STEP + 10, SET + STEP + BACK));
      if (x < SET) { f = x / SET; dx = 9 * ease(f); dy = -4.5 * Math.sin(Math.min(1, f * 1.7) * Math.PI) + REACH * ramp(f, .42, 1); turn = -.2 * Math.sin(f * Math.PI); }
      else if (x < SET + STEP) { f = (x - SET) / STEP; dx = 9 - (x - SET); dy = REACH; turn = .3 * ramp(f, .5, 1.6); dy -= turn * 2; }
      else { f = (x - SET - STEP) / BACK; g = ease(f); dx = (9 - STEP) * (1 - g) - 4 * Math.sin(Math.min(1, f * 2) * Math.PI) * (1 - f); dy = (REACH - .3) * (1 - ramp(f, .05, .62)) - 4 * Math.sin(f * Math.PI) * f; turn = (.14 + 1.1 * f) * (1 - ramp(f, .2, .8)); }
      if (still) { dx *= .5; dy *= .5; turn *= .5; w *= .5; }
      dip += 6.4 * w; lean += .1 * w;
    }
    c.save(); c.translate(-19.2, -20 + dip); c.rotate(Math.sin(t * 2.3) * .05 + Math.max(0, Math.sin(t * .9)) * Math.sin(t * 7.1) * .035 + lean * .5 - w * .1); c.translate(19.2, 20); put(c, 'tail'); c.restore();
    var sq = 1 - dip / 27.3;
    if (x < 0) { c.save(); c.scale(1, sq); put(c, 'legs'); c.restore(); }
    else {
      c.save(); c.scale(1, sq); put(c, 'front'); put(c, 'hip'); c.restore();
      // the shin turns about the hip and slides out from under the shirt; only a little of its reach is stretch
      var hx = -12.4, hy = -24.8, ax = -15.7, ay = -6.2, ux = ax + dx - hx, uy = ay + dy - hy - dip, was = Math.sqrt((ax - hx) * (ax - hx) + (ay - hy) * (ay - hy)),
        now = Math.sqrt(ux * ux + uy * uy), long = clamp(now / was, .7, 1.3), a0 = Math.atan2(ay - hy, ax - hx), a1 = Math.atan2(uy, ux);
      c.save(); c.translate(ax + dx, ay + dy); c.rotate(turn); c.translate(-ax, -ay); put(c, 'foot'); c.restore();
      c.save(); c.translate(ax + dx, ay + dy); c.rotate(a1); c.scale(long, 1 / Math.sqrt(Math.max(1, long))); c.rotate(-a0); c.translate(-ax, -ay); put(c, 'shin'); c.restore();
    }
    c.translate(-1.5, -27.3 + dip); c.rotate(lean); c.translate(1.5, 27.3);
    c.save(); c.translate(6, -51); c.rotate(Math.sin(t * 1.7 + 1) * .022 + Math.sin(t * 3.1 - .8) * .012 - lean * .45); c.translate(-6, 51);
    put(c, 'head');
    var b = t % 4.3; if (b > 2.9) b -= b > 3.2 && Math.floor(t / 4.3) % 3 === 0 ? 3.2 : 2.9; else b = 9;
    if (b < .12) put(c, 'shut');
    c.restore();
    put(c, 'torso');
  }

  var GO = .155; // the share of a jump spent gathering on the ground
  function draw(c, s) {
    if (!me.ready) return;
    var up = s.air > 0, k = up ? clamp(s.k, .001, 1) : 0, flip = s.trick === 'kickflip', q, h, m, d, leg, near, far, tilt, tip, roll, lift, land = up ? 0 : s.land || 0, sy;
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (up) {
      // our own flight inside the engine's: feet down until the pop, then the same height in less time.
      // The board lies along the hill at both ends and only halfway to it in the air.
      q = (k - GO) / (1 - GO); h = q > 0 ? s.air * q / k / (1 - GO) : 0;
      tilt = -(flip ? .46 : .54) * ramp(k, GO - .02, GO + .05) * (1 - ramp(k, flip ? .22 : .25, flip ? .31 : .41));
      h = Math.max(h, AXLE * Math.sin(-tilt) * (k < .3 ? 1 : 0));
      d = c.getTransform(); c.rotate(-Math.atan2(d.b, d.a)); c.translate(0, s.air - h);
      c.rotate(s.slope * (1 - .6 * ramp(k, GO, .4) * (1 - ramp(k, .72, .97))));
      if (!flip) tilt += .07 * ramp(k, .42, .6) * (1 - ramp(k, .75, .95));
      roll = lift = 0;
      if (flip) { roll = clamp((k - .235) / .5, 0, 1); roll += Math.sin(roll * 6.2832) * -.03; lift = 13 * ramp(k, .19, .3) * (1 - ramp(k, .7, .8)); }
      c.save(); c.rotate(tilt); board(c, s, roll); c.restore();
      c.rotate(tilt); c.translate(0, -DECK - lift);
      if (k < .1) { sy = k / .1; pose(c, TUCK, ease(sy), 1, 1, s); }
      else {
        leg = 1 - .1 * ramp(k, .09, .14) * (1 - ramp(k, .145, .165)) + .3 * ramp(k, .145, .2) * (1 - ramp(k, .22, .36)) + .15 * ramp(k, .8, .98);
        tip = .07 * ramp(k, .08, .14) * (1 - ramp(k, .15, .2)) - tilt * .55 - .07 * ramp(k, .22, .36) * (1 - ramp(k, .7, .95));
        far = LOW - ramp(k, .18, .35) * (flip ? .85 : 1.42);
        if (flip) {
          near = DOWN + 1.05 * ramp(k, .225, .35) + Math.sin(k * 26) * .06 * ramp(k, .35, .45) + .12 * ramp(k, .74, .86);
          far -= .2 * ramp(k, .74, .86) - Math.sin(k * 26 + 1) * .05 * ramp(k, .35, .45);
          if (k > .225 && k < .765) leap(c, .5 + .5 * ramp(k, .215, .3) * (1 - ramp(k, .69, .775)), near, far, tip);
          else rider(c, k < .5 ? .6 * ramp(k, .17, .25) : .5 + .5 * ramp(k, .755, .84), leg, near, far, tip);
        } else {
          near = DOWN + 1.42 * ramp(k, .255, .4) + Math.sin(k * 22) * .05 * ramp(k, .4, .5) - .25 * ramp(k, .7, .95);
          far += .25 * ramp(k, .7, .95) + Math.sin(k * 22 + 1) * .04 * ramp(k, .4, .5);
          rider(c, ramp(k, .17, .36), leg, near, far, tip);
        }
      }
    } else {
      board(c, s, 0); c.translate(0, -DECK);
      if (land > .01) {
        q = 1 - land;
        if (q < .5) {
          // the knees take it first, the arms come down after them
          leg = 1.15 - .35 * ramp(q, -.06, .17) + .2 * ramp(q, .2, .5);
          rider(c, 1 - ramp(q, .24, .47), leg, DOWN + 1.17 * (1 - ramp(q, .02, .34)), LOW - 1.17 * (1 - ramp(q, .02, .34)), .13 * ramp(q, 0, .17) * (1 - ramp(q, .22, .5)));
        } else { sy = 1 + .025 * Math.sin((q - .5) * 6.2832); pose(c, TUCK, 1 - ramp(q, .5, .92), 1 / Math.sqrt(sy), sy, s); }
      }
      else if (s.v > 330) pose(c, TUCK, clamp((s.v - 330) / 300, 0, 1), 1, 1 + Math.sin(s.t * 19) * .006, s);
      else ride(c, s);
    }
    c.restore();
  }

  img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(ok, ok); };
  function ok() { me.ready = true; }
  img.src = Crew.src('beaver.webp');
})();
