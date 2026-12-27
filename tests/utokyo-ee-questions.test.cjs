const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const catalog = require('../past-papers-data.js').papers.filter(p => p.universityId === 'utokyo');
const index = require('../question-bank-index.json').papers.filter(p => p.id.startsWith('utokyo-ee-'));
const read = entry => JSON.parse(fs.readFileSync(path.join(root, entry.data), 'utf8'));
const files = paper => paper.schemaVersion === 2 ? paper.source.files : [paper.source];
const byYear = year => read(index.find(p => read(p).source.year === year));

test('Tokyo electrical catalog has one annual question entry with the official program and exam-year basis', () => {
  const supplements = catalog.filter(p => p.sourceBatch === 'csee-ee');
  assert.deepEqual(supplements.map(p => p.paperYear), [2009, 2010]);
  assert.equal(index.length, catalog.length);
  assert.deepEqual(index.map(e => read(e).source.year).sort((a,b) => a-b), catalog.map(p => p.paperYear).sort((a,b) => a-b));
  assert.equal(index.reduce((n,e) => n + e.questionCount, 0), 169);
  for (const entry of index) {
    const paper = read(entry);
    assert.equal(paper.source.school, '東京大学');
    assert.equal(paper.source.graduate, '工学系研究科');
    assert.equal(paper.source.major, '電気系工学専攻');
    assert.equal(paper.source.yearBasis, 'exam');
    for (const source of files(paper)) {
      assert.match(source.pdf, new RegExp('^https://zhang-hl-1\\.github\\.io/japan-study-journal-papers-2/utokyo/' + source.sha256 + '\\.pdf$'));
      assert.equal(source.yearBasis, 'exam');
      assert.equal(source.major, '電気系工学専攻');
    }
    for (const q of paper.questions) {
      assert.equal(q.review.status, 'verified');
      assert.equal(q.titleKind, 'editorial');
      for (const key of ['answer', 'answerText', 'explanation', 'score']) assert.equal(q[key], undefined);
    }
  }
});

test('Japanese counterparts win while complete English-only originals remain available', () => {
  const old = files(byYear(2007));
  assert.deepEqual(old.map(s => s.originalName).sort(), ['math200709j.pdf', 'phys200709e.pdf']);
  assert.deepEqual(files(byYear(2021)).map(s => s.originalName).sort(), Array.from({length:6}, (_,i) => `fy2021_s_en_${i+1}.pdf`));
  for (const year of [2022,2023]) assert.deepEqual(files(byYear(year)).map(s => s.originalName).sort(), Array.from({length:6}, (_,i) => `fy${year}_s_ja_${i+1}.pdf`));
  for (const [year,lastJapanesePage] of [[2024,14],[2025,12]]) {
    const paper = byYear(year);
    assert.equal(paper.questions.length,6);
    assert.ok(paper.questions.every(q => q.parts.every(p => p.page <= lastJapanesePage)));
    assert.ok(paper.coverage.filter(c => c.page > lastJapanesePage).every(c => !c.questionIds.length && c.excluded));
  }
  const watermarkOnly = byYear(2025).coverage.find(c => c.page === 21);
  assert.deepEqual(watermarkOnly.questionIds, []);
  assert.match(watermarkOnly.excluded, /水印/);
});

test('mixed numeric and alphabetic original problems stay whole and distinct', () => {
  for (const year of [2012,2013,2014,2015,2016,2017,2018,2019]) {
    const paper = byYear(year);
    assert.equal(paper.questions.length,10);
    assert.equal(new Set(paper.questions.map(q => q.id)).size,10);
    assert.equal(paper.questions.filter(q => /[A-F]/.test(q.number)).length, year === 2012 ? 0 : 6);
  }
});

test('东大电气系现有 18 组逐题均有细分考点、难度和有效的逐题入口', () => {
  const topics = require('../data/topics/topic-index.json');
  const { program, analyze } = require('../report-core.js');
  const { summarize } = require('../question-difficulty.js');
  const ratings = require('../data/difficulty/ratings.json').papers;
  const scores = Object.fromEntries(index.map(p => [p.id, summarize(ratings[p.id])]));
  const report = analyze(topics, scores, {}, 'utokyo', program(topics.papers['utokyo-ee-2025']), 0);
  assert.equal(report.total.rows.length, 169);
  assert.equal(report.total.rated, 169);
  assert.equal(report.tagged, 169);
  assert.equal(report.years.length, 18);
  assert.match(report.years.find(y => y.year === 2011).rules.join(), /数学六选三/);
  const rows = new Map(report.total.rows.map(q => [q.q, q]));
  for (const entry of index) {
    for (const q of read(entry).questions) assert.equal(rows.get(q.id).p, entry.id);
  }
  assert.ok(rows.get('utokyo-ee-2007-phys-q6').k.includes('physics.thermo'));
  for (const y of [2024, 2025]) {
    const tags = rows.get('utokyo-ee-' + y + '-q2').k;
    for (const tag of ['circuit.transient', 'circuit.ac', 'electronic.fet', 'electronic.amp']) assert.ok(tags.includes(tag));
  }
});

test('练习和对比仅接受本地题图路径或指定题图站点的同路径 PNG', () => {
  const { validAsset } = require('../question-bank.js');
  const base = 'https://zhang-hl-1.github.io/japan-study-journal-question-images/';
  const src = 'assets/question-bank/utokyo-ee-2025/utokyo-ee-2025-q2-01.png';
  assert.ok(validAsset(src));
  assert.ok(validAsset(base + src));
  for (const bad of [null, 'https://example.org/' + src, base + '../' + src, base + src + '?v=1', src + '.svg']) {
    assert.equal(validAsset(bad), false);
  }
});

for (const [year, counts] of [
  [2009, [7,4,6,6,4,4,6,5,5,5,5,5]],
  [2010, [7,5,7,5,4,6,6,5,4,7,4,4]]
]) {
  test(`东大 ${year} 年物理・情報按十二选四计算分卷，保留续页和全部小问`, () => {
    const paper = byYear(year);
    const raw = require('../data/difficulty/ratings.json').papers[paper.id];
    const summary = require('../question-difficulty.js').summarize(raw);
    assert.equal(raw.minutes, 180);
    assert.equal(raw.partial, true);
    assert.deepEqual(raw.routes, []);
    assert.ok(Number.isNaN(summary.score));
    assert.deepEqual(raw.subjects[0].questionSelection.groupCounts, { elective: 4 });
    assert.deepEqual(paper.questions.map(q => q.number), counts.map((_, i) => '第' + (i + 1) + '問'));
    assert.deepEqual(paper.questions.map(q => raw.questions[q.id].parts.length), counts);
    assert.deepEqual([...paper.commonParts, ...paper.questions.flatMap(q => q.parts)].map(p => p.page),
      Array.from({ length: 18 }, (_, i) => i + 1));
    const scores = paper.questions.map(q => summary.questions[q.id].score);
    const combinations = [];
    for (let a = 0; a < 9; a++) for (let b = a + 1; b < 10; b++)
      for (let c = b + 1; c < 11; c++) for (let d = c + 1; d < 12; d++)
        combinations.push((scores[a] + scores[b] + scores[c] + scores[d]) / 4);
    assert.equal(combinations.length, 495);
    const mean = combinations.reduce((a, b) => a + b) / combinations.length;
    assert.ok(Math.abs(summary.subjects[0].score - mean) < 1e-10);
  });
}
