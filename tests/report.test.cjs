const test = require('node:test');
const assert = require('node:assert/strict');
const { program, analyze } = require('../report-core.js');

test('报告按实际有题年份去重，排除缺评分、其他方向和区间外数据', () => {
  const base = { schoolId: 'a', year: 2025, major: 'EE', yearBasis: 'exam' };
  const papers = { a: base, b: base, c: {...base,year:2021}, d: {...base,year:2020},
    e: {...base,major:'CS'}, f: {...base,yearBasis:'academic'}, g: {...base,schoolId:'b'}, h: {...base,track:'留学生入试'} };
  const questions = Object.keys(papers).map(p => ({ p, q:p, k:p === 'c' ? [] : ['m.x'] }));
  const index = { papers, questions, subjects:[{id:'m',topics:[{id:'m.x'}]}] };
  const ratings = {a:{questions:{a:{score:6}}}, c:{questions:{c:{score:8}}}};
  const result = analyze(index, ratings, {b:{completed:true}}, 'a', program(base), 5);
  assert.equal(result.papers, 3);
  assert.equal(result.total.mean, 7);
  assert.equal(result.total.rated, 2);
  assert.equal(result.total.done, 1);
  assert.equal(result.total.years, 2);
  assert.equal(result.topics[0].years, 1);
  assert.equal(result.subjects[0].rows.length, 2);
  assert.equal(analyze(index, {}, {}, 'a', program(base), 0).total.mean, null);
  assert.equal(analyze(index, {}, {}, 'x', program(base), 5), null);
});

test('所有逐题条目都能在对应的学校和专攻报告找到', () => {
  const index = require('../data/topics/topic-index.json');
  const seen = new Set();
  for (const paper of Object.values(index.papers)) {
    const key = [paper.schoolId, program(paper)].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    const result = analyze(index, {}, {}, paper.schoolId, program(paper), 0);
    assert.equal(result.total.rows.length, index.questions.filter(q => {
      const p = index.papers[q.p];
      return p.schoolId === paper.schoolId && program(p) === program(paper);
    }).length);
  }
});

test('东科 EE 按实施年和原卷科目比较选考，旧制分卷沿用原规则', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const raw = require('../data/difficulty/ratings.json').papers;
  const ratings = {};
  for (const [id, paper] of Object.entries(raw)) {
    if (!id.startsWith('science-tokyo-ee-')) continue;
    const exam = summarize(paper);
    for (const key of paper.paperIds || [id]) ratings[key] = exam;
  }
  const modern = program(index.papers['science-tokyo-ee-2025']);
  const historical = program(index.papers['science-tokyo-ee-1990']);
  const run = (major, span, choice) => analyze(index, ratings, {}, 'science-tokyo', major, span, choice);
  const all = run(modern, 0);
  assert.deepEqual([all.years.length, all.total.rated, all.tagged], [9, 78, 78]);
  assert.equal(all.years.some(y => y.year === 2020), false);
  const { groups, comparisons, distribution } = require('../report-ee.js');
  const stats = distribution(all.total.rows, ratings);
  assert.deepEqual(stats.counts, [235, 266, 41]);
  assert.equal(stats.peak, 7.5);
  assert.equal(stats.hard.find(p => p.row.q.endsWith('2024-circuit-1') && p.label === '6').score, 7.5);
  const compared = comparisons(all);
  assert.equal(compared.find(r => r.year === 2019).gap, 0.85);
  assert.equal(compared.find(r => r.year === 2024).gap, 0.74);
  assert.deepEqual(comparisons({ comparisonYears: [1, 2], options: [
    { subjectScores: [4, 4] }, { subjectScores: [4.2, 4.21] }
  ] }).map(r => r.close), [true, false]);
  for (const span of [0, 5, 10]) {
    for (const choice of ['', 'qm', 'circuit']) {
      const sample = run(modern, span, choice);
      const patterns = groups(sample, ratings);
      assert.deepEqual(patterns.flatMap(g => g.rows.map(r => r.q)).sort(), sample.total.rows.map(r => r.q).sort());
      assert.ok(patterns.every(g => g.questions.every(({row, parts}) => row.examSubject === g.subject && parts.length)));
      const ode = patterns.find(g => g.name.startsWith('微分方程'));
      assert.deepEqual([ode.recent, ode.five, ode.earlier], ['1/3', '3/5', span === 5 ? '' : '4/4']);
    }
  }
  assert.match(all.years[0].rules[0], /160 分钟/);
  for (const [i, opt] of all.options.entries()) {
    const route = run(modern, 5, opt.id);
    assert.equal(route.total.rows.length, 30);
    assert.equal(route.examSubjects.length, 3);
    assert.ok(route.total.rows.every(r => ['math', 'em', opt.id].includes(ratings[r.p].questions[r.q].subject)));
    const sum = route.years.reduce((s, y) => s + ratings['science-tokyo-ee-' + y.year].routes[i].score, 0);
    assert.equal(route.options[i].mean, sum / 5);
  }
  assert.equal(all.options.length, 2);
  const old = run(historical, 0, 'qm');
  assert.deepEqual([old.years.length, old.total.rated, old.tagged], [24, 147, 147]);
  assert.equal(old.options.length, 0);
  assert.ok(old.years.find(y => y.year === 1999).partial);
  assert.equal(old.years.find(y => y.year === 2001).rules.length, 1);
  assert.deepEqual(all.total.rows.find(r => r.q === 'science-tokyo-ee-2024-circuit-1').k, ['circuit.ac', 'circuit.twoport']);
});

