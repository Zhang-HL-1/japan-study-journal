const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

// 手机上工具页的第一个筛选控件要尽早出现：开头的介绍不应占满一屏多
const pages = [
  { file: 'exam-scope.html', control: '#scope-school', limit: 900, hidden: ['.scope-hero .scope-jump', '.scope-principles'], shown: ['#scope-map-link'] },
  { file: 'desk.html', control: '#target-school', limit: 760, hidden: [], shown: [] }
];

(async () => {
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    try { res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const origin = 'http://127.0.0.1:' + server.address().port, errors = [];
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.on('pageerror', e => errors.push(String(e)));
      for (const item of pages) {
        await page.goto(origin + '/' + item.file);
        await page.waitForSelector(item.control + ' option', { state: 'attached' });
        const top = await page.locator(item.control).evaluate(el => el.getBoundingClientRect().top + scrollY);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 0, `${item.file} has no horizontal scroll at ${width}px`);
        for (const selector of item.shown) assert.equal(await page.locator(selector).isVisible(), true, `${selector} stays visible`);
        for (const selector of item.hidden) assert.equal(await page.locator(selector).isVisible(), width > 700, `${selector} only shows on wide screens`);
        if (width === 390) {
          assert.ok(top < item.limit, `${item.file}: first control at ${Math.round(top)}px should be above ${item.limit}px`);
          assert.equal(await page.locator('h1').evaluate(h => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight))), 1, `${item.file} title fits one line`);
          if (process.env.STUDY_ROOM_SCREENSHOTS) {
            fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
            await page.screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, 'compact-' + item.file.replace('.html', '') + '-390.png') });
          }
        }
      }
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log('Mobile compact checks passed: exam scope and desk show their first control within the first screen and a half, one-line titles, wide layout unchanged.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
