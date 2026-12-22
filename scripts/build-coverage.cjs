#!/usr/bin/env node
'use strict';
// 生成「题库收录进度」：每校每年收录的原卷数，以及已拆成逐题的分册数和题数。
//   data/coverage.json  前端读取
// 已拆题按出处里的 schoolId 归校，并用 PDF 的 sha256 核对该校目录确实收录了这份原卷。
// 用法：node scripts/build-coverage.cjs [--check]
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const OUT = 'data/coverage.json';
const read = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

function build() {
  const past = require(path.join(root, 'past-papers-data.js'));
  const campus = require(path.join(root, 'campus-map-data.js'));
  const bank = read('question-bank-index.json');
  const names = new Map(campus.universities.map(u => [u.id, u.name]));

  // 不同学校可能登记字节相同的 PDF（如九州大学与上智大学 2025 年度），所以按「学校 + sha256」对应。
  const catalogKey = (school, sha) => school + ':' + sha;
  const catalog = new Map();
  for (const paper of past.papers) for (const file of paper.files) catalog.set(catalogKey(paper.universityId, file.sha256), paper);

  const schools = new Map();
  const cell = (school, year, basis) => {
    if (!schools.has(school)) schools.set(school, new Map());
    const years = schools.get(school);
    if (!years.has(year)) years.set(year, { year, papers: 0, split: 0, questions: 0, bases: new Set() });
    const hit = years.get(year);
    hit.bases.add(basis);
    return hit;
  };
  for (const paper of past.papers) {
    if (!names.has(paper.universityId) || !Number.isInteger(paper.paperYear)) continue;
    cell(paper.universityId, paper.paperYear, paper.yearBasis).papers++;
  }
  // 逐题卷按自身标注的年份计入。东科 1990–1998 共用同一份 PDF，按 sha256 反查只能得到其中一年。
  for (const entry of bank.papers) {
    const source = read(entry.data).source || {};
    const school = source.schoolId;
    const linked = [source.sha256, ...(source.files || []).map(f => f.sha256)].filter(Boolean).map(sha => catalog.get(catalogKey(school, sha)));
    if (!linked.length || !linked.every(Boolean)) throw new Error(entry.id + ' 的 PDF 不在该校的过去问目录中');
    if (!names.has(school) || !Number.isInteger(source.year)) throw new Error(entry.id + ' 缺少学校或年份');
    const hit = cell(school, source.year, source.yearBasis || linked[0].yearBasis);
    hit.split++;
    hit.questions += entry.questionCount || 0;
  }

  const out = [...schools].map(([id, years]) => {
    const rows = [...years.values()].sort((a, b) => b.year - a.year).map(({ bases, ...cell }) => cell);
    const basis = new Set([...years.values()].flatMap(cell => [...cell.bases]));
    return {
      id, name: names.get(id),
      yearBasis: basis.size === 1 ? [...basis][0] : 'mixed',
      papers: rows.reduce((n, r) => n + r.papers, 0),
      split: rows.reduce((n, r) => n + r.split, 0),
      questions: rows.reduce((n, r) => n + r.questions, 0),
      years: rows
    };
  }).sort((a, b) => b.years.filter(y => y.split).length - a.years.filter(y => y.split).length ||
    b.questions - a.questions || b.papers - a.papers || a.id.localeCompare(b.id));

  const lines = out.map(s => '    ' + JSON.stringify(s));
  return '{\n  "schemaVersion": 1,\n  "schools": [\n' + lines.join(',\n') + '\n  ]\n}\n';
}

const output = build();
const target = path.join(root, OUT);
if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== output) {
    console.error('Coverage data is stale. Run node scripts/build-coverage.cjs');
    process.exitCode = 1;
  } else console.log('Coverage data is up to date.');
} else {
  fs.writeFileSync(target, output);
  console.log('Wrote ' + OUT);
}
