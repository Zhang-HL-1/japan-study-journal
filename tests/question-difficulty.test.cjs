const assert = require('node:assert/strict');
const { test } = require('node:test');
const difficulty = require('../question-difficulty.js');
const topic = require('../topics-core.js');
const index = require('../data/topics/topic-index.json');
const paper = require('../assets/question-bank/science-tokyo-ee-2023/paper.json');
const ratings = require('../data/difficulty/ratings.json').papers;
const catalog = require('../past-papers-data.js').papers;

for (const [year, counts, expected] of [
  [2014, [4, 2, 3, 4, 5, 4, 3, 4, 5], '4.7/10'],
  [2015, [4, 4, 3, 4, 5, 5, 5, 6, 5], '4.3/10'],
  [2016, [4, 3, 5, 6, 6, 3, 4, 4, 6, 6], '4.5/10'],
  [2017, [5, 4, 6, 6, 6, 15, 7, 5, 13, 6], '3.9/10'],
  [2018, [2, 4, 5, 6, 8, 8, 7, 7, 9, 7], '4.4/10'],
  [2019, [10, 7, 5, 11, 7, 7, 14, 6], '3.9/10'],
  [2021, [5, 4, 6, 8, 9, 8, 9, 8], '4.5/10'],
  [2022, [8, 5, 5, 12, 6, 7, 6, 6], '4/10'],
  [2023, [4, 5, 12, 7, 6, 6, 6, 11], '4.4/10'],
  [2024, [5, 8, 9, 10, 6, 6, 14, 7], '4.1/10'],
  [2025, [5, 7, 9, 8, 10, 7, 7, 5], '4.3/10'],
]) {
  test(`ratings for ${year} cover the original paper and respect legal routes and printed marks`, () => {
    const id = `science-tokyo-ee-${year}`;
    const raw = ratings[id];
    const papers = (raw.paperIds || [id]).map(paperId => require(`../assets/question-bank/${paperId}/paper.json`));
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), papers.flatMap(source => source.questions.map(question => question.id)));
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
    const [math, electromagnetism, circuit, quantum] = rating.subjects.map(subject => subject.score);
    if (year <= 2018) assert.ok(Object.values(raw.questions).every(question => !Object.hasOwn(question, 'points')));
    if (year <= 2015) {
      const entry = catalog.find(item => item.id === id);
      assert.equal(entry.completeness, 'complete');
      assert.deepEqual(new Set(papers.map(paper => paper.source.pdf)), new Set(entry.files.filter(file => file.kind === 'question').map(file => file.url)));
      assert.deepEqual(raw.sessionMinutes, [90, 90, 90]);
      assert.equal(raw.minutes, 270);
      assert.deepEqual(raw.routes, [['math', 'circuit', 'em']]);
      assert.ok(raw.subjects.every(subject => subject.required));
      assert.equal(rating.routes[0].score, (math + electromagnetism + circuit) / 3);
    } else if (year <= 2018) {
      assert.deepEqual(raw.sessionMinutes, [90, 90, 60]);
      assert.equal(raw.minutes, 240);
      assert.equal(rating.routes[0].score, (math + electromagnetism + circuit) / 3);
      assert.equal(rating.routes[1].score, (math + electromagnetism + quantum) / 3);
    } else {
      assert.equal(raw.minutes, 160);
      assert.deepEqual(rating.subjects.map(subject => subject.points), [300, 300, 200, 200]);
      assert.equal(rating.routes[0].score, (math * 300 + electromagnetism * 300 + circuit * 200) / 800);
      assert.equal(rating.routes[1].score, (math * 300 + electromagnetism * 300 + quantum * 200) / 800);
    }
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
