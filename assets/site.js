/* Once Upon: Story Books. The website's one script: the huff, the two scenes that move with your finger, the shelf, sounds and the e-mail button.
   No libraries, no outside hosts, nothing stored. Everything can be read with scripts or motion off. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saving = !!(navigator.connection && navigator.connection.saveData);
  if (calm) root.classList.add('calm');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---- Sounds: only ever after somebody presses something, one voice at a time. ---- */
  var quiet = false, audio = null, buffers = {}, voice = null;
  function wake() { // phones only allow sound that starts inside a tap
    if (!audio && (window.AudioContext || window.webkitAudioContext)) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio && audio.state !== 'running' && audio.resume) audio.resume().catch(function () {});
  }
  // A finger only counts as a press once it lifts, so sound that a touch started is let through then.
  ['touchend', 'click', 'keydown'].forEach(function (t) { addEventListener(t, function () { if (audio && audio.state !== 'running') wake(); }, { capture: true, passive: true }); });
  function unpacker() { return new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); } // makes sounds ready before the first press, without playing any
  function load(name) {
    return buffers[name] || (buffers[name] = fetch('assets/snd/' + name + '.mp3').then(function (r) { return r.arrayBuffer(); })
      .then(function (data) { return new Promise(function (ok, no) { (audio || unpacker()).decodeAudioData(data, ok, no); }); }));
  }
  function play(name, volume) {
    if (quiet || !audio) return;
    var asked = performance.now();
    load(name).then(function (b) {
      if (quiet) return;
      if (audio.state !== 'running') { // not allowed yet: play it if that changes at once, never late
        audio.addEventListener('statechange', function () { if (audio.state === 'running' && performance.now() - asked < 600) play(name, volume); }, { once: true }); return;
      }
      var s = audio.createBufferSource(), g = audio.createGain();
      s.buffer = b; g.gain.value = volume || .6; s.connect(g); g.connect(audio.destination); s.start();
    }).catch(function () { delete buffers[name]; });
  }
  function hush() { if (voice) { voice.a.pause(); voice.done(); } }
  function say(name, button) {
    var same = voice && voice.button === button;
    hush(); if (same) return;
    if (quiet) setQuiet(false); // pressing "Hear" asks for sound
    var a = new Audio('assets/snd/' + name + '.mp3');
    var me = { a: a, button: button, done: function () { button.classList.remove('playing'); button.setAttribute('aria-pressed', 'false'); if (voice === me) voice = null; } };
    voice = me; button.classList.add('playing'); button.setAttribute('aria-pressed', 'true');
    a.onended = a.onerror = me.done;
    var p = a.play(); if (p) p.catch(me.done);
  }
  var mute = $('.mute');
  function setQuiet(on) {
    quiet = on; if (on) hush();
    if (mute) { mute.classList.toggle('is-off', on); mute.setAttribute('aria-label', on ? 'Turn sound on' : 'Turn sound off'); }
  }
  if (mute) mute.addEventListener('click', function () { setQuiet(!quiet); if (!quiet) { wake(); play('pop-mid', .5); } });
  $$('[data-say]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { say(b.dataset.say, b); }); });
  addEventListener('pagehide', hush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) hush(); });

  /* ---- The bar at the top: gone on the way down, back on the way up. ---- */
  var bar = $('.top'), lastY = scrollY;
  if (bar && document.body.classList.contains('home')) addEventListener('scroll', function () {
    var y = scrollY;
    bar.classList.toggle('solid', y > innerHeight * .9);
    if (Math.abs(y - lastY) < 6) return;
    bar.classList.toggle('away', y > lastY && y > innerHeight * .5); lastY = y;
  }, { passive: true });

  /* ---- 1. The huff. One film, one clock (seconds in the film):
     0 the meadow folds up; 2.4 waiting (a loop of 4 s); 6.4 he breathes in; 8 he blows; 14.4 bricks (a loop of 4 s); 18.4 end. ---- */
  var IDLE = 2.4, BREATH = 6.4, FULL = 7.9, BLOW = 8, GONE = 8.25, LAND = 12.5, AFTER = 14.4, END = 18.36;
  (function () {
    var sec = $('#huff'); if (!sec) return;
    var film = $('video', sec), button = $('.blow', sec), label = $('[data-blow]', sec), after = $('.after', sec), h1 = $('h1', sec);
    var letters = cut(h1), state = 'idle', held = false, seen = true, blown = false, late;
    button.hidden = false;
    if (calm) { // no film: the button still shows what happens, as two pictures
      button.addEventListener('click', function () {
        var done = sec.dataset.at !== 'after'; sec.dataset.at = done ? 'after' : 'before';
        $$('.film source, .film img', sec).forEach(function (p) { var k = p.srcset ? 'srcset' : 'src'; p[k] = p[k].replace(/(-after)?\.webp/, done ? '-after.webp' : '.webp'); });
        label.textContent = done ? 'Build it again' : 'Huff and puff'; after.textContent = done ? 'Bricks. He had not planned for bricks.' : '';
        wake(); play(done ? 'wind-whoosh' : 'sticks-clack', .6);
      });
      label.textContent = 'Huff and puff'; return;
    }
    var tall = matchMedia('(max-aspect-ratio: 4/5)');
    function pick() {
      var src = tall.matches ? film.dataset.tall : film.dataset.wide;
      if (film.getAttribute('src') === src) return;
      film.classList.remove('on'); sec.classList.remove('still'); film.src = src; film.preload = 'auto'; state = 'build'; settle(); start();
      // The meadow folds up as the page opens. If the film is slow to come, the finished meadow shows first and the film joins in from there.
      clearTimeout(late); late = setTimeout(function () {
        if (film.classList.contains('on')) return;
        sec.classList.add('still'); film.addEventListener('loadeddata', function () { if (state === 'build' && film.currentTime < IDLE) film.currentTime = IDLE; }, { once: true });
      }, 1400);
    }
    function start() { if (!seen && state !== 'blow') return; var p = film.play(); if (p) p.catch(function () { if (film.paused && !film.classList.contains('on')) sec.classList.add('still'); /* low power mode: a picture until the button is pressed */ }); }
    function settle() { // everything back as it was before the huff
      sec.dataset.at = 'before'; label.textContent = 'Hold to huff'; after.textContent = ''; film.playbackRate = 1; held = false; button.classList.remove('down');
      back(250);
    }
    function back(wait) { // the letters drop back into place, one by one
      if (!blown) return; blown = false;
      letters.forEach(function (l, i) {
        l.getAnimations().forEach(function (a) { a.cancel(); });
        l.animate([{ transform: 'translateY(-90px) rotate(' + (i % 2 ? 24 : -24) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: wait + i * 26, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' });
      });
      setTimeout(function () { if (!blown && !held) h1.classList.remove('flying'); }, wait + letters.length * 26 + 600);
    }
    /* His sounds follow the film's own clock. If the picture waits, they wait; they never run on over the next one. */
    var CUES = [[6.4, 'wolf-breath', .95], [8.04, 'wolf-blow', 1], [8.25, 'wind-whoosh', .55], [8.85, 'straw-swish', .8], [8.85, 'wind-whoosh', .8]].map(function (c) { return { at: c[0], name: c[1], volume: c[2] }; }), before = -1;
    function ready() { CUES.forEach(function (c) { load(c.name).then(function (b) { c.b = b; }).catch(function () { delete buffers[c.name]; }); }); }
    function stop(c) { var n = c.on; if (!n) return; c.on = null; n.g.gain.setTargetAtTime(0, audio.currentTime, .015); n.s.stop(audio.currentTime + .1); }
    function follow(t) {
      var moves = t !== before && !film.paused && !film.seeking; before = t;
      if (!audio) return;
      var loud = (state === 'huff' || state === 'blow') && !quiet && !document.hidden && audio.state === 'running', now = audio.currentTime;
      CUES.forEach(function (c) {
        var into = t - c.at;
        if (c.on && (!loud || Math.abs(now - c.on.zero - into) > .15)) stop(c);
        if (c.on || !loud || !moves || !c.b || into < -.05 || into > c.b.duration - .08) return; // asked for a moment ahead, so it starts on time
        var skip = into < .06 ? 0 : into, when = now + Math.max(0, -into), n = c.on = { s: audio.createBufferSource(), g: audio.createGain(), zero: when - skip };
        n.s.buffer = c.b; n.g.gain.setValueAtTime(skip ? 0 : c.volume, now); if (skip) n.g.gain.linearRampToValueAtTime(c.volume, now + .04); // joining late: no click
        n.s.connect(n.g); n.g.connect(audio.destination); n.s.start(when, skip);
      });
    }
    function away() { // the headline goes with the straw
      blown = true;
      letters.forEach(function (l) {
        var r = l.getBoundingClientRect(), x = innerWidth - r.left + 120 + Math.random() * 260, y = -40 - Math.random() * innerHeight * .34, turn = 180 + Math.random() * 540, wait = (r.left / innerWidth) * 260 + Math.random() * 90;
        l.animate([{ transform: 'none' }, { transform: 'translate(-6px,2px) rotate(-5deg)', offset: .1 }, { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + turn + 'deg)' }], { duration: 900, delay: wait, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
      });
    }
    function press(e) {
      if (e && e.button) return;
      wake(); ready(); ['sticks-clack', 'pop-mid'].forEach(function (n) { if (audio) load(n).catch(function () {}); });
      if (state === 'after' || state === 'land') { state = 'build'; film.currentTime = 0; settle(); start(); play('sticks-clack', .6); return; }
      if (state !== 'idle' && state !== 'build') return;
      h1.classList.add('flying'); held = true; state = 'huff'; button.classList.add('down'); label.textContent = 'Now let go'; start();
      if (film.currentTime >= IDLE && film.currentTime < BREATH - .05) film.currentTime = BREATH - .05; else if (film.currentTime < IDLE) film.playbackRate = 4; // straight to his breath, or hurry while the meadow folds up
    }
    function release() { if (!held) return; held = false; button.classList.remove('down'); if (film.paused) start(); }
    button.addEventListener('pointerdown', function (e) { if (button.setPointerCapture) try { button.setPointerCapture(e.pointerId); } catch (x) {} press(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { button.addEventListener(t, release); });
    button.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    button.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') release(); });
    button.addEventListener('blur', release);
    button.addEventListener('click', function (e) { if (e.detail === 0 && !held && state !== 'huff' && state !== 'blow') { if (!film.getAttribute('src')) pick(); press(); setTimeout(release, 900); } }); // switch control and voice control only "click"
    button.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    film.addEventListener('playing', function () { if (!film.classList.contains('on') && !saving && (window.OfflineAudioContext || window.webkitOfflineAudioContext)) ready(); film.classList.add('on'); });
    film.addEventListener('ended', function () { if (state === 'after' || state === 'land') { state = 'after'; film.currentTime = AFTER; start(); } });
    function tick() {
      requestAnimationFrame(tick);
      if (!seen || film.readyState < 2) { follow(before); return; }
      var t = film.currentTime;
      if (state === 'build' && t >= IDLE) state = 'idle';
      else if (state === 'idle' && t >= BREATH - .05) film.currentTime = IDLE;
      else if (state === 'huff') {
        if (t >= IDLE && film.playbackRate !== 1) { film.playbackRate = 1; if (t < BREATH - .05) film.currentTime = BREATH - .05; }
        if (t >= FULL) { if (held) film.pause(); else { state = 'blow'; sec.dataset.at = 'blow'; start(); } }
      } else if (state === 'blow' && !blown && t >= GONE) away();
      else if (state === 'blow' && t >= LAND) { state = 'land'; sec.dataset.at = 'after'; label.textContent = 'Build it again'; after.textContent = 'Bricks. He had not planned for bricks.'; play('pop-mid', .6); back(700); }
      else if (state === 'land' && t >= AFTER) state = 'after';
      else if (state === 'after' && t >= END) film.currentTime = AFTER;
      follow(t);
    }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) start(); else if (!held) { film.pause(); } }, { threshold: .05 }).observe(sec);
    film.muted = true;
    if (saving) { sec.classList.add('still'); button.addEventListener('pointerdown', pick, { once: true, capture: true }); button.addEventListener('keydown', pick, { once: true, capture: true }); }
    else pick();
    (tall.addEventListener ? tall.addEventListener.bind(tall, 'change') : tall.addListener.bind(tall))(function () { if (film.getAttribute('src')) pick(); });
    tick();
  })();

  /* Splits a headline into paper letters. Screen readers still hear the sentence. */
  function cut(h) {
    var words = h.textContent.trim().split(/\s+/), all = [], box = document.createElement('span');
    box.setAttribute('aria-hidden', 'true'); h.setAttribute('aria-label', words.join(' ')); h.textContent = '';
    words.forEach(function (w, i) {
      var word = document.createElement('span'); word.className = 'w';
      w.split('').forEach(function (c) { var l = document.createElement('span'); l.className = 'l'; l.textContent = c; word.appendChild(l); all.push(l); });
      if (i) box.appendChild(document.createTextNode(' ')); box.appendChild(word);
    });
    h.appendChild(box); return all;
  }

  /* ---- 2. Scenes that move with your finger: a strip of pictures on a canvas, one for each bit of scrolling.
     Smooth, because the next pictures are unpacked ahead of time in a helper (never while the page moves), two
     neighbours melt into each other, and the canvas is never bigger than the picture. ---- */
  var SEQ = { stalk: 144, moon: 72 };
  var helper = null; // unpacks pictures away from the page, where the browser can
  function unpack(blob, done) {
    if (helper === null) {
      helper = false;
      if (window.Worker && window.createImageBitmap) try {
        var code = 'onmessage=function(e){var d=e.data;createImageBitmap(d.b).then(function(m){postMessage({n:d.n,m:m},[m])},function(){postMessage({n:d.n})})}';
        helper = { w: new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))), n: 0, jobs: {} };
        helper.w.onmessage = function (e) { var j = helper.jobs[e.data.n]; delete helper.jobs[e.data.n]; if (e.data.m) j.done(e.data.m); else plainly(j.blob, j.done); };
        helper.w.onerror = function () { var jobs = helper.jobs; helper = false; Object.keys(jobs).forEach(function (n) { plainly(jobs[n].blob, jobs[n].done); }); };
      } catch (x) { helper = false; }
    }
    if (helper) { var n = ++helper.n; helper.jobs[n] = { blob: blob, done: done }; helper.w.postMessage({ n: n, b: blob }); } else plainly(blob, done);
  }
  function plainly(blob, done) {
    var im = new Image(), u = URL.createObjectURL(blob), end = function (m) { URL.revokeObjectURL(u); done(m); };
    im.onload = function () { if (im.decode) im.decode().then(function () { end(im); }, function () { end(im); }); else end(im); };
    im.onerror = function () { end(null); }; im.src = u;
  }
  $$('canvas[data-seq]').forEach(function (canvas) {
    var name = canvas.dataset.seq, count = SEQ[name], pin = canvas.closest('.pin'), g = canvas.getContext('2d', { alpha: false });
    var notes = $$('.say', pin).map(function (n) { return { el: n, a: +n.style.getPropertyValue('--a') - .001, b: +n.style.getPropertyValue('--b'), on: false }; });
    var wideAt = 0, highAt = 0; // the window the set was picked for
    var which = function () { var a = (wideAt = innerWidth) / (highAt = innerHeight); return calm ? 'wide' : a <= .6 ? 'tall' : a <= 1 ? 'mid' : a <= 1.5 ? 'land' : 'wide'; };
    var shape = which(), blobs = [], ready = [], asked = [], busy = 0, round = 0, near = false, cur = -1, way = 1, shown = '', going = false, last = 0, loading = 0, begun = false, drawn = false, order;
    var sound = name === 'stalk' ? ['beanstalk-grow', .1, .4] : ['sleepy-yawn', .55, .9];
    var KEEP = 18; // every eighteenth picture stays unpacked, for a fast flick
    function plan() { // a few pictures from everywhere first, then the ones between
      order = []; [KEEP, 9, 3, 1].forEach(function (s) { for (var i = 0; i < count; i += s) if (order.indexOf(i) < 0) order.push(i); });
      order.splice(order.indexOf(count - 1), 1); order.splice(3, 0, count - 1);
      if (saving) order = order.filter(function (i) { return i % 3 === 0 || i === count - 1; });
      if (calm) order = [name === 'moon' ? count - 1 : count - 14];
    }
    plan();
    var still = order[0];
    function fetchMore() {
      var mine = round;
      while (loading < 6 && order.length) (function (i) {
        loading++;
        fetch('assets/seq/' + name + '-' + shape + '/' + String(i).padStart(3, '0') + '.webp?v=20270102d').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
          if (mine === round) { blobs[i] = b; run(); }
        }).catch(function () {}).then(function () { if (mine === round) { loading--; fetchMore(); } });
      })(order.shift());
    }
    function drop(i) { if (ready[i] && ready[i].close) ready[i].close(); ready[i] = null; }
    function prepare(at) { // the pictures just ahead first, then just behind, then the ones far apart
      var i, d, want = [];
      for (d = 0; d <= 8; d++) { want.push(at + d * way); if (d && d <= 3) want.push(at - d * way); }
      for (i = 0; i < count; i += KEEP) want.push(i); want.push(count - 1);
      for (i = 0; i < count; i++) if (ready[i] && Math.abs(i - at) > 9 && i % KEEP && i !== count - 1) drop(i);
      for (d = 0; d < want.length && busy < 3; d++) { i = want[d]; if (blobs[i] && !ready[i] && !asked[i]) ask(i); }
    }
    function ask(i) {
      var mine = round; asked[i] = true; busy++;
      unpack(blobs[i], function (m) { if (mine !== round) { if (m && m.close) m.close(); return; } busy--; asked[i] = !m; if (m) ready[i] = m; run(); });
    }
    function fresh() { round++; for (var i = 0; i < count; i++) drop(i); blobs = []; asked = []; busy = loading = 0; shown = ''; }
    function put(im, see) {
      var w = im.width, h = im.height, cw = canvas.clientWidth, ch = canvas.clientHeight, s = Math.max(cw / w, ch / h);
      var d = Math.min(devicePixelRatio || 1, 1 / s), W = Math.round(cw * d), H = Math.round(ch * d); // never more dots than the picture has
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      if (!drawn) { drawn = true; canvas.classList.add('on'); } // a plain sky until the first picture is here, never a black box
      g.globalAlpha = see; g.drawImage(im, (W - w * s * d) / 2, (H - h * s * d) / 2, w * s * d, h * s * d);
    }
    function draw(at) {
      var a = Math.floor(at + .02), mix = Math.max(0, at - a), i, d, key;
      if (ready[a] && (mix < .03 || ready[a + 1])) { key = a + '/' + mix.toFixed(2); if (key === shown) return true; put(ready[a], 1); if (mix >= .03) put(ready[a + 1], mix); shown = key; return true; }
      for (d = 0; d < count; d++) { i = ready[a - d] ? a - d : ready[a + d] ? a + d : -1; if (i >= 0) { if (shown !== i + '/0.00') { put(ready[i], 1); shown = i + '/0.00'; } return false; } }
      return false;
    }
    function aim() { if (calm) return still; var r = pin.getBoundingClientRect(); return Math.round(clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1) * (count - 1)); } // comes to rest on a whole picture, so it is sharp
    function step(now) {
      var to = aim(), ms = last ? Math.min(64, now - last) : 16; last = now;
      if (cur < 0) cur = to; else { cur += (to - cur) * (1 - Math.exp(-ms / 105)); if (Math.abs(to - cur) < .03) cur = to; }
      if (to !== cur) way = to > cur ? 1 : -1;
      prepare(Math.round(cur)); var done = draw(cur), p = cur / (count - 1);
      if (sound && audio && !calm && to / (count - 1) > sound[1] && to / (count - 1) < sound[2]) { play(sound[0], .45); sound = null; } // once, and only if sound is already on
      notes.forEach(function (n) { var on = p >= n.a && p < n.b; if (on !== n.on) { n.on = on; n.el.classList.toggle('on', on); } });
      if (near && (cur !== to || (!done && busy))) requestAnimationFrame(step); else { going = false; last = 0; }
    }
    function run() { if (!going && near) { going = true; requestAnimationFrame(step); } }
    new IntersectionObserver(function (e) { // pictures come as you get close, and are put away again when you are far past
      if (e[0].isIntersecting) { if (!begun) { begun = true; fetchMore(); } } else for (var i = 0; i < count; i++) drop(i);
    }, { rootMargin: '150% 0px' }).observe(pin);
    new IntersectionObserver(function (e) { near = e[0].isIntersecting; if (near) { shown = ''; run(); } }, { rootMargin: '60% 0px' }).observe(pin);
    addEventListener('scroll', run, { passive: true });
    addEventListener('resize', function () { // also: the phone is turned, or the Duo opened
      if (innerWidth === wideAt && Math.abs(innerHeight - highAt) < 160) { shown = ''; run(); return; } // only Safari's address bar coming or going
      var old = shape; shape = which(); if (shape !== old) { fresh(); plan(); if (begun) fetchMore(); }
      shown = ''; run();
    });
  });

  /* ---- 3. The shelf: every book opens and shows its own moment. ---- */
  var box = $('#open');
  if (box && box.showModal) {
    var film = $('video', box), hear = $('.hear', box), from = null;
    var open = function (book) {
      from = book; var get = function (s) { return $(s, book).textContent; };
      box.style.setProperty('--cloth', book.style.getPropertyValue('--cloth'));
      $('h2', box).textContent = get('h3'); $('.twist', box).textContent = get('.twist'); $('.part', box).textContent = get('.part');
      $('.tag', box).hidden = book.id !== 'three-little-pigs';
      hear.dataset.name = book.dataset.sayName; $('span', hear).textContent = book.dataset.hear;
      film.poster = 'assets/peeks/' + book.id + '.webp?v=20270102f'; film.src = 'assets/peeks/' + book.id + '.mp4?v=20270102f';
      film.setAttribute('aria-label', 'A short film of the page where ' + get('.part').charAt(0).toLowerCase() + get('.part').slice(1)); film.controls = calm;
      box.showModal(); wake(); play('book-open', .6);
      if (!calm && !saving) { var p = film.play(); if (p) p.catch(function (x) { if (x.name === 'NotAllowedError') film.controls = true; }); } else film.controls = true;
    };
    $$('.book:not(.upcoming)').forEach(function (book) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.setAttribute('aria-label', 'Open ' + $('h3', book).textContent); b.setAttribute('aria-haspopup', 'dialog');
      b.addEventListener('click', function () { open(book); }); book.appendChild(b);
    });
    hear.addEventListener('click', function () { say(hear.dataset.name, hear); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('close', function () { hush(); film.pause(); film.removeAttribute('src'); film.load(); play('book-close', .5); if (from) $('.pick', from).focus({ preventScroll: true }); });
    var named = function () { var b = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (b && b.classList.contains('book') && !box.open) { b.scrollIntoView({ block: 'center', inline: 'center' }); open(b); } };
    addEventListener('hashchange', named); setTimeout(named, 400); // onceuponstorybooks.com/#three-little-pigs opens that book
  }

  /* ---- Films that play while you can see them. ---- */
  $$('video[data-play]').forEach(function (v) {
    if (calm || saving) { v.controls = true; return; }
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) { var p = v.play(); if (p) p.catch(function (x) { if (x.name === 'NotAllowedError') v.controls = true; }); } else v.pause(); }, { threshold: .25 }).observe(v);
  });

  /* ---- Old links to #privacy and #support ---- */
  if (/^#(privacy|support)$/.test(location.hash) && document.body.classList.contains('home')) location.replace(location.hash.slice(1) + '.html');

  /* ---- The support address is put together only when someone presses the button, so programs that collect addresses
     from web pages don't find it here. It then shows on the page too, for anyone without a mail app set up. ---- */
  $$('button[data-mail]').forEach(function (b) {
    b.hidden = false; b.parentNode.classList.add('ready');
    b.addEventListener('click', function () {
      var a = ['hello', ['onceuponstorybooks', 'com'].join('.')].join(String.fromCharCode(64)), link = document.createElement('a');
      link.href = 'mailto:' + a; link.textContent = a; b.replaceWith(link); link.focus(); link.click();
    });
  });
})();
