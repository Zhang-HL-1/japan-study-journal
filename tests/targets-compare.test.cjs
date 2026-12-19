const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../targets-compare-core');
const index = require('../data/topics/topic-index.json');
const catalog = C.available(require('../exam-scope-data'));
const find = id => catalog.find(r => r.id === id);
const sample = C.examples.map(find);

test('多校对比只从明确对应的专攻选卷，未匹配的院校不参与交集', () => {
  const schools = new Set();
  for (const id of C.routes.keys()) {
    const r = find(id);
    assert.ok(r, id);
    const col = C.compare(index, [r]).columns[0];
    assert.ok(col.rows.length, id);
    assert.ok(col.rows.every(q => index.papers[q.p].schoolId === r.universityId));
    schools.add(r.universityId);
  }
  assert.deepEqual(schools, new Set(Object.values(index.papers).map(p => p.schoolId)));
  const missing = C.compare(index, [...sample,find('waseda-math')]);
  assert.equal(missing.columns[3],null);
  assert.equal(missing.topics,null);
  assert.deepEqual(C.sheet(missing,{}),[]);
  assert.equal(C.compare(index,[sample[0]]).topics,null);
  assert.ok(!find('waseda-nano-closed'));
});

test('区分理科大两个研究科与留学生、神户分流和上智出愿题群', () => {
  const rows = (id, group) => C.compare(index,[find(id)],0,group).columns[0].rows;
  assert.ok(rows('tus-eng-electrical').every(r => /^tus-electrical-.*-general$/.test(r.p)));
  assert.ok(rows('tus-creative-electrical-foreign').every(r => r.p === 'tus-ee-2025-intl'));
  assert.ok(rows('kobe-ee-physics-general').every(r => /-(math|kairo|denjiki|device|ryoushibussei)$/.test(r.p)));
  assert.ok(rows('kobe-ee-information-general').every(r => /-(math|kairo|ronri|joho|datakozo|data)$/.test(r.p)));
  const id = 'sophia-st-electrical-september-general';
  assert.equal(rows(id,'information').length,14);
  assert.equal(rows(id,'information').length + rows(id,'electrical').length,rows(id).length);
});

test('三校覆盖按年去重，各组互斥，综合题只进一次题单且保留全部命中标签', () => {
  const model = C.compare(index,sample);
  assert.deepEqual([3,2,1].map(n => model.topics.filter(t => t.count === n).length),[30,15,4]);
  assert.deepEqual(model.columns.map(c => c.years.length),[16,33,18]);
  const shared = model.topics.filter(t => t.count === 3);
  assert.ok(shared.every((t,i) => !i || shared[i-1].min >= t.min));
  for (const t of shared) t.hits.forEach((hit,i) => {
    const rows = model.columns[i].rows.filter(r => r.k.includes(t.id));
    assert.equal(hit.years.size, new Set(rows.map(r => index.papers[r.p].year)).size);
    assert.equal(hit.rows.length,rows.length);
  });
  const sheet = C.sheet(model,{});
  assert.equal(sheet.length,629);
  assert.equal(new Set(sheet.map(x=>x.row.q)).size,sheet.length);
  for (const item of sheet) assert.deepEqual(item.topics,shared.filter(t=>item.row.k.includes(t.id)).map(t=>t.name));
  const progress = { [sheet[0].row.q]:{ completed:true } };
  assert.equal(C.sheet(model,progress,true).length,sheet.length-1);
  assert.ok(C.sheet(model,progress)[0].done);
  const four = C.compare(index,[...sample,find('waseda-electronic-physical')],3);
  assert.ok(four.columns.every(c => c.years.length === 3));
  assert.ok(C.sheet(four,{}).every(item => item.row.k.some(k => four.columns.every(c => c.topics.has(k)))));
});

test('默认各校取同样多的收录年，排除不选答科目后只按其余标签计入', () => {
  const recent = C.compare(index,sample,5);
  assert.ok(recent.columns.every(c => c.years.length === 5));
  assert.deepEqual([3,2,1].map(n => recent.topics.filter(t => t.count === n).length),[18,14,13]);
  assert.equal(C.sheet(recent,{}).length,91);
  const skip = new Set(['physics','device']);
  const model = C.compare(index,sample,5,'',skip);
  assert.ok(model.topics.every(t => !skip.has(t.id.split('.')[0])));
  assert.deepEqual(model.columns.map(c => c.rows.length),recent.columns.map(c => c.rows.length));
  const sheet = C.sheet(model,{});
  assert.equal(sheet.length,66);
  // 跨科题只要还有共同考点就保留，且不再列出被排除的考点
  assert.ok(sheet.every(item => item.topics.length && item.row.k.some(k => !skip.has(k.split('.')[0]))));
  assert.ok(sheet.some(item => item.row.k.some(k => skip.has(k.split('.')[0]))));
});

const P = require('../choice-plans');
const ratings = {};
for (const [id,p] of Object.entries(require('../data/difficulty/ratings.json').papers))
  for (const key of p.paperIds || [id]) ratings[key] = p;
test('选考按真实题位组合并排除异制、不完整和无规则样本', () => {
  const counts = {utokyo:15,'science-tokyo':2,tohoku:20,kyushu:20,osaka:6,uec:315,hokkaido:100};
  for (const r of catalog.filter(r=>C.routes.has(r.id))) {
    const c = C.compare(index,[r]).columns[0];
    const list = P.options(c,index,ratings,{});
    assert.equal(list.length, r.universityId==='kobe' ? (r.id.includes('physics') ? 1 : 4) : counts[r.universityId] || 0,r.id);
    assert.equal(new Set(list.map(p=>p.id)).size,list.length);
    if (r.universityId==='hokkaido') {
      assert.match(P.warning(C.compare(index,[r],5).columns[0]),/2016 仅收录第二册/);
      assert.ok(list.every(p=>p.rows.length===15 && p.rows.every(x=>x.session>=2019)));
    }
    if (r.universityId==='tohoku') assert.ok(list.every(p=>p.rows.length===12 && p.rows.every(x=>x.session>='2024-08')));
    if (r.universityId==='uec') assert.ok(list.every(p=>p.rows.some(x=>['circuit','optics','quantum','chem','molbio'].includes(x.key))));
  }
});
test('组合重合、额外考点、难问和个人练习覆盖按选中试题计算', () => {
  const columns = C.compare(index,sample,5).columns;
  const lists = columns.map(c=>P.options(c,index,ratings,{}));
  const rows = P.rank(lists,'overlap');
  assert.equal(rows.length,600);
  assert.ok(rows.every(x=>x.overlap<=rows[0].overlap && x.practiced===0));
  const plan = rows[0];
  assert.equal(plan.size,new Set(plan.parts.flatMap(p=>[...p.topics])).size);
  assert.equal(plan.hard,plan.parts.flatMap(p=>p.rows.flatMap(r=>r.scores)).filter(s=>s>=6).length);
  assert.ok(plan.common.every(t=>plan.parts.every(p=>p.topics.has(t))));
  assert.ok(plan.extra.every(t=>plan.parts.some(p=>!p.topics.has(t))));
  const r = lists[0][0].rows[0];
  lists[0] = P.options(columns[0],index,ratings,{[r.q]:{completed:true}});
  assert.equal(P.rank(lists,'progress')[0].practiced,new Set(r.k).size);
  assert.equal(P.rank(lists,'extra')[0].extra.length,Math.min(...rows.map(x=>x.extra.length)));
  assert.deepEqual(P.options(columns[0],index,{},{}),[]);
});
