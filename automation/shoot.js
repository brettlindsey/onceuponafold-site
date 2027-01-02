// Photographs the site at phone and computer width, for a look before publishing, and fails if a picture, film, sound or
// script on it is broken, if a page is too wide, or if the huff button or a book on the shelf doesn't work.
//   node automation/shoot.js <out-folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp/site-shots';
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', mp4: 'video/mp4', svg: 'image/svg+xml', woff2: 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(file, (err, data) => {
    const head = { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    if (err) { res.writeHead(404); return res.end(); }
    const part = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''); // films are fetched in pieces
    if (!part) { res.writeHead(200, { ...head, 'Content-Length': data.length }); return res.end(data); }
    const from = +part[1], to = part[2] ? +part[2] : data.length - 1;
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${from}-${to}/${data.length}`, 'Content-Length': to - from + 1 });
    res.end(data.subarray(from, to + 1));
  });
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), problems = new Set();
  const open = async (width, height, file, calm) => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference' });
    page.on('pageerror', e => problems.add(`${file}: ${e.message}`));
    page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) problems.add(`${file}: missing ${r.url().slice(base.length)}`); });
    await page.goto(base + file); await page.waitForTimeout(1200); return page;
  };
  await Promise.all([['phone', 390, 844], ['computer', 1280, 800]].flatMap(([name, w, h]) => [
    (async () => { // the huff: hold the button, let go, and the bricks land
      const page = await open(w, h, 'index.html'), at = () => page.getAttribute('#huff', 'data-at');
      const shot = n => page.screenshot({ path: path.join(out, `index-${name}-${n}.jpg`), quality: 80, type: 'jpeg' });
      await page.waitForTimeout(2200); await shot('1-huff');
      const b = await page.locator('.blow').boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(3600); await page.mouse.up();
      await page.waitForFunction(() => document.querySelector('#huff').dataset.at === 'after', null, { timeout: 20000 }).catch(() => {});
      if (await at() !== 'after') problems.add(`index.html: the huff button doesn't blow the house down at ${w}`);
      await page.waitForTimeout(1500); await shot('2-bricks');
    })(),
    (async () => { // the scenes that move with the finger, and a book opened from the shelf
      const page = await open(w, h, 'index.html');
      for (const [id, steps] of [['climb', [.1, .45, .95]], ['bedtime', [.1, .6, 1]]]) for (const p of steps) {
        await page.evaluate(([id, p]) => { const t = document.getElementById(id), r = t.getBoundingClientRect(); scrollTo(0, scrollY + r.top + p * (r.height - innerHeight)); }, [id, p]);
        await page.waitForTimeout(1600); await page.screenshot({ path: path.join(out, `index-${name}-${id}-${p * 100}.jpg`), quality: 80, type: 'jpeg' });
      }
      const books = await page.$$eval('.book:not(.upcoming)', l => l.map(b => b.id));
      for (const id of books) {
        await page.evaluate(id => document.querySelector(`[id="${id}"] .pick`).click(), id); await page.waitForTimeout(id === books[0] ? 1200 : 250);
        const ok = await page.evaluate(() => { const d = document.querySelector('#open'), v = d.querySelector('video'); return d.open && !v.error && d.querySelector('h2').textContent.length > 0; });
        if (!ok) problems.add(`index.html: ${id} doesn't open at ${w}`);
        if (id === books[0]) await page.screenshot({ path: path.join(out, `index-${name}-book.jpg`), quality: 80, type: 'jpeg' });
        await page.evaluate(() => document.querySelector('#open').close());
      }
    })(),
    (async () => { // the whole page with motion off, in one tall photo
      const page = await open(w, h, 'index.html', true);
      for (let y = 0, end = await page.evaluate(() => document.body.scrollHeight); y < end; y += h) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(150); }
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) problems.add(`index.html: ${wide}px too wide at ${w}`);
      await page.screenshot({ path: path.join(out, `index-${name}.jpg`), quality: 80, type: 'jpeg', fullPage: true });
    })(),
    ...['support.html', 'privacy.html'].map(async file => {
      const page = await open(w, h, file);
      await page.screenshot({ path: path.join(out, `${file.replace('.html', '')}-${name}.jpg`), quality: 80, type: 'jpeg', fullPage: true });
    }),
  ]));
  await browser.close(); server.close();
  problems.forEach(p => console.log('FAIL', p));
  console.log('Saved to', out);
  process.exit(problems.size ? 1 : 0);
})();
