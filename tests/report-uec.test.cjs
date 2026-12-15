const test = require('node:test');
const assert = require('node:assert/strict');
const { fields, selection } = require('../report-uec');
const index = require('../data/topics/topic-index.json');
const papers = require('../data/difficulty/ratings.json').papers;
const rows = index.questions.filter(r => index.papers[r.p].schoolId === 'uec');

test('电通大七年均为 11 科选 4，校验原题分组、题号、例题和小问', () => {
  assert.equal(rows.length, 77);
  const parts = [];
  for (let year = 2019; year <= 2025; year++) {
    const id = 'uec-fundamental-' + year;
    const exam = papers[id];
    assert.equal(index.papers[id].year, year);
    assert.equal(index.papers[id].yearBasis, 'exam');
    assert.equal(exam.minutes, 180);
    assert.deepEqual(exam.questionSelection, { count: 4, requiredGroup: 'I' });
    assert.deepEqual(exam.subjects.map(s => s.id), fields.map(f => f.key));
    for (const f of fields) {
      const r = rows.find(r => r.q === id + '-' + f.key);
      assert.ok(r.k.length > 0, r.q);
      assert.equal(parseInt(r.n), f.number);
      const q = exam.questions[r.q];
      assert.equal(q.subject, f.key);
      assert.equal(q.choiceGroup, f.group);
      assert.ok(q.parts.length);
      parts.push(...q.parts);
    }
  }
  for (const f of fields) assert.ok(f.examples.every(y => papers['uec-fundamental-' + y]));
  assert.equal(parts.length, 814);
  assert.equal(parts.filter(p => p[1] >= 6).length, 37);
  assert.equal(parts.filter(p => p[1] === 7).length, 2);
});

test('穷举科目子集，315 种合法四科组合与单科对比共享校验', () => {
  let count = 0;
  for (let mask = 0; mask < (1 << fields.length); mask++) {
    const keys = fields.filter((f, i) => mask & (1 << i)).map(f => f.key);
    const actual = selection(keys.slice().reverse().join(','));
    const valid = keys.length < 4 || (keys.length === 4 && (mask & 31));
    assert.deepEqual(actual, valid ? keys : []);
    if (actual.length === 4) count++;
  }
  assert.equal(count, 315);
  assert.deepEqual(selection('math,math'), []);
  assert.deepEqual(selection('math,unknown'), []);
});
