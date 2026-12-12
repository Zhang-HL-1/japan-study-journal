const test = require('node:test');
const assert = require('node:assert/strict');
const { program, analyze } = require('../report-core.js');

test('报告按实际有题年份去重，排除缺评分、其他方向和区间外数据', () => {
  const base = { schoolId: 'a', year: 2025, major: 'EE', yearBasis: 'exam' };
  const papers = { a: base, b: base, c: {...base,year:2021}, d: {...base,year:2020},
    e: {...base,major:'CS'}, f: {...base,yearBasis:'academic'}, g: {...base,schoolId:'b'}, h: {...base,track:'留学生入试'} };
  const questions = Object.keys(papers).map(p => ({ p, q:p, k:p === 'c' ? [] : ['m.x'] }));
  const index = { papers, questions, subjects:[{id:'m',topics:[{id:'m.x'}]}] };
  const ratings = {a:{questions:{a:{score:6}}}, c:{questions:{c:{score:8}}}};
  const result = analyze(index, ratings, {b:{completed:true}}, 'a', program(base), 5);
  assert.equal(result.papers, 3);
  assert.equal(result.total.mean, 7);
  assert.equal(result.total.rated, 2);
  assert.equal(result.total.done, 1);
  assert.equal(result.total.years, 2);
  assert.equal(result.topics[0].years, 1);
  assert.equal(result.subjects[0].rows.length, 2);
  assert.equal(analyze(index, {}, {}, 'a', program(base), 0).total.mean, null);
  assert.equal(analyze(index, {}, {}, 'x', program(base), 5), null);
});

test('所有逐题条目都能在对应的学校和专攻报告找到', () => {
  const index = require('../data/topics/topic-index.json');
  const seen = new Set();
  for (const paper of Object.values(index.papers)) {
    const key = [paper.schoolId, program(paper)].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    const result = analyze(index, {}, {}, paper.schoolId, program(paper), 0);
    assert.equal(result.total.rows.length, index.questions.filter(q => {
      const p = index.papers[q.p];
      return p.schoolId === paper.schoolId && program(p) === program(paper);
    }).length);
  }
});

test('东科 EE 按实施年和原卷科目比较选考，旧制分卷沿用原规则', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const raw = require('../data/difficulty/ratings.json').papers;
  const ratings = {};
  for (const [id, paper] of Object.entries(raw)) {
    if (!id.startsWith('science-tokyo-ee-')) continue;
    const exam = summarize(paper);
    for (const key of paper.paperIds || [id]) ratings[key] = exam;
  }
  const modern = program(index.papers['science-tokyo-ee-2025']);
  const historical = program(index.papers['science-tokyo-ee-1990']);
  const run = (major, span, choice) => analyze(index, ratings, {}, 'science-tokyo', major, span, choice);
  const all = run(modern, 0);
  assert.deepEqual([all.years.length, all.total.rated, all.tagged], [9, 78, 78]);
  assert.equal(all.years.some(y => y.year === 2020), false);
  assert.match(all.years[0].rules[0], /160 分钟/);
  for (const [i, opt] of all.options.entries()) {
    const route = run(modern, 5, opt.id);
    assert.equal(route.total.rows.length, 30);
    assert.equal(route.examSubjects.length, 3);
    assert.ok(route.total.rows.every(r => ['math', 'em', opt.id].includes(ratings[r.p].questions[r.q].subject)));
    const sum = route.years.reduce((s, y) => s + ratings['science-tokyo-ee-' + y.year].routes[i].score, 0);
    assert.equal(route.options[i].mean, sum / 5);
  }
  assert.equal(all.options.length, 2);
  const old = run(historical, 0, 'qm');
  assert.deepEqual([old.years.length, old.total.rated, old.tagged], [24, 147, 147]);
  assert.equal(old.options.length, 0);
  assert.ok(old.years.find(y => y.year === 1999).partial);
  assert.equal(old.years.find(y => y.year === 2001).rules.length, 1);
  assert.deepEqual(all.total.rows.find(r => r.q === 'science-tokyo-ee-2024-circuit-1').k, ['circuit.ac', 'circuit.twoport']);
});
