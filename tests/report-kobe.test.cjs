const test = require('node:test');
const assert = require('node:assert/strict');
const { periods, subject, fields, routes } = require('../report-kobe');
const index = require('../data/topics/topic-index.json');
const papers = require('../data/difficulty/ratings.json').papers;
const rows = index.questions.filter(q => index.papers[q.p].schoolId === 'kobe');
const exams = Object.fromEntries(Object.entries(papers).filter(([id]) => id.startsWith('kobe-ee-'))
  .flatMap(([id, p]) => p.paperIds.map(key => [key, p])));

test('神户 17 个入学年度逐题分科，缺评分的电磁题保留在样本', () => {
  assert.equal(rows.length, 265);
  assert.equal(new Set(rows.map(r => r.p)).size, 107);
  for (const r of rows) {
    const matching = periods.filter(p => p.years.includes(index.papers[r.p].year));
    assert.equal(matching.length, 1);
    assert.ok(fields(matching[0].id).some(f => f.key === subject(r, exams)), r.q);
    assert.ok(r.k.length);
  }
  const missing = rows.filter(r => !exams[r.p].questions[r.q]);
  assert.deepEqual(missing.map(r => r.q), ['kobe-ee-2021-denjiki-q2']);
  assert.equal(subject(missing[0], exams), 'denjiki');
  assert.deepEqual(periods.map(p => {
    const selected = rows.filter(r => p.years.includes(index.papers[r.p].year));
    const parts = selected.flatMap(r => exams[r.p].questions[r.q]?.parts || []);
    return [selected.length, parts.length, parts.filter(x => x[1] >= 6).length];
  }), [[41, 220, 16], [72, 272, 21], [95, 475, 21], [57, 175, 5]]);
});

test('神户共同必答与分野组合逐年核对原评分路线，电子物理去重', () => {
  for (const { id, years } of periods) {
    const required = fields(id).filter(s => s.required).map(s => s.key);
    const keys = ids => ids.slice().sort().join(',');
    const options = (routes[id] || []).map(([, ids]) => keys([...required, ...ids.split(' ')]));
    assert.equal(options.length, id === 'modern' ? 5 : id === 'legacy' ? 8 : 0);
    for (const y of years) {
      const expected = papers['kobe-ee-' + y].routes.map(keys);
      assert.deepEqual(new Set(options), new Set(expected));
    }
  }
});

test('神户修正跨学科误标且保留原题分类中的有效部分', () => {
  const tags = id => rows.find(r => r.q === 'kobe-ee-' + id).k;
  assert.deepEqual(tags('2025-joho-q3'), ['signal.modulation']);
  assert.deepEqual(tags('2025-math-q2'), ['math.complex']);
  assert.ok(tags('2026-device-q1').includes('device.junction'));
  assert.ok(!tags('2021-math-q4').includes('physics.quantum'));
});

test('改革前后对比使用已收录的原题，入学年度与制度对应', () => {
  const { bridges } = require('../report-kobe');
  assert.equal(bridges.length, 5);
  for (const [before, after] of bridges) {
    const pair = [before, after].map(k => rows.find(r => r.q === 'kobe-ee-' + k));
    assert.equal(index.papers[pair[0].p].year, 2024);
    assert.ok(index.papers[pair[1].p].year >= 2025);
  }
});
