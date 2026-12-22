// Photographs the site at phone and computer width, for a look before publishing, and fails if a picture,
// sound or script on it is broken. The homepage's book moves as you scroll, so it is photographed scene by scene.
//   node automation/shoot.js <out-folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp/site-shots';
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', mp4: 'video/mp4' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(file, (err, data) => { res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream' }); res.end(err ? '' : data); });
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
    (async () => { // the five scenes of the book
      const page = await open(w, h, 'index.html'); await page.waitForTimeout(3000);
      for (let i = 0; i < 5; i++) {
        await page.evaluate(i => { const t = document.querySelector('#track'); scrollTo(0, t.offsetTop + (i / 4 / 1.04 + (i ? .03 : 0)) * (t.offsetHeight - innerHeight)); }, i);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: path.join(out, `index-${name}-scene${i + 1}.jpg`), quality: 80, type: 'jpeg' });
      }
    })(),
    (async () => { // everything under the book, in one tall photo
      const page = await open(w, h, 'index.html', true);
      await page.addStyleTag({ content: '.track{display:none}' });
      for (let y = 0, end = await page.evaluate(() => document.body.scrollHeight); y < end; y += h) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(120); }
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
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
