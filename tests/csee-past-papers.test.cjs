const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { papers } = require('../past-papers-data.js');
const bank = require('../questions.js');
const { files, repository, revision } = require('../assets/past-papers/csee-ee-manifest.json');
const hosted = require('./hosted-pdf.cjs');
const find = id => papers.find(p => p.id === id);
const batch = papers.filter(p => p.sourceBatch === 'csee-ee');

test('CSEE 五校 50 册均有来源、托管登记、目录和整卷入口', () => {
  assert.equal(files.length, 50);
  assert.equal(new Set(files.map(f => f.sha256)).size, 50);
  assert.equal(batch.length, 25);
  assert.equal(new Set(files.map(f => f.paperId)).size, 29);
  const totals = {};
  for (const { paperId, sourceURL, ...f } of files) {
    const p = find(paperId);
    const count = totals[p.universityId] ??= [0, 0];
    count[0]++;
    count[1] += f.pages;
    assert.equal(decodeURIComponent(sourceURL), repository + '/blob/' + revision + '/' + f.sourcePaths[0]);
    hosted.assertRecord(assert, f, 'url');
    assert.equal(hosted.hosts.files[f.sha256].school, p.universityId);
    const i = p.files.findIndex(x => x.sha256 === f.sha256);
    assert.deepEqual(p.files[i], f);
    const q = bank.find(q => q.id === 'paper:' + paperId);
    assert.equal(q.paper.files[i].url, f.url);
    assert.equal(q.paper.files[i].startPage, f.startPage);
    assert.ok(f.startPage >= 1 && f.startPage <= f.pages);
  }
  assert.deepEqual(totals, { tohoku:[26,369], kyushu:[9,433], kobe:[11,22], utokyo:[2,36], hokkaido:[2,12] });
});

test('东北大学十三场按首日分组，九大保留旧制，东大与北大区分实施日和入学年', () => {
  const pairs = batch.filter(p => p.universityId === 'tohoku');
  assert.equal(pairs.length, 13);
  for (const p of pairs) {
    assert.deepEqual(p.files.map(f => f.label), ['基礎科目', '専門科目']);
    assert.equal(p.files[0].originalName.slice(0,6), p.files[1].originalName.slice(0,6));
    assert.equal(p.yearBasis, 'exam');
    if (p.paperYear < 2021) assert.equal(p.examDates, undefined);
  }
  for (const y of [2022,2023]) assert.deepEqual(find('tohoku-ee-'+y+'-02').examDates, [y+'-02-28',y+'-03-01']);
  for (let y=1999; y<=2007; y++) {
    const p = find('kyushu-isee-ee-'+y);
    assert.deepEqual(p.admissionYears, [y]);
    assert.equal(p.examYear, y===2004 ? undefined : y-1);
    assert.equal(p.files[0].originalName, 'H'+(y-1988)+'ee.pdf');
  }
  assert.equal(find('kyushu-isee-ee-2004').examDates, undefined);
  assert.deepEqual(find('utokyo-ee-2009').examDates, ['2009-08-31']);
  assert.deepEqual(find('utokyo-ee-2010').examDates, ['2010-08-30']);
  const h = find('hokkaido-joele-2022');
  assert.deepEqual(h.examDates, ['2021-08-19']);
  assert.deepEqual(h.files.map(f => f.startPage), [2,2]);
});

test('神户大学只追加缺科，保留原文件顺序和旧链接', () => {
  const old = [];
  for (const [year, n] of [[2013,8],[2015,5],[2019,6],[2020,6]]) {
    const p = find('kobe-ee-'+year);
    old.push(p.files.slice(0,n));
    assert.equal(p.files.length, 9);
    assert.deepEqual(new Set(p.subjects), new Set(find('kobe-ee-2021').subjects));
    assert.equal(p.files.find(f=>f.label==='数学').startPage, 2);
    assert.equal(p.completeness, undefined);
  }
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(old)).digest('hex'),
    '2610a03ee5d19ab3d884a1b52a13049d4fd660a6d37229053c225b8289bfbbd3');
});

test('CSEE 五校补录按原卷哈希唯一接入逐题，每题都有小问评分和知识点', () => {
  const index = require('../question-bank-index.json');
  const topics = new Map(require('../data/topics/topic-index.json').questions.map(q => [q.q, q]));
  const exams = new Map();
  for (const [id, exam] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    for (const key of exam.paperIds || [id]) exams.set(key, exam);
  }
  const sources = new Set(files.map(f => f.sha256));
  const seenSources = new Set();
  const counts = {};
  for (const entry of index.papers) {
    const paper = require('../' + entry.data);
    const { sha256, schoolId } = paper.source;
    if (!sources.has(sha256)) continue;
    const count = counts[schoolId] ??= [0, 0, 0];
    count[0]++;
    count[1] += paper.questions.length;
    for (const { id } of paper.questions) {
      const row = topics.get(id);
      assert.equal(row.p, entry.id);
      assert.ok(row.k.length, id);
      const parts = exams.get(entry.id).questions[id].parts;
      assert.ok(parts.length && parts.every(([, score, reason]) => Number.isFinite(score) && reason.trim()), id);
      count[2] += parts.length;
    }
    assert.equal(seenSources.has(sha256), false, entry.id);
    seenSources.add(sha256);
  }
  assert.deepEqual(seenSources, sources);
  assert.deepEqual(counts, {
    utokyo: [2, 24, 126], tohoku: [26, 156, 794], kyushu: [9, 331, 941],
    hokkaido: [2, 10, 72], kobe: [11, 27, 136]
  });
});
