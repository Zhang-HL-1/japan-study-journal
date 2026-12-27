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
  assert.deepEqual([3,2,1].map(n => model.topics.filter(t => t.count === n).length),[33,14,4]);
  assert.deepEqual(model.columns.map(c => c.years.length),[18,33,24]);
  const shared = model.topics.filter(t => t.count === 3);
  assert.ok(shared.every((t,i) => !i || shared[i-1].min >= t.min));
  for (const t of shared) t.hits.forEach((hit,i) => {
    const rows = model.columns[i].rows.filter(r => r.k.includes(t.id));
    assert.equal(hit.years.size, new Set(rows.map(r => index.papers[r.p].year)).size);
    assert.equal(hit.rows.length,rows.length);
  });
  const sheet = C.sheet(model,{});
  assert.equal(sheet.length,791);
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
  assert.deepEqual([3,2,1].map(n => recent.topics.filter(t => t.count === n).length),[18,14,14]);
  assert.equal(C.sheet(recent,{}).length,102);
  const skip = new Set(['physics','device']);
  const model = C.compare(index,sample,5,'',skip);
  assert.ok(model.topics.every(t => !skip.has(t.id.split('.')[0])));
  assert.deepEqual(model.columns.map(c => c.rows.length),recent.columns.map(c => c.rows.length));
  const sheet = C.sheet(model,{});
  assert.equal(sheet.length,76);
  // 跨科题只要还有共同考点就保留，且不再列出被排除的考点
  assert.ok(sheet.every(item => item.topics.length && item.row.k.some(k => !skip.has(k.split('.')[0]))));
  assert.ok(sheet.some(item => item.row.k.some(k => skip.has(k.split('.')[0]))));
});

const P = require('../choice-plans');
const ratings = {};
for (const [id,p] of Object.entries(require('../data/difficulty/ratings.json').papers))
  for (const key of p.paperIds || [id]) ratings[key] = p;
test('选考按真实题位组合并排除异制、不完整和无规则样本', () => {
  const counts = {waseda:1,keio:1,sophia:22,tus:1,utokyo:15,'science-tokyo':2,tohoku:20,kyushu:20,osaka:6,uec:315,hokkaido:100,nagoya:190};
  for (const r of catalog.filter(r=>C.routes.has(r.id))) {
    const c = C.compare(index,[r]).columns[0];
    const list = P.options(c,index,ratings,{});
    assert.equal(list.length, r.id==='tus-creative-electrical' ? 4 : r.universityId==='kobe' ? (r.id.includes('physics') ? 1 : 4) : counts[r.universityId] || 0,r.id);
    assert.equal(new Set(list.map(p=>p.id)).size,list.length);
    if (r.universityId==='hokkaido') {
      assert.match(P.warning(C.compare(index,[r],5).columns[0]),/2016 仅收录第二册/);
      assert.ok(list.every(p=>p.rows.length===20 && [2019,2022,2023,2024].every(year=>p.rows.filter(x=>Number(x.session)===year).length===5)));
    }
    if (r.universityId==='tohoku') assert.ok(list.every(p=>p.rows.length===12 && p.rows.every(x=>x.session>='2024-08')));
    if (r.universityId==='nagoya') {
      assert.equal(new Set(list[0].rows.map(x=>x.session)).size,10);
      assert.ok(list.every(p=>p.rows.length===60 && ['circuit','electronic','logic'].some(k=>!p.rows.some(x=>x.key===k))));
      assert.match(P.warning(c),/2026 年度仅收录专业卷/);
    }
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

function plansFor(id, filters = {}, span = 0) {
  const [col] = C.compare(index,[find(id)],span,filters.group === 'early' ? 'electrical' : filters.group,new Set(),
    (p,key,r) => P.eligible(p,key,r,filters)).columns;
  return P.options(col,index,ratings,{},filters);
}

test('早大三种卷型按制度切换后再取最近年份，未注明选答的卷只作参考', () => {
  const id = 'waseda-electronic-physical';
  const [recent] = plansFor(id);
  assert.match(recent.label,/参考/);
  assert.equal(recent.rows.length,61);
  const [triple] = plansFor(id,{waseda:'triple'});
  assert.equal(triple.rows.length,19);
  const pairs = plansFor(id,{waseda:'pair'},3);
  assert.equal(pairs.length,3);
  for (const p of pairs) {
    assert.deepEqual([...new Set(p.rows.map(r=>r.session))],['2017','2016','2015']);
    assert.equal(new Set(p.rows.map(r=>r.key)).size,2);
  }
});

test('庆应数学卷不混入小论文，旧 I4 只计入两篇的考点及评分', () => {
  const id = 'keio-st-electrical-august';
  assert.equal(plansFor(id)[0].rows.length,12);
  const options = plansFor(id,{keio:'essay'});
  assert.equal(options.length,3);
  assert.deepEqual(options.map(p=>p.rows.find(r=>r.q.endsWith('i4')).parts.map(x=>x[0])),
    [['(1)','(2)'],['(1)','(3)'],['(2)','(3)']]);
  assert.deepEqual(options[0].rows.find(r=>r.q.endsWith('i4')).k,['circuit.highfreq','math.fourier']);
  assert.equal(ratings['keio-i-electrical-2021'].questions['keio-i-electrical-2021-i4'].parts.length,3);
});

test('理科大一般和留学生卷独立，创域一般数学四选三不漏其他三科', () => {
  for (const foreign of [false,true]) {
    const [p] = plansFor('tus-eng-electrical'+(foreign?'-foreign':''));
    assert.ok(p.rows.every(r=>r.p.endsWith(foreign?'-intl':'-general')));
    assert.equal(p.rows.length,foreign?19:51);
  }
  const choices = plansFor('tus-creative-electrical');
  assert.equal(choices.length,4);
  for (const p of choices) {
    assert.equal(p.rows.length,13);
    assert.equal(p.rows.filter(r=>r.p.endsWith('sugaku')).length,3);
  }
  assert.equal(plansFor('tus-creative-electrical-foreign')[0].rows.length,1);
});

test('上智按月份和出愿科目分卷，跨题群只比共同年度', () => {
  for (const term of ['september','february']) {
    const id = 'sophia-st-electrical-'+term+'-general';
    const choices = plansFor(id);
    assert.equal(choices.length,22);
    assert.ok(choices.every(p=>p.rows.every(r=>r.p.includes('2025-'+term))));
    assert.equal(choices[0].rows.length,6);
    assert.ok(choices.slice(1).every(p=>p.rows.length===5 && p.rows.every(r=>r.p.endsWith('information'))));
    assert.equal(plansFor(id,{group:'electrical'})[0].rows.length,12);
    assert.equal(plansFor(id,{group:'information'}).length,21);
    if (term === 'september') assert.equal(plansFor(id,{group:'early'})[0].rows.length,21);
  }
});
