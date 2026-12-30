#!/usr/bin/env node
'use strict';
// 生成全站搜索索引 data/search-index.json：页面、学校、考试范围（学校/研究科/专攻）、过去问、逐题卷、知识点。
// 每条只存 [类型, 标题, 副标题, 链接, 额外关键词]，搜索时在浏览器里再做繁简归一化。
// 用法：node scripts/build-search-index.cjs [--check]
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const OUT = 'data/search-index.json';
const q = obj => new URLSearchParams(Object.entries(obj).filter(([, v]) => v)).toString();

function build() {
  const hub = require('../school-hub-data.js');
  const scopes = require('../exam-scope-data.js').records;
  const papers = require('../past-papers-data.js').papers;
  const bank = JSON.parse(fs.readFileSync(path.join(root, 'question-bank-index.json'), 'utf8')).papers;
  const topics = JSON.parse(fs.readFileSync(path.join(root, 'data/topics/topic-index.json'), 'utf8'));
  const schoolName = new Map(hub.schools.map(s => [s.id, s.name]));
  const entries = [];

  const pages = [
    ['index.html', '首页', '留日手记', 'home 主页'],
    ['practice.html', '练习室', '过去问、答案、刷题的入口', 'practice 练习'],
    ['topics.html', '按知识点练', '各校同类题放在一起练', 'topic 知识点 分类'],
    ['drill.html', '刷题练习', '按学校、年份和科目刷题', 'drill 刷题 错题'],
    ['past-papers.html', '过去问题库', '历年真题原卷', 'past paper 过去问 真题 原卷'],
    ['answers.html', '答案书架', '练习册答案', 'answer 答案 解答'],
    ['coverage.html', '题库收录进度', '各校各年已拆题、仅有原卷与未收录', 'coverage 收录 进度 覆盖 拆题'],
    ['exam-scope.html', '考试科目与范围', '募集要项、科目与出题范围', 'scope 范围 要项 出願'],
    ['targets-compare.html', '多校横向对比', '比较选考组合与考试科目，生成共同考点题单', '目标学校 共同备考范围 院校对比'],
    ['hsp.html', '高才加分校名单', '日本境内大学 · 高度人才特别加算参考', '高才 高度人材 积分 加分大学 永驻 SGU 指定大学'],
    ['schools.html', '院校资料', '按地区和学校浏览', 'school 院校 大学'],
    ['campus-map.html', '大学院地图', '校区位置地图', 'map 地图 校区'],
    ['desk.html', '我的书桌', '收藏、目标学校与同步', 'desk 书桌 收藏 目标 倒计时'],
  ];
  for (const [url, title, sub, extra] of pages) entries.push(['page', title, sub, url, extra]);

  for (const s of hub.schools) {
    if (s.profileOnly) {
      entries.push(['school', s.name, s.location + ' · ' + s.graduates.map(g => g.name).join('、') + ' · 招生入口',
        'schools.html?' + q({ school: s.id }), [s.id, ...s.aliases, s.search].join(' ')]);
      continue;
    }
    entries.push(['school', s.name, `院校资料 · 考试范围 ${s.records} 条 · 过去问 ${s.papers} 份`, 'schools.html?' + q({ school: s.id }), [s.id, ...(s.aliases || [])].join(' ')]);
  }

  const seen = new Map();
  for (const r of scopes) {
    const key = [r.universityId, r.graduateSchool, r.department].join('|');
    const item = seen.get(key) || { r, aliases: new Set(), count: 0 };
    item.count++;
    for (const a of r.searchAliases || []) item.aliases.add(a);
    if (r.course) item.aliases.add(r.course);
    seen.set(key, item);
  }
  for (const { r, aliases, count } of seen.values()) {
    const name = schoolName.get(r.universityId) || r.universityId;
    entries.push(['scope', `${name} ${r.graduateSchool} ${r.department}`, `考试科目与范围 · ${count} 条资料`,
      'exam-scope.html?' + q({ school: r.universityId, graduate: r.graduateSchool, department: r.department }), [...aliases].join(' ')]);
  }

  for (const p of papers) {
    const name = schoolName.get(p.universityId) || p.universityId;
    entries.push(['paper', `${name} ${p.department || p.graduateSchool} ${p.paperYear || ''}`.trim(),
      `过去问 · ${p.title}${p.subjects && p.subjects.length ? ' · ' + p.subjects.join('、') : ''}`,
      'past-papers.html?' + q({ paper: p.id }), [p.graduateSchool, p.selectionName].filter(Boolean).join(' ')]);
  }

  for (const b of bank) {
    entries.push(['practice', b.title.replace(/ · /g, ' '), `逐题练习 · ${b.questionCount} 道大题`, 'question-practice.html?' + q({ paper: b.id }), '逐题']);
  }

  // 知识点的别名直接取分类表里的普通匹配词（运放、オペアンプ、演算増幅器……），正则规则不收。
  const taxonomy = JSON.parse(fs.readFileSync(path.join(root, 'data/topics/taxonomy.json'), 'utf8'));
  const words = new Map(taxonomy.subjects.flatMap(s => s.topics.map(t => [t.id, t.match.filter(w => !/^(re|all):/.test(w)).map(w => w.replace(/^=/, ''))])));
  for (const s of topics.subjects) {
    entries.push(['topic', s.name, `按知识点练 · 科目 · ${s.count} 题`, 'topics.html?' + q({ topic: s.id }), s.ja]);
    for (const t of s.topics) entries.push(['topic', t.name, `按知识点练 · ${s.name} · ${t.count} 题`, 'topics.html?' + q({ topic: t.id }), [t.ja, ...(words.get(t.id) || [])].join(' ')]);
  }

  const lines = ['{', '  "version": 1,', '  "generatedBy": "scripts/build-search-index.cjs",', '  "entries": [', entries.map(e => '    ' + JSON.stringify(e)).join(',\n'), '  ]', '}', ''];
  return { text: lines.join('\n'), count: entries.length };
}

