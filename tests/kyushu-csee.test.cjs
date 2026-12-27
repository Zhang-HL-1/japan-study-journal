const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { summarize } = require('../question-difficulty.js');
const { papers } = require('../data/difficulty/ratings.json');
const sources = require('../assets/past-papers/csee-ee-manifest.json').files;
const { questions } = require('../data/topics/topic-index.json');

test('九大补卷逐页核实，日英与跨专攻共用题只入库一次', () => {
  let images = 0;
  for (const [i, count] of [38, 37, 37, 38, 37, 39, 36, 35, 34].entries()) {
    const id = 'kyushu-isee-ee-' + (1999 + i);
    const source = sources.find(f => f.paperId === id);
    const paper = require('../assets/question-bank/' + id + '/paper.json');
    assert.equal(source.sha256, paper.source.sha256);
    assert.equal(paper.source.year, 1999 + i);
    assert.equal(paper.source.yearBasis, 'academic');
    assert.equal(paper.questions.length, count);
    assert.deepEqual(paper.coverage.map(c => c.page), Array.from({ length: source.pages }, (_, j) => j + 1));
    assert.ok(paper.coverage.every(c => c.reviewed && (c.common || c.questionIds.length || c.excluded)));
    const tags = questions.filter(q => q.p === id && q.k.length);
    assert.equal(tags.length, count);
    for (const part of [...paper.commonParts, ...paper.questions.flatMap(q => q.parts)]) {
      assert.equal(createHash('sha256').update(fs.readFileSync(part.src)).digest('hex'), part.sha256);
      images++;
    }
    if (i === 3) assert.deepEqual(paper.questions.find(q => q.id === id + '-d2').parts.map(p => p.page), [6, 8]);
  }
  assert.equal(images, 391);
});

test('九大旧卷数学、计算机各选四，专业分两层，电路题内二选一仅在末两年', () => {
  for (const [i, total] of [103, 110, 104, 113, 93, 96, 101, 118, 103].entries()) {
    const id = 'kyushu-isee-ee-' + (1999 + i);
    const raw = papers[id];
    const { subjects, questions, routes, score } = summarize(raw);
    assert.deepEqual(Object.keys(questions), require('../assets/question-bank/' + id + '/paper.json').questions.map(q => q.id));
    assert.deepEqual(raw.routes, ['d', 'f'].flatMap(first =>
      ['b', 'c', 'g', 'h', 'e'].map(second => ['math', 'a', first, second])));
    assert.equal(routes.length, 10);
    assert.ok(Number.isFinite(score));
    assert.equal(Object.values(questions).flatMap(q => q.parts).length, total);
    for (const q of Object.values(questions)) {
      assert.equal(new Set(q.parts.map(p => p[0])).size, q.parts.length);
      assert.ok(q.parts.every(p => p[2] && p[1] >= 1 && p[1] <= 10 && Number.isInteger(p[1] * 2)));
    }
    for (const key of ['math', 'f']) {
      assert.equal(subjects.find(s => s.id === key).questionSelection.groupCounts.elective, 4);
      for (const q of Object.values(raw.questions).filter(q => q.subject === key)) {
        assert.equal(q.choiceGroup, 'elective');
        assert.equal(q.points, i === 4 && key === 'math' ? undefined : 25);
      }
    }
    assert.deepEqual(raw.questions[id + '-a4'].chooseOne, i >= 7 ? ['[4a]', '[4b]'] : undefined);
  }
  assert.equal(papers['kyushu-isee-ee-2003'].questions['kyushu-isee-ee-2003-e4'].points, undefined);
});
