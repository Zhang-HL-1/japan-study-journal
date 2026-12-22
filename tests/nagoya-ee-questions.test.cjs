const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const bank = require('../question-bank-index.json').papers.filter(p => p.id.startsWith('nagoya-ee-'));
const ratings = require('../data/difficulty/ratings.json').papers;
const catalog = require('../past-papers-data.js').papers;
const topicIndex = require('../data/topics/topic-index.json');
const difficulty = require('../question-difficulty.js');
const root = path.join(__dirname, '..');
const load = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

const archive = Array.from({ length: 15 }, (_, i) => 2004 + i);
const supplement = [2019, 2020, 2022, 2023];
const sizes = year => year <= 2008 ? [6, 8] : year <= 2013 ? [6, 6] : [5, 6];
const expected = new Map([...archive, ...supplement, 2025].map(y => ['nagoya-ee-' + y, sizes(y)]));
expected.set('nagoya-ee-2026', [0, 6]).set('nagoya-ee-foreign-2025', [5, 0]);

test('名大电气系 22 套卷按大题拆分，页码、原卷与题图哈希对应', () => {
  assert.deepEqual(new Set(bank.map(p => p.id)), new Set(expected.keys()));
  assert.equal(bank.reduce((n, p) => n + p.questionCount, 0), 251);
  let images = 0;
  for (const entry of bank) {
    const paper = load(entry.data), manifest = load(`data/question-manifests/${entry.id}.json`);
    const [basic, special] = expected.get(entry.id);
    assert.deepEqual(paper.questions.map(q => q.id), [
      ...Array.from({ length: basic }, (_, i) => `${entry.id}-basic-${i + 1}`),
      ...Array.from({ length: special }, (_, i) => `${entry.id}-special-${i + 1}`)
    ]);
    assert.equal(manifest.questions.length, entry.questionCount);
    // 三专攻共用同一份卷，只在一个目录条目下拆题。
    const source = catalog.find(p => p.id === entry.catalogId);
    assert.ok(source.files.some(f => f.kind === 'question' && f.url === paper.source.pdf));
    assert.equal(paper.source.major, source.department);
    assert.equal(paper.source.year, source.paperYear);
    assert.equal(paper.source.yearBasis, 'academic');
    for (const page of paper.coverage) assert.ok(page.reviewed && (page.questionIds.length || page.excluded), entry.id + ' p' + page.page);
    assert.equal(paper.coverage.length, paper.source.pageCount);
    for (const q of paper.questions) {
      assert.equal(q.review.status, 'verified');
      for (const key of ['answer', 'answerText', 'explanation']) assert.equal(q[key], undefined);
      for (const part of q.parts) {
        images++;
        const bytes = fs.readFileSync(path.join(root, part.src));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), part.sha256);
      }
    }
  }
  assert.equal(images, 279);
});

test('评分覆盖每一问，封面写明规则的年份才有整卷分', () => {
  let count = 0;
  for (const [id, [basic, special]] of expected) {
    const raw = ratings[id], paper = load(`assets/question-bank/${id}/paper.json`), score = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), paper.questions.map(q => q.id));
    for (const [qid, q] of Object.entries(raw.questions)) {
      assert.equal(q.subject, qid.includes('-basic-') ? 'basic' : 'special');
      assert.equal(new Set(q.parts.map(p => p[0])).size, q.parts.length, qid);
      for (const [, value, reason] of q.parts) {
        count++;
        assert.ok(value >= 1 && value <= 10 && Number.isInteger(value * 2));
        assert.match(reason, /。$/);
      }
    }
    const year = paper.source.year;
    const whole = year >= 2012 && year !== 2026;
    assert.equal(Boolean(raw.partial), !whole, id);
    assert.equal(Number.isFinite(score.score), whole, id);
    const rule = raw.subjects.find(s => s.id === 'special')?.questionSelection;
    if (year <= 2011) assert.ok(raw.subjects.every(s => !s.questionSelection));
    else if (year <= 2013) assert.deepEqual(rule, { count: 3, minGroups: 1 });
    else if (special) assert.deepEqual(rule, { count: 3, requiredGroup: 'open' });
    if (year >= 2014 && special) {
      const limited = Object.keys(raw.questions).filter(q => raw.questions[q].choiceGroup === 'limited').map(q => q.at(-1)).join('');
      assert.equal(limited, year === 2026 ? '135' : '235');
    }
    assert.ok(basic || special);
  }
  assert.equal(count, 1433);
});

test('2018 年度专业卷科目分等于 19 种合法组合的平均值', () => {
  const raw = ratings['nagoya-ee-2018'];
  const mean = n => { const p = raw.questions['nagoya-ee-2018-special-' + n].parts; return p.reduce((s, x) => s + x[1], 0) / p.length; };
  const routes = [];
  for (let a = 1; a < 5; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 7; c++) {
    if ([a, b, c].join('') !== '235') routes.push((mean(a) + mean(b) + mean(c)) / 3);
  }
  assert.equal(routes.length, 19);
  const actual = difficulty.summarize(raw).subjects.find(s => s.id === 'special').score;
  assert.ok(Math.abs(actual - routes.reduce((a, b) => a + b, 0) / 19) < 1e-12);
});

test('每题都有考点，三专攻入口不重复计题', () => {
  const rows = topicIndex.questions.filter(q => q.p.startsWith('nagoya-'));
  assert.equal(rows.length, 251);
  assert.ok(rows.every(q => q.k.length));
  assert.ok(!Object.keys(topicIndex.papers).some(id => /^nagoya-(el|ict)-/.test(id)));
});

test('2020 年度専門第 6 题取自専門封面之前的一页', () => {
  const paper = load('assets/question-bank/nagoya-ee-2020/paper.json');
  const page = n => paper.coverage.find(p => p.page === n);
  assert.deepEqual(page(8).questionIds, ['nagoya-ee-2020-special-6']);
  assert.ok(page(9).excluded);
});