// 组合搜索用的逐题表：学校、年份、知识点和难度。只在搜索词里出现筛选条件时才下载。
const QUESTIONS_OUT = 'data/search-questions.json';
// 分类表名称之外的常用叫法，只收不会误伤其他科目的词。
const SYNONYMS = {
  circuit: ['电路', '回路', '电气电路', '電気回路'],
  em: ['电磁', '电磁气', '电磁気学', '電磁気'],
  electronic: ['电子电路', '模电'],
  control: ['控制', '自控'],
  signal: ['信号', '通信'],
  computer: ['计算机', '信息', '情報'],
  math: ['数学'],
  device: ['半导体', '物性', '电子物性'],
  power: ['电力', '电机'],
  'math.linalg': ['线代', '线性代数', '線形代数'],
  'physics.quantum': ['量子'],
  'electronic.opamp': ['运放'],
};

function buildQuestions() {
  const { normalizeSearch } = require('../text-normalize.js');
  const { summarize } = require('../question-difficulty.js');
  const hub = require('../school-hub-data.js');
  const taxonomy = JSON.parse(fs.readFileSync(path.join(root, 'data/topics/taxonomy.json'), 'utf8'));
  const topics = JSON.parse(fs.readFileSync(path.join(root, 'data/topics/topic-index.json'), 'utf8'));
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/difficulty/ratings.json'), 'utf8')).papers;
  const ratings = {};
  for (const [id, paper] of Object.entries(raw)) {
    const exam = summarize(paper);
    for (const key of paper.paperIds || [id]) ratings[key] = exam;
  }
  const used = new Set(Object.values(topics.papers).map(p => p.schoolId));
  const full = new Map(hub.schools.filter(s => !s.profileOnly).map(s => [s.id, [s.name, s.id, ...(s.aliases || [])].map(normalizeSearch).filter(Boolean)]));
  // 去掉“大学”“大”的简称（早稲田、東北），但不收会成为别校名字开头的简称（如“東京”）。
  const schools = hub.schools.filter(s => used.has(s.id)).map(s => {
    const own = full.get(s.id);
    if (s.id === 'science-tokyo') own.push(normalizeSearch('东科大'));
    const short = own.map(w => w.replace(/大学$|大$/, '')).filter(w => w.length >= 2 &&
      ![...full].some(([id, words]) => id !== s.id && words.some(x => x.startsWith(w))));
    return [s.id, s.name, [...new Set([...own, ...short])]];
  });

  const terms = new Map();
  const add = (word, id) => {
    const key = normalizeSearch(word);
    if (key.length >= 2 && !terms.has(key)) terms.set(key, id);
  };
  for (const s of taxonomy.subjects) {
    for (const t of s.topics) {
      add(t.name, t.id);
      if (t.ja) add(t.ja, t.id);
    }
    add(s.name, s.id);
    if (s.ja) add(s.ja, s.id);
  }
  for (const [id, words] of Object.entries(SYNONYMS)) for (const w of words) add(w, id);
  for (const s of taxonomy.subjects) for (const t of s.topics) {
    for (const part of t.name.split('·')) add(part, t.id);
    for (const w of t.match || []) if (!/^(re|all):/.test(w)) add(w.replace(/^=/, ''), t.id);
  }
  const names = new Map(taxonomy.subjects.flatMap(s => [[s.id, s.name], ...s.topics.map(t => [t.id, t.name])]));

  const questions = topics.questions.map(row => {
    const paper = topics.papers[row.p];
    const score = ratings[row.p]?.questions?.[row.q]?.score;
    return [row.p, row.q, paper.schoolId, paper.year, (row.n + ' ' + row.t).trim(), row.k.join(' '),
      Number.isFinite(score) ? Math.round(score * 10) / 10 : null];
  });
  const lines = ['{', '  "version": 1,', '  "generatedBy": "scripts/build-search-index.cjs",',
    '  "schools": ' + JSON.stringify(schools) + ',',
    '  "names": ' + JSON.stringify(Object.fromEntries(names)) + ',',
    '  "terms": ' + JSON.stringify([...terms]) + ',',
    '  "questions": [', questions.map(r => '    ' + JSON.stringify(r)).join(',\n'), '  ]', '}', ''];
  return { text: lines.join('\n'), count: questions.length };
}

if (require.main === module) {
  const outputs = [[OUT, build(), 'entries'], [QUESTIONS_OUT, buildQuestions(), 'questions']];
  for (const [file, { text, count }, unit] of outputs) {
    const target = path.join(root, file);
    if (process.argv.includes('--check')) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== text) {
        console.error(file + ' 已过期，请运行 node scripts/build-search-index.cjs');
        process.exit(1);
      }
      console.log(`${file} up to date: ${count} ${unit}`);
    } else {
      fs.writeFileSync(target, text);
      console.log(`wrote ${file}: ${count} ${unit}`);
    }
  }
}
module.exports = { build, buildQuestions };
