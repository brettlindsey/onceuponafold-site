/* Unfold. A real page from the app opens like a card, then the beanstalk grows out of its crease. */
(function () {
  var K = window.Kit, $ = K.$, page = $('#page'), l = $('.l', page), r = $('.r', page), pops = $('#pops'), first = $('#first'), second = $('#second'), born = 0;
  var el = { castle: $('.castle', pops), stalk: $('.stalk', pops), cloud: $('.c1', pops), giant: $('.giant', pops), jack: $('.jk', pops), bird: $('.bird', pops) }, m = matchMedia('(max-width:1000px)');
  K.track($('#unfold'), function (p, t) {
    born = born || t; var hello = K.calm ? 1 : K.smooth(K.map(t - born, .1, 1.6)), open = K.smooth(K.map(p, .02, .42)), up = K.map(p, .46, .92), phone = m.matches;
    var ang = K.mix(K.mix(88, 58, hello), 0, open), S = K.mix(phone ? .8 : .66, phone ? 1 : .86, open), pg = K.smooth(K.map(p, .4, .62)); if (!phone) S -= pg * .14;
    l.style.transform = 'rotateY(' + ang.toFixed(2) + 'deg)'; r.style.transform = 'rotateY(' + (-ang).toFixed(2) + 'deg)';
    l.firstChild.style.opacity = (ang / 90 * .5).toFixed(3); r.firstChild.style.opacity = (ang / 90 * .25).toFixed(3);
    page.style.transform = 'translate3d(' + (phone ? 0 : pg * 19) + 'vw,' + (K.mix(phone ? 17 : 35, phone ? 14 : 4, open) + pg * (phone ? 6 : 12)).toFixed(2) + 'svh,0) scale(' + S.toFixed(4) + ')';
    first.style.opacity = 1 - K.map(p, .04, .16); first.style.transform = 'translateY(' + (-K.map(p, 0, .2) * 12) + 'svh)'; first.style.visibility = p > .17 ? 'hidden' : '';
    var s = K.smooth(K.map(p, .5, .62)); second.style.opacity = s; second.style.visibility = s > 0 ? 'visible' : 'hidden'; second.style.transform = 'translateY(' + ((1 - s) * 40).toFixed(1) + 'px)';
    var g = K.smooth(K.map(up, 0, .7)), pop = function (a) { return Math.max(0, K.back(K.map(up, a, a + .28))); }, wob = function (k) { return K.calm ? 0 : Math.sin(t * 1.1 + k) * 1.2; };
    el.stalk.style.height = (g * 100).toFixed(2) + '%'; el.jack.style.bottom = (g * 100 - 7).toFixed(2) + '%'; el.jack.style.opacity = K.map(up, .01, .06); el.jack.style.rotate = (Math.sin(g * 26 + (K.calm ? 0 : t * .8)) * 6).toFixed(2) + 'deg';
    [['castle', .5], ['cloud', .56], ['giant', .68], ['bird', .4]].forEach(function (x, k) { var v = pop(x[1]); el[x[0]].style.scale = v.toFixed(3); el[x[0]].style.visibility = v ? 'visible' : 'hidden'; el[x[0]].style.translate = '0 ' + wob(k * 2).toFixed(2) + '%'; });
  });
  // the sentence that darkens as it is read
  var sp = $('#spoken'), text = sp.textContent; sp.innerHTML = ''; text.split(' ').forEach(function (w) { var s = document.createElement('span'); s.textContent = w; sp.appendChild(s); sp.appendChild(document.createTextNode(' ')); }); var ws = K.$$('span', sp), said = -1;
  function read() { var b = sp.getBoundingClientRect(), v = K.calm ? 1 : K.map(innerHeight * .86 - b.top, 0, b.height + innerHeight * .34), n = Math.round(v * ws.length); if (n === said) return; said = n; ws.forEach(function (w, i) { w.classList.toggle('on', i < n); }); }
  addEventListener('scroll', read, { passive: true }); read();
  // day and night
  var sl = $('#slide'), inp = $('input', sl), touched = false, set = function () { sl.style.setProperty('--v', inp.value + '%'); }; inp.addEventListener('input', function () { touched = true; set(); }); set();
  if (!K.calm) new IntersectionObserver(function (e, o) { if (!e[0].isIntersecting) return; o.disconnect(); var t0 = performance.now(); (function go(t) { if (touched) return; var q = K.clamp((t - t0) / 2600); inp.value = 100 - K.smooth(q) * 62; set(); if (q < 1) requestAnimationFrame(go); })(t0); }, { threshold: .4 }).observe(sl);
  var w = $('.wave'); for (var i = 0; i < 34; i++) { var b = document.createElement('i'); b.style.cssText = '--h:' + (18 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)) * 82).toFixed(0) + '%;--d:' + (i % 7 * -.19).toFixed(2) + 's'; w.appendChild(b); }
})();
