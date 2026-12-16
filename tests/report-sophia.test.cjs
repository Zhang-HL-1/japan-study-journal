const test = require('node:test');
const assert = require('node:assert/strict');
const { periods, choose, select, session } = require('../report-sophia');
const { analyze, program } = require('../report-core');
const index = require('../data/topics/topic-index.json');
const papers = require('../data/difficulty/ratings.json').papers;
const bank = index.questions.filter(r => index.papers[r.p].schoolId === 'sophia');

test('上智两题群按入学年度、场次和制度分组，每题仅入一组且保留原卷选答', () => {
  const rows = [];
  for (const [key, counts] of Object.entries({ modern: [24, 98, 8], legacy: [21, 94, 0], info: [14, 65, 3] })) {
    const group = select(index, key, []);
    const parts = [];
    for (const r of group) {
      rows.push(r.q);
      assert.ok(r.k.length, r.q);
      const p = papers[r.p];
      const question = p.questions[r.q];
      assert.equal(index.papers[r.p].yearBasis, 'academic');
      assert.equal(p.minutes, 150);
      assert.equal(question.choiceGroup, key === 'info' ? 'elective' : 'required');
      assert.equal(p.questionSelection.groupCounts[question.choiceGroup], key === 'info' ? 5 : periods[key].fields.length);
      assert.ok(periods[key].fields[Number(r.n)-1]);
      assert.equal(Object.keys(p.questions).length, periods[key].fields.length);
      parts.push(...question.parts);
    }
    assert.deepEqual([group.length, parts.length, parts.filter(t => t[1] >= 6).length], counts);
  }
  assert.deepEqual(rows.sort(), bank.map(r => r.q).sort());
});

test('信息学两场各有 21 种合法组合，同年只计一年，题数和已练跟随选题', () => {
  const done = 'sophia-scitec-2025-september-information-q1';
  let count = 0;
  for (let mask = 1; mask < 128; mask++) {
    const ids = [1,2,3,4,5,6,7].filter(n => mask & (1 << (n - 1)));
    const picked = choose(ids.slice().reverse().join(','));
    assert.deepEqual(picked, ids.length <= 5 ? ids : []);
    if (picked.length !== 5) continue;
    count++;
    const questions = select(index, 'info', picked);
    const data = analyze({ ...index, questions }, papers, { [done]: { completed: true } },
      'sophia', program(index.papers[done.slice(0, -3)]), 0);
    assert.equal(data.papers, 2);
    assert.equal(data.years.length, 1);
    assert.ok(data.topics.every(t => t.years === 1));
    assert.equal(data.total.done, Number(picked.includes(1)));
    assert.equal(data.total.rows.length, 10);
    for (const label of ['2025 · 9 月', '2025 · 2 月']) {
      assert.deepEqual(data.total.rows.filter(r => session(r) === label).map(r => +r.n).sort(), picked);
    }
  }
  assert.equal(count, 21);
  for (const bad of ['1,1','1,2,3,4,5,6','8','0','NaN']) assert.deepEqual(choose(bad), []);
});

test('上智的同年两场保留各自考点和分母', () => {
  const rows = select(index, 'modern', []);
  const data = analyze({ ...index, questions: rows }, papers, {}, 'sophia', program(index.papers[rows[0].p]), 0);
  const fourier = data.topics.find(t => t.topic === 'math.fourier');
  assert.equal(fourier.rows.length, 3);
  assert.equal(fourier.years, 2);
  for (const tag of ['computer.languages', 'computer.database']) {
    assert.equal(select(index, 'info', []).filter(r => r.k.includes(tag)).length, 2);
  }
});
