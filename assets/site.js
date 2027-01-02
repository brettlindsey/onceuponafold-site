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
  function load(name) {
    return buffers[name] || (buffers[name] = fetch('assets/snd/' + name + '.mp3').then(function (r) { return r.arrayBuffer(); })
      .then(function (data) { return new Promise(function (ok, no) { audio.decodeAudioData(data, ok, no); }); }));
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
    }
    function away() { // the headline goes with the straw
      blown = true;
      letters.forEach(function (l) {
        var r = l.getBoundingClientRect(), x = innerWidth - r.left + 120 + Math.random() * 260, y = -40 - Math.random() * innerHeight * .34, turn = 180 + Math.random() * 540, wait = (r.left / innerWidth) * 260 + Math.random() * 90;
        l.animate([{ transform: 'none' }, { transform: 'translate(-6px,2px) rotate(-5deg)', offset: .1 }, { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + turn + 'deg)' }], { duration: 900, delay: wait, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
      });
      play('wind-whoosh', 1);
    }
    function press(e) {
      if (e && e.button) return;
      wake(); ['wolf-huff', 'wind-whoosh', 'sticks-clack', 'pop-mid'].forEach(function (n) { if (audio) load(n).catch(function () {}); });
      if (state === 'after' || state === 'land') { state = 'build'; film.currentTime = 0; settle(); start(); play('sticks-clack', .6); return; }
      if (state !== 'idle' && state !== 'build') return;
      held = true; state = 'huff'; button.classList.add('down'); label.textContent = 'Now let go'; play('wolf-huff', .9); start();
      if (film.currentTime < BREATH - .05) film.playbackRate = film.currentTime < IDLE ? 4 : 2.5; // hurry through the wait
    }
    function release() { if (!held) return; held = false; button.classList.remove('down'); if (film.paused) start(); }
    button.addEventListener('pointerdown', function (e) { if (button.setPointerCapture) try { button.setPointerCapture(e.pointerId); } catch (x) {} press(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { button.addEventListener(t, release); });
    button.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    button.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') release(); });
    button.addEventListener('blur', release);
    button.addEventListener('click', function (e) { if (e.detail === 0 && !held && state !== 'huff' && state !== 'blow') { if (!film.getAttribute('src')) pick(); press(); setTimeout(release, 900); } }); // switch control and voice control only "click"
    button.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    film.addEventListener('playing', function () { film.classList.add('on'); });
    film.addEventListener('ended', function () { if (state === 'after' || state === 'land') { state = 'after'; film.currentTime = AFTER; start(); } });
    function tick() {
      requestAnimationFrame(tick);
      if (!seen || film.readyState < 2) return;
      var t = film.currentTime;
      if (state === 'build' && t >= IDLE) state = 'idle';
      else if (state === 'idle' && t >= BREATH - .05) film.currentTime = IDLE;
      else if (state === 'huff') {
        if (t >= BREATH - .05 && film.playbackRate !== 1) film.playbackRate = 1;
        if (t >= FULL) { if (held) film.pause(); else { state = 'blow'; sec.dataset.at = 'blow'; start(); } }
      } else if (state === 'blow' && !blown && t >= GONE) away();
      else if (state === 'blow' && t >= LAND) { state = 'land'; sec.dataset.at = 'after'; label.textContent = 'Build it again'; after.textContent = 'Bricks. He had not planned for bricks.'; play('pop-mid', .6); back(700); }
      else if (state === 'land' && t >= AFTER) state = 'after';
      else if (state === 'after' && t >= END) film.currentTime = AFTER;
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

  /* ---- 2. Scenes that move with your finger: a strip of pictures on a canvas, one for each bit of scrolling. ---- */
  var SEQ = { stalk: 84, moon: 42 };
  $$('canvas[data-seq]').forEach(function (canvas) {
    var name = canvas.dataset.seq, count = SEQ[name], pin = canvas.closest('.pin'), notes = $$('.say', pin), g = canvas.getContext('2d'), sky = document.createElement('canvas');
    var narrow = matchMedia('(max-aspect-ratio: 4/5)'), tall = narrow.matches && !calm, frames = [], near = false, cur = -1, shown = -1, going = false, loading = 0, begun = false;
    var sound = name === 'stalk' ? ['beanstalk-grow', .1, .4] : ['sleepy-yawn', .55, .9];
    var url = function (i) { return 'assets/seq/' + name + (tall ? '-tall/' : '-wide/') + String(i).padStart(3, '0') + '.webp'; };
    var order; function plan() { // every eighth picture first, then the ones between
      order = []; [8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < count; i += s) if (order.indexOf(i) < 0) order.push(i); }); if (order.indexOf(count - 1) > 3) { order.splice(order.indexOf(count - 1), 1); order.splice(3, 0, count - 1); }
      if (saving) order = order.slice(0, Math.ceil(count / 4) + 1);
    }
    plan();
    function size() { var d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; shown = -1; } }
    function fetchMore() {
      while (loading < 6 && order.length) (function (i) {
        var im = new Image(), set = frames; loading++;
        im.onload = function () { var done = function () { set[i] = im; loading--; shown = -1; fetchMore(); run(); }; if (im.decode) im.decode().then(done, done); else done(); };
        im.onerror = function () { loading--; fetchMore(); };
        im.src = url(i);
      })(order.shift());
    }
    function draw(at) {
      var best = -1; for (var d = 0; d < count && best < 0; d++) { if (frames[at - d]) best = at - d; else if (frames[at + d]) best = at + d; }
      if (best < 0 || best === shown) return; shown = best;
      var im = frames[best], W = canvas.width, H = canvas.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      s = Math.min(s, Math.max(W / im.naturalWidth * 1.03, H * .68 / im.naturalHeight)); // taller than the picture: more sky on top, nobody cut off at the sides
      var w = im.naturalWidth * s, h = im.naturalHeight * s, more = H - h;
      g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - w) / 2, more > 0 ? more : more / 2, w, h);
      if (more > 1) {
        var soft = h * .16, k = sky.getContext('2d'); sky.width = 5; sky.height = 64;
        k.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .05, 0, 0, 5, 1); k.drawImage(sky, 0, 0, 5, 1, 0, 0, 5, 64);
        var fade = k.createLinearGradient(0, 64 * more / (more + soft), 0, 64); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'transparent');
        k.globalCompositeOperation = 'destination-in'; k.fillStyle = fade; k.fillRect(0, 0, 5, 64);
        g.drawImage(sky, .5, 0, 4, 64, 0, 0, W, more + soft);
      }
    }
    function aim() { var r = pin.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1); }
    function step() {
      var to = aim(); cur = cur < 0 ? to : cur + (to - cur) * .16; if (Math.abs(to - cur) < .0008) cur = to;
      size(); draw(Math.round(cur * (count - 1)));
      if (sound && audio && !calm && to > sound[1] && to < sound[2]) { play(sound[0], .45); sound = null; } // once, and only if sound is already on
      notes.forEach(function (n) { var s = n.style; n.classList.toggle('on', cur >= +s.getPropertyValue('--a') - .001 && cur < +s.getPropertyValue('--b')); });
      if (near && cur !== to) requestAnimationFrame(step); else going = false;
    }
    function run() { if (!going) { going = true; requestAnimationFrame(step); } }
    if (calm) { // one still picture, every word
      order = [name === 'moon' ? count - 1 : count - 8]; aim = function () { return order.still; }; order.still = order[0] / (count - 1);
    }
    new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); begun = true; fetchMore(); } }, { rootMargin: '150% 0px' }).observe(pin);
    new IntersectionObserver(function (e) { near = e[0].isIntersecting; if (near) run(); }).observe(pin);
    addEventListener('scroll', function () { if (near) run(); }, { passive: true });
    addEventListener('resize', function () { shown = -1; run(); });
    if (!calm && narrow.addEventListener) narrow.addEventListener('change', function () { // the phone is turned, or the Duo opened
      tall = narrow.matches; frames = []; shown = -1; plan(); if (begun) fetchMore();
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
      film.poster = 'assets/peeks/' + book.id + '.webp'; film.src = 'assets/peeks/' + book.id + '.mp4';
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
