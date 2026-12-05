const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');const root=path.join(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':file.endsWith('.png')?'image/png':'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.STUDY_ROOM_BROWSER||undefined,headless:true,args:['--no-sandbox']});
  const ratingsPage = await browser.newPage({ viewport: { width: 390, height: 1000 }, reducedMotion: 'reduce' });
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '東京科学大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['東京科学大学', '工学院', '電気電子系']));
  await ratingsPage.selectOption('#paperYear', '2023');
  const sampleLink = ratingsPage.locator('#question-set-items a[href*="q=science-tokyo-ee-2023-math-1"]');
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '整卷难度 4.4/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 8);
  assert.equal(await sampleLink.locator('.question-set-difficulty').textContent(), '难度 4.6/10');
  const color = await sampleLink.locator('.question-set-difficulty').evaluate(el => getComputedStyle(el).color);
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const ratingScreenshot = async (selector, filename) => {
   if (!process.env.STUDY_ROOM_SCREENSHOTS) return;
   fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS, { recursive: true });
   await ratingsPage.locator(selector).screenshot({ path: path.join(process.env.STUDY_ROOM_SCREENSHOTS, filename) });
  };
  await ratingScreenshot('#question-set-practice', 'drill-difficulty-390.png');
  for (const [year, overall, questions] of [
   ['2016', '4.5/10', 10], ['2017', '3.9/10', 10], ['2018', '4.4/10', 10], ['2019', '3.9/10', 8], ['2021', '4.5/10', 8],
   ['2022', '4/10', 8], ['2024', '4.1/10', 8], ['2025', '4.3/10', 8]
  ]) {
   await ratingsPage.selectOption('#paperYear', year);
   assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '整卷难度 ' + overall);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), questions);
  }
  await ratingsPage.selectOption('#school', '神戸大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['神戸大学', '工学研究科', '電気電子工学専攻']));
  await ratingsPage.selectOption('#paperYear', '2026');
  assert.equal(await ratingsPage.locator('.question-set-difficulty').count(), 0);
  await ratingsPage.selectOption('#school', '東京理科大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['東京理科大学', '工学研究科', '電気工学専攻']));
  await ratingsPage.selectOption('#paperYear', '1998');
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '电子回路难度 3/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 1);
  await ratingsPage.selectOption('#paperYear', '2002');
  assert.match(await ratingsPage.locator('#question-set-meta').textContent(), /当前年度资料不全/);
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').count(), 3);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 9);
  await ratingScreenshot('#question-set-practice', 'tus-2002-collected-difficulty-390.png');
  await ratingsPage.selectOption('#paperYear', '2000');
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '三科综合难度 4/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 9);
  await ratingsPage.selectOption('#paperYear', '2008');
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '四科综合难度 3.3/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 8);
  await ratingScreenshot('#question-set-practice', 'tus-2008-difficulty-390.png');
  await ratingsPage.selectOption('#paperYear', '2024');
  for (const [admission, count, score] of [['一般入试', 11, '3.8/10'], ['留学生入试', 10, '3.4/10']]) {
   const option = ratingsPage.locator('#practice-picker option').filter({ hasText: admission });
   await ratingsPage.selectOption('#practice-picker', await option.getAttribute('value'));
   assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '三科综合难度 ' + score);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), count);
  }
  await ratingScreenshot('#question-set-practice', 'tus-2024-intl-difficulty-390.png');
  await ratingsPage.locator('#question-set-links a').first().click();
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /按所附三科全部作答估算/);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(),
   ['电子回路 · 4.1/10', '电气回路 · 3.1/10', '电磁气学 · 3.1/10']);
  assert.equal(await ratingsPage.locator('#question-difficulty li').count(), 2);
  await ratingsPage.goto(origin + '/question-practice.html?paper=tus-electrical-2007-general&q=tus-electrical-2007-general-denjiki-q2');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /已收录题目难度/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /第 3 题尚未接入逐题练习/);
  assert.deepEqual(await ratingsPage.locator('.directory-subject .directory-difficulty').allTextContents(), ['3.7/10', '4.7/10', '4.3/10', '2.4/10']);
  assert.equal(await ratingsPage.locator('#question-difficulty li').filter({ hasText: '任选' }).count(), 3);
  await ratingsPage.goto(origin + '/question-practice.html?paper=tus-electrical-1997-general&q=tus-electrical-1997-general-denshi-logic-fragment');
  await ratingsPage.locator('#question-difficulty summary').click();
  assert.match(await ratingsPage.locator('#question-difficulty').innerText(), /暂未评分.*题面缺损.*卡诺图表体缺损/s);
  await ratingsPage.goto(origin + '/question-practice.html?paper=tus-ee-2025-sugaku');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /四科综合难度 4\.1\/10/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /70 分钟.*四选三/);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(), ['电气数学 · 3.9/10']);
  await ratingScreenshot('#paper-difficulty', 'tus-ee-2025-ratings-390.png');
  await ratingsPage.goto(origin + '/topics.html?topic=circuit.line&school=tus&sort=difficulty-desc');
  const tusLine = ratingsPage.locator('.topic-row[href*="q=tus-electrical-2024-general-kairo-q4"]');
  const tusBadge = await tusLine.locator('.badge--difficulty').textContent();
  assert.match(tusBadge, /^难度 [\d.]+\/10$/);
  await tusLine.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(tusBadge));
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '東京科学大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['東京科学大学', '理工学研究科', '電気電子工学専攻・電子物理工学専攻']));
  await ratingsPage.selectOption('#paperYear', '1997');
  const archiveScores = await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents();
  assert.ok(archiveScores.includes('电气数学 A难度 4.2/10') && archiveScores.includes('电气数学 B难度 3.7/10'));
  assert.equal(archiveScores.at(-1), '上午卷难度 4.4/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 4);
  await ratingsPage.selectOption('#paperYear', '1998');
  assert.deepEqual(await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents(),
   ['电气数学难度 5.1/10', '电气回路难度 4.4/10', '电磁气学难度 4.4/10', '上午卷难度 4.6/10']);
  assert.match(await ratingsPage.locator('#question-set-meta').textContent(), /当前年度资料不全/);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 3);
  await ratingsPage.selectOption('#paperYear', '2000');
  await ratingsPage.selectOption('#subject', '电气回路');
  assert.deepEqual(await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents(), ['电气回路难度 4/10']);
  assert.match(await ratingsPage.locator('#question-set-meta').textContent(), /当前年度资料不全/);
  await ratingScreenshot('#question-set-practice', '2000-excerpt-drill-390.png');
  await ratingsPage.selectOption('#paperYear', '2001');
  await ratingsPage.selectOption('#subject', '上午基础领域');
  assert.deepEqual(await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents(),
   ['电气数学难度 4.7/10', '电气回路难度 4.2/10', '电磁气学难度 3.8/10', '年度整卷难度 4.5/10']);
  await ratingsPage.selectOption('#paperYear', '2002');
  await ratingsPage.selectOption('#subject', '上午基础领域');
  assert.deepEqual(await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents(),
   ['电气数学难度 5.1/10', '电气回路难度 3.9/10', '电磁气学难度 4.2/10', '年度整卷难度 4.3/10']);
  assert.match(await ratingsPage.locator('#question-set-meta').textContent(), /本场 3 道大题/);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 3);
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await ratingScreenshot('#question-set-practice', '2002-elective-drill-390.png');
  await ratingsPage.selectOption('#subject', '下午专业领域');
  assert.deepEqual(await ratingsPage.locator('#question-set-meta .question-set-difficulty').allTextContents(),
   ['电力难度 4.2/10', '波动通信难度 4/10', '电气物性难度 3.7/10', '电子器件难度 4.9/10', '年度整卷难度 4.3/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 4);
  await ratingsPage.selectOption('#paperYear', '2005');
  await ratingsPage.selectOption('#subject', '电气回路');
  for (const [year, overall, questions, badges = questions] of [
   ['2005', '4.1/10', 2], ['2006', '4/10', 4], ['2007', '4.5/10', 3], ['2008', '4/10', 3, 4], ['2009', '4.4/10', 2],
   ['2010', '4.5/10', 2, 4], ['2011', '4.3/10', 2], ['2012', '4.5/10', 4],
   ['2013', '4.7/10', 4], ['2014', '4.7/10', 3], ['2015', '4.3/10', 3]
  ]) {
   await ratingsPage.selectOption('#paperYear', year);
   assert.ok((await ratingsPage.locator('#question-set-meta').textContent()).includes('本科目 ' + questions + ' 道大题'));
   assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').last().textContent(), '年度整卷难度 ' + overall);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), badges);
  }
  await ratingScreenshot('#question-set-practice', 'drill-split-paper-difficulty-390.png');
  await ratingsPage.selectOption('#subject', 'all');
  await ratingsPage.selectOption('#major', JSON.stringify(['東京科学大学', '工学院', '電気電子系']));
  await ratingsPage.selectOption('#paperYear', '2023');
  await sampleLink.click();
  await ratingsPage.locator('#app').waitFor();
  const courseScore = ratingsPage.locator('.directory-subject', { hasText: '数学' }).locator('.directory-difficulty');
  assert.equal(await courseScore.textContent(), '4.8/10');
  assert.equal(await courseScore.evaluate(el => getComputedStyle(el).color), color);
  assert.equal(await ratingsPage.locator('.directory-button .directory-difficulty').first().evaluate(el => getComputedStyle(el).color), color);
  await ratingScreenshot('#question-directory', 'question-directory-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-2018');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /各场限时 90、90、60 分钟/);
  assert.equal(await ratingsPage.locator('#question-directory .directory-button').count(), 10);
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-2014-kairo');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').innerText(), /年度整卷难度 4\.7\/10/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /各场限时 90、90、90 分钟/);
  assert.equal(await ratingsPage.locator('#paper-difficulty li').count(), 3);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(), ['电气回路 · 必答 · 4.4/10']);
  assert.equal(await ratingsPage.locator('#question-directory .directory-button').count(), 3);
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await ratingScreenshot('#paper-difficulty', 'split-paper-annual-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-2010-kairo');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /各场限时 90、90 分钟/);
  assert.equal(await ratingsPage.locator('#paper-difficulty li').count(), 2);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(), ['电气回路 · 必答 · 4.1/10']);
  assert.equal(await ratingsPage.locator('#question-directory .directory-button').count(), 4);
  await ratingsPage.locator('#next').click();
  const continuation = ratingsPage.locator('#question-difficulty');
  await continuation.locator('summary').click();
  assert.match(await continuation.innerText(), /原卷第 1 大题难度 4\.7\/10/);
  assert.match(await continuation.locator('li').first().innerText(), /小问 3 · 6\/10/);
  assert.equal(await continuation.locator('li').count(), 3);
  assert.equal(await ratingsPage.locator('#position').textContent(), '练习条目 2 / 4');
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await ratingScreenshot('#question-difficulty', '2010-continuation-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-2008-kairo&q=science-tokyo-ee-2008-kairo-q3');
  const combinedDifficulty = ratingsPage.locator('#question-difficulty');
  await combinedDifficulty.locator('summary').click();
  const combinedLabels = ['原卷第 2 大题难度 3.8/10', '原卷第 3 大题难度 3.3/10'];
  assert.equal(await combinedDifficulty.locator('summary').textContent(), combinedLabels.join(' · ') + ' · 查看小问评分');
  assert.deepEqual(await combinedDifficulty.locator('p').allTextContents(), ['原卷第 2 大题', '原卷第 3 大题']);
  assert.equal(await combinedDifficulty.locator('ul').nth(0).locator('li').count(), 4);
  assert.equal(await combinedDifficulty.locator('ul').nth(1).locator('li').count(), 5);
  assert.deepEqual(await ratingsPage.locator('.directory-button[aria-current="true"] .directory-difficulty').allTextContents(), combinedLabels);
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await ratingScreenshot('#question-difficulty', '2008-combined-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-2002-am');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /上午基础领域三选二，下午专业领域四选一/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /按选考组合 3\.9\/10 ～ 4\.7\/10/);
  assert.equal(await ratingsPage.locator('#paper-difficulty li').count(), 7);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(),
   ['电气数学 · 选答 · 5.1/10', '电气回路 · 选答 · 3.9/10', '电磁气学 · 选答 · 4.2/10']);
  await ratingScreenshot('#paper-difficulty', '2002-elective-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-1998');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /上午卷难度 4\.6\/10/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /上午专业科目三选二。.*上午卷限时 90 分钟/s);
  assert.equal(await ratingsPage.locator('#paper-difficulty li').count(), 3);
  await ratingScreenshot('#paper-difficulty', '1998-morning-difficulty-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-1997');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /上午卷难度 4\.4\/10/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /按选考组合 4\/10 ～ 4\.6\/10/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /3A 与 3B 中任选其一/);
  assert.ok(await ratingsPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await ratingScreenshot('#paper-difficulty', '1997-morning-options-390.png');
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-1995');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /已收录题目难度/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /缺第 2 题 A/);
  await ratingsPage.goto(origin + '/question-practice.html?paper=science-tokyo-ee-1999-denjiki');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /已收录题目难度/);
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /当前年度资料不全/);
  assert.deepEqual(await ratingsPage.locator('.directory-subject').allTextContents(), ['电磁气学 · 4.8/10']);
  assert.match(await ratingsPage.locator('#question-difficulty summary').textContent(), /原卷第 3 大题难度 4\.8\/10/);
  await ratingsPage.goto(origin + '/topics.html?topic=circuit.line&school=science-tokyo&sort=difficulty-desc');
  const olderLineQuestion = ratingsPage.locator('.topic-row[href*="q=science-tokyo-ee-2007-kairo-q2"]');
  assert.equal(await olderLineQuestion.locator('.badge--difficulty').textContent(), '难度 3.8/10');
  const lineQuestion = ratingsPage.locator('.topic-row[href*="q=science-tokyo-ee-2013-kairo-q1"]');
  assert.equal(await lineQuestion.locator('.badge--difficulty').textContent(), '难度 5.5/10');
  await lineQuestion.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.match(await ratingsPage.locator('#question-difficulty summary').textContent(), /大题难度 5\.5\/10/);
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '早稲田大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['早稲田大学', '基幹理工学研究科', '電子物理システム学専攻']));
  await ratingsPage.selectOption('#paperYear', '2025');
  assert.equal(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), '三科综合难度 4.2/10');
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 11);
  await ratingScreenshot('#question-set-practice', 'waseda-eps-2025-difficulty-drill-390.png');
  await ratingsPage.goto(origin + '/topics.html?topic=circuit.twoport&school=waseda&sort=difficulty-desc');
  const wasedaQuestion = ratingsPage.locator('.topic-row[href*="q=waseda-eps-2025-circuits-q2"]');
  const wasedaBadge = await wasedaQuestion.locator('.badge--difficulty').textContent();
  assert.match(wasedaBadge, /^难度 [\d.]+\/10$/);
  await wasedaQuestion.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(wasedaBadge));
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '東京大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['東京大学', '工学系研究科', '電気系工学専攻']));
  const utokyoMeta = ratingsPage.locator('#question-set-meta');
  for (const [year, count] of [['2007', 12], ['2008', 17]]) {
   await ratingsPage.selectOption('#paperYear', year);
   const badges = await utokyoMeta.locator('.question-set-difficulty').allTextContents();
   assert.match(badges[0], /^(数学|物理・信息)难度 [\d.]+\/10$/);
   assert.match(badges[1], /^(数学|物理)难度 [\d.]+\/10$/);
   assert.match(badges[2], /^两科综合难度 [\d.]+\/10$/);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), count);
  }
  await ratingScreenshot('#question-set-practice', 'utokyo-2008-difficulty-390.png');
  await ratingsPage.selectOption('#paperYear', '2011');
  assert.match(await utokyoMeta.textContent(), /当前年度资料不全/);
  const availableRatings = await utokyoMeta.locator('.question-set-difficulty').allTextContents();
  assert.equal(availableRatings.length, 1);
  assert.match(availableRatings[0], /^数学难度 [\d.]+\/10$/);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 6);
  await ratingScreenshot('#question-set-practice', 'utokyo-2011-math-difficulty-390.png');
  for (const year of ['2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019', '2021', '2022', '2023', '2024', '2025']) {
   await ratingsPage.selectOption('#paperYear', year);
   assert.match(await ratingsPage.locator('#question-set-meta .question-set-difficulty').textContent(), /^专业科目综合难度 [\d.]+\/10$/);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), year < '2020' ? 10 : 6);
   if (year === '2015' || year === '2019') await ratingScreenshot('#question-set-practice', `utokyo-${year}-difficulty-390.png`);
  }
  await ratingScreenshot('#question-set-practice', 'utokyo-2025-difficulty-390.png');
  await ratingsPage.locator('#question-set-links a').first().click();
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /按六道大题等权估算/);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 6);
  for (const year of ['2025', '2019', '2015']) {
   await ratingsPage.goto(origin + '/topics.html?topic=signal.info&school=utokyo&sort=difficulty-desc');
   const utokyoInfo = ratingsPage.locator(`.topic-row[href*="q=utokyo-ee-${year}-q3"]`);
   const utokyoBadge = await utokyoInfo.locator('.badge--difficulty').textContent();
   assert.match(utokyoBadge, /^难度 [\d.]+\/10$/);
   await utokyoInfo.click();
   await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
   assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(utokyoBadge));
  }
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /按十道大题等权估算/);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 10);
  await ratingsPage.locator('#question-difficulty summary').click();
  const utokyoSubquestions = ratingsPage.locator('#question-difficulty li');
  assert.equal(await utokyoSubquestions.count(), 6);
  assert.match(await utokyoSubquestions.first().innerText(), /^小问 \(1\) · [\d.]+\/10　.+/);
  await ratingsPage.goto(origin + '/question-practice.html?paper=utokyo-ee-2008&q=utokyo-ee-2008-math-q3');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /物理・信息十二选四，数学五选二/);
  assert.deepEqual(await ratingsPage.locator('.directory-subject .directory-difficulty').allTextContents(), ['4.2/10', '3.6/10']);
  assert.equal(await ratingsPage.locator('.directory-button .directory-difficulty').count(), 17);
  assert.match(await ratingsPage.locator('.directory-button[aria-current="true"]').innerText(), /复积分与高斯型积分/);
  await ratingsPage.goto(origin + '/topics.html?topic=math.complex&school=utokyo&sort=difficulty-desc');
  const utokyoMath = ratingsPage.locator('.topic-row[href*="q=utokyo-ee-2011-math-q3"]');
  const utokyoMathBadge = await utokyoMath.locator('.badge--difficulty').textContent();
  assert.match(utokyoMathBadge, /^难度 [\d.]+\/10$/);
  await utokyoMath.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(utokyoMathBadge));
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /六选三.*数学限时 150 分钟/s);
  assert.match(await ratingsPage.locator('#paper-difficulty summary').textContent(), /已收录题目难度/);
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '大阪大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['大阪大学', '工学研究科', '電気電子情報通信工学専攻（基礎科目共通）']));
  await ratingsPage.selectOption('#paperYear', '2025');
  const osakaMeta = ratingsPage.locator('#question-set-meta .question-set-difficulty');
  assert.deepEqual(await osakaMeta.allTextContents(), ['科目难度 4.1/10', '年度整卷难度 4/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 9);
  await ratingsPage.selectOption('#major', JSON.stringify(['大阪大学', '工学研究科', '電気電子情報通信工学専攻／電気工学コース']));
  await ratingsPage.selectOption('#paperYear', '2009');
  await ratingsPage.selectOption('#subject', '专门科目（前身：电磁能源工学）');
  const legacyOsakaBadges = await osakaMeta.allTextContents();
  assert.equal(legacyOsakaBadges.length, 2);
  assert.match(legacyOsakaBadges[0], /^科目难度 [\d.]+\/10$/);
  assert.match(legacyOsakaBadges[1], /^年度综合难度 [\d.]+\/10$/);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 5);
  await ratingScreenshot('#question-set-practice', 'osaka-2009-difficulty-390.png');
  await ratingsPage.selectOption('#subject', 'all');
  await ratingsPage.selectOption('#paperYear', '2015');
  assert.deepEqual(await osakaMeta.allTextContents(), ['科目难度 4.1/10', '年度整卷难度 3.8/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 6);
  await ratingScreenshot('#question-set-practice', 'osaka-2015-difficulty-390.png');
  await ratingsPage.selectOption('#paperYear', '2018');
  assert.deepEqual(await osakaMeta.allTextContents(), ['科目难度 3.4/10', '年度整卷难度 3.5/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 9);
  await ratingsPage.selectOption('#paperYear', '2025');
  assert.deepEqual(await osakaMeta.allTextContents(), ['科目难度 3.8/10', '年度整卷难度 4/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 6);
  await ratingsPage.selectOption('#paperYear', '2026');
  assert.deepEqual(await osakaMeta.allTextContents(), ['数学难度 3.7/10', '电磁理论难度 2.7/10', '电气电子回路难度 4.5/10', '数学与专业科目难度 3.7/10']);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 7);
  await ratingScreenshot('#question-set-practice', 'osaka-2026-difficulty-390.png');
  await ratingsPage.goto(origin + '/topics.html?topic=math.ode&school=osaka&sort=difficulty-desc');
  const osakaOde = ratingsPage.locator('.topic-row[href*="q=osaka-ee-2026-electrical-q2"]');
  const osakaOdeBadge = await osakaOde.locator('.badge--difficulty').textContent();
  assert.match(osakaOdeBadge, /^难度 [\d.]+\/10$/);
  await osakaOde.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(osakaOdeBadge));
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /数学三题必答.*四选二.*限时 180 分钟/s);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 3);
  assert.equal(await ratingsPage.locator('#question-difficulty li').count(), 3);
  await ratingsPage.goto(origin + '/question-practice.html?paper=osaka-ee-2015-electrical');
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /六选三，至少包含一道控制工学题/);
  assert.match(await ratingsPage.locator('.directory-subject').innerText(), /系统・控制・电力工学专业科目.*4\.1\/10/);
  await ratingsPage.goto(origin + '/topics.html?topic=physics.thermo&school=osaka&sort=difficulty-desc');
  const osakaLegacy = ratingsPage.locator('.topic-row[href*="q=osaka-ee-2009-denjien-q1"]');
  const osakaLegacyBadge = await osakaLegacy.locator('.badge--difficulty').textContent();
  assert.match(osakaLegacyBadge, /^难度 [\d.]+\/10$/);
  await osakaLegacy.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  assert.ok((await ratingsPage.locator('#question-difficulty summary').textContent()).includes(osakaLegacyBadge));
  await ratingsPage.locator('#paper-difficulty summary').click();
  const legacyOsakaDetails = ratingsPage.locator('#paper-difficulty');
  assert.match(await legacyOsakaDetails.innerText(), /跨科报考规则和年度权重资料不全.*电磁能源工学限时 180 分钟/s);
  assert.equal(await legacyOsakaDetails.locator('li').count(), 7);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 1);
  await ratingsPage.goto(origin + '/drill.html?mode=questions');
  await ratingsPage.waitForFunction(() => document.documentElement.dataset.questionBank === 'ready');
  await ratingsPage.locator('.filter-summary').click();
  await ratingsPage.selectOption('#practiceMode', 'questions');
  await ratingsPage.selectOption('#school', '九州大学');
  await ratingsPage.selectOption('#major', JSON.stringify(['九州大学', 'システム情報科学府', '電気電子工学専攻']));
  const kyushuMeta = ratingsPage.locator('#question-set-meta .question-set-difficulty');
  for (const [year, questions, subjects, score] of [
   ['2009', 28, 7, '4.6/10'], ['2010', 26, 7, '5.1/10'],
   ['2011', 26, 7, '4.9/10'], ['2016', 25, 7, '5.2/10'], ['2018', 25, 7, '4.7/10'],
   ['2019', 24, 7, '4.9/10'], ['2026', 15, 6, '4.4/10']
  ]) {
   await ratingsPage.selectOption('#paperYear', year);
   const badges = await kyushuMeta.allTextContents();
   assert.equal(badges.length, subjects + 1);
   assert.match(badges[0], /^数学难度 [\d.]+\/10$/);
   assert.equal(badges.at(-1), '年度整卷难度 ' + score);
   assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), questions);
   if (year === '2018') await ratingScreenshot('#question-set-practice', 'kyushu-2018-difficulty-390.png');
  }
  await ratingScreenshot('#question-set-practice', 'kyushu-2026-difficulty-390.png');
  await ratingsPage.selectOption('#major', JSON.stringify(['九州大学', 'システム情報科学府', '電気電子システム工学専攻・電子デバイス工学専攻']));
  await ratingsPage.selectOption('#paperYear', '2008');
  assert.equal(await kyushuMeta.count(), 9);
  assert.equal(await ratingsPage.locator('#question-set-items .question-set-difficulty').count(), 33);
  assert.doesNotMatch((await kyushuMeta.allTextContents()).join(' '), /年度整卷难度/);
  await ratingScreenshot('#question-set-practice', 'kyushu-2008-difficulty-390.png');
  await ratingsPage.goto(origin + '/topics.html?topic=circuit.ac&school=kyushu&sort=difficulty-desc');
  const kyushuCircuit = ratingsPage.locator('.topic-row[href*="q=kyushu-isee-ee-2008-a4"]');
  assert.equal(await kyushuCircuit.locator('.badge--difficulty').textContent(), '难度 5.5/10');
  await kyushuCircuit.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /第 4 题二选一.*年度整卷难度暂缺/);
  await ratingsPage.locator('#question-difficulty summary').click();
  assert.equal(await ratingsPage.locator('#question-difficulty li').count(), 2);
  await ratingsPage.goto(origin + '/topics.html?topic=math.linalg&school=kyushu&sort=difficulty-desc');
  const kyushuMath = ratingsPage.locator('.topic-row[href*="q=kyushu-isee-ee-2026-m1"]');
  assert.equal(await kyushuMath.locator('.badge--difficulty').textContent(), '难度 4.2/10');
  await kyushuMath.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /五选二.*数学与专业笔试各占一半/);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 6);
  await ratingsPage.locator('#question-difficulty summary').click();
  assert.equal(await ratingsPage.locator('#question-difficulty li').count(), 3);
  await ratingsPage.goto(origin + '/topics.html?topic=math.complex&school=kyushu&sort=difficulty-desc');
  const kyushuComplex = ratingsPage.locator('.topic-row[href*="q=kyushu-isee-ee-2018-m4"]');
  assert.equal(await kyushuComplex.locator('.badge--difficulty').textContent(), '难度 6.8/10');
  await kyushuComplex.click();
  await ratingsPage.locator('#topic-bar:not([hidden])').waitFor();
  await ratingsPage.locator('#paper-difficulty summary').click();
  assert.match(await ratingsPage.locator('#paper-difficulty').innerText(), /数学六选三.*专业Ⅰ.*专业Ⅱ.*电气回路四选三/);
  assert.equal(await ratingsPage.locator('.directory-subject .directory-difficulty').count(), 7);
  await ratingsPage.locator('#question-difficulty summary').click();
  assert.equal(await ratingsPage.locator('#question-difficulty li').count(), 2);
  assert.match(await ratingsPage.locator('#question-difficulty li').last().innerText(), /7\.5\/10/);
  await ratingsPage.close();
  for(const width of [390,800,1440]){
   const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.addInitScript(()=>localStorage.setItem('japan-study-journal:practice:v1',JSON.stringify({sentinel:'existing-paper-records'})));
   await page.goto(origin+'/question-practice.html?paper=kobe-ee-2026-denjiki');await page.locator('#app').waitFor();
   assert.doesNotMatch(await page.locator('.intro .eyebrow').innerText(),/DEMO|Demo/);
   assert.match(await page.locator('.source-info summary').innerText(),/关于这份试卷/);
   const shot=async suffix=>{if(process.env.STUDY_ROOM_SCREENSHOTS){fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS,{recursive:true});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(process.env.STUDY_ROOM_SCREENSHOTS,`question-demo-${width}-${suffix}.png`),fullPage:true});}};
   assert.equal(await page.locator('iframe,object,embed').count(),0);
   assert.match(await page.locator('#paper-source').innerText(),/2026 入学年度/);
   assert.equal(await page.locator('#question-directory button').count(),2);assert.equal(await page.locator('#question-content img').count(),3);
   await page.waitForFunction(()=>[...document.querySelectorAll('#common-content img,#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.match(await page.locator('#original-link').getAttribute('href'),/#page=1$/);
   await shot('q1');
   await page.locator('#enlarge').click();assert.equal(await page.locator('#image-dialog').isVisible(),true);assert.equal(await page.locator('#zoom-content img').count(),4);
   await page.locator('#zoom-in').click();assert.equal(await page.locator('#zoom-level').textContent(),'125%');await page.keyboard.press('Escape');assert.equal(await page.locator('#image-dialog').isVisible(),false);assert.equal(await page.locator('#enlarge').evaluate(e=>e===document.activeElement),true);
   await page.locator('#bookmark').click();await page.locator('#complete').click();await page.locator('#notes summary').click();await page.fill('#question-note','第 1 题：边界条件待复习');
   await page.locator('#next').click();assert.match(page.url(),/q=kobe-ee-2026-denjiki-q2/);assert.match(await page.locator('#original-link').getAttribute('href'),/#page=2$/);
   assert.equal(await page.locator('#question-note').inputValue(),'');assert.equal(await page.locator('#bookmark').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#completed-count').textContent(),'1 / 2');
   await page.waitForFunction(()=>[...document.querySelectorAll('#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
   await shot('q2');
   await page.locator('#question-content button').last().click();assert.equal(await page.locator('#zoom-content img').count(),1);await page.locator('#close-zoom').click();
   await page.locator('#focus-mode').click();assert.equal(await page.locator('.sidebar').isVisible(),false);await page.locator('#focus-mode').click();
   await page.goBack();assert.equal(await page.locator('#question-note').inputValue(),'第 1 题：边界条件待复习');await page.reload();await page.locator('#app').waitFor();
   assert.equal(await page.locator('#bookmark').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#completed-count').textContent(),'1 / 2');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('japan-study-journal:practice:v1')).sentinel),'existing-paper-records');
   const download=page.waitForEvent('download');await page.locator('#export-records').click();assert.match((await download).suggestedFilename(),/逐题练习/);
   await page.locator('#complete').click();assert.equal(await page.locator('#completed-count').textContent(),'0 / 2');
   assert.deepEqual(errors,[]);await page.close();
  }
  for(const width of [390,800,1440]) {
   const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});
   await page.goto(origin+'/drill.html');await page.waitForFunction(()=>document.documentElement.dataset.questionBank==='ready');
   if(width<=800) await page.locator('.filter-summary').click();
   await page.selectOption('#practiceMode','questions');await page.selectOption('#school','東京理科大学');
   const major=JSON.stringify(['東京理科大学','工学研究科','電気工学専攻']);
   await page.selectOption('#major',major);await page.selectOption('#paperYear','2025');await page.selectOption('#subject','电磁回路');
   const value=await page.locator('#practice-picker option').evaluateAll(es=>es.find(e=>e.textContent.includes('外国人留学生')).value);
   await page.selectOption('#practice-picker',value);assert.match(await page.locator('#question-title').innerText(),/外国人留学生/);
   await page.locator('#question-set-links a').first().click();await page.locator('#app').waitFor();await page.locator('#next').click();
   await page.locator('#focus-mode').click();await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
   assert.equal(await page.locator('#back-to-practice').isVisible(),true);
   assert.equal(await page.locator('#back-to-practice').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),true);
   await page.route('**/assets/question-bank/**/paper.json',async route=>{await new Promise(resolve=>setTimeout(resolve,300));await route.continue();});
   await page.locator('#back-to-practice').click();await page.waitForURL('**/drill.html#question-card');await page.waitForFunction(()=>document.documentElement.dataset.questionBank==='ready');
   assert.equal(await page.locator('#practiceMode').inputValue(),'questions');assert.equal(await page.locator('#school').inputValue(),'東京理科大学');assert.equal(await page.locator('#major').inputValue(),major);assert.equal(await page.locator('#paperYear').inputValue(),'2025');assert.equal(await page.locator('#subject').inputValue(),'电磁回路');
   assert.match(await page.locator('#question-title').innerText(),/外国人留学生/);assert.equal(new URL(page.url()).hash,'#question-card');await page.close();
  }
  const bad=await browser.newPage();await bad.goto(origin+'/question-practice.html?paper=not-found');await bad.locator('#load-status').filter({hasText:'尚未接入'}).waitFor();assert.equal(await bad.locator('#app').isHidden(),true);
  await bad.route('**/paper.json',r=>r.abort());await bad.goto(origin+'/question-practice.html?paper=kobe-ee-2026-denjiki');await bad.locator('#load-status').filter({hasText:'刷新重试'}).waitFor();await bad.close();
  const corrupt=await browser.newPage();await corrupt.addInitScript(()=>localStorage.setItem('japan-study-journal:question-demo:v1','broken'));await corrupt.goto(origin+'/question-practice.html?paper=kobe-ee-2026-denjiki');await corrupt.locator('#app').waitFor();await corrupt.locator('#complete').click();assert.equal(await corrupt.evaluate(()=>localStorage.getItem('japan-study-journal:question-demo:v1')),'broken');assert.equal(await corrupt.evaluate(()=>localStorage.getItem('japan-study-journal:question-practice:v1')),null);assert.match(await corrupt.locator('#storage-status').textContent(),/无法读取或保存/);await corrupt.close();
  const legacy=await browser.newPage();
  await legacy.addInitScript(()=>localStorage.setItem('japan-study-journal:question-demo:v1',JSON.stringify({version:1,records:{'kobe-ee-2026-denjiki-q1':{completed:true,bookmarked:false,note:'旧记录',updatedAt:4}}})));
  await legacy.goto(origin+'/question-practice.html?paper=kobe-ee-2026-denjiki&q=kobe-ee-2026-denjiki-q1');await legacy.locator('#app').waitFor();
  assert.equal(await legacy.locator('#question-note').inputValue(),'旧记录');assert.match(await legacy.locator('#completion-status').textContent(),/已练习/);
  await legacy.locator('#bookmark').click();
  const migrated=await legacy.evaluate(()=>({formal:JSON.parse(localStorage.getItem('japan-study-journal:question-practice:v1')),legacy:JSON.parse(localStorage.getItem('japan-study-journal:question-demo:v1')),practice:localStorage.getItem('japan-study-journal:practice:v1')}));
  assert.equal(migrated.formal.records['kobe-ee-2026-denjiki-q1'].completed,true);assert.equal(migrated.formal.records['kobe-ee-2026-denjiki-q1'].bookmarked,true);assert.equal(migrated.formal.records['kobe-ee-2026-denjiki-q1'].note,'旧记录');
  assert.equal(migrated.legacy.records['kobe-ee-2026-denjiki-q1'].note,'旧记录');assert.equal(migrated.practice,null);await legacy.close();
  const chooser=await browser.newPage();await chooser.goto(origin+'/question-practice.html');await chooser.locator('#paper-chooser a').first().waitFor();
  const ids=require('../question-bank-index.json').papers.map(paper=>paper.id);
  assert.equal(await chooser.locator('#paper-chooser a').count(),ids.length);assert.equal(await chooser.locator('#app').isHidden(),true);
  const hrefs=await chooser.locator('#paper-chooser a').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  for (const id of ids) assert.ok(hrefs.includes('question-practice.html?paper='+id),id);
  assert.doesNotMatch(await chooser.locator('body').innerText(),/DEMO|Demo|样例/);await chooser.close();
  const tusPapers=[['tus-ee-2025-denshi',4],['tus-ee-2025-kairo',3],['tus-ee-2025-sugaku',4],['tus-ee-2025-denjiki',3],['tus-ee-2025-intl',1],['tus-electrical-2025-general',10],['tus-electrical-2025-intl',9],['tus-electrical-2024-general',11],['tus-electrical-2024-intl',10],['tus-electrical-2023-general',11],['tus-electrical-2021-general',11],['tus-electrical-2016-general',8],['tus-electrical-2015-general',8],['tus-electrical-2014-general',8],['tus-electrical-2012-general',8],['tus-electrical-2011-general',8],['tus-electrical-2010-general',9],['tus-electrical-2009-general',8],['tus-electrical-2013-general',7],['tus-electrical-2008-general',8],['tus-electrical-2007-general',8],['tus-electrical-2005-general',6],['tus-electrical-2004-general',8],['tus-electrical-2002-general',9],['tus-electrical-2001-general',11],['tus-electrical-2000-general',9],['tus-electrical-1999-general',4],['tus-electrical-1998-general',1],['tus-electrical-1997-general',2]];
  const aliasPage=await browser.newPage();
  const oldId='tus-electrical-2025-general-kairo',oldQuestion=oldId+'-q2';
  await aliasPage.addInitScript(({question})=>localStorage.setItem('japan-study-journal:question-practice:v1',JSON.stringify({version:1,records:{[question]:{completed:true,bookmarked:true,note:'合卷前笔记',updatedAt:100}}})),{question:oldQuestion});
  await aliasPage.goto(origin+'/question-practice.html?paper='+oldId+'&q='+oldQuestion);await aliasPage.locator('#app').waitFor();
  assert.equal(new URL(aliasPage.url()).searchParams.get('paper'),'tus-electrical-2025-general');assert.equal(new URL(aliasPage.url()).searchParams.get('q'),oldQuestion);
  assert.equal(await aliasPage.locator('#question-note').inputValue(),'合卷前笔记');assert.equal(await aliasPage.locator('#bookmark').getAttribute('aria-pressed'),'true');assert.equal(await aliasPage.locator('#completed-count').textContent(),'1 / 10');
  assert.match(await aliasPage.locator('#question-difficulty summary').textContent(), /^大题难度 [\d.]+\/10/);
  assert.match(await aliasPage.locator('#question-title').innerText(),/^电气回路：/);await aliasPage.close();
  const scienceTokyoPapers=[['science-tokyo-ee-1990',3],['science-tokyo-ee-1993',5],['science-tokyo-ee-1994',3],['science-tokyo-ee-1995',3],['science-tokyo-ee-1996',4],['science-tokyo-ee-1997',4],['science-tokyo-ee-1998',3],['science-tokyo-ee-1999-kairo',1],['science-tokyo-ee-1999-denjiki',1],['science-tokyo-ee-2000-kairo',1],['science-tokyo-ee-2000-denjiki',1],['science-tokyo-ee-2001-am',3],['science-tokyo-ee-2001-pm',4],['science-tokyo-ee-2002-am',3],['science-tokyo-ee-2002-pm',4],['science-tokyo-ee-2003-am',5],['science-tokyo-ee-2003-pm',9],['science-tokyo-ee-2004-am',8],['science-tokyo-ee-2004-pm',9],['science-tokyo-ee-2005-kairo',2],['science-tokyo-ee-2005-denjiki',3],['science-tokyo-ee-2006-kairo',4],['science-tokyo-ee-2006-denjiki',2],['science-tokyo-ee-2007-kairo',3],['science-tokyo-ee-2007-denjiki',2],['science-tokyo-ee-2008-kairo',3],['science-tokyo-ee-2008-denjiki',2],['science-tokyo-ee-2009-kairo',2],['science-tokyo-ee-2009-denjiki',2],['science-tokyo-ee-2010-kairo',4],['science-tokyo-ee-2010-denjiki',3],['science-tokyo-ee-2011-kairo',2],['science-tokyo-ee-2011-denjiki',2],['science-tokyo-ee-2012-sugaku',3],['science-tokyo-ee-2012-kairo',4],['science-tokyo-ee-2012-denjiki',2],['science-tokyo-ee-2013-sugaku',4],['science-tokyo-ee-2013-kairo',4],['science-tokyo-ee-2013-denjiki',2],['science-tokyo-ee-2014-sugaku',3],['science-tokyo-ee-2014-kairo',3],['science-tokyo-ee-2014-denjiki',3],['science-tokyo-ee-2015-sugaku',3],['science-tokyo-ee-2015-kairo',3],['science-tokyo-ee-2015-denjiki',3],['science-tokyo-ee-2016',10],['science-tokyo-ee-2017',10],['science-tokyo-ee-2018',10],['science-tokyo-ee-2019',8],['science-tokyo-ee-2021',8],['science-tokyo-ee-2022',8],['science-tokyo-ee-2023',8],['science-tokyo-ee-2024',8],['science-tokyo-ee-2025',8]];
  for(const width of [390,800,1440]){
   for(const [id,count] of tusPapers){
    const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(`${origin}/question-practice.html?paper=${id}`);
    await page.locator('#app').waitFor();
    assert.equal(await page.locator('iframe,object,embed').count(),0);
    assert.equal(await page.locator('#question-directory button').count(),count);
    await page.waitForFunction(()=>[...document.querySelectorAll('#common-content img,#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.match(await page.locator('#paper-heading').innerText(),/东京理科大学/);
    if(id.startsWith('tus-electrical-')) {
     assert.match(await page.locator('#paper-source').innerText(),/工学研究科 \/ 電気工学専攻/);
     assert.match(await page.locator('#paper-source').innerText(),new RegExp(id.split('-')[2]+' 入学年度'));
     for(let n=0;n<count;n++) {
      await page.locator('#question-directory button').nth(n).click();
      await page.waitForFunction(()=>[...document.querySelectorAll('#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const expected=JSON.parse(fs.readFileSync(path.join(root,`assets/question-bank/${id}/paper.json`),'utf8')).questions[n];
      assert.equal(new URL(page.url()).searchParams.get('q'),expected.id);
      const collection=JSON.parse(fs.readFileSync(path.join(root,`assets/question-bank/${id}/paper.json`),'utf8'));
      const file=collection.source.files.find(f=>f.id===expected.sourceFileId);
      assert.equal(await page.locator('#original-link').getAttribute('href'),file.pdf+'#page='+expected.parts[0].page);
      assert.match(await page.locator('#question-title').innerText(),/^(电子回路|电气回路|电磁回路|电气通信|英语)：/);
      const commonSrc=await page.locator('#common-content img').evaluateAll(es=>es.map(e=>e.getAttribute('src')));
      assert.ok(commonSrc.every(src=>src.includes('/'+file.id+'/')));
      if(expected.layout==='source-page') {
       assert.equal(await page.locator('#question-content .source-page-parts').count(),new Set(expected.parts.map(p=>p.page)).size);
       const geometry=await page.locator('#question-content .source-page-parts').evaluateAll(sheets=>sheets.map(sheet=>({rect:sheet.getBoundingClientRect().toJSON(),parts:[...sheet.querySelectorAll('.crop-button')].map(el=>el.getBoundingClientRect().toJSON())})));
       for(const sheet of geometry)for(const part of sheet.parts){assert.ok(part.width>0&&part.height>0);assert.ok(part.left>=sheet.rect.left-1&&part.right<=sheet.rect.right+1);assert.ok(part.top>=sheet.rect.top-1&&part.bottom<=sheet.rect.bottom+1);}
       await page.locator('#enlarge').click();assert.equal(await page.locator('#zoom-content .source-page-parts').count(),new Set(expected.parts.map(p=>p.page)).size);
       await page.keyboard.press('Escape');assert.equal(await page.locator('#image-dialog').isVisible(),false);
      }
     }
     if(process.env.STUDY_ROOM_SCREENSHOTS&&(id==='tus-electrical-2025-general'||id.startsWith('tus-electrical-2024-')||id==='tus-electrical-2023-general'||id==='tus-electrical-2021-general'||id==='tus-electrical-2016-general'||id==='tus-electrical-2015-general'||id==='tus-electrical-2014-general'||id==='tus-electrical-2012-general'||id==='tus-electrical-2011-general'||id==='tus-electrical-2010-general'||id==='tus-electrical-2009-general'||id==='tus-electrical-2013-general'||id==='tus-electrical-2008-general'||id==='tus-electrical-2007-general'||id==='tus-electrical-2005-general'||id==='tus-electrical-2004-general'||id==='tus-electrical-2002-general'||id==='tus-electrical-2001-general'||id==='tus-electrical-2000-general'||id==='tus-electrical-1999-general'||id==='tus-electrical-1998-general')) {
      fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS,{recursive:true});
      await page.locator('#question-content').scrollIntoViewIfNeeded();
      await page.locator('#common-content img,#question-content img').evaluateAll(async es=>Promise.all(es.map(e=>e.decode())));
      await page.screenshot({path:path.join(process.env.STUDY_ROOM_SCREENSHOTS,`${id}-${width}.png`),fullPage:true});
     }
    }
    assert.equal(await page.getByText('答案',{exact:true}).count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
   }
  }
  for(const width of [390,800,1440]){
   for(const [id,count] of scienceTokyoPapers){
    const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(`${origin}/question-practice.html?paper=${id}`);
    await page.locator('#app').waitFor();
    assert.equal(await page.locator('iframe,object,embed').count(),0);
    assert.equal(await page.locator('#question-directory button').count(),count);
    await page.waitForFunction(()=>[...document.querySelectorAll('#common-content img,#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.match(await page.locator('#paper-heading').innerText(),/东京科学大学/);
    assert.match(await page.locator('#paper-source').innerText(),/年实施/);
    assert.doesNotMatch(await page.locator('#paper-source').innerText(),/入学年度/);
    assert.match(await page.locator('#question-source').innerText(),/年实施/);
    assert.equal(await page.getByText('答案',{exact:true}).count(),0);
    if(process.env.STUDY_ROOM_SCREENSHOTS&&(id==='science-tokyo-ee-2023'||id==='science-tokyo-ee-2013-denjiki'||id==='science-tokyo-ee-2015-sugaku'||id==='science-tokyo-ee-2009-kairo'||id==='science-tokyo-ee-2011-denjiki'||id==='science-tokyo-ee-2001-am'||id==='science-tokyo-ee-2004-pm'||id==='science-tokyo-ee-1993'||id==='science-tokyo-ee-1999-denjiki')&&(width===1440||width===390)){
     fs.mkdirSync(process.env.STUDY_ROOM_SCREENSHOTS,{recursive:true});
     await page.screenshot({path:path.join(process.env.STUDY_ROOM_SCREENSHOTS,`${id}-${width}.png`),fullPage:true});
    }
    if(count>1){
     const firstTitle=await page.locator('#question-title').innerText();
     await page.locator('#next').click();
     assert.notEqual(await page.locator('#question-title').innerText(),firstTitle);
     assert.match(page.url(),new RegExp('paper='+id+'&q='));
     await page.waitForFunction(()=>[...document.querySelectorAll('#question-content img')].every(i=>i.complete&&i.naturalWidth>0));
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    assert.deepEqual(errors,[]);
    await page.close();
   }
  }
  const paperWithCommon = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/kobe-ee-2026-denjiki/paper.json'), 'utf8'));
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await page.goto(origin + '/question-practice.html?paper=kobe-ee-2026-denjiki');
    await page.locator('#app').waitFor();
    const common = page.locator('#common');
    assert.equal(await common.evaluate(el => el.open), false, 'shared conditions start collapsed at ' + width);
    assert.equal(await common.isVisible(), true);
    assert.match(await common.locator('summary').innerText(), /全卷共用条件/);
    assert.match(await common.locator('summary').innerText(), /整卷各题都要用/);
    assert.equal(await page.locator('#common-content').isVisible(), false);
    assert.equal(await page.locator('#common-content img').count(), paperWithCommon.commonParts.length);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal scroll while collapsed at ' + width);
    const motion = await common.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.animationDuration, style.transitionDuration].map(value => Math.max(...value.split(',').map(part => parseFloat(part))));
    });
    assert.ok(motion.every(seconds => seconds < 0.05), 'shared conditions do not animate when reduced motion is requested');
    const keysBefore = await page.evaluate(() => Object.keys(localStorage).sort());
    await common.locator('summary').click();
    assert.equal(await common.evaluate(el => el.open), true);
    assert.equal(await page.locator('#common-content').isVisible(), true);
    await page.waitForFunction(() => [...document.querySelectorAll('#common-content img')].every(img => img.complete && img.naturalWidth > 0));
    assert.deepEqual(await page.locator('#common-content img').evaluateAll(els => els.map(el => el.getAttribute('src'))), paperWithCommon.commonParts.map(part => part.src));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal scroll while expanded at ' + width);
    await common.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await common.evaluate(el => el.open), false);
    assert.equal(await page.locator('#common-content').isVisible(), false);
    await page.keyboard.press('Space');
    assert.equal(await common.evaluate(el => el.open), true);
    await page.locator('#next').click();
    assert.match(page.url(), /q=kobe-ee-2026-denjiki-q2/);
    assert.equal(await common.evaluate(el => el.open), false, 'next question starts collapsed');
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).sort()), keysBefore);
    await page.reload();
    await page.locator('#app').waitFor();
    assert.equal(await page.locator('#common').evaluate(el => el.open), false, 'reload does not restore the expanded state');
    await page.close();
  }
  const pageWithoutCommon = await browser.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
  await pageWithoutCommon.goto(origin + '/question-practice.html?paper=tus-electrical-1997-general');
  await pageWithoutCommon.locator('#app').waitFor();
  assert.equal(await pageWithoutCommon.locator('#common-content img').count(), 0);
  assert.equal(await pageWithoutCommon.locator('#common').isHidden(), true);
  assert.equal(await pageWithoutCommon.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await pageWithoutCommon.close();
  console.log('Question demo browser checks passed: 390/800/1440, real PNGs, no embedded PDF, zoom/focus, deep links/history, isolated records, export, failure states, and shared conditions collapsed until opened.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
