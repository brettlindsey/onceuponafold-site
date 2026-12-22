/* Shared by every design: scroll progress, sounds, reveals, the video player and the e-mail address.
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
  K.base = (document.currentScript.getAttribute('src') || '').replace(/kit\.js.*$/, '');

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
