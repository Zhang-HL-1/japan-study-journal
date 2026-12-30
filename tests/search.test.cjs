'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../site-search.js');
const N = require('../text-normalize.js');
const { build, buildQuestions } = require('../scripts/build-search-index.cjs');
const questions = require('../data/search-questions.json');
const index = require('../data/search-index.json');
const prepared = S.prepare(index);
const top = (q, n = 3) => S.search(prepared, q, n).map(r => `${r.type}:${r.title}`);

test('committed search index matches a fresh build and every link is a site page', () => {
  assert.equal(fs.readFileSync(path.join(__dirname, '../data/search-index.json'), 'utf8'), build().text, 'run node scripts/build-search-index.cjs');
  for (const [type, title, , url] of index.entries) {
    assert.ok(S.TYPES[type], type);
    assert.ok(title, url);
    assert.match(url, /^[a-z-]+\.html(\?|$)/, url);
    assert.ok(fs.existsSync(path.join(__dirname, '..', url.split('?')[0])), url);
  }
});

test('simplified Chinese, Japanese and aliases find the same things', () => {
  assert.equal(N.normalizeSearch('东北 电气'), N.normalizeSearch('東北電気'));
  assert.equal(N.normalizeSearch('庆应'), N.normalizeSearch('慶應'));
  assert.equal(N.normalizeSearch('早稻田'), N.normalizeSearch('早稲田'));
  assert.equal(top('东大', 1)[0], 'school:東京大学');
  assert.equal(top('庆应', 1)[0], 'school:慶應義塾大学');
  assert.equal(top('运放', 1)[0], 'topic:运算放大器');
  assert.equal(top('オペアンプ', 1)[0], 'topic:运算放大器');
  assert.equal(top('书桌', 1)[0], 'page:我的书桌');
  assert.match(top('东北 电气', 1)[0], /^scope:東北大学 .*電気/);
});

test('every word must match, and results are capped', () => {
  assert.deepEqual(S.search(prepared, '   '), []);
  assert.deepEqual(S.search(prepared, '东北 完全不存在的词'), []);
  const many = S.search(prepared, '大学', 30);
  assert.equal(many.length, 30);
  const both = S.search(prepared, '早稻田 2024', 10);
  assert.ok(both.length > 0 && both.every(r => /早稲田/.test(r.title + r.sub) && /2024/.test(r.title + r.sub)));
});

test('search-only characters never change topic classification', () => {
  assert.equal(N.normalize('东北'), '东北', 'base table keeps 东 unchanged');
  assert.equal(N.normalizeSearch('东北'), '東北');
});

test('组合搜索的逐题表是最新的，并与知识点索引逐题对应', () => {
  assert.equal(fs.readFileSync(path.join(__dirname, '../data/search-questions.json'), 'utf8'), buildQuestions().text, 'run node scripts/build-search-index.cjs');
  const topics = require('../data/topics/topic-index.json');
  assert.equal(questions.questions.length, topics.questions.length);
  assert.ok(questions.questions.every(r => r[6] === null || (r[6] >= 0 && r[6] <= 10)));
});

test('组合搜索识别学校简称、年份、近 N 年、科目和难度', () => {
  const parse = q => S.parseFilters(questions, q);
  const run = q => { const f = parse(q); return f.active ? S.filterQuestions(questions, f) : null; };

  const ut = parse('东大 2024 电磁学');
  assert.deepEqual([ut.active, ut.schools, ut.topics, [...ut.years]], [true, ['utokyo'], ['em'], [2024]]);
  assert.ok(run('东大 2024 电磁学').every(r => r[2] === 'utokyo' && r[3] === 2024 && r[5].split(' ').some(k => k.startsWith('em.'))));
  assert.equal(S.describe(questions, ut), '東京大学 · 2024 · 电磁学');

  // 近五年按各校自己的收录年计算
  const recent = parse('东北大 电路 近五年');
  assert.equal(recent.recent, 5);
  const years = [...new Set(questions.questions.filter(r => r[2] === 'tohoku').map(r => r[3]))].sort((a, b) => b - a).slice(0, 5);
  assert.ok(run('东北大 电路 近五年').length > 0);
  assert.ok(run('东北大 电路 近五年').every(r => years.includes(r[3]) && r[5].includes('circuit.')));
  assert.deepEqual(parse('東北 回路 最近5年').schools, ['tohoku']);

  assert.deepEqual(parse('早稻田 线性代数').topics, ['math.linalg']);
  assert.deepEqual(parse('早稻田 2024').schools, ['waseda']);
  assert.ok(run('九大 2020-2022 复变').every(r => r[2] === 'kyushu' && r[3] >= 2020 && r[3] <= 2022));

  const around = run('大阪大学 难度4');
  assert.ok(around.length > 0 && around.every(r => r[2] === 'osaka' && r[6] >= 3.5 && r[6] < 4.5));
  assert.ok(run('阪大 难度 6以上').every(r => r[6] >= 6));
  assert.ok(run('难度5-6').every(r => r[6] >= 5 && r[6] <= 6));
  assert.ok(run('运放 近3年').every(r => r[5].split(' ').includes('electronic.opamp')));

  // 认不出的词交给普通搜索；会和别校混淆的“东京”不当作校名
  assert.equal(parse('东北 电气').active, false);
  assert.equal(parse('东京 电路').active, false);
  assert.equal(parse('运放').active, false, '单个知识点仍走普通搜索');
  const items = S.questionItems(questions, run('东大 2024 电磁学'));
  assert.ok(items.every(i => i.type === 'question' && /^question-practice\.html\?paper=utokyo-ee-2024&q=/.test(i.url)));
});

test('东科大简称、中文年数及严格难度边界', () => {
  const run = text => {
    const f = S.parseFilters(questions,text);
    assert.ok(f.active,text);
    return S.filterQuestions(questions,f);
  };
  assert.deepEqual(run('东科大 电路 近二十年'),run('东科 电路 近20年'));
  assert.equal(S.parseFilters(questions,'近二十一年 数学').recent,21);
  for (const [op,match] of [['>',n=>n>4],['>=',n=>n>=4],['<',n=>n<4],['≤',n=>n<=4]]) {
    assert.deepEqual(run('难度'+op+'4').map(r=>r[1]).sort(),questions.questions.filter(r=>r[6]!=null && match(r[6])).map(r=>r[1]).sort());
  }
});
test('profile-only schools are discoverable by alias and engineering field',()=>{
  assert.equal(top('名工大',1)[0],'school:名古屋工業大学');
  assert.equal(top('九工大 机器人',1)[0],'school:九州工業大学');
  assert.equal(top('关关同立',10).filter(t=>t.startsWith('school:')).length,4);
});

test('全站搜索可按高才与永驻别名进入名单', () => {
  for (const term of ['高才', '永驻', 'SGU']) assert.ok(top(term).includes('page:高才加分校名单'));
});
