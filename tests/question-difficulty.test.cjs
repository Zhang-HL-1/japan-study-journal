const assert = require('node:assert/strict');
const { test } = require('node:test');
const difficulty = require('../question-difficulty.js');
const topic = require('../topics-core.js');
const index = require('../data/topics/topic-index.json');
const paper = require('../assets/question-bank/science-tokyo-ee-2023/paper.json');
const ratings = require('../data/difficulty/ratings.json').papers;

for (const [year, counts, expected] of [
  [2022, [8, 5, 5, 12, 6, 7, 6, 6], '4/10'],
  [2023, [4, 5, 12, 7, 6, 6, 6, 11], '4.4/10'],
  [2024, [5, 8, 9, 10, 6, 6, 14, 7], '4.1/10'],
]) {
  test(`ratings for ${year} cover the original paper and weight legal routes by printed marks`, () => {
    const source = require(`../assets/question-bank/science-tokyo-ee-${year}/paper.json`);
    const raw = ratings[source.id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), counts);
    for (const question of Object.values(raw.questions)) {
      const labels = new Set();
      for (const [label, score, reason] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
      }
    }
    assert.deepEqual(rating.subjects.map(subject => subject.points), [300, 300, 200, 200]);
    const [math, electromagnetism, circuit, quantum] = rating.subjects.map(subject => subject.score);
    assert.equal(rating.routes[0].score, (math * 300 + electromagnetism * 300 + circuit * 200) / 800);
    assert.equal(rating.routes[1].score, (math * 300 + electromagnetism * 300 + quantum * 200) / 800);
    assert.equal(difficulty.format(rating.score), expected);
  });
}

test('difficulty sorting shares the practice queue and places unrated questions last', () => {
  const data = { [paper.id]: difficulty.summarize(ratings[paper.id]) };
  const config = { topic: 'em', sort: 'difficulty-desc' };
  const all = topic.queue(index, config, data);
  const high = paper.id + '-em-2';
  const low = paper.id + '-em-1';
  assert.deepEqual(all.slice(0, 3).map(row => row.q), [high, paper.id + '-qm-2', low]);
  assert.equal(topic.neighbors(all, high).next.q, paper.id + '-qm-2');
  assert.equal(topic.list(index, config, {}, data)[0].q, high);
  assert.match(topic.practiceURL(all[0], config), /sort=difficulty-desc/);
  assert.equal(topic.queue(index, { ...config, sort: 'difficulty-asc' }, data)[0].q, low);
  assert.notEqual(all[3].p, paper.id);
});
