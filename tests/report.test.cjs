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
