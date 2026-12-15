const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium, devices } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };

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
    const watch = page => page.on('pageerror', e => errors.push(String(e)));
    const shot = async (page, name) => {
      if (!process.env.STUDY_ROOM_SCREENSHOTS) return;
      fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, name + '.png'), fullPage: true, animations: 'disabled' });
    };
    const index = require('../data/topics/topic-index.json');
    const opampTotal = index.subjects.find(s => s.id === 'electronic').topics.find(t => t.id === 'electronic.opamp').count;

    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    watch(page);
    // 练习室入口
    await page.goto(origin + '/practice.html');
    await page.locator('.room-topic-link').click();
    await page.waitForSelector('.subject-card');
    assert.equal(await page.locator('.subject-card').count(), index.subjects.length);
    await shot(page, 'topics-overview');

    // 选知识点：网址、当前项、题数
    await page.locator('.tree-topic', { hasText: '运算放大器' }).click();
    await page.waitForSelector('.topic-row');
    assert.match(page.url(), /topics\.html\?topic=electronic\.opamp$/);
    assert.equal(await page.locator('.topic-row').count(), opampTotal);
    assert.match(await page.locator('.tree-topic[aria-current="page"]').textContent(), /运算放大器/);
    const years = (await page.locator('.row-meta span:nth-child(2)').allTextContents()).map(t => parseInt(t, 10)).filter(Number.isFinite);
    assert.deepEqual(years, [...years].sort((a, b) => b - a));
    await page.selectOption('#topic-school', 'utokyo');
    assert.match(page.url(), /school=utokyo/);
    assert.ok((await page.locator('.row-school').allTextContents()).every(t => t === '東京大学'));
    await page.selectOption('#topic-school', '');
    await page.goBack();
    assert.match(page.url(), /school=utokyo/);
    await page.goForward();
    await page.waitForFunction(n => document.querySelectorAll('.topic-row').length === n, opampTotal);
    await shot(page, 'topics-opamp');

    // 开始练习：进入知识点模式，跨卷下一题
    const firstTitle = await page.locator('.topic-row .row-title').first().textContent();
    await page.locator('.topic-start').click();
    await page.waitForSelector('#topic-bar:not([hidden])');
    assert.equal(await page.locator('#question-title').textContent(), firstTitle);
    assert.equal(await page.locator('#topic-bar-position').textContent(), `第 1 / ${opampTotal} 题`);
    assert.equal(await page.locator('#previous').isDisabled(), true);
    assert.match(await page.locator('#back-to-practice').getAttribute('href'), /topics\.html\?topic=electronic\.opamp/);
    const startPaper = new URL(page.url()).searchParams.get('paper');
    let crossed = false;
    for (let n = 2; n <= 6; n++) {
      const before = page.url();
      await (n % 2 ? page.keyboard.press('ArrowRight') : page.click('#next'));
      await page.waitForFunction(prev => location.href !== prev, before);
      await page.waitForFunction(k => /^第 (\d+) \//.exec(document.getElementById('topic-bar-position')?.textContent ?? '')?.[1] === String(k), n);
      if (new URL(page.url()).searchParams.get('paper') !== startPaper) crossed = true;
      assert.equal(new URL(page.url()).searchParams.get('topic'), 'electronic.opamp');
    }
    assert.ok(crossed, 'next question should move to another paper');
    // 题目下方的知识点链接：当前知识点高亮，链接指向知识点列表
    await page.waitForSelector('#topic-links:not([hidden]) a[aria-current="true"]');
    assert.equal(await page.locator('#topic-links a[aria-current="true"]').textContent(), '运算放大器');
    assert.equal(await page.locator('#topic-links a[aria-current="true"]').getAttribute('href'), 'topics.html?topic=electronic.opamp');
    // 首页「继续上次」带回同一个知识点
    const resumeAt = page.url();
    await page.goto(origin + '/index.html');
    await page.waitForSelector('.resume-card');
    assert.match(await page.locator('.resume-card').textContent(), /按知识点：运算放大器/);
    await page.locator('.resume-card').click();
    await page.waitForSelector('#topic-bar:not([hidden])');
    assert.equal(page.url(), resumeAt);
    await shot(page, 'topics-practice');

    // 标记已练习 → 列表出现对勾、继续练习
    await page.click('#complete');
    const doneTitle = await page.locator('#question-title').textContent();
    await page.locator('#topic-bar-name').click();
    await page.waitForSelector('.topic-row.is-done');
    assert.equal(await page.locator('.topic-row.is-done .row-title').textContent(), doneTitle);
    assert.match(await page.locator('.topic-stat').textContent(), /已练 1/);
    assert.match(await page.locator('.topic-start').textContent(), /继续练习/);
    await page.click('.status-button:has-text("已练")');
    assert.equal(await page.locator('.topic-row').count(), 1);
    await page.click('.status-button:has-text("未练")');
    assert.equal(await page.locator('.topic-row').count(), opampTotal - 1);

    // 只练本卷：退出知识点模式；普通逐题练习不受影响
    await page.locator('.topic-row').nth(2).click();
    await page.waitForSelector('#topic-bar:not([hidden])');
    await page.click('#topic-bar-exit');
    assert.equal(await page.locator('#topic-bar').isHidden(), true);
    assert.doesNotMatch(page.url(), /topic=/);
    await page.goto(origin + '/question-practice.html?paper=utokyo-ee-2023');
    await page.waitForSelector('#app:not([hidden])');
    assert.equal(await page.locator('#topic-bar').isHidden(), true);
    // 普通练习也会补上知识点链接，点了进入对应列表
    await page.waitForSelector('#topic-links:not([hidden]) a');
    await page.locator('#topic-links a').first().click();
    await page.waitForSelector('.topic-row');
    // 刷题页入口
    await page.goto(origin + '/drill.html');
    assert.equal(await page.locator('.room-breadcrumb a[href="topics.html"]').count(), 1);
    await page.goto(origin + '/question-practice.html?paper=utokyo-ee-2023');
    await page.waitForSelector('#app:not([hidden])');
    assert.match(await page.locator('#nav-position').textContent(), /^1 \//);

    // 同类题对比：最多勾 3 题，打开对比页并排显示，返回后勾选保留
    await page.goto(origin + '/topics.html?topic=electronic.opamp');
    await page.waitForSelector('.topic-row');
    assert.equal(await page.locator('#compare-bar').isHidden(), true);
    await page.locator('.row-pick input').nth(0).check();
    assert.match(await page.locator('#compare-hint').textContent(), /再选一题/);
    await page.click('#compare-go', { force: true });
    assert.match(page.url(), /topics\.html/, 'cannot compare a single question');
    for (const i of [2, 4]) await page.locator('.row-pick input').nth(i).check();
    await page.locator('.row-pick input').nth(6).click();
    assert.equal(await page.locator('.row-pick input:checked').count(), 3);
    assert.match(await page.locator('#compare-hint').textContent(), /最多同时对比 3 题/);
    const picked = await page.locator('.topic-item:has(.row-pick input:checked) .row-title').allTextContents();
    await page.click('#compare-go');
    await page.waitForSelector('.compare-col');
    assert.equal(await page.locator('.compare-col').count(), 3);
    assert.match(await page.locator('#compare-heading').textContent(), /运算放大器：3 题并排对比/);
    assert.ok((await page.locator('.compare-title').allTextContents()).every((t, i) => t.endsWith(picked[i])));
    assert.ok(await page.locator('.compare-body img').count() >= 3);
    assert.match(await page.locator('.compare-practice').first().getAttribute('href'), /question-practice\.html\?paper=.+&topic=electronic\.opamp/);
    await shot(page, 'topics-compare');
    await page.goBack();
    await page.waitForSelector('.topic-row');
    assert.equal(await page.locator('.row-pick input:checked').count(), 3);
    await page.click('#compare-clear');
    assert.equal(await page.locator('#compare-bar').isHidden(), true);
    await page.goto(origin + '/compare.html?q=..%2Fx,nope');
    await page.waitForFunction(() => /至少选 2 题/.test(document.getElementById('compare-status').textContent));

    // 学校出题倾向：选学校后出现热力图，点知识点进入该校题目
    await page.goto(origin + '/topics.html');
    await page.selectOption('#overview-school', 'tohoku');
    await page.waitForSelector('.trend-table');
    assert.match(page.url(), /topics\.html\?school=tohoku$/);
    assert.match(await page.locator('.trend-always').textContent(), /几乎年年都考/);
    const trendRows = await page.locator('.trend-table tbody tr').count();
    assert.ok(trendRows > 10);
    await page.locator('.trend-topic').first().click();
    await page.waitForSelector('.topic-row');
    assert.match(page.url(), /topic=[a-z.]+&school=tohoku/);
    assert.ok((await page.locator('.row-school').allTextContents()).every(t => t === '東北大学'));
    await shot(page, 'topics-trends');

    // 科目「全部」与非法参数
    await page.goto(origin + '/topics.html?topic=physics');
    await page.waitForSelector('.topic-row');
    assert.match(await page.locator('.topic-title').textContent(), /物理 · 全部/);
    await page.goto(origin + '/topics.html?topic=..%2Fevil&school=%3Cx%3E&sort=x');
    await page.waitForSelector('.subject-card');
    assert.equal(new URL(page.url()).search, '');
    await page.goto(origin + '/question-practice.html?paper=utokyo-ee-2023&topic=nope.nope');
    await page.waitForSelector('#app:not([hidden])');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#topic-bar').isHidden(), true);

    // 手机：选好知识点后左栏收起，无横向滚动
    const mobile = await browser.newContext({ ...devices['iPhone 13'] });
    const m = await mobile.newPage();
    watch(m);
    await m.goto(origin + '/topics.html');
    await m.waitForSelector('.subject-card');
    assert.equal(await m.locator('#topics-tree').evaluate(d => d.open), true);
    await m.locator('.topic-chip', { hasText: '传递函数·框图' }).click();
    await m.waitForSelector('.topic-row');
    assert.equal(await m.locator('#topics-tree').evaluate(d => d.open), false);
    assert.match(await m.locator('.tree-current').textContent(), /传递函数/);
    await m.goto(origin + '/topics.html?school=kyushu');
    await m.waitForSelector('.trend-table');
    for (const width of [320, 390, 768]) {
      await m.setViewportSize({ width, height: 800 });
      assert.equal(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal scroll at ' + width);
    }
    await shot(m, 'topics-mobile');

    // 模拟 Pages 发布副本中的外站题图，离线验证报告 → 跨年对比 → 逐题。
    const host = 'https://zhang-hl-1.github.io/japan-study-journal-question-images/';
    await m.route('**/utokyo-*/paper.json', async route => {
      const paper = JSON.parse(fs.readFileSync(path.join(root, new URL(route.request().url()).pathname)));
      for (const part of [...paper.commonParts, ...paper.questions.flatMap(q => q.parts)]) part.src = host + part.src;
      await route.fulfill({ json: paper });
    });
    await m.route(host + '**', route => route.fulfill({ path: path.join(root, route.request().url().slice(host.length)) }));
    await m.setViewportSize({ width: 390, height: 844 });
    await m.goto(origin + '/report.html?school=tohoku');
    await m.waitForSelector('#new-subject');
    assert.equal(await m.locator('.tohoku-era').count(), 5);
    assert.equal(await m.locator('#new-subject option').count(), 27);
    await m.selectOption('#new-subject', '135');
    assert.match(await m.innerText('#tohoku-new .tohoku-count'), /12 题.*71 小问/);
    await m.click('#tohoku-new .ee-comparison summary');
    assert.equal(await m.locator('#tohoku-new tbody a').count(), 12);
    await m.selectOption('#early-subject', '12');
    await m.selectOption('#early-second', '67');
    assert.match(await m.innerText('#tohoku-early .tohoku-count'), /32 题/);
    assert.equal(await m.locator('#early-second option').count(), 21);
    await m.click('#archive-years .topic-toggle');
    assert.equal(await m.locator('#archive-years details:visible').count(), 8);
    await m.click('#archive-years .topic-toggle');
    assert.equal(await m.locator('#archive-years details:visible').count(), 5);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.getByRole('button', { name: '只看旧制' }).click();
    assert.equal(await m.locator('.tohoku-era').count(), 4);
    await m.getByRole('button', { name: '只看新制' }).click();
    assert.equal(await m.locator('.tohoku-era').count(), 1);
    await m.locator('#new-topics summary').first().click();
    await m.locator('#new-topics a[href^="compare"]').first().click();
    await m.waitForFunction(() => [...document.querySelectorAll('#compare-grid > *')].filter(col => [...col.querySelectorAll('img')].some(img => img.offsetWidth && img.naturalWidth)).length === 2);
    assert.equal(await m.locator('#compare-grid > *').count(), 2);
    await m.goBack();
    await m.locator('#new-years summary').first().click();
    await m.locator('#new-years a[href^="question-practice"]').first().click();
    await m.waitForSelector('#question-content img');
    assert.match(m.url(), /tohoku-ee-2026-03/);
    await m.goto(origin + '/report.html?school=kyushu&span=0');
    await m.waitForSelector('.kyushu-analysis');
    assert.match(await m.innerText('.kyushu-analysis'), /1417 个小问中，230 问/);
    assert.equal(await m.locator('.kyushu-analysis tbody a').count(), 5);
    assert.equal(await m.locator('.kyushu-analysis .ut-bridges a').count(), 7);
    assert.equal(await m.locator('#major').isVisible(), false);
    await m.selectOption('.kyushu-pair', 'ab');
    await m.reload();
    await m.waitForSelector('.kyushu-subjects');
    assert.equal(await m.locator('.kyushu-subjects tbody tr').count(), 5);
    assert.equal(await m.locator('.kyushu-subjects tbody a').count(), 10);
    assert.deepEqual(await m.locator('.kyushu-analysis .ut-direction > summary').allTextContents(),
      ['A 电气回路 · 17 题', 'B 电子电路 · 10 题']);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.locator('.eps-periods button').filter({ hasText: '两组各选一' }).click();
    assert.equal(await m.locator('.kyushu-pair option[value="ab"]').count(), 0);
    assert.equal(await m.locator('.kyushu-pair option').count(), 10);
    await m.locator('.eps-periods button').filter({ hasText: '两专攻' }).click();
    assert.equal(await m.locator('.kyushu-pair').count(), 0);
    assert.match(await m.innerText('#status'), /33 题有难度评分/);
    await m.goto(origin + '/report.html?school=osaka&span=0');
    await m.waitForSelector('.osaka-analysis');
    assert.match(await m.innerText('.osaka-analysis'), /4510 个小问中，160 问/);
    assert.equal(await m.locator('.osaka-analysis .ut-bridges a').count(), 6);
    await m.locator('.eps-periods button').filter({ hasText: '合卷' }).click();
    assert.equal(await m.locator('.osaka-analysis tbody a').count(), 6);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.locator('.ut-controls button[value="circuit"]').click();
    await m.reload();
    await m.waitForSelector('.osaka-analysis');
    assert.match(await m.innerText('#status'), /2 题有难度评分/);
    assert.equal(await m.locator('.osaka-analysis table').count(), 0);
    await m.locator('.osaka-analysis summary').first().click();
    await m.locator('.osaka-analysis article a').first().waitFor();
    assert.match(await m.locator('.osaka-analysis article a').first().getAttribute('href'), /osaka-ee-2026-electrical-q[67]/);
    await m.goto(origin + '/report.html?school=utokyo&span=0');
    await m.waitForSelector('.metrics');
    assert.match(await m.innerText('#status'), /145 题有细分考点/);
    const ut = m.locator('.ut-analysis');
    assert.match(await ut.innerText(), /1061 个小问中，145 问/);
    assert.equal(await ut.locator('tbody tr').count(), 6);
    assert.equal(await ut.locator('.ut-bridges a').count(), 6);
    await m.locator('.ut-controls button[value="control"]').click();
    assert.match(await ut.innerText(), /7 \/ 39/);
    await m.locator('.eps-periods button').filter({ hasText: '十题卷' }).click();
    assert.equal(await ut.locator('table').count(), 0);
    await m.locator('.eps-periods button').filter({ hasText: '分科卷' }).click();
    await m.locator('.ut-controls button[value="math"]').click();
    await m.reload();
    await ut.waitFor();
    assert.match(await m.innerText('#status'), /15 题有细分考点/);
    assert.match(await m.innerText('.ut-controls'), /六选三/);
    await ut.locator('summary').first().click();
    await ut.locator('article a').first().waitFor();
    assert.match(await ut.locator('article a').first().getAttribute('href'), /utokyo-ee-2011-math-q1/);
    await m.locator('.eps-periods button').filter({ hasText: '六题卷' }).click();
    assert.match(await m.innerText('#status'), /30 题有细分考点/);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.selectOption('#span', '5');
    await m.locator('#topics summary').first().click();
    await m.locator('#topics a[href^="compare.html"]').first().click();
    await m.waitForSelector('.compare-body img');
    const comparedYears = await m.locator('.compare-meta span:nth-child(2)').allTextContents();
    assert.equal(new Set(comparedYears).size, 2);
    for (const col of await m.locator('.compare-col').all()) {
      const img = col.locator('.compare-body > img').first();
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(node => node.decode());
    }
    await m.locator('.compare-practice').first().click();
    await m.waitForSelector('#question-content img');
    await m.locator('#question-content img').first().evaluate(node => node.decode());

    for (const view of [page, m]) {
      await view.goto(origin + '/report.html?school=science-tokyo&span=0');
      const yearToggle = view.locator('#years .topic-toggle');
      const extraYears = view.locator('#extra-years');
      await yearToggle.waitFor();
      assert.equal(await yearToggle.innerText(), '展开其余 4 个年份');
      assert.equal(await view.locator('#years details:visible').count(), 5);
      await yearToggle.click();
      assert.equal(await yearToggle.innerText(), '收起其余年份');
      assert.equal(await yearToggle.evaluate(node => node.previousElementSibling.id), 'extra-years');
      assert.equal(await view.locator('#years details:visible').count(), 9);
      assert.equal(await extraYears.locator('strong').first().innerText(), '2019');
      assert.ok(await view.locator('#extra-topics').isHidden());
      await extraYears.locator('summary').first().click();
      await yearToggle.click();
      assert.ok(await extraYears.isHidden());
      assert.equal(await extraYears.locator('details[open]').count(), 0);
      assert.equal(await yearToggle.getAttribute('aria-expanded'), 'false');
      await yearToggle.press('Enter');
      assert.ok(await extraYears.locator('summary').first().evaluate(node => document.activeElement === node));
      await yearToggle.click();
      const toggle = view.locator('#topics .topic-toggle');
      const extra = view.locator('#extra-topics');
      const summaries = extra.locator('summary');
      const hint = row => row.locator('small').evaluate(node => getComputedStyle(node, '::after').content);
      await toggle.waitFor();
      assert.equal(await view.locator('#topics details:visible').count(), 5);
      await toggle.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      assert.equal(await toggle.innerText(), '收起其余考点');
      assert.equal(await toggle.evaluate(node => node.previousElementSibling.id), 'extra-topics');
      assert.ok(await summaries.first().evaluate(node => node.getBoundingClientRect().top < innerHeight));
      assert.match(await hint(summaries.first()), /展开/);
      await summaries.first().click();
      assert.match(await hint(summaries.first()), /收起/);
      assert.match(await hint(summaries.nth(1)), /展开/);
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.ok(await extra.isHidden());
      await toggle.press('Enter');
      assert.ok(await summaries.first().evaluate(node => document.activeElement === node));
      assert.match(await hint(summaries.first()), /展开/);
    }

    await m.goto(origin + '/report.html?school=science-tokyo');
    await m.waitForSelector('.ee-options');
    assert.match(await m.locator('#major').inputValue(), /工学院/);
    assert.ok(await m.locator('#major').isHidden());
    assert.equal(await m.locator('#years .topic-toggle').count(), 0);
    assert.match(await m.innerText('#topics'), /量子选考/);
    assert.match(await m.innerText('.part-overview'), /2024 .*第 1 题（6） · 7.5/);
    assert.equal(await m.locator('.ee-comparison tbody tr').nth(1).innerText(), '2024\t4.67\t3.93\t0.74');
    assert.match(await m.locator('.ee-comparison tbody tr').first().innerText(), /0.16 ≈/);
    await m.click('button[value="circuit"]');
    assert.doesNotMatch(await m.innerText('#topics'), /量子选考/);
    const year24 = m.locator('#years details').nth(1);
    assert.match(await year24.innerText(), /最高 7.5/);
    await year24.locator('summary').click();
    const hard = year24.locator('a').first();
    await hard.waitFor();
    assert.match(await hard.getAttribute('href'), /2024-circuit-1/);
    await m.reload();
    await m.waitForSelector('button[value="circuit"][aria-pressed="true"]');
    assert.match(await m.innerText('#status'), /30 题有细分考点/);
    await m.click('button[value="qm"]');
    const insights = m.locator('.ee-analysis');
    assert.equal(await insights.locator('button').count(), 3);
    assert.match(await insights.innerText(), /能级与算符/);
    await insights.locator('summary').first().click();
    await insights.locator('article').first().waitFor();
    assert.equal(await insights.locator('article').count(), 4);
    assert.match(await insights.locator('a[href^="compare.html"]').first().getAttribute('href'), /2025-qm-1.*2024-qm-1/);
    await insights.locator('article summary').first().click();
    assert.match(await insights.locator('article').first().innerText(), /可见波段/);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await insights.locator('button').first().click();
    assert.match(await insights.innerText(), /微分方程/);
    await m.click(".ee-options summary");
    assert.equal(await m.locator(".ee-options details tbody tr").count(), 5);
    assert.equal(await m.locator(".ee-options details tbody tr:first-child").innerText(), "2025\t4.31\t4.27");
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.doesNotMatch(await m.innerText('#breakdown'), /电气回路/);
    await m.getByRole('button', { name: '只看旧制' }).click();
    assert.equal(await insights.count(), 0);
    assert.equal(await m.locator('.ee-options').count(), 0);
    assert.equal(new URL(m.url()).searchParams.has('choice'), false);

    assert.match(await m.innerText('#status'), /147 题有难度评分/);
    await m.locator('.ee-history button').filter({ hasText: '电气回路' }).click();
    await m.locator('.ee-history summary').first().click();
    await m.locator('.ee-history article a').first().waitFor();
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.getByRole('button', { name: '新旧合看' }).click();
    await m.reload();
    await m.waitForSelector('.ee-history');
    assert.equal(await m.locator('#span').isDisabled(), true);
    assert.match(await m.innerText('#status'), /33 年。225 题/);
    assert.equal(await m.locator('#years .topic-toggle').innerText(), '展开其余 28 个年份');
    assert.equal(await m.locator('.ee-periods a').count(), 5);
    assert.equal(await insights.count(), 1);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.getByRole('button', { name: '只看新制' }).click();
    assert.match(await m.innerText('#status'), /78 题有难度评分/);
    assert.equal(await m.locator('#span').isDisabled(), false);
    await m.getByRole('button', { name: '只看旧制' }).click();
    await m.selectOption('#span', '5');
    assert.match(await m.innerText('#status'), /2011 – 2015/);
    await m.goto(origin + '/report.html?school=waseda&span=0');
    await m.waitForSelector('.eps-options');
    assert.ok(await m.locator('#eras').isHidden());
    assert.ok(await m.locator('#major').isVisible());
    const eps = m.locator('.eps-options');
    assert.match(await eps.innerText(), /原卷未注明选科规则/);
    assert.match(await eps.innerText(), /三科必答/);
    assert.match(await eps.innerText(), /三选二/);
    const analysis = m.locator('.eps-analysis');
    assert.match(await analysis.innerText(), /496 个小问中，23 问/);
    await analysis.locator('summary').first().click();
    await analysis.locator('article').first().waitFor();
    assert.equal(await analysis.locator('article').count(), 8);
    assert.match(await analysis.locator('a[href^="compare"]').first().getAttribute('href'), /2026-circuits-q2.*2018-circuits-q2.*school=waseda/);
    await m.locator('.eps-periods button').filter({ hasText: '三选二' }).click();
    assert.match(await m.innerText('#status'), /46 题有细分考点/);
    await eps.locator('button[value="physics"]').click();
    await m.reload();
    await m.waitForSelector('.eps-periods [aria-pressed=true]');
    assert.match(await m.innerText('#status'), /2014 – 2017/);
    assert.doesNotMatch(await analysis.innerText(), /2026/);
    await m.locator('.eps-periods button').filter({ hasText: '三科必答' }).click();
    assert.match(await m.innerText('#status'), /2018 – 2019/);
    await m.locator('.eps-periods button').filter({ hasText: '规则未注明' }).click();
    assert.match(await m.innerText('#status'), /2021 – 2026/);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.selectOption('#span', '5');
    await m.reload();
    await eps.locator('button[value="physics"][aria-pressed="true"]').waitFor();
    assert.match(await m.innerText('#status'), /22 题有细分考点/);
    assert.match(await m.innerText('#topics'), /量子力学/);
    await eps.locator('summary').click();
    assert.equal(await eps.locator('tbody tr').count(), 5);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await eps.locator('button[value="circuit"]').click();
    assert.match(await m.innerText('#status'), /10 题有细分考点/);
    assert.match(await m.innerText('#topics'), /二端口/);

    await m.goto(origin + '/report.html?school=tus&span=0');
    const tus = m.locator('.tus-options');
    await tus.waitFor();
    const tusReport = m.locator('.tus-analysis');
    assert.match(await tusReport.innerText(), /518 个小问中，14 问/);
    await tusReport.locator('.tus-pairs summary').click();
    assert.match(await tusReport.locator('.tus-pairs a').first().getAttribute('href'), /2025-general-denshi-q1.*2025-intl-denshi-q1/);
    await tusReport.locator('summary').filter({ hasText: '组合逻辑' }).click();
    const fragment = tusReport.locator('article').filter({ hasText: '卡诺图表体缺损' });
    await fragment.waitFor();
    assert.match(await fragment.innerText(), /未评分/);
    await tus.locator('button[value="english"]').click();
    await m.reload();
    await tus.locator('button[value="english"][aria-pressed="true"]').waitFor();
    assert.match(await m.innerText('#status'), /8 题有细分考点/);
    await tus.locator('summary').click();
    assert.equal(await tus.locator('tbody tr').count(), 22);
    assert.match(await tus.locator('tbody tr').first().innerText(), /—/);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    await m.selectOption('#major', '工学研究科 · 電気工学専攻 · 留学生入试 · 入学年度');
    assert.match(await m.innerText('#status'), /19 题有细分考点/);
    assert.match(await tusReport.innerText(), /53 个小问中，0 问/);
    assert.match(await tusReport.innerText(), /最高难度 5.5/);
    await tusReport.locator('button').filter({ hasText: '电气回路' }).click();
    assert.match(await tusReport.innerText(), /三相换算/);
    assert.equal(await m.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.equal(await tus.locator('button[value="english"]').count(), 0);
    assert.equal(new URL(m.url()).searchParams.has('choice'), false);

    assert.deepEqual(errors, []);
    console.log('Topic practice checks passed: practice entry, topic tree, school filter and history, newest-first order, school trend heatmap, side-by-side compare, cross-paper next, topic links, topic-aware resume, completion marks, status filters, exit to single paper, invalid params and mobile layout.');
  } finally {
    if (browser) await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
