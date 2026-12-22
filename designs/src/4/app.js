/* Ten stars. Scrolling lights one star per book; the page gets a little darker all the way down. */
(function () {
  var K = window.Kit, A = '../assets/art/', dark = K.$('#dark'), line = K.$('#line'), books = K.$$('#tales .book:not(.soon)'), n = books.length, AWAKE = ['starAwake', 'starRise', 'starSmallest', 'starAwake', 'starRise'];
  document.body.classList.add('staged'); K.$('#books').style.height = (n * 62 + 130) + 'svh';
  // one star button per book, on a gently wandering line
  var pts = books.map(function (b, i) { return [(i + .5) / n * 100, 50 + Math.sin(i * 1.9 + .6) * 30]; });
  line.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/></svg>';
  var stars = books.map(function (b, i) {
    var s = document.createElement('button'), t = K.$('h3', b).textContent; s.type = 'button'; s.className = 'star'; s.setAttribute('aria-label', t); s.style.cssText = 'left:' + pts[i][0] + '%;top:' + pts[i][1] + '%';
    s.innerHTML = '<img src="' + A + 'starSleep.webp" alt=""><img class="lit" src="' + A + AWAKE[i % 5] + '.webp" alt="">'; s.onclick = function () { T.go((i + .55) / (n + .2)); }; line.appendChild(s); return s;
  });
  var poly = K.$('svg', line), glow = K.$('.glow'), cur = -2;
  var T = K.track(K.$('#books'), function (p) {
    var x = p * (n + .2), i = Math.min(n - 1, Math.floor(x)); if (x < .12) i = -1;
    poly.style.clipPath = 'inset(-20% ' + (100 - K.map(x, .5, n - .5) * 100).toFixed(2) + '% -20% -5%)';
    if (i === cur) return; if (cur > -2 && i > cur) K.fx('chime', .25); cur = i;
    dark.classList.toggle('counting', i >= 0); if (i >= 0) glow.style.setProperty('--cloth', getComputedStyle(books[i]).getPropertyValue('--cloth'));
    books.forEach(function (b, k) { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); b.inert = k !== i; }); stars.forEach(function (s, k) { s.classList.toggle('lit', k <= i); s.classList.toggle('now', k === i); });
  });
  var late = K.$('.late'); K.track(K.$('#dim'), function (p) { late.style.opacity = K.smooth(K.map(p, .15, .85)); });
  var moon = K.$('.moon'), dusk = K.$('#dusk');
  // the sky: real stars that drift with the page and dim as it goes on
  var cv = K.$('#sky'), g = cv.getContext('2d'), st = [], W, H, r = 11, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (var i = 0; i < 230; i++) st.push([rnd(), rnd(), .4 + rnd() * rnd() * 1.7, rnd() * 6.3, .05 + rnd() * .16]);
  var fit = function () { var d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener('resize', fit);
  var draw = function (ms) {
    var t = K.calm ? 0 : ms / 1000, y = scrollY, end = K.clamp(y / Math.max(1, document.documentElement.scrollHeight - H)); g.clearRect(0, 0, W, H); g.fillStyle = '#FFF3D0';
    st.forEach(function (s) { g.globalAlpha = (1 - end * .55) * (.35 + .4 * Math.sin(t * (.5 + s[4] * 4) + s[3])) + .1; g.beginPath(); g.arc(s[0] * W, (((s[1] - y / H * s[4]) % 1) + 1) % 1 * H, s[2], 0, 7); g.fill(); });
    var c = t % 11; if (!K.calm && c < 1) { g.globalAlpha = Math.sin(c * Math.PI) * .8; g.strokeStyle = '#FFF3D0'; g.lineWidth = 1.6; g.beginPath(); var sx = W * (.2 + .6 * ((Math.floor(t / 11) * .37) % 1)), sy = H * .1; g.moveTo(sx + c * 260, sy + c * 110); g.lineTo(sx + c * 260 - 70, sy + c * 110 - 30); g.stroke(); }
    if (y < H) moon.style.transform = 'translate3d(0,' + (y * .35 + Math.sin(t * .5) * 5 + (K.calm ? 0 : (1 - K.smooth(K.map(t, .2, 2.8))) * H * .5)).toFixed(1) + 'px,0)';
    if (!K.calm) requestAnimationFrame(draw);
  };
  draw(performance.now()); if (K.calm) addEventListener('resize', function () { draw(0); }); // resizing wipes the sky
  // the last row of stars nods off one by one
  var row = K.$('.row'); for (i = 0; i < 10; i++) row.insertAdjacentHTML('beforeend', '<span style="--i:' + i + '"><img src="' + A + 'starYawn.webp" alt="" loading="lazy"><img src="' + A + 'starSleep.webp" alt="" loading="lazy"></span>');
  new IntersectionObserver(function (e) { if (e[0].isIntersecting) K.$('#goodnight').classList.add('asleep'); }, { threshold: .45 }).observe(K.$('#goodnight'));
})();
