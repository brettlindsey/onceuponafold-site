/* It draws itself. Pencil, then color, then paper. Each picture is uncovered along a scribble that the pencil follows. */
(function () {
  var K = window.Kit, $ = K.$, A = '../assets/', id = 0;
  function svg(box, view, inner) { box.insertAdjacentHTML('beforeend', '<svg viewBox="' + view + '">' + inner + '</svg>'); return box.lastElementChild; }
  // a scribble across a box 100 wide and h tall
  function scribble(h, rows) { var d = 'M-4 ' + (h * .02).toFixed(1), s = h / rows; for (var i = 0; i < rows; i++) { var y = i * s, j = Math.sin(i * 2.3) * 4; d += ' Q' + (50 + j * 3) + ' ' + (y - s * .3).toFixed(1) + ' ' + (103 + j) + ' ' + (y + s * .35).toFixed(1) + ' T' + (-3 + j) + ' ' + (y + s * 1.05).toFixed(1); } return d; }
  function Drawn(box, name, w, h) {
    var H = 100 * h / w, rows = Math.max(5, Math.round(H / 13)), d = scribble(H, rows), n = id++, sw = H / rows * 2.1, s;
    s = svg(box, '0 0 100 ' + H.toFixed(2), ['l', 'c'].map(function (k) { return '<mask id="' + k + n + '" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="' + (H + 40) + '"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + sw.toFixed(1) + '" stroke-linejoin="round" stroke-linecap="round"/></mask>'; }).join('') +
      '<g mask="url(#l' + n + ')"><image class="wh" href="' + A + 'art/' + name + '.webp" width="100" height="' + H + '"/><image class="ln" href="' + A + 'line/' + name + '.webp" width="100" height="' + H + '"/></g><g mask="url(#c' + n + ')"><image href="' + A + 'art/' + name + '.webp" width="100" height="' + H + '"/></g>');
    var ps = s.querySelectorAll('path'), L = ps[0].getTotalLength(), was = [-1, -1]; [].forEach.call(ps, function (p) { p.style.strokeDasharray = L + 20; });
    var set = function (i, v) { if (was[i] === v) return; was[i] = v; ps[i].style.strokeDashoffset = (L + 20) * (1 - v); s.querySelectorAll('g')[i].style.visibility = v > 0 ? '' : 'hidden'; };
    set(0, 0); set(1, 0); return { ink: function (v) { set(0, v); }, paint: function (v) { set(1, v); }, at: function (v) { var p = ps[0].getPointAtLength(L * v); return [p.x / 100, K.clamp(p.y / H)]; }, svg: s };
  }
  // picture, x of its middle, bottom, height (all % of the scene), size of the file, order; second set for phones
  var I = [['sunWavy', 86, 74, 20, 599, 600], ['cloud', 60, 78, 14, 583, 380], ['jackCottage', 25, 17, 50, 796, 574], ['beanstalk', 57, -3, 99, 213, 600], ['cow', 77, 9, 32, 515, 600], ['jackMum', 14, 3, 37, 338, 600], ['jack', 40, 1, 36, 278, 600], ['daisy', 92, 1, 22, 317, 600], ['mushroom', 66, 0, 12, 503, 600]], ORDER = [2, 6, 3, 4, 5, 0, 1, 7, 8];
  var scene = $('#scene'), sheet = $('#sheet'), pencil = $('#pencil'), caps = K.$$('.cap'), hills = ['far', 'near'].map(function (c) { var d = document.createElement('div'); d.className = 'hill ' + c; scene.appendChild(d); return d; });
  I.forEach(function (o, k) { var d = document.createElement('div'); d.className = 'piece'; d.style.cssText = 'left:' + o[1] + '%;bottom:' + o[2] + '%;height:' + o[3] + '%;aspect-ratio:' + o[4] + '/' + o[5] + ';z-index:' + (k < 2 ? 1 : 100 - o[2]); scene.appendChild(d); o.el = d; o.d = Drawn(d, o[0], o[4], o[5]); });
  var born = 0, n = I.length, cap = -1, COL = ['#F2B632', '#C8472F', '#5B8E3E', '#D98BA0', '#7B6196', '#F2B632', '#7FB4D6', '#E9E3D0', '#D8432F'], pos = [0, 0], shown = -1;
  K.track($('#sketch'), function (p, t) {
    born = born || t; var auto = K.calm ? 1 : K.smooth(K.map(t - born, .5, 4.6)) * .47, ink = Math.max(auto, K.calm ? 1 : K.map(p, 0, .34)), col = K.map(p, .37, .64), pop = K.map(p, .67, .86), now = null, u = sheet.clientHeight / 100;
    ORDER.forEach(function (i, k) { var o = I[i], a = K.map(ink * n, k, k + 1), b = K.map(col * n, k * .92, k * .92 + 1.6); o.d.ink(a); o.d.paint(b); if (o.el.offsetWidth) { if (a > 0 && a < 1) now = [o, a, 0]; if (b > 0 && b < .97) now = [o, b, 1, i]; } // small screens leave two pieces out
      var e = K.back(K.map(pop, k * .07, .4 + k * .07)), sky = i < 2; o.el.style.transform = 'translate(-50%,' + (-e * (sky ? 1.4 : .8) * u).toFixed(2) + 'px) scale(' + (1 + e * .05).toFixed(3) + ')' + (K.calm || e < .5 ? '' : ' rotate(' + (Math.sin(t * 1.1 + i) * .8).toFixed(2) + 'deg)'); o.el.classList.toggle('up', e > .15); });
    hills.forEach(function (h, k) { h.style.transform = 'translateY(' + ((1 - K.back(K.map(pop, k * .12, .6 + k * .12))) * 110).toFixed(1) + '%)'; }); sheet.style.setProperty('--sky', K.smooth(K.map(pop, 0, .8)).toFixed(3));
    if (now) { var r = now[0].d.at(now[1]), x = (now[0].el.offsetLeft - now[0].el.offsetWidth / 2 + r[0] * now[0].el.offsetWidth), y = now[0].el.offsetTop + r[1] * now[0].el.offsetHeight; pos = [x + scene.offsetLeft, y + scene.offsetTop]; pencil.style.setProperty('--pc', now[2] ? COL[now[3]] : '#E9B23C'); pencil.style.setProperty('--tip', now[2] ? COL[now[3]] : '#3A3A40'); }
    pencil.style.opacity = K.calm || pop > .02 ? 0 : 1; pencil.style.transform = 'translate(' + pos[0].toFixed(1) + 'px,' + pos[1].toFixed(1) + 'px) translateX(-50%) rotate(' + (now ? -34 + Math.sin(t * 9) * 2 : -48) + 'deg)';
    var c = p < .35 ? 0 : p < .66 ? 1 : 2; if (c !== cap) { if (cap >= 0 && c > cap) K.fx(c === 1 ? 'pencil-scribble' : 'paper-rustle', .4); cap = c; caps.forEach(function (s, k) { s.classList.toggle('on', k === c); s.inert = k !== c; }); }
  });
  // tap to color in
  var S = { wolf: [574, 800], queenGrand: [362, 600], trollAwake: [600, 565], hareProud: [295, 600] };
  K.$$('#people button').forEach(function (b) { var nm = b.dataset.pic, f = document.createElement('span'); f.className = 'fig'; b.insertBefore(f, b.firstChild); var d = Drawn(f, nm, S[nm][0], S[nm][1]), v = 0, going = 0; f.style.aspectRatio = S[nm].join('/');
    var run = function (fn, ms) { if (K.calm) return fn(1); var t0 = performance.now(); (function go(t) { var q = K.clamp((t - t0) / ms); fn(q); if (q < 1) requestAnimationFrame(go); })(t0); };
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); run(d.ink, 1300); } }, { threshold: .3 }).observe(b); b.addEventListener('click', function () { if (!going) { going = 1; run(d.paint, 900); b.classList.add('done'); } }); });
  // finished books arrive as pencil and color themselves; a new book without a drawing gets a grey copy of its picture
  var LINE = { pigBricks: 1, jack: 1, goldilocks: 1, redHood: 1, gingerSmile: 1, kidGoat: 1, princess: 0, tortoise: 'tortoiseWalk', kabir: 1, henrietta: 1 };
  K.$$('.shelf .book:not(.soon) .cover').forEach(function (c) { var im = $('img', c), nm = im.getAttribute('src').split('/').pop().replace('.webp', ''), l = new Image(), v = LINE[nm]; l.alt = ''; l.className = 'pen'; l.src = v ? A + 'line/' + (v === 1 ? nm : v) + '.webp' : im.src; if (!v) l.classList.add('grey'); c.insertBefore(l, im); im.classList.add('ink'); });
  // the night is shaded in over the day
  var dusk = $('#dusk'), sv = svg(dusk, '0 0 100 89.3', '<mask id="nite" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="130"><path d="' + scribble(89.3, 8) + '" fill="none" stroke="#fff" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/></mask><g mask="url(#nite)"><image href="' + A + 'shots/goats-night.webp" width="100" height="89.3"/></g>'); var np = $('path', sv), nl = np.getTotalLength(); np.style.strokeDasharray = nl + 30;
  K.track($('#shade'), function (p) { np.style.strokeDashoffset = (nl + 30) * (1 - K.map(p, .08, .86)); });
  var pals = $('.pals'); ['kidGoat', 'goldilocks', 'pigBricks', 'henrietta', 'gingerSmile', 'redHood', 'jack', 'kabir', 'babyBear'].forEach(function (x, i) { pals.insertAdjacentHTML('beforeend', '<span style="--i:' + i + '"><img src="' + A + 'line/' + x + '.webp" alt="" loading="lazy"><img class="ink" src="' + A + 'art/' + x + '.webp" alt="" loading="lazy"></span>'); });
  var see = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); see.unobserve(e.target); } }); }, { threshold: .35 }); K.$$('.shelf .cover,.price,.pals,.fin').forEach(function (x) { see.observe(x); });
})();
