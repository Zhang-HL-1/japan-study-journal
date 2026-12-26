const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../past-papers-core.js');
const { assertRecord } = require('./hosted-pdf.cjs');
const manifest = require('../assets/past-papers/nitech-ee-import-manifest.json');
const papers = require('../past-papers-data.js').papers.filter(p => p.universityId === 'nitech');
const coverage = require('../data/coverage.json').schools.find(s => s.id === 'nitech');

test('名工大 EE 原卷按文件去重，整卷入口与拆题进度独立', () => {
  assert.equal(papers.length, 44);
  assert.equal(new Set(papers.map(p => p.id)).size, 44);
  assert.equal(new Set(manifest.files.map(f => f.sha256)).size, 37);
  assert.equal(manifest.files.reduce((n, f) => n + f.pages, 0), 1009);
  assert.deepEqual(coverage.years.map(row => row.year), Array.from({length: 37}, (_, i) => 2027 - i));
  assert.deepEqual([coverage.papers, coverage.split, coverage.questions], [44, 44, 141]);
  for (const file of manifest.files) {
    assertRecord(assert, file, 'url');
    assert.match(file.url, /papers-2\/nitech\//);
    for (const {id, startPage, endPage} of file.group) {
      const p = papers.find(p => p.id === id);
      assert.equal(file.originalName, 'NITech-EE-' + p.paperYear + '.pdf');
      assert.equal(p.files[0].sha256, file.sha256);
      assert.equal(p.files[0].endPage, endPage);
      assert.ok(1 <= startPage && startPage <= endPage && endPage <= file.pages);
      assert.equal(core.fileURL(p.files[0]), file.url + '#page=' + startPage);
      if (p.paperYear <= 2003) assert.equal(p.completeness, 'partial');
      if (p.yearEvidence === 'source-directory') assert.equal(p.admissionYears, undefined);
    }
  }
});

test('名工大两种选拔共用原册，私费卷从第二个封面打开', () => {
  for (let year = 1991; year <= 2027; year++) {
    const rows = papers.filter(p => p.paperYear === year);
    assert.equal(rows.length, year < 2021 ? 1 : 2);
    if (year < 2021) continue;
    const start = [9, 9, 9, 9, 10, 18, 17][year - 2021];
    const general = rows.find(p => p.selectionName.includes('一般')).files[0];
    const intl = rows.find(p => p.selectionName.includes('私費')).files[0];
    assert.equal(general.url, intl.url);
    assert.deepEqual([general.startPage, general.endPage, intl.startPage, intl.endPage], [1, start - 1, start, intl.pages]);
  }
});