test('早大 EPS 按原卷科目筛选，三选二、三科必答和估算分开呈现', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const ratings = {};
  for (const [id, raw] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    if (id.startsWith('waseda-eps-')) ratings[id] = summarize(raw);
  }
  const major = program(index.papers['waseda-eps-2026']);
  const report = (span, choice) => analyze(index, ratings, {}, 'waseda', major, span, choice);
  const all = report(0);
  assert.deepEqual([all.years.length, all.total.rated, all.tagged], [12, 126, 126]);
  assert.equal(all.years.some(y => y.year === 2020), false);
  const eps = require('../report-eps.js');
  const groups = eps.groups(all, ratings);
  assert.equal(groups.length, 18);
  assert.equal(groups.flatMap(g => g.questions.flatMap(q => q.parts)).length, 496);
  assert.equal(require('../report-ee.js').distribution(all.total.rows, ratings).hard.length, 23);
  const ports = groups.find(g => g.name.startsWith('二端口'));
  assert.deepEqual(ports.rows.map(r => r.year), [2026, 2025, 2024, 2023, 2022, 2021, 2019, 2018]);
  for (const period of [undefined, ...eps.periods]) {
    for (const choice of ['', 'physics', 'em', 'circuit']) {
      const data = analyze(index, ratings, {}, 'waseda', major, 0, choice, period);
      const expected = all.total.rows.filter(r => (!choice || r.examSubject === choice) &&
        (!period || (r.year >= period.start && r.year <= period.end)));
      const buckets = eps.groups(data, ratings);
      assert.deepEqual(buckets.flatMap(g => g.rows.map(r => r.q)).sort(), expected.map(r => r.q).sort());
      for (const group of buckets) {
        assert.ok(group.rows.every(r => r.examSubject === group.subject));
        assert.ok(group.pair.filter(Boolean).every(r => group.rows.includes(r)));
        assert.ok(group.pair.length <= 3);
      }
    }
  }
  const rules = year => all.years.find(y => y.year === year).rules.join();
  assert.match(rules(2015), /三选二.*当年可选组合难度/);
  assert.match(rules(2019), /三科必答/);
  assert.match(rules(2026), /未注明选科规则/);
  assert.equal(all.options.length, 0);
  assert.deepEqual(all.eps.map(o => o.id), ['physics', 'em', 'circuit']);
  for (const [id, count] of [['physics', 22], ['em', 19], ['circuit', 10]]) {
    const filtered = report(5, id);
    assert.equal(filtered.total.rows.length, count);
    assert.equal(filtered.examSubjects.length, 1);
    assert.ok(filtered.total.rows.every(r => ratings[r.p].questions[r.q].subject === id));
    for (const opt of filtered.eps) {
      assert.deepEqual(opt.scores, filtered.years.map(y =>
        ratings[y.rows[0].p].subjects.find(s => s.id === opt.id).score));
    }
  }
  const physics = report(5, 'physics');
  assert.deepEqual(physics.topics.map(t => t.years), [5, 5]);
  assert.deepEqual(physics.total.rows.find(r => r.q === 'waseda-eps-2025-mechanics2-q3').k, ['physics.quantum']);
  assert.deepEqual(all.total.rows.find(r => r.q === 'waseda-eps-2015-circuits-q1').k, ['circuit.dc']);
  assert.equal(analyze(index, {}, {}, 'waseda', major, 0, 'physics').total.rows.length, 126);
});

