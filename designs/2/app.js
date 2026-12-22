/* Up the beanstalk. One tall world, a camera that climbs it and pauses at five stops. Heights are in screen-heights (svh). */
(function () {
  var K = window.Kit, A = '../assets/art/', sky = K.$('#sky'), world = K.$('#world'), climb = K.$('#climb'), stops = K.$$('.stop'), lift = K.$('#lift');
  var AT = [0, 150, 300, 450, 600], NAMES = ['The garden', 'The treetops', 'The clouds', 'The castle', 'The stars'], small = matchMedia('(max-width:760px)');
  // [picture, x%, altitude it belongs to, height off the bottom there, size, speed (1 = beside the stalk), wobble, x% on a phone (blank = same, -1 = hide)]
  var P = [
    ['skyglow'],
    ['jackCloud', 86, 0, 74, 12, .45, 2, [30, 47, 7]], ['jackBird', 73, 40, 62, 7, .8, 3, -1],
    ['appleTree', 101, 0, 12, 54, .95, 0, -1], ['jackCottage', 84, 0, 12, 38, 1, 0, [26, 10, 27]], ['cow', 36, 0, 5, 27, 1.12, 0, -1], ['jackMum', 76, 0, 5, 29, 1.12, 0, [12, 5, 20]], ['hen', 91, 0, 3, 13, 1.2, 0, 44],
    ['jackBird', 78, 150, 58, 13, .8, 1, [18, 44, 9]], ['gingerBird', 90, 150, 30, 11, 1.1, 2, 30], ['redBird', 70, 178, 66, 10, .9, 3, [40, 30, 8]], ['cloud', 90, 150, 70, 24, .6, 1, [10, 24, 14]], ['cloud', 3, 160, 12, 22, .7, 2, -1],
    ['puffCloud', 10, 258, 4, 32, 1, 1, 6], ['peaCloud', 93, 262, 24, 30, .7, 2, 90], ['cupCloud', 76, 276, 70, 22, .8, 3, [14, 44, 12]], ['neemCloud', 92, 292, 82, 15, .6, 1, -1], ['giantTeacup', 86, 300, 26, 34, 1, 4, 30],
    ['cloudCastle', 80, 430, 44, 72, .8, 0, [30, 14, 42]], ['puffCloud', 98, 440, 8, 36, 1.05, 1, 60], ['giantSleep', 78, 450, 3, 58, 1, 5, [26, 2, 36]], ['henNest', 93, 450, 4, 24, 1.1, 0, -1], ['cloudBed', 5, 440, 4, 30, 1.1, 2, 4],
    ['chandaMama', 80, 600, 42, 40, .7, 6, [32, 22, 25]], ['starAwake', 69, 600, 82, 11, .8, 7, [12, 50, 7]], ['starSleep', 92, 600, 28, 13, .9, 8, [14, 12, 9]], ['starYawn', 72, 600, 24, 12, .9, 9, [58, 48, 8]], ['starTiny', 40, 600, 82, 7, .8, 7, -1], ['starHum', 92, 600, 84, 9, .7, 8, -1]
  ];
  var SKY = [[0, '#9AD0DE', '#E9F3DF'], [150, '#6DB6D8', '#CBE8EC'], [300, '#8FA9DD', '#F6D7D0'], [430, '#5D6CB4', '#E9A9A0'], [530, '#2B3677', '#7C5F9E'], [600, '#131C48', '#2E3A78']];
  var rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
  var tone = function (c, k) { for (var i = 1; i < SKY.length - 1 && c > SKY[i][0]; i++); var a = SKY[i - 1], b = SKY[i], t = K.map(c, a[0], b[0]), x = rgb(a[k]), y = rgb(b[k]); return 'rgb(' + x.map(function (v, j) { return Math.round(K.mix(v, y[j], t)); }) + ')'; };
  var add = function (cls, html) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; world.appendChild(d); return d; };
  add('strip s0'); add('strip s1'); add('strip s2');
  var vines = []; for (var v = 0; v < 4; v++) vines.push(add('vine' + (v % 2 ? ' flip' : '')));
  P.shift(); P.forEach(function (p) { var im = new Image(); im.alt = ''; im.decoding = 'async'; if (p[2] > 100) im.loading = 'lazy'; im.src = A + p[0] + '.webp'; p.el = add('prop'); p.el.appendChild(im); p.el.style.height = p[4] + 'svh'; });
  var jack = add('jack', '<img src="' + A + 'jackClimb.webp" alt=""><img class="wave" src="' + A + 'jackWave.webp" alt="">'), front = add('strip s3');
  var strips = [[K.$('.s0'), 10, .3], [K.$('.s1'), 7, .55], [K.$('.s2'), 0, 1], [front, -3, 1.3]];
  function place() { // on a phone: its own x, height off the bottom and size, or -1 to leave the piece out
    P.forEach(function (p) { var m = small.matches, q = p[7], a = m && Array.isArray(q) ? q : [m && q !== undefined ? q : p[1], m ? p[3] * .62 : p[3], m ? p[4] * .68 : p[4]]; p.y = a[1]; p.el.style.left = a[0] + '%'; p.el.style.display = a[0] < 0 ? 'none' : ''; p.el.style.height = a[2] + 'svh'; }); }
  place(); small.addEventListener('change', place);
  AT.forEach(function (a, i) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span>' + NAMES[i] + '</span>'; b.onclick = function () { T.go(i / (AT.length - 1)); }; lift.insertBefore(b, lift.firstChild); });
  var dots = K.$$('button', lift).reverse();
  // stars
  var cv = K.$('#stars'), g = cv.getContext('2d'), st = [], W, H; for (var i = 0, r = 7; i < 170; i++) { r = (r * 16807) % 2147483647; var a = r / 2147483647; r = (r * 16807) % 2147483647; st.push([a, r / 2147483647, .5 + (i % 5) * .35, i]); }
  var fit = function () { var d = Math.min(2, devicePixelRatio || 1); W = sky.clientWidth; H = sky.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener('resize', fit);
  var was = -1, cur = -1, H0 = 0;
  // the camera rests at each stop, then climbs to the next one
  var cam = function (p) { var x = p * (AT.length - 1), i = Math.min(AT.length - 2, Math.floor(x)), f = K.smooth(K.map(x - i, .2, .8)); return K.mix(AT[i], AT[i + 1], f); };
  var T = K.track(climb, function (p, t, moved) {
    var c = cam(p), u = H / 100, still = K.calm; if (still) t = 0;
    sky.style.background = 'linear-gradient(' + tone(c, 1) + ',' + tone(c, 2) + ')';
    strips.forEach(function (s) { s[0].style.transform = 'translate3d(0,' + (-(s[1] - c * s[2]) * u).toFixed(1) + 'px,0)'; s[0].style.visibility = c * s[2] > 70 ? 'hidden' : ''; });
    P.forEach(function (q, k) {
      var y = q.y + (q[2] - c) * q[5], on = y > -95 && y < 112; q.el.style.visibility = on ? '' : 'hidden'; if (!on) return;
      var w = q[6], dx = w ? Math.sin(t * .35 * (1 + w % 3 * .3) + k) * 1.4 : 0, dy = w > 2 ? Math.sin(t * .9 + k * 2) * .8 : 0, rot = w > 5 ? Math.sin(t * .8 + k) * 4 : 0;
      q.el.style.transform = 'translate3d(calc(-50% + ' + (dx * u).toFixed(1) + 'px),' + (-(y + dy) * u).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)' + (q[0] === 'giantSleep' ? ' scale(' + (1 + Math.sin(t * 1.4) * .012).toFixed(4) + ')' : '');
    });
    // the stalk: four tiles that leapfrog; it grows out of the ground when the page opens
    var seg = 58, base = Math.floor(c / seg), grow = still ? 1 : K.smooth(K.map(t - (H0 || (H0 = t)), .4, 2.6));
    vines.forEach(function (d, k) { var n = base + ((k - base) % 4 + 4) % 4 - 1; if (n < 0) n += 4; d.classList.toggle('flip', n % 2 === 1); var y = 5 + n * seg - c; d.style.transform = 'translate3d(-50%,' + (-y * u).toFixed(1) + 'px,0)' + (n % 2 ? ' scaleY(-1)' : ''); d.style.visibility = n * seg > 640 ? 'hidden' : ''; });
    world.style.setProperty('--grow', (100 - grow * 100).toFixed(2) + '%'); world.classList.toggle('grown', grow >= 1);
    var up = K.map(c, 0, 46), step = Math.floor(c / 9), jy = K.mix(4, 38, K.smooth(up)), hop = K.calm ? 0 : Math.abs(Math.sin(c / 9 * Math.PI)) * 1.6;
    jack.classList.toggle('ground', c < 4); jack.style.transform = 'translate3d(calc(-50% + ' + ((c < 4 ? -14 : (step % 2 ? 2.5 : -2.5)) * u).toFixed(1) + 'px),' + (-(jy + hop) * u).toFixed(1) + 'px,0)' + (c >= 4 && step % 2 ? ' scaleX(-1)' : '');
    stops.forEach(function (s, k) { var d = AT[k] - c, o = 1 - K.map(Math.abs(d), 18, 55); s.style.opacity = o.toFixed(3); s.style.visibility = o > 0 ? 'visible' : 'hidden'; s.style.transform = 'translate3d(0,' + (-d * u * .7).toFixed(1) + 'px,0)'; });
    var n = Math.round(c / 150); if (n !== cur) { if (cur >= 0 && n > cur) K.fx(n === 4 ? 'chime' : 'beanstalk-grow', .3); cur = n; dots.forEach(function (b, k) { b.setAttribute('aria-current', k === n ? 'step' : 'false'); }); document.body.classList.toggle('high', n > 2); }
    var a = K.map(c, 420, 590); if (a > 0 || was > 0) { g.clearRect(0, 0, W, H); if (a > 0) { g.fillStyle = '#FFF6D8'; st.forEach(function (s) { g.globalAlpha = a * (.45 + .4 * Math.sin(t * (1 + s[3] % 4 * .4) + s[3])); g.beginPath(); g.arc(s[0] * W, ((s[1] + (c - 600) * .002 + 1) % 1) * H, s[2], 0, 7); g.fill(); }); } was = a; }
  });
})();
