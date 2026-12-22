/* Once Upon a Fold: the website's one script. First the shared parts: scroll progress, sounds, reveals, the video player and the e-mail address.
   No libraries, no outside hosts, nothing stored. Everything is readable with scripts or motion off. */
(function () {
  var root = document.documentElement, K = window.Kit = {};
  K.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (K.calm) root.classList.add('calm');
  K.clamp = function (v, a, b) { return v < (a = a || 0) ? a : v > (b = b === undefined ? 1 : b) ? b : v; };
  K.map = function (v, a, b) { return K.clamp((v - a) / (b - a)); };
  K.mix = function (a, b, t) { return a + (b - a) * t; };
  K.smooth = function (t) { return t * t * (3 - 2 * t); };
  K.back = function (t) { var c = 1.6; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  K.$ = function (s, r) { return (r || document).querySelector(s); };
  K.$$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  K.asset = function (p) { return K.base + p; };
  K.base = 'assets/';

  /* A tall "track" with a sticky stage inside: calls draw(p, time) with p from 0 to 1, eased towards the finger. */
  K.track = function (el, draw) {
    var cur = null, on = true, last = -1;
    var read = function () { var r = el.getBoundingClientRect(); return K.clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on) requestAnimationFrame(tick); }, { rootMargin: '20%' }).observe(el);
    function tick(t) {
      if (!on) return;
      var to = read(); cur = cur === null || K.calm ? to : cur + (to - cur) * .14;
      if (Math.abs(to - cur) < .0002) cur = to;
      draw(cur, t / 1000, cur !== last); last = cur;
      requestAnimationFrame(tick);
    }
    return { go: function (p) { var r = el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight), behavior: K.calm ? 'auto' : 'smooth' }); } };
  };

  /* Sounds: one voice at a time, only ever after a tap. */
  var now = null, cache = {};
  K.fx = function (name, vol) {
    if (performance.now() - (K.pressed || -9e9) > 2500) return; // only straight after somebody presses a button, never from scrolling
    var a = cache[name] || (cache[name] = new Audio(K.asset('snd/' + name + '.mp3')));
    a.volume = vol === undefined ? .5 : vol; try { a.currentTime = 0; } catch (e) {} var p = a.play(); if (p) p.catch(function () {});
  };
  ['pointerdown', 'click', 'keydown'].forEach(function (t) { addEventListener(t, function (e) { K.touched = true; if (e.target.closest && e.target.closest('button') && (t !== 'keydown' || e.key === 'Enter' || e.key === ' ')) K.pressed = performance.now(); }, { passive: true, capture: true }); });
  K.hush = function () { if (now) { now.a.pause(); now.done(); } };
  K.say = function (name, el, loop) {
    var same = now && now.el === el; K.hush(); if (same && el) return null;
    var a = new Audio(K.asset('snd/' + name + '.mp3')); a.loop = !!loop;
    var me = { a: a, el: el, done: function () { if (el) { el.classList.remove('playing'); el.setAttribute('aria-pressed', 'false'); } if (now === me) now = null; } };
    now = me; if (el) { el.classList.add('playing'); el.setAttribute('aria-pressed', 'true'); }
    a.onended = me.done; a.onerror = me.done; var p = a.play(); if (p) p.catch(me.done); return a;
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-say]'); if (!b) return;
    K.say(b.dataset.say, b, b.hasAttribute('data-loop'));
    var h = b.closest('.book') || b; h.classList.remove('hop'); void h.offsetWidth; h.classList.add('hop');
  });
  addEventListener('pagehide', K.hush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) K.hush(); });

  function ready() {
    /* Things marked data-in arrive as they come into view. */
    if (!K.calm && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      K.$$('[data-in]').forEach(function (el) { io.observe(el); });
      root.classList.add('moves');
    }
    /* Loops only run while they can be seen. */
    var vis = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('live', e.isIntersecting); }); }, { rootMargin: '10%' });
    K.$$('[data-live]').forEach(function (el) { vis.observe(el); });
    K.$$('[data-mail]').forEach(function (el) { var a = ['onceuponfold', 'gmail.com'].join('@'); el.textContent = a; if (el.tagName === 'A') el.href = 'mailto:' + a; });
    var c = K.$('#copy'), m = K.$('#email');
    if (c) c.addEventListener('click', function () {
      var sel = function () { var r = document.createRange(); r.selectNodeContents(m); var s = getSelection(); s.removeAllRanges(); s.addRange(r); c.textContent = 'Selected'; };
      try { navigator.clipboard.writeText(m.textContent).then(function () { c.textContent = 'Copied'; setTimeout(function () { c.textContent = 'Copy'; }, 1600); }, sel); } catch (e) { sel(); }
    });
    var d = K.$('#player');
    if (d && d.showModal) {
      var v = K.$('video', d);
      K.$$('[data-player]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); K.hush(); d.showModal(); var p = v.play(); if (p) p.catch(function () {}); }); });
      d.addEventListener('close', function () { v.pause(); }); d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ready) : ready();
})();

