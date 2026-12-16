const test = require('node:test');
const assert = require('node:assert/strict');
const { sample, choices } = require('../report-keio');
const { analyze, program } = require('../report-core');
const { distribution } = require('../report-ee');
const { summarize } = require('../question-difficulty');
const index = require('../data/topics/topic-index.json');
const bank = index.questions.filter(r => index.papers[r.p].schoolId === 'keio');
const ratings = Object.fromEntries(bank.map(r => [r.p, summarize(require('../data/difficulty/ratings.json').papers[r.p])]));
const id = 'keio-i-electrical-2021';
const essay = id + '-i4';

test('庆应四卷按 I4 分组，全部题目只计一次，卷面选题保留', () => {
  const modern = sample(index, ratings, 'new', '12');
  const old = sample(index, ratings, 'old', 'invalid');
  assert.deepEqual([...old.questions, ...modern.questions].map(r => r.q).sort(), bank.map(r => r.q).sort());
  assert.equal(old.questions.length, 4);
  assert.equal(modern.questions.length, 12);
  assert.deepEqual(distribution(modern.questions, ratings).counts, [50, 21, 1]);
  assert.deepEqual(distribution(old.questions, ratings).counts, [7, 10, 1]);
  for (const [year, peak] of [[2022,5.5], [2023,4.5], [2024,6.5]]) {
    const rows = modern.questions.filter(r => index.papers[r.p].year === year);
    assert.equal(distribution(rows, ratings).peak, peak);
    assert.ok(rows.find(r => r.n === 'I4').k.includes('math.linalg'));
    assert.ok(!rows.find(r => r.n === 'I4').k.includes('computer.discrete'));
  }
});

test('庆应选答的知识点、难度与进度同步，原卷和评分不变', () => {
  assert.deepEqual(choices, ['12','13','23']);
  for (const [pick, score, omit] of [['12',5.75,'device.semiconductor'], ['13',6,'math.fourier'], ['23',5.25,'circuit.highfreq']]) {
    const view = sample(index, ratings, 'old', pick);
    const data = analyze({ ...index, questions: view.questions }, view.ratings, { [essay]: { completed: true } },
      'keio', program(index.papers[id]), 0);
    const row = data.total.rows.find(r => r.q === essay);
    assert.equal(data.total.done, 1);
    assert.equal(row.score, score);
    assert.equal(row.k.length, 2);
    assert.ok(!row.k.includes(omit));
    const dist = distribution(data.total.rows, view.ratings);
    assert.equal(dist.total, 17);
    assert.equal(dist.hard.length, pick === '23' ? 0 : 1);
  }
  assert.equal(ratings[id].questions[essay].parts.length, 3);
  assert.equal(bank.find(r => r.q === essay).k.length, 3);
});

test('庆应各考点的代表小问与原卷标签相符', () => {
  const { example } = require('../report-keio');
  for (const row of bank) {
    for (const topic of row.k) assert.ok(example(row, topic, ratings)?.reason, row.q + ' ' + topic);
  }
});
