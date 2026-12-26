/* The beaver: inked poses cut from one sheet, on a board whose roll was modelled from the painted one.
   Riding is a small paper puppet (tail, legs, shirt, head); jumps step through drawn poses and in-betweens,
   with the height eased continuously so that no swap shows. */
(function () {
  'use strict';
  var Crew = window.Crew = window.Crew || {};
  // name: [x, y, w, h, origin x, origin y] in the atlas, two pixels to one CSS pixel
  var A = {A1:[1,1,180,177,99.87,173.54],B2:[183,1,181,171,100.86,166.5],A2:[366,1,180,170,99.87,166.54],D:[548,1,201,167,102.82,165.8],B1:[751,1,181,164,99.86,159.5],D1:[1,180,205,164,101.82,162.8],b2:[208,180,171,163,95.86,154.5],b1:[381,180,176,161,97.86,153.5],D2:[559,180,210,161,100.82,159.8],C:[771,180,186,160,91.51,157.44],C1:[1,346,190,158,93.51,156.44],E:[193,346,192,157,98.87,152.52],B:[387,346,182,156,99.86,152.5],C2:[571,346,194,156,95.51,155.44],E2:[767,346,199,155,99.87,152.52],head:[1,506,101,103,21.62,181.04],legs:[104,506,97,75,48.69,70.83],front:[203,506,86,72,38.33,70.83],torso:[291,506,142,72,62.96,117.57],shin:[435,506,47,63,43.76,68.86],tail:[484,506,79,55,99.86,72.8],f4:[565,506,171,53,85.56,23.7],f10:[738,506,171,53,85.56,29.7],f16:[1,611,171,53,85.56,29.7],f22:[174,611,171,53,85.56,23.7],f3:[347,611,171,52,85.56,23.7],f9:[520,611,171,52,85.56,28.7],f15:[693,611,171,52,85.56,28.7],f21:[1,666,171,52,85.56,23.7],f5:[174,666,171,51,85.56,23.7],f17:[347,666,171,51,85.56,27.7],f8:[520,666,171,50,85.56,26.7],f11:[693,666,171,50,85.56,27.7],f20:[1,720,171,50,85.56,23.7],f23:[174,720,171,50,85.56,22.7],f2:[347,720,171,49,85.56,22.7],f14:[520,720,171,49,85.56,26.7],f6:[693,720,171,47,85.56,22.7],f18:[1,772,171,47,85.56,24.7],f12:[174,772,171,46,85.56,24.7],board:[347,772,171,44,85.68,42.6],f1:[520,772,171,44,85.56,21.7],f7:[693,772,171,44,85.56,22.7],f13:[1,821,171,44,85.56,22.7],f19:[174,821,171,44,85.56,21.7],hip:[347,821,43,41,39.34,68.86],shut:[392,821,25,26,-33.49,151.01],foot:[419,821,36,20,48.69,15.71],wheel:[457,821,18,18,9.19,9.19]};
  var DECK = 13.7, AXLE = 24.2, WHEEL = 4.25, PIVOT = 11.7;
  var img = new Image(), me = Crew.beaver = { ready: false, back: 24.2, front: 24.2, top: 104, halfW: 50, tricks: ['ollie', 'kickflip'], draw: draw };

  function put(c, n) { var a = A[n]; c.drawImage(img, a[0], a[1], a[2], a[3], -a[4] / 2, -a[5] / 2, a[2] / 2, a[3] / 2); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function ramp(x, a, b) { return ease((x - a) / (b - a)); }

  // a pose track: names, and the moment each is fully itself; swaps fall halfway between neighbours
  function track(list) { var n = [], k = [], i; for (i = 0; i < list.length; i += 2) { n.push(list[i]); k.push(list[i + 1]); } return { n: n, k: k }; }
  var OLLIE = track(['A', 0, 'A1', .015, 'A2', .03, 'B2', .045, 'B1', .06, 'B', .08, 'B', .13, 'b1', .165, 'b2', .2, 'C2', .235, 'C1', .275, 'C', .33, 'C', .62, 'C1', .67, 'C2', .71, 'b2', .745, 'b1', .785, 'B', .83, 'B', 1]);
  var FLIP = track(['A', 0, 'A1', .015, 'A2', .03, 'B2', .045, 'B1', .06, 'B', .08, 'B', .11, 'b1', .145, 'D2', .185, 'D1', .225, 'D', .27, 'D', .7, 'D1', .735, 'D2', .765, 'b1', .8, 'B', .84, 'B', 1]);
  var LAND = track(['E2', 0, 'E', .06, 'E', .5, 'E2', .56, 'B', .62, 'B', .68, 'B1', .75, 'B2', .81, 'A2', .87, 'A1', .93, 'A', 1]);
  var TUCK = track(['A', 0, 'A1', .25, 'A2', .5, 'B2', .5, 'B1', .75, 'B', 1]);
  A.A = [0, 0, 0, 0, 0, 181.04];

  function pose(c, tr, u, sx, sy) {
    var k = tr.k, n = tr.n, i = 0, f, a, b, h, s;
    while (i < k.length - 2 && u >= k[i + 1]) i++;
    f = clamp((u - k[i]) / ((k[i + 1] - k[i]) || 1), 0, 1); a = n[i]; b = n[i + 1];
    h = A[a][5] + (A[b][5] - A[a][5]) * f; a = f < .5 ? a : b; s = h / A[a][5];
    c.save(); c.scale(sx / Math.sqrt(s), sy * s); if (a === 'A') whole(c); else put(c, a); c.restore();
  }
  function whole(c) { put(c, 'tail'); put(c, 'legs'); put(c, 'head'); put(c, 'torso'); }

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
  var EVERY = 1240, FROM = 760, DOWN = 62, STEP = 25, BACK = 92, REACH = 12.7;
  function pushing(s) {
    if (s.v > 240 || s.v < 30) return -1;
    var x = s.dist % EVERY - FROM; return x > 0 && x < DOWN + STEP + BACK ? x : -1;
  }

  function ride(c, s) {
    var t = s.t, x = pushing(s), lean = clamp(-s.slope * .42, -.16, .16) + Math.sin(t * 1.3) * .012, dip = .9 + Math.sin(t * 3.1) * .8 + Math.abs(s.slope) * 5,
      dx = 0, dy = 0, turn = 0, f, g, w = 0;
    if (x >= 0) {
      w = Math.min(ramp(x, 0, DOWN * .8), 1 - ramp(x, DOWN + STEP + 14, DOWN + STEP + BACK));
      if (x < DOWN) { f = x / DOWN; dx = 5 * ease(f); dy = -4.5 * Math.sin(Math.min(1, f * 1.7) * Math.PI) + REACH * ramp(f, .42, 1); turn = -.16 * Math.sin(f * Math.PI); }
      else if (x < DOWN + STEP) { f = (x - DOWN) / STEP; dx = 5 - (x - DOWN); dy = REACH; turn = .3 * ramp(f, .5, 1.6); dy -= turn * 2; }
      else { f = (x - DOWN - STEP) / BACK; g = ease(f); dx = (5 - STEP) * (1 - g) - 5 * Math.sin(Math.min(1, f * 2) * Math.PI) * (1 - f); dy = (REACH - .3) * (1 - ramp(f, .1, .72)) - 3 * Math.sin(f * Math.PI) * f; turn = (.14 + 1.1 * f) * (1 - ramp(f, .2, .8)); }
      dip += 4.6 * w; lean += .07 * w;
    }
    c.save(); c.translate(-19.2, -20 + dip); c.rotate(Math.sin(t * 2.3) * .05 + Math.max(0, Math.sin(t * .9)) * Math.sin(t * 7.1) * .035 + lean * .5 - w * .1); c.translate(19.2, 20); put(c, 'tail'); c.restore();
    var sq = 1 - dip / 27.3;
    if (x < 0) { c.save(); c.scale(1, sq); put(c, 'legs'); c.restore(); }
    else {
      c.save(); c.scale(1, sq); put(c, 'front'); put(c, 'hip'); c.restore();
      // shin: hip end stays with the body, ankle end goes with the foot
      var hx = -10.8, hy = -24.8, ax = -15.7, ay = -6.2, vy = ay - hy, ny = ay + dy - (hy + dip), sh = dx / vy;
      c.save(); c.translate(ax + dx, ay + dy); c.rotate(turn); c.translate(-ax, -ay); put(c, 'foot'); c.restore();
      c.save(); c.translate(hx, hy + dip); c.transform(1, 0, sh, ny / vy, 0, 0); c.translate(-hx, -hy); put(c, 'shin'); c.restore();
    }
    c.translate(-1.5, -27.3 + dip); c.rotate(lean); c.translate(1.5, 27.3);
    c.save(); c.translate(6, -51); c.rotate(Math.sin(t * 1.7 + 1) * .022 + Math.sin(t * 3.1 - .8) * .012 - lean * .45); c.translate(-6, 51);
    put(c, 'head');
    var b = t % 4.3; if (b > 2.9) b -= b > 3.2 && Math.floor(t / 4.3) % 3 === 0 ? 3.2 : 2.9; else b = 9;
    if (b < .12) put(c, 'shut');
    c.restore();
    put(c, 'torso');
  }

  function draw(c, s) {
    if (!me.ready) return;
    var k = s.k, air = s.air, up = air > 0, flip = s.trick === 'kickflip', q, lift = 0, tilt = 0, body = 0, roll = 0, land = up ? 0 : s.land || 0, sy = 1;
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (up) {
      // the tail wheels stay down until the pop is done, then the front foot levels the board
      q = flip ? .46 : .6;
      tilt = k < .5 ? -Math.min(Math.asin(Math.min(1, air / AXLE)), q * (1 - ramp(k, .1, flip ? .24 : .36))) : 0;
      tilt += .1 * ramp(k, .3, .5) * (1 - ramp(k, .6, .9)) * (flip ? .4 : 1);
      body = tilt * .85 - .05 * ramp(k, .2, .45) * (1 - ramp(k, .6, .85));
      if (flip) { roll = clamp((k - .17) / .55, 0, 1); roll = roll + Math.sin(roll * 6.2832) * -.03; lift = 12.5 * ramp(k, .12, .25) * (1 - ramp(k, .66, .78)); }
      sy = 1 + .05 * ramp(k, .07, .15) * (1 - ramp(k, .16, .3));
    }
    c.save(); c.rotate(tilt); board(c, s, roll); c.restore();
    c.rotate(tilt); c.translate(0, -DECK - lift); c.rotate(body - tilt);
    if (up) pose(c, flip ? FLIP : OLLIE, k, 1 / Math.sqrt(sy), sy);
    else if (land > .01) { q = 1 - land; sy = 1 - .13 * Math.sin(Math.min(1, q / .42) * Math.PI) + .03 * Math.sin(clamp((q - .42) / .4, 0, 1) * Math.PI); pose(c, LAND, q, 1 / Math.sqrt(sy), sy); }
    else if (s.v > 330) { c.rotate(clamp(-s.slope * .42, -.16, .16)); pose(c, TUCK, clamp((s.v - 330) / 300, 0, 1), 1, 1 + Math.sin(s.t * 19) * .006); }
    else ride(c, s);
    c.restore();
  }

  img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(ok, ok); };
  function ok() { me.ready = true; }
  img.src = Crew.src('beaver.webp');
})();
