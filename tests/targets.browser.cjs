const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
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
    const shot = async (page, name) => {
      if (!process.env.STUDY_ROOM_SCREENSHOTS) return;
      fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, name + '.png'), fullPage: true, animations: 'disabled' });
    };
    const iso = offset => { const d = new Date(); d.setDate(d.getDate() + offset); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));

    // 首页：没有目标时不显示倒计时
    await page.goto(origin + '/index.html');
    assert.equal(await page.locator('[data-target-countdown]').isHidden(), true);
    await page.evaluate(() => localStorage.setItem('japan-study-journal:question-practice:v1', JSON.stringify({ version: 1, records: {} })));

    // 书桌：加入两所学校
    await page.goto(origin + '/desk.html');
    await page.waitForSelector('#target-school option[value="tohoku"]', { state: 'attached' });
    assert.equal(await page.locator('#target-empty').isVisible(), true);
    await page.click('#target-submit');
    assert.match(await page.locator('#target-status').textContent(), /请先选择学校/);
    await page.selectOption('#target-school', 'tohoku');
    await page.fill('#target-deadline', iso(12));
    await page.fill('#target-exam', iso(70));
    await page.fill('#target-note', '一般入試 夏季');
    await page.click('#target-submit');
    await page.waitForSelector('.target-card[data-school="tohoku"]');
    await page.selectOption('#target-school', 'utokyo');
    await page.fill('#target-exam', iso(-3));
    await page.click('#target-submit');
    await page.waitForSelector('.target-card[data-school="utokyo"]');
    assert.equal(await page.locator('#target-count').textContent(), '2 / 4');
    assert.equal(await page.locator('#target-school option[value="tohoku"]').count(), 0, 'chosen schools leave the picker');
    const tohoku = page.locator('.target-card[data-school="tohoku"]');
    assert.match(await tohoku.locator('.target-date').first().textContent(), /还有 12 天/);
    assert.equal(await tohoku.locator('.target-date.is-soon').count(), 1);
    assert.match(await page.locator('.target-card[data-school="utokyo"] .target-date').nth(1).textContent(), /已过/);
    // 进度与知识点缺口来自知识点索引
    await tohoku.locator('.target-progress-line').waitFor();
    assert.match(await tohoku.locator('.target-progress-line').textContent(), /0 \/ \d+/);
    const gap = tohoku.locator('.target-gap').first();
    assert.match(await gap.getAttribute('href'), /topics\.html\?topic=[a-z.]+&school=tohoku/);
    await shot(page, 'targets-desk');

    const saved = await page.evaluate(() => localStorage.getItem('japan-study-journal:targets:v1'));
    await page.locator('#target-panel a[href="targets-compare.html"]').click();
    await page.waitForSelector('.tc-counts');
    assert.equal(await page.locator('#choices section').count(), 2);
    assert.equal(await page.locator('#choices section > select').first().inputValue(), 'tohoku-eng-electrical-energy-general');
    await page.click('#example');
    // 默认各校最近 5 个收录年，实际年份可能不同
    assert.equal(await page.inputValue('#span'), '5');
    assert.equal(await page.innerText('#all strong'), '18');
    assert.equal(await page.locator('#choices section > select').first().locator('optgroup').first().getAttribute('label'), '有逐题真题');
    assert.equal(await page.locator('#choices section > select').nth(1).locator('optgroup').first().getAttribute('label'), '有逐题真题');
    assert.deepEqual(await page.locator('#choices .tc-head select').first().locator('optgroup').evaluateAll(g => g.map(x => x.label)), ['有逐题真题', '仅有招生资料']);
    await page.check('#verified');
    assert.match(await page.locator('#choices .tc-sample').last().innerText(),/3 年 \/ 24 题/);
    assert.match(page.url(),/verified=1/);
    await page.uncheck('#verified');
    await page.click('#plans');
    await page.waitForSelector('.plan-item');
    assert.match(await page.innerText('#content h2'),/600 种组合/);
    await shot(page,'choice-desktop');
    await page.setViewportSize({width:390,height:844});
    await page.locator('#content h2').scrollIntoViewIfNeeded();
    await page.locator('#content h2').evaluate(el=>el.scrollIntoView({block:'center'}));
    if (process.env.STUDY_ROOM_SCREENSHOTS) await page.screenshot({path:path.join(process.env.STUDY_ROOM_SCREENSHOTS,'choice-mobile.png')});
    await page.locator('.plan-item > summary').first().click();
    await page.locator('.plan-item details > summary').first().click();
    await page.locator('.plan-item details details > summary').first().click();
    assert.match(await page.locator('.plan-item a').first().getAttribute('href'),/question-practice/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('.plan-grid select').first().selectOption({index:1});
    await page.selectOption('#plan-order','extra');
    await page.reload();
    await page.waitForSelector('.plan-item');
    assert.match(await page.innerText('#content h2'),/40 种组合/);
    assert.equal(await page.inputValue('#plan-order'),'extra');
    await page.setViewportSize({width:1440,height:1000});
    await page.click('#topics');
    await page.click('#skip-box summary');
    await page.locator('#skip input[value="physics"]').check();
    await page.locator('#skip input[value="device"]').check();
    assert.equal(await page.innerText('#all strong'), '15');
    assert.match(page.url(), /skip=physics%2Cdevice|skip=physics,device/);
    await page.locator('#skip input[value="physics"]').uncheck();
    await page.locator('#skip input[value="device"]').uncheck();
    assert.equal(await page.innerText('#all strong'), '18');
    await page.selectOption('#span','0');
    assert.equal(await page.innerText('#all strong'), '30');
    await page.click('#some');
    assert.equal(await page.locator('#content > details').count(), 15);
    await page.click('#one');
    assert.equal(await page.locator('#content > details').count(), 4);
    await page.click('#all');
    await page.selectOption('#span','3');
    assert.equal(await page.innerText('#all strong'), '11');
    await page.locator('#content details summary').first().click();
    await page.locator('#content details details summary').nth(1).click();
    assert.match(await page.locator('#content details[open] details[open] a').first().getAttribute('href'), /compare.html/);
    await page.click('.tc-primary');
    assert.match(await page.innerText('#content h2'), /44 题/);
    await page.locator('#content > button').click();
    assert.equal(await page.locator('.tc-sheet li').count(),40);
    await page.reload();
    await page.waitForSelector('.tc-sheet');
    assert.equal(await page.locator('.tc-sheet li').count(),40);
    await page.locator('.tc-sheet a').nth(1).click();
    await page.waitForSelector('#question-content img');
    assert.match(page.url(), /science-tokyo-ee-2025-em-2/);
    await page.goBack();
    await page.waitForSelector('.tc-sheet');
    await page.click('#scope');
    assert.deepEqual(await page.locator('tr').filter({hasText:'电磁学'}).first().locator('td').allTextContents(), ['选考','必答','选考']);
    await page.click('#add');
    assert.ok(await page.isDisabled('#add'));
    for (const width of [320,390,768]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    }
    await page.click('#topics');
    await page.locator('#choices section > select').first().selectOption('utokyo-eng-me');
    assert.match(await page.innerText('#content'),/暂无对应逐题样本/);
    assert.equal(await page.locator('.tc-counts').count(),0);
    await page.click('#restore');
    assert.equal(await page.locator('#choices section').count(),2);
    assert.equal(await page.evaluate(() => localStorage.getItem('japan-study-journal:targets:v1')),saved);
    await page.setViewportSize({width:1440,height:1000});

    // 首页倒计时指向最近的未来日期
    await page.goto(origin + '/index.html');
    const countdown = page.locator('[data-target-countdown]');
    await countdown.waitFor();
    assert.match(await countdown.textContent(), /距 東北大学 出願截止还有 12 天/);
    assert.equal(await countdown.locator('a').getAttribute('href'), 'desk.html#target-panel');

    // 修改日期、移除学校、跨标签页同步
    await page.goto(origin + '/desk.html');
    await page.locator('.target-card[data-school="tohoku"] button', { hasText: '修改' }).click();
    assert.equal(await page.locator('#target-school').isDisabled(), true);
    await page.fill('#target-deadline', '');
    await page.click('#target-submit');
    await page.waitForFunction(() => /未填写/.test(document.querySelector('.target-card[data-school="tohoku"] .target-date').textContent));
    const other = await context.newPage();
    other.on('pageerror', e => errors.push(String(e)));
    await other.goto(origin + '/desk.html');
    await other.waitForSelector('.target-card[data-school="utokyo"]');
    await page.locator('.target-card[data-school="utokyo"] button', { hasText: '移除' }).click();
    await other.waitForFunction(() => !document.querySelector('.target-card[data-school="utokyo"]'));
    assert.equal(await page.evaluate(() => localStorage.getItem('japan-study-journal:question-practice:v1')), JSON.stringify({ version: 1, records: {} }));

    // 坏数据与手机宽度
    await page.evaluate(() => localStorage.setItem('japan-study-journal:targets:v1', '{broken'));
    await page.reload();
    await page.waitForSelector('#target-school option[value="tohoku"]', { state: 'attached' });
    assert.equal(await page.locator('.target-card').count(), 0);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal scroll at ' + width);
    }
    // Four additional schools: each route filters its own paper before ranking.
    await page.setViewportSize({width:1440,height:1000});
    const records = 'waseda-electronic-physical,keio-st-electrical-august,tus-creative-electrical,sophia-st-electrical-february-general';
    await page.goto(origin+'/targets-compare.html?view=plans&records='+records);
    await page.waitForSelector('.plan-item');
    assert.match(await page.innerText('#content h2'),/88 种组合/);
    assert.equal(await page.locator('.fixed-plan').count(),2);
    await page.selectOption('#waseda','pair');
    await page.selectOption('#keio','essay');
    await page.selectOption('#group','electrical');
    assert.match(await page.innerText('#content h2'),/36 种组合/);
    await page.reload();
    await page.waitForSelector('.plan-item');
    assert.equal(await page.inputValue('#keio'),'essay');
    assert.equal(await page.inputValue('#waseda'),'pair');
    assert.equal(await page.inputValue('#group'),'electrical');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('#views').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const capture = async name => {
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      if (process.env.STUDY_ROOM_SCREENSHOTS) await page.screenshot({path:path.join(process.env.STUDY_ROOM_SCREENSHOTS,name+'.png')});
    };
    await capture('ee-plans-desktop');
    await page.setViewportSize({width:390,height:844});
    await page.locator('#content h2').evaluate(el=>el.scrollIntoView({block:'center'}));
    await capture('ee-plans-mobile');
    await page.selectOption('#group','information');
    assert.match(await page.innerText('#content h2'),/756 种组合/);
    await page.locator('.plan-item > summary').first().click();
    const keio = page.locator('.plan-item[open] > details').nth(1);
    await keio.locator(':scope > summary').click();
    await keio.locator('details > summary').first().click();
    assert.ok(await page.locator('.plan-item a[href*="keio-i-electrical-2021"]').count()===4);
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:844});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
    }
    assert.deepEqual(await page.locator('#sophia-old').evaluate(o => [o.hidden, o.disabled]),[true,true]);
    await page.goto(origin+'/targets-compare.html?view=plans&group=early&records='+records.replace('february','september'));
    await page.waitForSelector('.plan-item');
    assert.match(await page.innerText('.plan-grid section:last-child'),/七题全答/);
    assert.equal(await page.inputValue('#group'),'early');
    assert.deepEqual(errors, []);
    console.log('Target school checks passed: empty state, add/validate, picker exclusion, countdown states, progress and topic gaps, homepage countdown, edit, remove with cross-tab sync, broken storage and mobile widths.');
  } finally {
    if (browser) await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
