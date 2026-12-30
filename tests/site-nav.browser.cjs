const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium, devices } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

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
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', e => errors.push(String(e)));
    // 桌面：每页 4 个入口，所在分组高亮
    const expected = { 'index.html': '首页', 'schools.html': '院校', 'hsp.html': '院校', 'exam-scope.html': '院校', 'campus-map.html': '院校', 'practice.html': '练习', 'topics.html': '练习', 'drill.html': '练习', 'past-papers.html': '练习', 'answers.html': '练习', 'desk.html': '我的书桌' };
    for (const [file, label] of Object.entries(expected)) {
      await page.goto(origin + '/' + file);
      for (const nav of ['#nav-schools','#mobile-nav']) assert.equal(await page.locator(nav+' a[href="targets-compare.html"]').count(),1,file);
      for (const nav of ['#nav-schools','#mobile-nav']) assert.equal(await page.locator(nav+' a[href="hsp.html"]').count(),1,file);
      assert.equal(await page.locator('.main-nav > a, .main-nav > .nav-group').count(), 4, file);
      const active = label.length === 2 && label !== '首页'
        ? await page.locator('.nav-group.is-active .nav-group-button').textContent()
        : await page.locator('.main-nav > a[aria-current="page"]').textContent();
      assert.equal(active.trim(), label, file);
      assert.equal(await page.locator(`.nav-menu a[href="${file}"][aria-current="page"], .main-nav > a[href="${file}"][aria-current="page"]`).count(), 1, file);
    }
    // 悬停打开、移开关闭；键盘 Enter 打开、方向键移动、Esc 关闭并回到按钮
    await page.goto(origin + '/topics.html');
    await page.hover('.nav-group-button[aria-controls="nav-practice"]');
    await page.waitForSelector('#nav-practice:not([hidden])');
    await page.mouse.move(10, 700);
    await page.waitForSelector('#nav-practice', { state: 'hidden' });
    await page.locator('.nav-group-button[aria-controls="nav-schools"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#nav-schools').isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), 'schools.html');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), 'exam-scope.html');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#nav-schools').isHidden(), true);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-controls')), 'nav-schools');
    await page.locator('.nav-group-button[aria-controls="nav-schools"]').click();
    await page.locator('#nav-schools a[href="campus-map.html"]').click();
    await page.waitForURL(/campus-map\.html/);
    assert.equal(await page.locator('.tab-bar').isVisible(), false, 'no tab bar on desktop');

    // 手机：底部标签栏、当前分组、搜索按钮、菜单仍可用、逐题练习页不出现
    const m = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
    m.on('pageerror', e => errors.push(String(e)));
    for (const view of [page, m]) {
      await view.goto(origin + '/hsp.html');
      await view.waitForSelector('#hsp-list li');
      const list = view.locator('#hsp-list li');
      assert.equal(await list.count(), 124);
      await view.click('.hsp-note summary');
      assert.equal(await view.locator('.hsp-note a:visible').count(), 5);
      assert.ok(await view.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await view.click('.hsp-types button[value="公立"]');
      assert.equal(await list.count(), 14);
      await view.check('#hsp-known');
      assert.equal(await list.count(), 1);
      await view.click('#hsp-reset');
      await view.selectOption('#hsp-region', '关东');
      await view.fill('#hsp-query', '东科');
      await view.reload();
      await view.waitForSelector('#hsp-list li');
      assert.equal(await list.count(), 1);
      assert.equal(await list.locator('a').getAttribute('href'), 'schools.html?school=science-tokyo');
      await view.fill('#hsp-query', '早稲田');
      assert.equal(await list.locator('strong').innerText(), '早稻田大学');
      await view.fill('#hsp-query', '名工大');
      assert.ok(await view.isVisible('#hsp-empty'));
      await view.click('#hsp-reset');
      assert.equal(await list.count(), 124);
    }
    await m.goto(origin + '/exam-scope.html');
    assert.equal(await m.locator('.tab-bar').isVisible(), true);
    assert.equal(await m.locator('.tab-bar [aria-current="page"]').textContent(), '院校');
    assert.equal(await m.locator('.site-header .search-trigger').isVisible(), false);
    await m.locator('.tab-bar button').click();
    assert.equal(await m.locator('.search-dialog').evaluate(d => d.open), true);
    await m.keyboard.press('Escape');
    await m.locator('.menu-button').click();
    assert.equal(await m.locator('#mobile-nav').isVisible(), true);
    assert.equal(await m.locator('#mobile-nav a[href="topics.html"]').count(), 1);
    await m.locator('#mobile-nav a[href="topics.html"]').click();
    await m.waitForURL(/topics\.html/);
    assert.equal(await m.locator('.tab-bar [aria-current="page"]').textContent(), '练习');
    const bar = await m.locator('.tab-bar').boundingBox();
    const viewport = m.viewportSize();
    assert.ok(Math.abs(bar.y + bar.height - viewport.height) < 2, 'tab bar sticks to the bottom');
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await m.goto(origin + '/question-practice.html?paper=utokyo-ee-2023');
    await m.waitForSelector('#app:not([hidden])');
    assert.equal(await m.locator('.tab-bar').count(), 0, 'practice page keeps its swipe area clear');
    assert.equal(await m.locator('.search-trigger').isVisible(), true);

    await m.goto(origin + '/index.html');
    await m.locator('.menu-button').click();
    await m.locator('#mobile-nav a[href="timeline.html"]').click();
    await m.waitForURL(/timeline\.html/);
    const { events, schools } = require('../timeline-data');
    for (const view of [m, page]) {
      if (view === page) await view.goto(origin + '/timeline.html');
      await view.waitForSelector('#line[d]');
      assert.match(await view.locator('time[datetime="2027-07-09"]').textContent(),/07.09–10、12–14/);
      assert.equal(await view.locator('.node').count(), events.length);
      assert.equal(await view.evaluate(() => {
        const path = document.getElementById('line');
        const svg = path.ownerSVGElement.getBoundingClientRect();
        return document.documentElement.scrollWidth <= innerWidth &&
          path.getAttribute('d').match(/M/g).length === 1 &&
          [...document.querySelectorAll('.dot')].every(dot => {
            const rect = dot.getBoundingClientRect();
            return path.isPointInStroke(new DOMPoint(rect.x + rect.width / 2 - svg.x, rect.y + rect.height / 2 - svg.y));
          });
      }), true);
      assert.deepEqual(await view.locator('time').evaluateAll(times => times.map(t => t.dateTime)), events.map(e => e.date).sort());
      const picker = view.locator('#school');
      assert.equal(await picker.locator('option').count(), Object.keys(schools).length + 1);
      const dots = () => view.locator('.dot').evaluateAll(items => items.map(dot => {
        const { x, y } = dot.getBoundingClientRect();
        return [x, y, getComputedStyle(dot).backgroundColor];
      }));
      const original = await dots();
      assert.equal(new Set(original.map(d => d[2])).size, Object.keys(schools).length);
      for (const id of ['kyushu', 'utokyo']) {
        await picker.selectOption(id);
        const expected = events.filter(e => e.school === id).length;
        assert.equal(await view.locator('.highlight[data-school="' + id + '"]').count(), expected);
        assert.equal(await view.locator('.dim').count(), events.length - expected);
        assert.equal(await view.locator('#count').textContent(), expected + ' 个节点');
        const current = await dots();
        assert.deepEqual(current.map(d => d.slice(0, 2)), original.map(d => d.slice(0, 2)));
        assert.equal(new Set(current.map(d => d[2])).size, 2);
      }
      await view.locator('.dim').first().click();
      await view.waitForSelector('dialog[open] a');
      await view.keyboard.press('Escape');
      await picker.selectOption('');
      assert.deepEqual(await dots(), original);
      await picker.selectOption('waseda');
      assert.equal(await view.locator('.highlight[data-school="waseda"]').count(), 17);
      for (const [date, file] of [['2027-02-26', '826800a47141627813e63bbc65b8189b.pdf#page=19'],
        ['2027-07-23', '49a7e931a34fa66d6fbf7f8fd228a5ec.pdf#page=18']]) {
        await view.locator('.highlight time[datetime="' + date + '"]').click();
        assert.ok((await view.locator('dialog[open] a').first().getAttribute('href')).endsWith(file));
        await view.keyboard.press('Escape');
      }
      await picker.selectOption('');
      await view.locator('.node').first().click();
      await view.waitForSelector('dialog[open] a');
      await view.keyboard.press('Escape');
      await view.locator('#guides').click();
      assert.equal(await view.locator('dialog[open] section').count(), Object.keys(schools).length);
      await view.locator('dialog button').click();
    }

    assert.deepEqual(errors, []);
    console.log('Site nav checks passed: four grouped entries with active state on 11 pages, hover and keyboard dropdowns, mobile tab bar with search, hamburger menu, no tab bar on question practice.');
  } finally {
    if (browser) await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
