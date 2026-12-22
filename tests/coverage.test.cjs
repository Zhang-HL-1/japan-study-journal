const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');
const data = require('../data/coverage.json');
const bank = require('../question-bank-index.json');
const past = require('../past-papers-data.js');

test('收录进度与过去问目录、逐题题库数量一致', () => {
  execFileSync(process.execPath, ['scripts/build-coverage.cjs', '--check'], { cwd: root });
  const sum = key => data.schools.reduce((n, s) => n + s[key], 0);
  assert.equal(sum('split'), bank.papers.length);
  assert.equal(sum('questions'), bank.papers.reduce((n, p) => n + p.questionCount, 0));
  assert.equal(sum('papers'), past.papers.filter(p => Number.isInteger(p.paperYear)).length);
  for (const school of data.schools) {
    assert.deepEqual(school.years.map(y => y.year), [...school.years.map(y => y.year)].sort((a, b) => b - a));
    for (const key of ['papers', 'split', 'questions']) {
      assert.equal(school[key], school.years.reduce((n, y) => n + y[key], 0), school.id + ' ' + key);
    }
    assert.ok(school.years.every(y => y.papers || y.split));
    assert.ok(['exam', 'academic', 'mixed'].includes(school.yearBasis));
  }
});

test('同一份 PDF 登记为多个年份时，逐题卷按自身年份计入', () => {
  const st = data.schools.find(s => s.id === 'science-tokyo');
  const year = y => st.years.find(r => r.year === y);
  for (const y of [1990, 1993, 1994, 1995, 1996, 1997]) {
    assert.ok(year(y).split >= 1, String(y));
  }
  // 名大 2025 年度的一般入试卷与留学生卷、2012–2017 年度的旧专攻名都归入名大。
  const nagoya = data.schools.find(s => s.id === 'nagoya');
  assert.equal(nagoya.split, 22);
  assert.equal(nagoya.questions, 251);
  assert.equal(nagoya.years.find(y => y.year === 2025).split, 2);
  assert.equal(nagoya.years.find(y => y.year === 2019).split, 1);
  assert.equal(nagoya.years.find(y => y.year === 2021).split, 0);
});

test('逐题卷按出处学校计入，两校共用同一份 PDF 时不串校', () => {
  const expected = new Map();
  for (const entry of bank.papers) {
    const { schoolId, year } = require('../' + entry.data).source;
    const key = schoolId + ' ' + year;
    const hit = expected.get(key) || { split: 0, questions: 0 };
    hit.split++;
    hit.questions += entry.questionCount;
    expected.set(key, hit);
  }
  const actual = new Map(data.schools.flatMap(s => s.years.filter(y => y.split)
    .map(y => [s.id + ' ' + y.year, { split: y.split, questions: y.questions }])));
  assert.deepEqual([...actual].sort(), [...expected].sort());
  // 九州大学 2025 年度目录收录了与上智大学同字节的问题册。
  assert.deepEqual(actual.get('sophia 2025'), { split: 4, questions: 26 });
});
