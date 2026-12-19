// Photographs the site's pages at phone and computer width, for a look before publishing.
//   node automation/shoot.js <out-folder>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2] || '/tmp/site-shots';
  require('fs').mkdirSync(out, { recursive: true });
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch();
  for (const [name, width] of [['phone', 390], ['computer', 1280]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const file of ['index.html', 'support.html']) {
      await page.goto('file://' + path.join(root, file));
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(out, `${file.replace('.html', '')}-${name}.jpg`), fullPage: true, quality: 80 });
    }
    await page.close();
  }
  await browser.close();
  console.log('Saved to', out);
})();
