// A visit counter in the footer ("1,284 visits so far"), counted the same way as on dumbterminal.app. It counts once per visit (a tab's session),
// not per reload, through Abacus, a free counting service: no cookies are sent or kept, no referrer is sent, and
// nothing but the total comes back. A reload in the same tab reads the latest total without adding to it. Only the
// live site counts, so local checks never touch it. If the count can't be had, it stays hidden.
(function () {
  var visits = document.querySelector('[data-visits]');
  if (!visits || !window.fetch || !/(^|\.)onceuponstorybooks\.com$/.test(location.hostname)) return;
  var store = function (value) {
    try { if (value) sessionStorage.setItem('ouaf-visitor', '1'); return sessionStorage.getItem('ouaf-visitor') === '1'; }
    catch (e) { return false; }
  };
  fetch('https://abacus.jasoncameron.dev/' + (store() ? 'get' : 'hit') + '/onceuponafold.com/visits',
    { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      var n = data && Math.floor(Number(data.value));
      if (!(n > 0)) return;
      store(true);
      visits.querySelector('[data-count]').textContent = n.toLocaleString('en-US');
      visits.hidden = false;
    })
    .catch(function () { /* no counter today */ });
})();
