const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const index = require('../question-bank-index.json');
const ratings = require('../data/difficulty/ratings.json').papers;
const difficulty = require('../question-difficulty.js');
const { compile, classify, applyOverride } = require('../scripts/topic-classify.cjs');
const taxonomy = require('../data/topics/taxonomy.json');
const overrides = require('../data/topics/overrides.json');

const years = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
const subjects = ['circuit', 'optics', 'quantum', 'chem', 'molbio', 'math', 'mechanics', 'em', 'device', 'pchem', 'cell'];
const groupI = new Set(['circuit', 'optics', 'quantum', 'chem', 'molbio']);
const root = path.join(__dirname, '..');

test('UEC fundamental science exams are one verified question per subject', () => {
  const compiled = compile(taxonomy);
  for (const year of years) {
    const id = `uec-fundamental-${year}`;
    const entry = index.papers.find(paper => paper.id === id);
    assert.equal(entry.questionCount, 11);
    assert.equal(entry.catalogId, id);
    const paper = JSON.parse(fs.readFileSync(path.join(root, entry.data), 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/question-manifests', id + '.json'), 'utf8'));
    assert.equal(paper.questions.length, 11);
    assert.deepEqual(paper.questions.map(question => question.id), subjects.map(subject => `${id}-${subject}`));
    assert.equal(paper.source.yearBasis, 'exam');
    assert.equal(paper.source.year, year);
    assert.equal(paper.source.major, '基盤理工学専攻');
    assert.equal(paper.source.graduate, '情報理工学研究科');
    assert.equal(paper.coverage.filter(page => page.reviewed).length, paper.source.pageCount);
    if (year === 2019) {
      assert.equal(paper.coverage.find(page => page.page === 2).questionIds[0], `${id}-circuit`);
      assert.equal(paper.coverage.some(page => page.excluded), false);
    } else {
      assert.match(paper.coverage.find(page => page.page === 2).excluded, /問題は次のページからです/);
    }
    for (const question of paper.questions) {
      assert.equal(question.review.status, 'verified');
      assert.equal(question.answer, undefined);
      assert.equal(question.answerText, undefined);
      assert.equal(question.explanation, undefined);
      assert.ok(question.parts.length >= 1);
      const classified = applyOverride(classify(question, compiled, [paper.source.subject, paper.source.originalSubject]), overrides.questions[question.id], compiled);
      if (question.topics.length) assert.ok(classified.topics.length, question.id + ' ' + question.topics.join(','));
    }
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), paper.questions.map(question => question.id));
    assert.equal(raw.minutes, 180);
    assert.deepEqual(raw.questionSelection, { count: 4, requiredGroup: 'I' });
    assert.deepEqual(raw.subjects.map(subject => subject.id), subjects);
    assert.match(raw.selection, /11科目中选4/);
    for (const [qid, question] of Object.entries(raw.questions)) {
      assert.equal(question.choiceGroup, groupI.has(question.subject) ? 'I' : 'II');
      const labels = new Set();
      for (const [label, score, reason] of question.parts) {
        assert.ok(label && !labels.has(label), qid + ' ' + label);
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
      }
    }
    assert.ok(Number.isFinite(rating.score));
    assert.ok(rating.subjects.every(subject => Number.isFinite(subject.score)));
  }
});

test('UEC 2025 preserves the official errata and averages all 315 legal selections', () => {
  const id = 'uec-fundamental-2025';
  const paper = require('../assets/question-bank/uec-fundamental-2025/paper.json');
  assert.equal(paper.source.originalName, '2026-试卷.pdf');
  assert.deepEqual(paper.source.examDates, ['2025-08-19']);
  assert.deepEqual(paper.commonParts.map(part => part.page), [1, 24]);
  assert.match(paper.commonParts[1].label, /科目4.*科目7.*科目10/);
  assert.deepEqual(paper.questions.flatMap(question => question.parts.map(part => part.page)),
    Array.from({ length: 21 }, (_, i) => i + 3));

  const raw = ratings[id];
  const questions = Object.values(raw.questions);
  assert.equal(questions.flatMap(question => question.parts).length, 132);
  function selections(start, items) {
    if (items.length === 4) return items.some(item => item.choiceGroup === 'I') ? [items] : [];
    return questions.slice(start).flatMap((item, offset) => selections(start + offset + 1, [...items, item]));
  }
  const routes = selections(0, []);
  assert.equal(routes.length, 315);
  const routeScores = routes.map(items => items
    .map(item => item.parts.reduce((sum, part) => sum + part[1], 0) / item.parts.length)
    .reduce((sum, score) => sum + score, 0) / items.length);
  const expected = routeScores.reduce((sum, score) => sum + score, 0) / routes.length;
  assert.ok(Math.abs(difficulty.summarize(raw).score - expected) < 1e-12);
});