test('东理工学电气仅按逐题合卷和入试类型统计，保留缺科、缺评分和英语题', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const ratings = {};
  for (const [id, raw] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    if (!id.startsWith('tus-')) continue;
    const score = summarize(raw);
    for (const key of raw.paperIds || [id]) ratings[key] = score;
  }
  const run = (track, choice, span = 0) => analyze(index, ratings, {}, 'tus',
    program(index.papers['tus-electrical-2025-' + track]), span, choice);
  const general = run('general');
  const intl = run('intl');
  assert.deepEqual([general.papers, general.total.rows.length, general.total.rated, general.tagged], [22,173,172,173]);
  assert.deepEqual([intl.papers, intl.total.rows.length, intl.total.rated, intl.tagged], [2,19,19,19]);
  assert.ok(general.total.rows.every(r => r.p.endsWith('-general')));
  assert.ok(intl.total.rows.every(r => r.p.endsWith('-intl')));
  const tus = require('../report-tus.js');
  const { distribution } = require('../report-ee.js');
  assert.deepEqual(distribution(general.total.rows, ratings).counts, [264, 240, 14]);
  assert.deepEqual(distribution(intl.total.rows, ratings).counts, [33, 20, 0]);
  assert.equal(tus.groups(general, ratings).length, 26);
  for (const track of ['general', 'intl']) {
    for (const span of [0, 5, 10]) {
      const sample = run(track, '', span);
      for (const choice of ['', ...sample.tus.map(o => o.id)]) {
        const report = run(track, choice, span);
        const groups = tus.groups(report, ratings);
        assert.deepEqual(groups.flatMap(g => g.questions.map(q => q.row.q)).sort(),
          report.total.rows.map(r => r.q).sort());
        for (const group of groups) {
          assert.ok(group.rows.every(r => r.examSubject === group.subject));
          assert.ok(group.pair.every(r => group.rows.includes(r) && Number.isFinite(r.score)));
          assert.ok(group.pair.length <= 3);
          assert.ok(Number.isFinite(group.mean));
        }
      }
    }
  }
  for (const [subject, year, , a, b] of tus.pairs) {
    assert.equal(general.total.rows.find(r => r.q === 'tus-electrical-' + year + '-general-' + a).examSubject, subject);
    assert.equal(intl.total.rows.find(r => r.q === 'tus-electrical-' + year + '-intl-' + b).examSubject, subject);
  }
  const recent = run('general', 'electronics', 5);
  assert.deepEqual(recent.comparisonYears, [2025, 2024, 2023, 2021]);
  assert.equal(recent.total.rows.length, 12);
  const fragment = run('general','electronics').total.rows.find(r => r.q.endsWith('logic-fragment'));
  assert.match(fragment.unrated, /卡诺图/);
  assert.equal(fragment.score, undefined);
  const english = run('general','english');
  assert.equal(english.total.rows.length, 8);
  assert.deepEqual(english.topics.map(t => [t.topic, t.rows.length]), [
    ['english.reading', 5], ['english.terms', 3], ['circuit.dc', 1]
  ]);
  const option = english.tus.find(s => s.id === 'english');
  assert.equal(option.count, 4);
  assert.equal(option.scores[0], undefined);
  assert.equal(option.mean, option.scores.filter(Number.isFinite).reduce((a,b) => a+b,0)/4);
  assert.equal(english.years.length, 4);
  assert.equal(analyze(index, ratings, {}, 'tus', program(index.papers['tus-ee-2025-denshi']), 0).tus.length, 0);
});

