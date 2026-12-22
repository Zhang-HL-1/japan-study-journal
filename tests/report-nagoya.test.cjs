const test = require('node:test');
const assert = require('node:assert/strict');
const { fields, periods, order, fieldOf, combinations, compare } = require('../report-nagoya');
const { analyze, combinedNagoya } = require('../report-core');
const index = require('../data/topics/topic-index.json');
const D = require('../question-difficulty');
const papers = Object.fromEntries(Object.entries(require('../data/difficulty/ratings.json').papers)
  .filter(([id]) => id.startsWith('nagoya-')).map(([id, p]) => [id, D.summarize(p)]));
const data = analyze(index, papers, {}, 'nagoya', combinedNagoya, 0);
const rows = data.total.rows;
const topic = { calc: /math\.calculus/, linalg: /math\.linalg/, ode: /math\.ode/, es: /em\./, mag: /em\./, prob: /math\.prob/, mech: /physics\.mechanics/,
  power: /power\.|circuit\.(ac|coupled)/, circuit: /circuit\./, electronic: /electronic\./, materials: /device\.|physics\./,
  logic: /computer\./, info: /signal\.info/, signal: /signal\./, rand: /math\.prob/ };

test('名大报告合并三种专攻名，留学生卷不混入', () => {
  assert.equal(rows.length, 246);
  assert.deepEqual(data.years.map(y => y.year), [2026, 2025, 2023, 2022, 2020, ...Array.from({ length: 16 }, (_, i) => 2019 - i)]);
  assert.equal(fieldOf('nagoya-ee-foreign-2025-basic-1'), undefined);
  assert.equal(periods.reduce((n, p) => n + rows.filter(r => r.year >= p.start && r.year <= p.end).length, 0), rows.length);
});

test('逐年题位与题目考点一致，换序年份不沿用固定题号', () => {
  for (const r of rows) assert.match(r.k.join(' '), topic[fieldOf(r.q)], r.q + ' ' + fieldOf(r.q));
  assert.equal(fieldOf('nagoya-ee-2006-basic-4'), 'mech');
  assert.equal(fieldOf('nagoya-ee-2012-basic-5'), 'mag');
  assert.equal(fieldOf('nagoya-ee-2026-special-1'), 'circuit');
  for (const y of data.years) for (const book of ['基础', '专业']) {
    const n = rows.filter(r => r.year === y.year && r.examSubject === (book === '基础' ? 'basic' : 'special')).length;
    if (n) assert.equal(order(y.year, book).length, n);
  }
  for (const f of fields) for (const p of periods) {
    const present = rows.some(r => fieldOf(r.q) === f.key && r.year >= p.start && r.year <= p.end);
    assert.equal(Boolean(f.notes[p.id]), present, f.key + ' ' + p.id);
  }
});

test('分科说明里的 6 分以上年份与评分一致', () => {
  const hard = (key, p) => rows.filter(r => fieldOf(r.q) === key && r.year >= p.start && r.year <= p.end)
    .flatMap(r => papers[r.p].questions[r.q].parts.filter(x => x[1] >= 6));
  for (const p of periods) for (const f of fields) {
    if (/没有小问达到 6 分/.test(f.notes[p.id])) assert.equal(hard(f.key, p).length, 0, f.key);
  }
  assert.equal(hard('calc', periods[0]).length, 1);
  assert.equal(hard('ode', periods[0]).length, 0);
  assert.equal(hard('power', periods[0]).length, 1);
  assert.deepEqual(periods.map(p => fields.map(f => hard(f.key, p).length)), [
    [1, 1, 0, 3, 3, 0, 0, 1, 1, 3, 1, 2, 4, 0, 0],
    [1, 1, 0, 4, 4, 1, 3, 0, 6, 4, 4, 3, 3, 2, 0]
  ]);
  for (const [id, label, score = 7] of [['2004-special-3', '5)'], ['2004-special-6', '(5)', 6.5], ['2007-special-2', '(6)'],
    ['2008-basic-6', '3)'], ['2019-special-6', '(5)'], ['2020-special-4', '(5)'], ['2005-special-2', '(1)(b)'], ['2008-special-5', '(3)']]) {
    assert.equal(papers['nagoya-ee-' + id.slice(0, 4)].questions['nagoya-ee-' + id].parts.find(x => x[0] === label)[1], score);
  }
  assert.equal(Math.max(...rows.flatMap(r => papers[r.p].questions[r.q].parts.map(x => x[1]))), 7);
});

test('专业组合排除三题同组，缺基础卷的 2026 年不进入基础平均', () => {
  assert.equal(combinations('基础').length, 10);
  const special = combinations('专业').map(k => k.join('+'));
  assert.equal(special.length, 19);
  assert.ok(!special.includes('circuit+electronic+logic'));
  assert.ok(special.includes('power+circuit+electronic'));
  const recent = rows.filter(r => r.year >= 2014);
  assert.ok(compare(recent, '基础').every(c => c.years === 10));
  const list = compare(recent, '专业');
  assert.ok(list.every((c, i) => c.years === 11 && (!i || list[i - 1].mean <= c.mean)));
  assert.ok(list.at(-1).mean - list[0].mean < 0.2);
});
