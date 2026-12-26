const test = require('node:test');
const assert = require('node:assert/strict');
const { periodOf, periods, slots, slotOf, combinations } = require('../report-tohoku');
const index = require('../data/topics/topic-index.json');
const ratings = require('../data/difficulty/ratings.json').papers;
const rows = index.questions.filter(r => index.papers[r.p].schoolId === 'tohoku');

test('东北电气按实施场次分期，逐题核对题号、覆盖及小问分母', () => {
  assert.equal(periodOf('tohoku-ee-2024-02-kiso'), 'late');
  assert.equal(periodOf('tohoku-ee-2024-08'), 'new');
  assert.equal(new Set(rows.map(r => index.papers[r.p].year)).size, 24);
  assert.equal(new Set(rows.map(r => r.p)).size, 86);
  assert.deepEqual(periods.map(p => {
    const group = rows.filter(r => periodOf(r.p) === p.id);
    const ids = slots(p).map(s => s.book + s.number);
    const dates = new Set(group.map(r => r.p.slice(0, 17)));
    for (const date of dates) {
      assert.deepEqual(group.filter(r => r.p.startsWith(date)).map(slotOf).sort(), ids.slice().sort());
    }
    const parts = group.flatMap(r => {
      assert.ok(r.k.length);
      return ratings[r.p.slice(0, 17)].questions[r.q].parts;
    });
    return [group.length, parts.length];
  }), [[24, 142], [84, 394], [96, 514], [208, 968], [104, 465], [26, 117]]);
});

test('工学研究科合卷 20 组，双册按卷首分开选，缺封面不提供组合', () => {
  assert.deepEqual(periods.map(p => {
    if (!p.choose) return 0;
    const options = combinations(6, p.choose);
    for (const digits of options) assert.equal(new Set(digits).size, p.choose);
    return new Set(options).size * (p.size ? new Set(combinations(p.size, 2)).size : 1);
  }), [20, 225, 0, 0, 315, 0]);
  assert.deepEqual(rows.filter(r => periodOf(r.p) === 'new' && r.n === '問題3').map(r => r.k),
    [['computer.logic'], ['computer.logic'], ['computer.sequential'], ['computer.logic']]);
});

test('补录逐页对应 CSEE 原件，只有附封面的五场允许组合估分', () => {
  const files = require('../assets/past-papers/csee-ee-manifest.json').files.filter(f => f.paperId.startsWith('tohoku-ee-'));
  assert.equal(files.length, 26);
  let count = 0;
  for (const file of files) {
    const id = file.paperId + (file.label === '基礎科目' ? '-kiso' : '-senmon');
    const paper = require('../assets/question-bank/' + id + '/paper.json');
    const rate = ratings[file.paperId];
    assert.equal(paper.source.sha256, file.sha256);
    assert.equal(paper.source.pdf, file.url);
    assert.equal(paper.questions.length, 6);
    const covered = [...paper.commonParts, ...paper.questions.flatMap(q => q.parts)];
    assert.deepEqual(covered.map(p => p.page), Array.from({ length: file.pages }, (_, i) => i + 1));
    const full = file.paperId >= 'tohoku-ee-2021-03';
    assert.equal(paper.commonParts.length, Number(full));
    assert.equal(periodOf(id), full ? 'late' : 'six');
    assert.equal(Boolean(rate.partial), !full);
    assert.deepEqual(rate.routes, full ? [['kiso', 'senmon']] : []);
    for (const q of paper.questions) {
      const scored = rate.questions[q.id];
      assert.equal(scored.choiceGroup, full ? 'elective' : undefined);
      assert.equal(new Set(scored.parts.map(p => p[0])).size, scored.parts.length);
      count += scored.parts.length;
    }
    if (id === 'tohoku-ee-2020-08-kiso') {
      const scan = covered.find(p => p.page === 18);
      assert.ok(scan.height > scan.width);
    }
  }
  assert.equal(count, 794);
});