test('东科新旧合看不套用新制选科，旧制分组覆盖不同场次与合并条目', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const { combinedEE } = require('../report-core.js');
  const history = require('../report-ee-history.js');
  const ratings = {};
  for (const [id, paper] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    if (!id.startsWith('science-tokyo-ee-')) continue;
    const exam = summarize(paper);
    for (const key of paper.paperIds || [id]) ratings[key] = exam;
  }
  const run = (major, span) => analyze(index, ratings, {}, 'science-tokyo', major, span, 'qm');
  const both = run(combinedEE, 5);
  assert.deepEqual([both.years.length, both.total.rated, both.options.length, both.choice], [33, 225, 0, undefined]);
  assert.equal(both.years.filter(y => y.partial).length, 9);
  const ids = new Map(both.total.rows.map(r => [r.q.slice(17), r.year]));
  for (const [a, b] of history.pairs) assert.ok(ids.get(a) <= 2015 && ids.get(b) >= 2016);
  for (const span of [0, 5, 10]) {
    const old = run(program(index.papers['science-tokyo-ee-1990']), span);
    const groups = history.groups(old, ratings);
    const questions = groups.flatMap(g => g.questions);
    assert.deepEqual(questions.map(q => q.row.q).sort(), old.total.rows.map(r => r.q).sort());
    assert.ok(groups.every(g => history.trends[g.subject] && Number.isFinite(g.mean)));
    if (!span) {
      assert.equal(questions.flatMap(q => q.parts).length, 852);
      const merged = questions.find(q => q.row.q === 'science-tokyo-ee-2008-kairo-q3');
      assert.match(merged.parts[0][0], /原题 2/);
      assert.match(merged.parts.at(-1)[0], /原题 3/);
    }
  }
});

test('东大电气各时期与方向完整覆盖分科、十题与六题卷，分开核对两部分难点', () => {
  const index = require('../data/topics/topic-index.json');
  const ut = require('../report-utokyo.js');
  const ratings = {};
  for (const [id, paper] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    if (id.startsWith('utokyo-ee-')) ratings[id] = require('../question-difficulty.js').summarize(paper);
  }
  const run = (period, choice, span = 0) => analyze(index, ratings, {}, 'utokyo',
    program(index.papers['utokyo-ee-2025']), span, choice, period, ut.directions);
  const all = run();
  assert.deepEqual([all.years.length, all.total.rated, ut.groups(all, ratings).length], [18, 169, 44]);
  assert.equal(all.years.find(y => y.year === 2011).partial, true);
  assert.equal(run(null, 'math', 5).choice, undefined);
  for (const [i, period] of [undefined, ...ut.periods].entries()) {
    const data = run(period);
    const groups = ut.groups(data, ratings);
    assert.equal(data.total.rows.length, [169, 30, 80, 59][i]);
    assert.equal(groups.flatMap(g => g.questions.flatMap(q => q.parts)).length, [1187, 345, 540, 302][i]);
    assert.deepEqual(groups.flatMap(g => g.rows.map(r => r.q)).sort(), data.total.rows.map(r => r.q).sort());
    for (const opt of data.ut) {
      const filtered = run(period, opt.id);
      assert.equal(filtered.total.rows.length, opt.count);
      assert.ok(ut.groups(filtered, ratings).every(g => g.subject === opt.id));
    }
  }
  const split = ut.groups(run(ut.periods[0]), ratings).flatMap(g => g.split);
  assert.equal(split.reduce((n, p) => n + p.count, 0), 345);
  assert.equal(split.reduce((n, p) => n + p.hard, 0), 44);
  for (const [id, old, recent] of ut.bridges) {
    for (const key of [old, recent]) assert.equal(ut.directions.get('utokyo-ee-' + key).id, id);
  }
});

