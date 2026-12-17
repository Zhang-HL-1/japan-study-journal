const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const data = require('../data/coverage.json');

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
    const page = await browser.newPage({ viewport: { width: 1360, height: 1000 } });
    page.on('pageerror', e => errors.push(String(e)));
    const shot = async name => {
      if (!process.env.STUDY_ROOM_SCREENSHOTS) return;
      fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, name + '.png'), fullPage: true, animations: 'disabled' });
    };
    await page.goto(origin + '/coverage.html');
    await page.waitForSelector('#matrix tbody tr');
    assert.equal(await page.locator('#matrix tbody tr').count(), data.schools.length);
    assert.equal(await page.locator('#matrix thead th').count(), 11, '默认近 10 年');
    const total = data.schools.reduce((n, s) => n + s.questions, 0).toLocaleString('en-US');
    assert.match(await page.innerText('#summary'), new RegExp(total + ' 题'));

    // 东科 2025 年已拆题，格子链接到当年原卷目录
    const row = page.locator('#matrix tbody tr').filter({ hasText: '東京科学大学' });
    const latest = Math.max(...data.schools.flatMap(s => s.years.map(y => y.year)));
    const col = latest - 2025 + 2;
    assert.equal(await row.locator(`td:nth-child(${col}) .cv-dot`).getAttribute('class'), 'cv-dot is-split');
    assert.match(await row.locator(`td:nth-child(${col}) a`).getAttribute('href'), /past-papers\.html\?school=science-tokyo&year=2025/);
    assert.match(await row.locator(`td:nth-child(${col}) .sr-only`).textContent(), /2025 年：\d+ 份原卷，1 册已拆题，共 8 题/);
    await shot('coverage-desktop');

    await page.click('#range button[value="0"]');
    const earliest = Math.min(...data.schools.flatMap(s => s.years.map(y => y.year)));
    assert.equal(await page.locator('#matrix thead th').count(), latest - earliest + 2);
    assert.match(page.url(), /range=all/);
    await page.reload();
    await page.waitForSelector('#matrix tbody tr');
    assert.equal(await page.locator('#range button[aria-pressed="true"]').getAttribute('value'), '0');

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + 'px');
    }
    await shot('coverage-mobile');
    assert.deepEqual(errors, []);
    console.log('Coverage checks passed: matrix rows, default range, cell links and labels, all-years toggle with URL restore, mobile widths.');
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