/* The pop-up book. Everything lies in one tilted plane (the table); each piece of paper is hinged at its foot
   and stands up out of it. Scrolling lifts a leaf over the spine: the old pieces fold flat, the next ones stand. */
(function () {
  var K = window.Kit, table = K.$('#table'), stage = K.$('#stage'), track = K.$('#track'), A = K.base;
  if (!table) return; // only the homepage has the book
  // [picture, x across the spread 0-100, distance from the front edge 0-100, height as % of a page's width, extra class]
  var S = [
    { g: 'groundDay', sky: 'skyDay', far: ['farHills', 'hillBack'], p: [['cloud', 22, 97, 14, 'fly'], ['cloud', 78, 96, 11, 'fly'], ['tree', 9, 76, 62], ['houseBricks', 72, 70, 82], ['cottageMother', 27, 66, 70], ['fence', 93, 58, 20], ['wolf', 50, 47, 50, 'talk'], ['pig', 69, 30, 40], ['pigSticks', 84, 24, 38], ['pigBricks', 30, 28, 40], ['motherPig', 12, 30, 44], ['grassTuft', 3, 5, 13], ['flowerPink', 21, 4, 14], ['grassTuft', 46, 3, 12], ['flowerBlue', 61, 5, 14], ['grassTuft', 97, 6, 14]] },
    { g: 'groundJack', sky: 'skyHarvest', far: ['fieldsFar', 'fieldsBack'], p: [['jackCloud', 14, 96, 14, 'fly'], ['cloudCastle', 80, 97, 58, 'fly'], ['appleTree', 7, 74, 60], ['jackCottage', 27, 64, 66], ['beanstalk', 50, 50, 150, 'grow'], ['cloverTuft', 44, 48, 20], ['cloverTuft', 56, 48, 20], ['daisy', 50, 47, 21], ['cow', 74, 42, 44], ['jackMum', 88, 34, 48], ['jackWave', 34, 24, 46], ['hen', 14, 20, 24], ['daisy', 4, 5, 18], ['mushroom', 24, 4, 13], ['cloverTuft', 63, 4, 14], ['daisy', 79, 5, 18], ['cloverTuft', 96, 6, 15]] },
    { g: 'grannyFloor', sky: 'grannyWall', room: 1, far: [], p: [['teaTable', 14, 60, 40], ['wolfInBed', 66, 52, 72, 'talk'], ['grandmaSporty', 89, 26, 52], ['redHood', 32, 26, 48], ['cookiePlate', 50, 10, 18], ['broom', 4, 34, 50]] },
    { g: 'groundGoats', sky: 'skyDay', far: ['fjellFar', 'fjellBack'], p: [['goatsCloud', 22, 96, 12, 'fly'], ['raceCloud', 74, 96, 9, 'fly'], ['turfHut', 11, 72, 46], ['mountainBirch', 93, 72, 62], ['bigGoat', 47, 57, 46, 'up'], ['goatBridge', 50, 56, 44], ['trollEars', 57, 30, 44, 'talk'], ['midGoat', 80, 38, 38], ['kidGoat', 19, 30, 30], ['thistleTop', 5, 5, 18], ['crunchGrass', 30, 4, 15], ['harebell', 72, 4, 18], ['crunchGrass', 96, 6, 17]] },
    { g: 'terraceFloor', sky: 'skyMoonlit', dark: 1, far: ['rooftops', 'terrace'], p: [['chandaMama', 78, 97, 34, 'fly'], ['starSleep', 18, 96, 15, 'fly'], ['starAwake', 36, 97, 12, 'fly'], ['starYawn', 56, 97, 13, 'fly'], ['neemTree', 21, 70, 60], ['waterTank', 92, 70, 48], ['papaLap', 52, 38, 66], ['jasminePot', 82, 26, 32], ['mynaSleep', 22, 24, 22]] }
  ];
  var bg = function (n) { return 'url(' + A + 'bg/' + n + '.webp)'; };
  var el = function (c, par) { var d = document.createElement('div'); d.className = c; (par || table).appendChild(d); return d; };
  el('cloth'); el('coverL'); el('coverR'); el('block');
  var left = el('half left'), right = el('half right');
  S.forEach(function (s, i) {
    s.el = el('spread'); s.wall = el('wall' + (s.room ? ' room' : ''), s.el); s.wall.style.backgroundImage = bg(s.sky);
    s.far.forEach(function (n, k) { var h = el('hill h' + k, s.el); h.style.backgroundImage = bg(n); (s.hills = s.hills || []).push(h); });
    s.bits = s.p.map(function (p) {
      var d = document.createElement('div'), im = new Image(); d.className = 'bit ' + (p[4] || ''); im.alt = ''; im.decoding = 'async';
      if (i > 1) im.loading = 'lazy'; im.src = A + 'art/' + p[0] + '.webp'; d.appendChild(im); s.el.appendChild(d);
      d.style.cssText = '--x:' + p[1] + ';bottom:' + p[2] + '%;--h:' + p[3] + ';z-index:' + (100 - p[2]);
      return { d: d, im: im, p: p, late: (100 - p[2]) / 100 * .45, fly: p[4] === 'fly', grow: p[4] === 'grow', x: p[1] };
    });
  });
  var leaf = el('leaf'), front = el('face front', leaf), back = el('face back', leaf), cover = el('cover'); cover.innerHTML = '<div class="outside"><img src="' + A + 'app-icon.png" alt=""><b>Once Upon<br>a Fold</b></div><div class="inside"></div>';
  // Nothing may be cut off by the edge of the screen: slide any piece that would stick out back in (narrow phones).
  function fit(b) {
    if (!b.im.naturalWidth) return;
    var css = getComputedStyle(stage), w = table.offsetWidth / 2, pull = +css.getPropertyValue('--in') || 1;
    var tall = b.im.offsetHeight / w, half = b.im.offsetWidth / w / 2, lift = b.fly ? .4 : b.d.classList.contains('up') ? .27 : 0;
    var near = 3.4 / (3.4 - (.51 - 1.02 * b.p[2] / 100) * .829 - .559 * (tall + lift)); // how much closer (bigger) its top edge is
    var r = table.parentNode.getBoundingClientRect(), mid = (r.left + r.right) / 2, side = b.p[1] < 50 ? mid : innerWidth - mid;
    var most = Math.max(0, (side - 8) / w / near - half) * 50 / pull;
    b.d.style.setProperty('--x', b.p[1] < 50 ? Math.max(b.p[1], 50 - most) : Math.min(b.p[1], 50 + most));
  }
  function fitAll() { S.forEach(function (s) { s.bits.forEach(fit); }); }
  S.forEach(function (s) { s.bits.forEach(function (b) { if (b.im.complete) fit(b); b.im.addEventListener('load', function () { fit(b); }); }); });
  addEventListener('resize', fitAll);
  var stand = function (d, a, extra) { d.style.transform = (d.classList.contains('bit') ? 'translateX(-50%) ' + (d.classList.contains('up') ? 'translateZ(calc(var(--w) * var(--k) * .27)) ' : '') : '') + 'rotateX(' + a.toFixed(2) + 'deg)' + (extra || ''); };
  function pose(s, up, t, on) { // up: 0 folded flat, 1 standing
    var show = up > .002 && on; if (s.shown !== show) { s.shown = show; s.el.style.visibility = show ? 'visible' : 'hidden'; } if (!show) return;
    s.wall.style.opacity = K.map(up, .05, .4); (s.hills || []).forEach(function (h) { h.style.opacity = s.wall.style.opacity; });
    var w = K.back(K.map(up, 0, .6)); stand(s.wall, -180 + 90 * w); (s.hills || []).forEach(function (h, k) { stand(h, -180 + 90 * K.back(K.map(up, .1 + k * .08, .7 + k * .08))); });
    s.bits.forEach(function (b, k) {
      var u = K.map(up, .12 + b.late, .55 + b.late), e = K.back(u), sway = K.calm ? 0 : Math.sin(t * 1.5 + k * 1.7) * 1.1;
      if (b.fly) b.d.style.transform = 'translateX(-50%) rotateX(-90deg) translateY(calc(var(--w) * var(--k) * ' + (-.4 * e - .02 + Math.sin(t * .8 + k) * .008).toFixed(4) + ')) scale(' + e.toFixed(3) + ')';
      else if (b.grow) { stand(b.d, -90, ' scaleY(' + Math.max(.02, K.smooth(K.map(up, .5, 1))).toFixed(3) + ')'); b.d.style.opacity = up > .5 ? 1 : 0; }
      else { b.d.style.opacity = K.map(up, 0, .3) * (e > .02 ? 1 : 0); stand(b.d, -90 * Math.min(1.12, e), ' rotateZ(' + (sway * Math.min(1, e)).toFixed(2) + 'deg)'); }
    });
  }
  var says = K.$$('.say', stage), n = S.length, born = null, was = -1, shown = -1;
  var T = K.track(track, function (p, t) {
    if (born === null) born = t; var intro = K.calm ? 1 : K.map(t - born, .35, 3), open = K.smooth(K.map(intro, 0, .55)), rise = K.map(intro, .42, 1);
    var pos = p * (n - 1) * 1.04, i = Math.min(n - 1, Math.floor(pos)), f = i === n - 1 ? 0 : K.map(pos - i, .5, .94); // each page rests, then turns
    var turn = K.smooth(K.map(f, .24, .8));
    cover.style.transform = 'translateZ(3px) rotateY(' + (-180 * open).toFixed(2) + 'deg)'; cover.style.visibility = open < 1 ? 'visible' : 'hidden';
    left.style.visibility = open > .5 ? 'visible' : 'hidden';
    table.style.setProperty('--shift', (-50 * (1 - open)).toFixed(2));
    S.forEach(function (s, k) { pose(s, k === i ? Math.min(rise, 1 - K.map(f, 0, .36)) : k === i + 1 ? K.map(f, .6, 1) : 0, t, k === i || k === i + 1); });
    var done = f >= 1, key = done ? i + 1 : i + (f > 0 ? .5 : 0);
    if (key !== was) { was = key;
      left.style.backgroundImage = bg(S[done ? i + 1 : i].g); right.style.backgroundImage = bg(S[f > 0 ? i + 1 : i].g);
      if (f > 0) { front.style.backgroundImage = bg(S[i].g); back.style.backgroundImage = bg(S[i + 1].g); }
      leaf.style.visibility = f > 0 && f < 1 ? 'visible' : 'hidden'; if (f > 0 && !done) K.fx('page-turn', .25);
    }
    if (f > 0) { leaf.style.transform = 'translateZ(3px) rotateY(' + (-180 * turn).toFixed(2) + 'deg)'; }
    var cur = f > .5 ? i + 1 : i;
    if (cur !== shown) { shown = cur; says.forEach(function (s, k) { s.classList.toggle('on', k === cur); s.inert = k !== cur; }); stage.classList.toggle('dark', !!S[cur].dark); K.$('#turn span').textContent = cur === n - 1 ? 'See the books' : 'Turn the page'; }
  });
  K.$('#turn').addEventListener('click', function () { if (shown >= n - 1) K.$('#books').scrollIntoView({ behavior: K.calm ? 'auto' : 'smooth' }); else T.go((shown + 1) / (n - 1) / 1.04 + .03); });
  // Once the book has scrolled away, the App Store button is gone too, so the bar at the top follows along with a small one.
  var bar = K.$('.top');
  new IntersectionObserver(function (e) { bar.classList.toggle('along', !e[0].isIntersecting && e[0].boundingClientRect.top < 0); }, { rootMargin: '-60px 0px 0px 0px' }).observe(track);
})();
