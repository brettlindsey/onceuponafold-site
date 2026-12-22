/* The little bookshop: walk up to the door, in, and along the shelves. */
(function () {
  var K = window.Kit, $ = K.$, shop = $('#shop'), over = $('#over'), board = $('#board'), door = $('.door'), pave = $('.pavement'), deep = $('.deep'), rung = false;
  // the shelves you see through the door: a few dozen spines, no two the same
  (function () { var r = 7, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; }, C = ['#8A2C2B', '#B8742B', '#1D4339', '#2F4F86', '#D9A38B', '#6C4A7D', '#EBDDBB', '#C99B45', '#5B7F79'], h = ''; for (var s = 0; s < 5; s++) { var base = 47 + s * 47, x = 2; h += '<rect y="' + base + '" width="120" height="4" fill="#8A5A33"/><rect y="' + (base + 4) + '" width="120" height="3" fill="#2E1A0C"/>';
    while (x < 116) { var w = 4 + rnd() * 6, t = 24 + rnd() * 15, c = C[Math.floor(rnd() * 9)], y = base - t, lean = rnd() > .9 ? 9 : 0; if (rnd() > .93) { x += 8; continue; } h += '<g' + (lean ? ' transform="rotate(' + lean + ' ' + (x + w) + ' ' + base + ')"' : '') + '><rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + t.toFixed(1) + '" rx=".7" fill="' + c + '"/><rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (w * .28).toFixed(1) + '" height="' + t.toFixed(1) + '" rx=".7" fill="#000" opacity=".2"/><path d="M' + x.toFixed(1) + ' ' + (y + 4).toFixed(1) + 'h' + w.toFixed(1) + 'M' + x.toFixed(1) + ' ' + (base - 5).toFixed(1) + 'h' + w.toFixed(1) + '" stroke="#F7DFA5" stroke-width=".7" opacity=".8"/></g>'; x += w + (lean ? 6 : .5); } }
    $('.inside').innerHTML = $('.deep').innerHTML = '<svg viewBox="0 0 120 235" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + h + '</svg>'; })();
  K.track($('#street'), function (q, t) {
    var p = Math.min(1, q / .6); // the room slides over the last stretch
    var z = K.map(p, .06, 1), e = z * z * (1.4 - .4 * z), s = 1 + e * 5.4, o = K.map(p, .02, .22), d = K.smooth(K.map(p, .22, .62));
    shop.style.transform = 'scale(' + s.toFixed(4) + ')'; pave.style.transform = 'scale(' + (1 + e * 6.4).toFixed(4) + ')'; pave.style.opacity = 1 - K.map(p, .3, .6);
    over.style.opacity = 1 - o; over.style.transform = 'translateY(' + (-o * 60).toFixed(1) + 'px)'; over.style.visibility = o >= 1 ? 'hidden' : '';
    board.style.opacity = 1 - K.map(p, .08, .3); board.style.transform = 'translate(' + (K.map(p, .02, .35) * 60).toFixed(1) + 'vw,0)'; board.style.visibility = p > .32 ? 'hidden' : '';
    deep.style.opacity = K.smooth(K.map(p, .72, .92)).toFixed(3); deep.style.visibility = p > .72 ? 'visible' : 'hidden'; deep.style.transform = 'scale(' + (1 + K.map(p, .72, 1) * .12 + K.map(q, .6, 1) * .06).toFixed(4) + ')'; door.style.transform = 'rotateY(' + (-104 * d).toFixed(2) + 'deg)';
    if (d > .3 && !rung) { rung = true; K.fx('chime', .4); K.fx('door-creak', .25); } if (d < .1) rung = false;
  });
  // covers open to show who lives inside; touch: tap the cover
  K.$$('.room .book:not(.soon)').forEach(function (b, i) {
    var c = $('.cover', b), img = $('img', c), lid = document.createElement('button'), h = $('h3', b).textContent; lid.type = 'button'; lid.className = 'lid'; lid.setAttribute('aria-label', 'Open ' + h); lid.setAttribute('aria-expanded', 'false');
    lid.innerHTML = '<span class="face"><b></b></span><span class="liner"></span>'; $('b', lid).textContent = h; var em = img.cloneNode(); em.alt = ''; lid.firstChild.appendChild(em); c.appendChild(lid);
    lid.onclick = function () { var on = !c.classList.contains('open'); K.$$('.cover.open').forEach(function (o) { if (o !== c) { o.classList.remove('open'); $('.lid', o).setAttribute('aria-expanded', 'false'); } }); c.classList.toggle('open', on); lid.setAttribute('aria-expanded', on); K.fx(on ? 'book-open' : 'book-close', .5); };
  });
  // the receipt prints from the shelf itself, so it is always right
  $('#items').innerHTML = ''; K.$$('.room .book:not(.soon)').forEach(function (b) { var li = document.createElement('li'), a = document.createElement('span'), c = document.createElement('span'); a.textContent = $('h3', b).textContent; c.textContent = b.querySelector('.tag') && /free/i.test($('.tag', b).textContent) ? 'free' : 'included'; li.appendChild(a); li.appendChild(c); $('#items').appendChild(li); });
  // the lamp dims the whole shop
  var cord = $('#cord'), l2 = $('#lamp2'); function lamp() { var on = document.body.classList.toggle('lampoff'); [cord, l2].forEach(function (b) { b.setAttribute('aria-pressed', on); }); $('span', l2).textContent = on ? 'Turn the lights up' : 'Turn the lights down'; K.fx('pop-mid', .4); } cord.onclick = l2.onclick = lamp;
})();
