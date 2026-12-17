const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const paper = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/utokyo-ee-2023/paper.json'), 'utf8'));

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
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    const requested = new Set();
    page.on('request', r => requested.add(new URL(r.url()).pathname.slice(1)));
    const shot = async name => {
      if (!process.env.STUDY_ROOM_SCREENSHOTS) return;
      fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, name + '.png'), animations: 'disabled' });
    };
    await page.goto(origin + '/question-practice.html?paper=utokyo-ee-2023');
    await page.waitForSelector('#app:not([hidden])');

    // 打开第 1 题后，空闲时预取第 2 题的题图
    const next = paper.questions[1].parts.map(p => p.src);
    await page.waitForFunction(srcs => srcs.every(s => performance.getEntriesByType('resource').some(e => e.name.endsWith(s))), next);
    assert.ok(next.every(s => requested.has(s)));

    // 题号下拉与数字键跳题
    assert.equal(await page.locator('#question-jump option').count(), paper.questions.length);
    await page.selectOption('#question-jump', '2');
    assert.match(await page.locator('#nav-position').textContent(), /^3 \//);
    assert.match(page.url(), new RegExp('q=' + paper.questions[2].id));
    await page.locator('#question').focus();
    await page.keyboard.press('1');
    assert.match(await page.locator('#nav-position').textContent(), /^1 \//);
    assert.equal(await page.inputValue('#question-jump'), '0');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.inputValue('#question-jump'), '1');

    // 放大比例刷新后保留，存在独立的阅读偏好键里
    await page.click('#enlarge');
    await page.click('#zoom-in');
    await page.click('#zoom-in');
    assert.equal(await page.locator('#zoom-level').textContent(), '150%');
    await page.click('#close-zoom');
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('japan-study-journal:reader:v1'))), { zoom: 150 });
    await page.reload();
    await page.waitForSelector('#app:not([hidden])');
    await page.click('#enlarge');
    assert.equal(await page.locator('#zoom-level').textContent(), '150%');
    await page.click('#close-zoom');

    // 宽屏专注模式：笔记展开在题目右侧
    await page.click('#focus-mode');
    assert.equal(await page.locator('#notes').evaluate(d => d.open), true);
    const notes = await page.locator('#notes').boundingBox(), content = await page.locator('#question-content').boundingBox();
    assert.ok(notes.x > content.x + content.width, 'notes sit right of the question');
    await page.fill('#question-note', '右侧笔记');
    await shot('reader-focus-1440');
    await page.click('#focus-mode');
    assert.equal(await page.locator('.notes-fab').isVisible(), false);

    // 手机：笔记按钮打开底部抽屉，Esc 关闭；无横向滚动
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator('.notes-fab').isVisible(), true);
    await page.click('.notes-fab');
    assert.equal(await page.evaluate(() => document.body.classList.contains('notes-sheet')), true);
    assert.equal(await page.locator('#notes').evaluate(d => getComputedStyle(d).position), 'fixed');
    await page.locator('#notes').evaluate(d => Promise.all(d.getAnimations().map(a => a.finished)));
    const sheet = await page.locator('#notes').boundingBox();
    assert.ok(Math.abs(sheet.y + sheet.height - 844) < 2, 'sheet is pinned to the bottom ' + JSON.stringify(sheet));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'question-note');
    assert.equal(await page.inputValue('#question-note'), '右侧笔记');
    await shot('reader-sheet-390');
    // 抽屉开着也能换题，笔记跟着换
    await page.locator('#question').evaluate(el => el.focus());
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.inputValue('#question-note'), '');
    assert.equal(await page.locator('#notes').evaluate(d => d.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.body.classList.contains('notes-sheet')), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'notes-fab');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    // 存储不可用时照常使用，缩放回到 100%
    const broken = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    await broken.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    const other = await broken.newPage();
    other.on('pageerror', e => errors.push(String(e)));
    await other.goto(origin + '/question-practice.html?paper=utokyo-ee-2023');
    await other.waitForSelector('#app:not([hidden])');
    await other.click('#enlarge');
    assert.equal(await other.locator('#zoom-level').textContent(), '100%');
    await other.click('#zoom-in');
    assert.equal(await other.locator('#zoom-level').textContent(), '125%');

    assert.deepEqual(errors, []);
    console.log('Reader checks passed: neighbour preload, jump select and number keys, remembered zoom, wide focus notes column, mobile notes sheet with Esc, blocked storage.');
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
