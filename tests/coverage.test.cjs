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
  assert.equal(data.schools.find(s => s.id === 'nagoya').split, 0);
});