test('阪大六个时期覆盖两类分册，选题、解法分组、难度和对比均限于所选范围', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const { distribution } = require('../report-ee.js');
  const { combinedOsaka } = require('../report-core.js');
  const osaka = require('../report-osaka.js');
  const ratings = {};
  for (const [id, paper] of Object.entries(require('../data/difficulty/ratings.json').papers)) {
    if (!id.startsWith('osaka-ee-')) continue;
    const exam = summarize(paper);
    for (const key of paper.paperIds || [id]) ratings[key] = exam;
  }
  const run = (period, choice, major = combinedOsaka) =>
    analyze(index, ratings, {}, 'osaka', major, 0, choice, period, osaka.directions);
  const all = run();
  const ids = rows => new Set(rows.map(r => r.q));
  assert.equal(all.years.length, 22);
  assert.equal(all.tracks.length, 8);
  assert.equal(all.total.rated, 476);
  assert.equal(all.tagged, 476);
  assert.equal(distribution(all.total.rows, ratings).total, 4510);
  assert.deepEqual(ids(all.total.rows), new Set(osaka.directions.keys()));
  const periods = osaka.periods.map(p => run(p));
  assert.deepEqual(periods.map(d => d.total.rows.length), [7, 60, 16, 90, 75, 228]);
  assert.deepEqual(ids(periods.flatMap(d => d.total.rows)), ids(all.total.rows));
  for (const [i, data] of periods.entries()) {
    const groups = osaka.groups(data, ratings);
    const rows = groups.flatMap(g => g.rows);
    assert.equal(rows.length, data.total.rows.length);
    assert.deepEqual(ids(rows), ids(data.total.rows));
    for (const option of data.tracks) {
      const sample = run(osaka.periods[i], option.id);
      assert.equal(sample.total.rows.length, option.count);
      assert.ok(sample.total.rows.every(row => row.direction === option.id));
    }
  }
  const pairs = osaka.combinations(periods[0]);
  assert.equal(new Set(pairs.map(pair => pair.map(r => r.q).sort().join())).size, 6);
  assert.ok(pairs.flat().every(r => ['em', 'circuit'].includes(r.examSubject)));
  assert.equal(osaka.combinations(run(osaka.periods[0], 'em')).length, 0);
  assert.equal(run(undefined, undefined, program(index.papers['osaka-ee-2025-kiso'])).total.rows.length, 135);
  for (const pair of osaka.bridges) {
    for (const id of pair.slice(0, 2)) assert.ok(osaka.directions.has('osaka-ee-' + id));
  }
});

test('九大按入学年度核对每个选科组合、逐题解法与小问覆盖', () => {
  const index = require('../data/topics/topic-index.json');
  const { summarize } = require('../question-difficulty.js');
  const { distribution } = require('../report-ee.js');
  const { combinedKyushu } = require('../report-core.js');
  const kyushu = require('../report-kyushu.js');
  const raw = require('../data/difficulty/ratings.json').papers;
  const ratings = {};
  for (const [id, paper] of Object.entries(raw)) if (id.startsWith('kyushu-')) ratings[id] = summarize(paper);
  const run = (period, choice) => analyze(index, ratings, {}, 'kyushu', combinedKyushu, 0, choice, period, kyushu.directions);
  const all = run();
  assert.equal(all.years.length, 28);
  assert.equal(all.total.rated, 773);
  assert.equal(all.tagged, 773);
  assert.equal(all.pairs.length, 23);
  assert.deepEqual(new Set(all.total.rows.map(r => r.q)), new Set(kyushu.directions.keys()));
  assert.deepEqual(kyushu.periods.map(p => run(p).total.rows.length), [46, 34, 301, 28, 33, 331]);
  const parts = distribution(all.total.rows, ratings);
  assert.equal(parts.total, 2358);
  assert.equal(parts.hard.length, 371);
  for (const year of all.years) {
    const routes = raw[year.rows[0].p].routes.map(route => year.year < 2008 ? route.slice(2).join('-') : route.slice(1).join(''));
    assert.deepEqual(all.pairs.filter(p => p.years.includes(year.year)).map(p => p.id).sort(), routes.sort());
  }
  for (const period of [undefined, ...kyushu.periods]) {
    const scope = run(period);
    for (const option of [undefined, ...scope.tracks, ...scope.pairs]) {
      const data = run(period, option?.id);
      const groups = kyushu.groups(data, ratings);
      const rows = groups.flatMap(g => g.rows);
      assert.equal(rows.length, data.total.rows.length);
      assert.equal(new Set(rows.map(r => r.q)).size, rows.length);
      assert.ok(groups.every(g => g.name && g.note && g.rows.every(r => r.examSubject === g.subject)));
      if (option?.years) {
        assert.deepEqual(data.years.map(y => y.year), option.years);
        assert.deepEqual(new Set(rows.map(r => r.examSubject)), new Set(option.subjects));
      }
    }
  }
  assert.equal(run(kyushu.periods[2], 'ab').choice, undefined);
  assert.equal(run(kyushu.periods[0], 'af').choice, undefined);
  for (const pair of kyushu.bridges) for (const key of pair.slice(0, 2)) assert.ok(kyushu.directions.has('kyushu-isee-ee-' + key));
});
