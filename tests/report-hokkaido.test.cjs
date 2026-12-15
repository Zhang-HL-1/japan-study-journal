const test = require('node:test');
const assert = require('node:assert/strict');
const { books, sample, selection, pairs } = require('../report-hokkaido');
const index = require('../data/topics/topic-index.json');
const papers = require('../data/difficulty/ratings.json').papers;
const bank = index.questions.filter(r => index.papers[r.p].schoolId === 'hokkaido');

test('北大六个入学年度十一册只统计一次，2016 仅第二册', () => {
  const parts = [];
  const rows = books.flatMap(book => sample(book, bank, []));
  assert.deepEqual(rows.map(r => r.q).sort(), bank.map(r => r.q).sort());
  assert.equal(rows.length, 67);
  assert.equal(new Set(rows.map(r => r.p)).size, 11);
  for (const book of books) {
    for (const year of book.years) {
      const id = 'hokkaido-joele-' + year + '-' + book.volume;
      const exam = papers[id];
      assert.equal(index.papers[id].yearBasis, 'academic');
      assert.equal(index.papers[id].year, year);
      assert.equal(exam.minutes, year === 2005 ? 180 : 120);
      assert.equal(exam.questionSelection.groupCounts.elective, book.count);
      assert.equal(Object.keys(exam.questions).length, book.fields.length);
      for (const field of book.fields) {
        const r = rows.find(r => r.q === id + '-q' + field.number);
        assert.equal(r.n, '[' + field.number + ']');
        assert.ok(r.k.length);
        const q = exam.questions[r.q];
        assert.equal(q.choiceGroup, 'elective');
        assert.ok(q.parts.length);
        parts.push(...q.parts);
      }
    }
  }
  assert.equal(parts.length, 415);
  assert.equal(parts.filter(p => p[1] >= 4).length, 55);
  assert.equal(Math.max(...parts.map(p => p[1])), 5.5);
  for (const [a, b] of pairs) for (const key of [a,b]) assert.ok(rows.some(r => r.q === 'hokkaido-joele-' + key));
});

test('每册按题号穷举，禁止跨册凑题，2005 同一科允许选多题', () => {
  const combinations = books.map(book => {
    let count = 0;
    for (let mask = 1; mask < 2 ** book.fields.length; mask++) {
      const ids = book.fields.filter(f => mask & (1 << (f.number - 1))).map(f => f.number);
      const chosen = selection(book, ids.join(','));
      assert.deepEqual(chosen, ids.length > book.count ? [] : ids);
      if (chosen.length !== book.count) continue;
      count++;
      const rows = sample(book, bank, chosen);
      assert.equal(rows.length, book.years.length * book.count);
      assert.ok(rows.every(r => r.p.endsWith('-' + book.volume) && ids.includes(Number(r.q.split('-q')[1]))));
    }
    assert.deepEqual(selection(book, '1,1'), []);
    assert.deepEqual(selection(book, '12'), []);
    return count;
  });
  assert.deepEqual(combinations, [10, 10, 20, 10, 330, 45]);
  assert.equal(sample(books[4], bank, [1,2,3,4]).length, 4);
});
