/* Run, run. A sideways world pulled along by the scroll. Sizes are in u = 1% of the screen's height. */
(function () {
  var K = window.Kit, A = '../assets/', view = K.$('#view'), world = K.$('#world'), signs = K.$$('.sign'), mile = K.$('#mile'), N = signs.length;
  // zone, picture, offset from the middle of the zone, height off the ground, size, extra
  var P = [
    [0, 'cherryTree', -92, 0, 50], [0, 'bakery', 52, 0, 56], [0, 'gingerCloud', 68, 52, 13, 'sky'], [0, 'sunCookie', 34, 58, 17, 'sky'], [0, 'dandelion', -40, -7, 12], [0, 'buttercup', 20, -9, 12],
    [1, 'redBarn', 44, 0, 46], [1, 'windmill', 82, 0, 52, 'mill'], [1, 'gingerBird', 10, 58, 9, 'sky'], [1, 'gingerCloud', 60, 66, 13, 'sky'], [1, 'oldMan', 66, -4, 27], [1, 'hay', 18, -3, 13], [1, 'tallGrass', 92, -8, 14],
    [2, 'houseStraw', 28, -1, 34, 'straw'], [2, 'houseSticks', 62, 0, 36], [2, 'houseBricks', 94, 0, 46], [2, 'cloud', 44, 60, 13, 'sky'], [2, 'wolfPuff', -16, -5, 30, 'wolf'], [2, 'flowerPink', 46, -8, 12], [2, 'flowerBlue', 78, -9, 12],
    [3, 'turfHut', 78, 0, 32], [3, 'mountainBirch', 98, 0, 44], [3, 'goatsCloud', 66, 62, 13, 'sky'], [3, 'goatBridge', 40, -6, 24, 'bridge'], [3, 'trollGuard', 74, -6, 30], [3, 'bigGoat', -2, -2, 26], [3, 'thistleTop', 0, -9, 14],
    [4, 'raceTree', 88, 0, 44], [4, 'crowdHedgehogs', 24, -1, 22], [4, 'crowdMice', 82, -4, 16], [4, 'finishRibbon', 54, -5, 30, 'ribbon'], [4, 'tortoiseWalk', 22, -8, 18, 'tort'], [4, 'raceCloud', 70, 62, 12, 'sky'], [4, 'sunMedal', 30, 58, 16, 'sky'],
    [5, 'foldRiver', 86, -14, 34, 'low'], [5, 'fox', 70, -3, 28], [5, 'cherryTree', 52, 0, 48], [5, 'gingerCloud', 24, 60, 14, 'sky'], [5, 'riverRock', 92, -8, 10]
  ];
  var SKY = ['#FCE3B4', '#BFE3E4', '#CDE8D5', '#B9DCEB', '#FAD9A5', '#FBCFB6'];
  var el = function (c) { var d = document.createElement('div'); d.className = c; world.appendChild(d); return d; }, pic = function (n) { var i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = A + 'art/' + n + '.webp'; return i; };
  var strips = [['far', 1696 / 330, .12, 34], ['mid', 1696 / 300, .3, 24], ['near', 1696 / 217, .62, 17]].map(function (s) { var d = el('strip ' + s[0]); return { d: d, par: s[2], h: s[3] }; });
  var RATIO = { far: 'farHills', mid: 'woodsFar', near: 'fieldsBack', turf: 'woodsFront', front: 'fjellFront' };
  strips.push({ d: el('strip turf'), par: 1, h: 20 });
  P.forEach(function (p) { p.el = el('prop ' + (p[5] || '')); p.el.appendChild(pic(p[1])); if (p[5] === 'mill') p.el.appendChild(pic('windmillSails')).className = 'sails'; if (p[5] === 'ribbon') p.el.appendChild(pic('finishSnapped')).className = 'snapped'; });
  var straws = []; for (var i = 0; i < 9; i++) { var s = el('bit'); s.appendChild(pic('strawBits')); straws.push(s); }
  // the chase: who, how far behind, size, how far off the ground, which zone they join in
  var C = [['jerseyCow', -66, 25, 0, 1.55], ['farmPig', -88, 17, -3, 1.75], ['bakerGranRun', -38, 30, 0, .42]].map(function (c) { var d = el('chaser'); d.appendChild(pic(c[0])); d.style.height = c[2] + 'svh'; return { d: d, gap: c[1], h: c[2], y: c[3], from: c[4] }; });
  var hero = el('hero'); hero.appendChild(pic('gingerMan')); hero.appendChild(pic('gingerSmile')).className = 'smile'; var icing = el('icing'); icing.appendChild(pic('bakerGranIcing'));
  strips.push({ d: el('strip front'), par: 1.35, h: 13 });
  strips.forEach(function (s) { var n = RATIO[s.d.className.split(' ')[1]], im = new Image(); im.onload = function () { s.r = im.naturalWidth / im.naturalHeight; size(); }; im.src = A + 'bg/' + n + '.webp'; s.d.style.backgroundImage = 'url(' + im.src + ')'; });
  var W, H, u, D, tight, hx;
  function size() {
    W = view.clientWidth; H = view.clientHeight; u = H / 100; tight = W < 760; D = tight ? 92 * u : Math.max(150 * u, W * 1.08); hx = W * (tight ? .66 : .56);
    P.forEach(function (p) { p.k = tight ? .8 : 1; p.x = p[0] * D + (tight ? p[2] * .62 : p[2] * Math.min(1.25, W / (H * 1.6))) * u; p.el.style.height = p[4] * p.k + 'svh'; });
    strips.forEach(function (s) { if (s.r) { s.t = s.h * u * s.r; s.d.style.width = W + s.t + 'px'; s.d.style.backgroundSize = s.t + 'px auto'; } });
    signs.forEach(function (s, k) { s.x = k * D; });
  }
  size(); addEventListener('resize', size);
  var rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
  var last = 0, legs = 0, was = -1;
  K.track(K.$('#course'), function (p, t) {
    var z = p * (N - 1), i = Math.min(N - 2, Math.floor(z)), f = K.smooth(K.map(z - i, .16, .84)), zone = i + f, x = zone * D, ground = 17;
    var a = rgb(SKY[i]), b = rgb(SKY[i + 1]); view.style.backgroundColor = 'rgb(' + a.map(function (v, k) { return Math.round(K.mix(v, b[k], f)); }) + ')';
    strips.forEach(function (s) { if (s.t) s.d.style.transform = 'translate3d(' + (-((x * s.par) % s.t)).toFixed(1) + 'px,0,0)'; });
    var dist = Math.abs(x - last) / u; last = x; legs += Math.min(6, dist) * .13 + (K.calm ? 0 : .055); // always jogging, faster when you scroll
    var put = function (d, X, Y, extra) { d.style.transform = 'translate3d(calc(-50% + ' + X.toFixed(1) + 'px),' + (-(ground + Y) * u).toFixed(1) + 'px,0)' + (extra || ''); };
    P.forEach(function (q) {
      var sky = q[5] === 'sky', X = sky ? W * .5 + (q.x - x) * .8 : W * .5 + q.x - x, on = X > -60 * u && X < W + 60 * u && !(tight && q[1] === 'sunCookie'); q.el.style.visibility = on ? '' : 'hidden'; if (!on) { if (q[5] === 'straw') straws.forEach(function (s) { s.style.opacity = 0; }); return; }
      var pass = (hx - X) / u; // how far the runner is past it
      if (q[5] === 'straw') { var g = K.smooth(K.map(pass, -16, 26)); put(q.el, X + g * 40 * u, q[3] + g * 60, ' rotate(' + (g * 70).toFixed(1) + 'deg) scale(' + (1 - g * .3).toFixed(2) + ')'); q.el.style.opacity = 1 - K.map(g, .75, 1);
        straws.forEach(function (s, k) { var e = K.map(g, .02 + k * .03, .7 + k * .03); s.style.opacity = e > 0 && e < 1 ? 1 : 0; put(s, X + (e * (30 + k * 14) - 8) * u, 6 + Math.sin(e * 3) * (14 + k * 5), ' rotate(' + (e * 400 + k * 50).toFixed(0) + 'deg)'); }); return; }
      if (q[5] === 'ribbon') q.el.classList.toggle('done', pass > 0);
      put(q.el, X + (q[5] === 'tort' ? Math.max(0, pass) * .35 * u : 0), q[3] * (sky && tight ? .56 : 1) + (sky && !K.calm ? Math.sin(t * .8 + q[2]) * .6 : 0), q[5] === 'wolf' ? ' rotate(' + (K.calm ? 0 : Math.sin(t * 2) * 2).toFixed(1) + 'deg)' : '');
      if (q[5] === 'mill') q.el.lastChild.style.rotate = (K.calm ? 20 : t * 26 + x / u * .6).toFixed(1) + 'deg';
    });
    // over the bridge in one big hop
    var bridge = P.filter(function (q) { return q[5] === 'bridge'; })[0], bx = (hx - (W * .5 + bridge.x - x)) / u, bw = 27 * bridge.k, hop = function (off) { var q = 1 - Math.min(1, Math.abs(bx + off) / (bw + 8)); return q > 0 ? K.smooth(Math.min(1, q * 1.5)) * 15 * bridge.k : 0; };
    var end = K.map(zone, 4.55, 4.98), lx = function (ph) { return Math.abs(Math.sin(ph)); };
    var hy = lx(legs) * 3.2 * (1 - end * .9), size0 = tight ? .82 : 1;
    put(hero, hx, -3 + hop(0) + hy, ' rotate(' + ((Math.sin(legs * 1) * 7 + 5) * (1 - end)).toFixed(1) + 'deg)'); hero.classList.toggle('happy', end > .8);
    C.forEach(function (c, k) {
      var inn = K.smooth(K.map(zone, c.from, c.from + .35)), out = K.map(zone, 4.55, 4.95), gap = c.gap * (tight ? .72 : 1), X = hx + (gap - (1 - inn) * 90) * u; if (k < 2) X -= out * 60 * u;
      c.d.style.visibility = X < -30 * u || (k === 2 && end > .8) ? 'hidden' : ''; put(c.d, X + (k === 2 ? end * 12 * u * (tight ? .6 : 1) : 0), c.y + hop(gap) + lx(legs * .9 + k) * 2.4 * (1 - end), ' rotate(' + (Math.sin(legs * .9 + k) * 4 * (1 - end)).toFixed(1) + 'deg)');
    });
    icing.style.visibility = end > .8 ? '' : 'hidden'; put(icing, hx - (38 - 12) * u * (tight ? .66 : 1), 0);
    signs.forEach(function (s, k) { var o = tight ? 1 - K.map(Math.abs(zone - k), .22, .46) : 1, X = tight ? (k - zone) * 60 : s.x - x, on = tight ? o > 0 : Math.abs(X) < W * 1.1; s.style.visibility = on ? 'visible' : 'hidden'; s.inert = Math.abs(zone - k) > .5; if (on) { s.style.opacity = o.toFixed(3); s.style.transform = 'translate3d(' + X.toFixed(1) + 'px,0,0)'; } }); if (view.scrollLeft) view.scrollLeft = 0;
    mile.style.left = (p * 100).toFixed(2) + '%';
    var n = Math.round(zone); if (n !== was) { if (was >= 0 && n > was) K.fx(['', 'cow-moo', 'whoosh-away', 'goat-bleat', 'meadow-cheer', 'sparkle'][n] || 'pop-mid', .3); was = n; }
  });
})();
