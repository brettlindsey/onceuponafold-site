/* Huff and puff: five little toys, one per screen. Each plays itself once, works by touch, mouse and keyboard. */
(function () {
  var K = window.Kit, A = '../assets/art/', $ = K.$, W = function () { return innerWidth; };
  var once = function (el, fn, at) { new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); setTimeout(fn, 500); } }, { threshold: at || .55 }).observe(el); };
  var pics = function (n) { n.forEach(function (x) { new Image().src = A + x + '.webp'; }); };

  /* 1. Huff: hold to fill the wolf's cheeks, let go and everything light flies off, then drops back. */
  var h1 = $('#letters'), words = h1.textContent.split(' '), wolf = $('#wolf'), straw = $('#straw'), blow = $('#blow'), huff = $('#huff'); h1.innerHTML = '';
  words.forEach(function (w, i) { var s = document.createElement('span'); s.className = 'word'; s.setAttribute('aria-hidden', 'true'); w.split('').forEach(function (c) { var l = document.createElement('i'); l.textContent = c; s.appendChild(l); }); h1.appendChild(s); if (i < words.length - 1) h1.appendChild(document.createTextNode(' ')); });
  var bits = K.$$('i', h1).concat(straw).map(function (el) { return { el: el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }; }), st = [];
  pics(['wolfInhale', 'wolfPuff', 'wolfTired', 'wolfSheepish', 'strawBits']);
  for (var i = 0; i < 14; i++) { var im = new Image(); im.src = A + 'strawBits.webp'; im.alt = ''; im.className = 'fleck'; $('.ground').appendChild(im); st.push({ el: im, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, life: 0 }); }
  var face = function (n) { wolf.src = A + n + '.webp'; }, hold = 0, solo = 0, t0 = 0, state = 0, back = 0, after = [];
  function start(alone) { var cut = state && solo && alone !== 1; if (state && !cut) return; state = 1; solo = alone === 1; hold = 0; after.forEach(clearTimeout); huff.classList.remove('puff'); t0 = performance.now(); face('wolfInhale'); huff.classList.add('inhale'); K.fx('wolf-huff', .6); if (!cut) loop(); }
  function letgo() { if (state !== 1) return; state = 2; var pow = K.clamp(.35 + hold * .75, 0, 1.1); face('wolfPuff'); huff.classList.remove('inhale'); huff.classList.add('puff'); blow.style.setProperty('--p', 0); K.fx('wolf-puff', .7); K.fx('sticks-crack', .3);
    if (K.calm) { state = 0; pt = 0; wolf.style.scale = ''; huff.classList.remove('puff'); after = [setTimeout(function () { face('wolfSheepish'); }, 1200)]; return; }
    var wx = wolf.getBoundingClientRect(), cx = wx.right, cy = wx.top + wx.height * .3;
    bits.forEach(function (b) { if (solo && b.el !== straw) return; var r = b.el.getBoundingClientRect(), dx = r.left - cx, d = Math.hypot(dx, r.top - cy) / W(), f = pow * (1.25 - Math.min(.8, d)); b.vx = (900 + Math.random() * 1300) * f; b.vy = -(300 + Math.random() * 900) * f; b.vr = (Math.random() - .3) * 900 * f; });
    st.forEach(function (s) { s.x = s.y = 0; s.life = 1; s.vx = 500 + Math.random() * 1400; s.vy = -200 - Math.random() * 800; s.vr = Math.random() * 700; });
    back = performance.now() + 1500; after = [setTimeout(function () { huff.classList.remove('puff'); face('wolfTired'); }, 900), setTimeout(function () { face('wolfSheepish'); }, 2900)]; }
  var pt = 0; function loop(t) {
    if (!state) return;
    t = t || performance.now(); var dt = Math.min(.033, (t - (pt || t)) / 1000); pt = t;
    if (state === 1) { hold = K.clamp((t - t0) / 1300); blow.style.setProperty('--p', hold); if (!K.calm) wolf.style.scale = (1 + hold * .1) + ' ' + (1 + hold * .06); bits.forEach(function (b, k) { if (K.calm || solo && b.el !== straw) return; b.el.style.transform = 'translate(' + (-hold * 9 * Math.random()).toFixed(1) + 'px,' + (hold * 5 * (Math.random() - .5)).toFixed(1) + 'px)'; }); }
    if (state === 2) { wolf.style.scale = ''; var home = t > back, still = true;
      bits.forEach(function (b, k) { if (solo && b.el !== straw) return; if (home) { var k1 = 46, c = 9; b.vx += (-k1 * b.x - c * b.vx) * dt; b.vy += (-k1 * b.y - c * b.vy) * dt; b.vr += (-k1 * b.r - c * b.vr) * dt; } else { b.vy += 900 * dt; b.vx *= .985; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.vx) * .2 > 1.2) still = false; b.el.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px) rotate(' + b.r.toFixed(1) + 'deg)'; });
      st.forEach(function (s) { s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; s.life -= dt * .6; s.el.style.opacity = Math.max(0, s.life); s.el.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) rotate(' + s.r + 'deg)'; });
      if (home && still) { state = 0; pt = 0; bits.forEach(function (b) { b.x = b.y = b.r = b.vx = b.vy = b.vr = 0; b.el.style.transform = ''; }); return; } }
    requestAnimationFrame(loop);
  }
  blow.addEventListener('pointerdown', function (e) { e.preventDefault(); start(); }); ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { (n === 'blur' ? window : document).addEventListener(n, letgo); });
  blow.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }); blow.addEventListener('keyup', letgo); blow.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  if (!K.calm) setTimeout(function () { if (!state && scrollY < 80 && !K.touched) { start(1); setTimeout(function () { if (solo) letgo(); }, 850); } }, 1500);

  /* 2. Grow: drag the beans up. */
  var grow = $('#grow'), pull = $('#pull'), g = .12, goal = .12, drag = null, gr = 0;
  var gset = function () { g += (goal - g) * .16; if (Math.abs(goal - g) < .001) g = goal; grow.style.setProperty('--g', g.toFixed(4)); grow.classList.toggle('top', g > .9); if (g !== goal) gr = requestAnimationFrame(gset); else gr = 0; }, to = function (v) { goal = K.clamp(v, .12, 1); if (!gr) gr = requestAnimationFrame(gset); };
  pull.addEventListener('pointerdown', function (e) { drag = { y: e.clientY, g: goal, m: 0 }; pull.setPointerCapture(e.pointerId); K.fx('beanstalk-grow', .5); });
  pull.addEventListener('pointermove', function (e) { if (drag) { drag.m = Math.max(drag.m, Math.abs(e.clientY - drag.y)); to(drag.g + (drag.y - e.clientY) / (innerHeight * .55)); } });
  pull.addEventListener('pointerup', function () { if (drag && drag.m < 6) to(goal > .8 ? .12 : 1); drag = null; }); pull.addEventListener('keydown', function (e) { var d = { ArrowUp: .2, ArrowDown: -.2 }[e.key]; if (d) { e.preventDefault(); to(goal + d); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); to(goal > .8 ? .12 : 1); } });
  gset(); once(grow, function () { if (!drag && goal < .2) to(.55); });

  /* 3. Knock twice. */
  var door = $('#door'), n = 0, last = 0, knock = function (quiet) { door.classList.remove('hit'); void door.offsetWidth; door.classList.add('hit'); if (!quiet) K.fx('door-knock', .6); };
  door.addEventListener('click', function () { if (door.classList.contains('open')) { door.classList.remove('open'); n = 0; return; } var t = Date.now(); n = t - last < 1800 ? n + 1 : 1; last = t; knock(); if (n >= 2) { n = 0; setTimeout(function () { door.classList.add('open'); K.fx('door-creak', .5); setTimeout(function () { K.say('baby-bear'); }, 700); }, 350); } });
  once($('#knock'), function () { if (!door.classList.contains('open')) { knock(1); setTimeout(function () { knock(1); }, 420); } });

  /* 4. Pile: up to twenty. */
  var stack = $('#stack'), prin = $('.prin', stack), M = ['matsHoney', 'matsRose', 'matsSky', 'matsMint', 'matsPlum'], many = 0, num = $('#count'), more = $('#more'), pile = $('#pile'), add = function () { if (many >= 5) { K.$$('.mat', stack).forEach(function (m) { m.remove(); }); many = 0; } var m = document.createElement('div'); m.className = 'mat'; m.innerHTML = '<img src="' + A + M[many] + '.webp" alt="">'; m.style.setProperty('--k', many); m.style.setProperty('--tilt', ((many % 2 ? 1 : -1) * (.6 + many * .35)) + 'deg'); stack.appendChild(m); many++; num.textContent = many * 4; pile.style.setProperty('--n', many); prin.classList.remove('bump'); void prin.offsetWidth; prin.classList.add('bump'); K.fx('mattress-flump', .5); };
  pics(M); add(); more.addEventListener('click', function () { add(); if (many === 5) setTimeout(function () { K.say('princess-boulder'); }, 500); $('span', more).textContent = many >= 5 ? 'Start again' : 'Pile it higher'; });
  once(pile, function () { if (many === 1) { add(); if (!K.calm) setTimeout(add, 480); } });

  /* 5. Lay: surprises tumble out and pile up. */
  var hen = $('#hen'), yard = $('#yard'), L = ['nestCupcake', 'stripySock', 'rubberDuck', 'tinyUmbrella', 'nestEgg'], k = 0, things = [], going = 0; pics(L);
  function lay(quiet) { hen.classList.remove('squeeze'); void hen.offsetWidth; hen.classList.add('squeeze'); var i2 = new Image(); i2.src = A + L[k % 5] + '.webp'; i2.alt = ''; yard.appendChild(i2); var w = Math.min(190, W() * .26), Y = yard.clientHeight, X = yard.clientWidth, slots = Math.max(3, Math.floor(X / (w * .95))), s = k % slots, row = Math.floor(k / slots) % 3; i2.style.width = w + 'px'; i2.style.zIndex = 5 - row;
    things.push({ el: i2, x: X * .5, y: Y * .45, vx: 0, vy: -Y * 1.1, tx: (s + .5) * X / slots, floor: Y - w * .86 - row * w * .55, r: 0, w: w, t: 0 }); if (!quiet) { K.fx(k % 5 === 4 ? 'meadow-cheer' : 'hen-cluck', .5); } k++; if (things.length > slots * 3) things.shift().el.remove(); if (!going) { going = 1; requestAnimationFrame(fall); } }
  var ft = 0; function fall(t) { var dt = Math.min(.03, (t - (ft || t)) / 1000); ft = t; var busy = false; things.forEach(function (o) { if (o.done) return; busy = true; o.t += dt; o.vy += 2600 * dt; o.y += o.vy * dt; o.x += (o.tx - o.x) * Math.min(1, dt * 3.4); o.r = (o.tx - o.x) * .12; if (o.y > o.floor) { o.y = o.floor; o.vy *= -.42; if (Math.abs(o.vy) < 90 && Math.abs(o.tx - o.x) < 2) o.done = true; } o.el.style.transform = 'translate(' + (o.x - o.w / 2).toFixed(1) + 'px,' + o.y.toFixed(1) + 'px) rotate(' + o.r.toFixed(1) + 'deg)'; }); if (busy) requestAnimationFrame(fall); else { going = 0; ft = 0; } }
  hen.addEventListener('click', function () { lay(); }); once($('#lay'), function () { lay(1); setTimeout(function () { lay(1); }, 650); });
})();
