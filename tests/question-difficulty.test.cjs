const assert = require('node:assert/strict');
const { test } = require('node:test');
const difficulty = require('../question-difficulty.js');
const topic = require('../topics-core.js');
const index = require('../data/topics/topic-index.json');
const paper = require('../assets/question-bank/science-tokyo-ee-2023/paper.json');
const ratings = require('../data/difficulty/ratings.json').papers;
const catalog = require('../past-papers-data.js').papers;

for (const [year, counts, expected] of [
  [1990, [3, 5, 5], null],
  [1993, [3, 4, 4, 5, 3], '4.5/10'],
  [1994, [5, 3, 4], null],
  [1995, [6, 5, 1], null],
  [1996, [5, 4, 4, 7], '4.1/10'],
  [1997, [10, 4, 5, 6], '4.4/10'],
  [1998, [4, 7, 4], '4.6/10'],
  [1999, [6, 6], null],
  [2000, [8, 8], null],
  [2001, [10, 9, 13, 10, 10, 12, 10], '4.5/10'],
  [2002, [6, 13, 12, 13, 13, 16, 11], '4.3/10'],
  [2003, [11, 5, 3, 4, 7, 5, 4, 4, 7, 4, 7, 12, 2, 7], '4/10'],
  [2004, [6, 4, 1, 3, 3, 4, 9, 11, 5, 5, 4, 7, 6, 10, 14, 8, 9], '4.1/10'],
  [2005, [6, 8, 6, 4, 5], '4.1/10'],
  [2006, [3, 3, 4, 6, 8, 6], '4/10'],
  [2007, [2, 5, 7, 5, 6], '4.5/10'],
  [2008, [2, 3, 4, 5, 7, 9], '4/10'],
  [2009, [8, 6, 8, 9], '4.4/10'],
  [2010, [2, 3, 6, 6, 5, 3, 6], '4.5/10'],
  [2011, [7, 7, 8, 9], '4.3/10'],
  [2012, [4, 3, 3, 4, 7, 2, 5, 5, 5], '4.5/10'],
  [2013, [3, 3, 2, 2, 3, 3, 4, 4, 7, 8], '4.7/10'],
  [2014, [4, 2, 3, 4, 5, 4, 3, 4, 5], '4.7/10'],
  [2015, [4, 4, 3, 4, 5, 5, 5, 6, 5], '4.3/10'],
  [2016, [4, 3, 5, 6, 6, 3, 4, 4, 6, 6], '4.5/10'],
  [2017, [5, 4, 6, 6, 6, 15, 7, 5, 13, 6], '3.9/10'],
  [2018, [2, 4, 5, 6, 8, 8, 7, 7, 9, 7], '4.4/10'],
  [2019, [10, 7, 5, 11, 7, 7, 14, 6], '3.9/10'],
  [2021, [5, 4, 6, 8, 9, 8, 9, 8], '4.5/10'],
  [2022, [8, 5, 5, 12, 6, 7, 6, 6], '4/10'],
  [2023, [4, 5, 12, 7, 6, 6, 6, 11], '4.4/10'],
  [2024, [5, 8, 9, 10, 6, 6, 14, 7], '4.1/10'],
  [2025, [5, 7, 9, 8, 10, 7, 7, 5], '4.3/10'],
]) {
  test(`ratings for ${year} cover the original paper and respect legal routes and printed marks`, () => {
    const id = `science-tokyo-ee-${year}`;
    const raw = ratings[id];
    const papers = (raw.paperIds || [id]).map(paperId => require(`../assets/question-bank/${paperId}/paper.json`));
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), papers.flatMap(source => source.questions.map(question => question.id)));
    const sections = Object.values(raw.questions).flatMap(question => question.sections || [question]);
    assert.deepEqual(sections.map(section => section.parts.length), counts);
    for (const question of sections) {
      const labels = new Set();
      for (const [label, score, reason] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
      }
    }
    const [math, electromagnetism, circuit, quantum] = rating.subjects.map(subject => subject.score);
    if (year <= 2018) assert.ok(sections.every(question => !Object.hasOwn(question, 'points')));
    if (year <= 2015) {
      const entry = catalog.find(item => item.id === id);
      const partial = year < 2001;
      assert.equal(entry.completeness, partial ? 'partial' : 'complete');
      assert.equal(Boolean(raw.partial), partial);
      assert.deepEqual(new Set(papers.map(paper => paper.source.pdf)), new Set(entry.files.filter(file => file.kind === 'question').map(file => file.url)));
      if (year < 1998) {
        assert.equal(raw.session, '上午卷');
        assert.equal(raw.minutes, 90);
        assert.deepEqual(raw.sessionMinutes, [90]);
        assert.ok(raw.subjects.every(subject => subject.required === false));
        const expectedRoutes = expected === null ? [] : [
          ['circuit', 'em'], ['circuit', 'math-a'], ['circuit', 'math-b'],
          ['em', 'math-a'], ['em', 'math-b'],
        ];
        if (year === 1993) {
          expectedRoutes.push(...['math-a', 'math-b', 'circuit', 'em'].map(subject => [subject, 'info']));
        }
        const normalize = routes => routes.map(ids => [...ids].sort().join('+')).sort();
        assert.deepEqual(normalize(raw.routes), normalize(expectedRoutes));
        const scores = Object.fromEntries(rating.subjects.map(subject => [subject.id, subject.score]));
        assert.deepEqual(rating.routes.map(route => route.score), raw.routes.map(([first, second]) =>
          (scores[first] + scores[second]) / 2
        ));
      } else if (year === 1998) {
        assert.equal(raw.minutes, 90);
        assert.deepEqual(raw.sessionMinutes, [90]);
        assert.equal(raw.session, '上午卷');
        assert.deepEqual(raw.routes, [['math', 'circuit'], ['math', 'em'], ['circuit', 'em']]);
        assert.ok(raw.subjects.every(subject => subject.required === false));
        const scores = Object.fromEntries(rating.subjects.map(subject => [subject.id, subject.score]));
        assert.deepEqual(rating.routes.map(route => route.score), raw.routes.map(([first, second]) =>
          (scores[first] + scores[second]) / 2
        ));
      } else if (partial) {
        assert.deepEqual(raw.routes, []);
        assert.equal(raw.minutes, undefined);
        assert.equal(raw.sessionMinutes, undefined);
        assert.ok(raw.subjects.every(subject => subject.required === undefined));
        assert.ok(rating.subjects.every(subject => Number.isFinite(subject.score)));
      } else if (year <= 2004) {
        const morning = [['math', 'circuit'], ['math', 'em'], ['circuit', 'em']];
        const afternoon = ['power', 'comm', 'materials', 'devices'];
        assert.deepEqual(raw.sessionMinutes, [90, 90]);
        assert.equal(raw.minutes, 180);
        assert.deepEqual(raw.routes, morning.flatMap(pair => afternoon.map(subject => [...pair, subject])));
        assert.ok(raw.subjects.every(subject => !subject.required));
        assert.equal(raw.selection, '上午基础领域三选二，下午专业领域四选一。');
        const scores = Object.fromEntries(rating.subjects.map(subject => [subject.id, subject.score]));
        assert.deepEqual(rating.routes.map(route => route.score), raw.routes.map(route =>
          route.reduce((sum, subject) => sum + scores[subject], 0) / 3
        ));
        assert.equal(rating.score, rating.routes.reduce((sum, route) => sum + route.score, 0) / 12);
      } else {
        const required = year <= 2011 ? ['circuit', 'em'] : ['math', 'circuit', 'em'];
        assert.deepEqual(raw.sessionMinutes, required.map(() => 90));
        assert.equal(raw.minutes, 90 * required.length);
        assert.deepEqual(raw.routes, [required]);
        assert.ok(raw.subjects.every(subject => subject.required));
        assert.equal(rating.routes[0].score, rating.subjects.reduce((sum, subject) => sum + subject.score, 0) / required.length);
      }
    } else if (year <= 2018) {
      assert.deepEqual(raw.sessionMinutes, [90, 90, 60]);
      assert.equal(raw.minutes, 240);
      assert.equal(rating.routes[0].score, (math + electromagnetism + circuit) / 3);
      assert.equal(rating.routes[1].score, (math + electromagnetism + quantum) / 3);
    } else {
      assert.equal(raw.minutes, 160);
      assert.deepEqual(rating.subjects.map(subject => subject.points), [300, 300, 200, 200]);
      assert.equal(rating.routes[0].score, (math * 300 + electromagnetism * 300 + circuit * 200) / 800);
      assert.equal(rating.routes[1].score, (math * 300 + electromagnetism * 300 + quantum * 200) / 800);
    }
    if (expected === null) assert.ok(!Number.isFinite(rating.score));
    else assert.equal(difficulty.format(rating.score), expected);
  });
}

for (const [year, counts, expected] of [
  [2014, [4, 5, 3, 4, 6, 6, 2, 2, 1, 4], '3.9/10'],
  [2015, [8, 1, 3, 1, 2, 2, 6, 2, 2, 3, 5], '4.1/10'],
  [2016, [7, 1, 3, 1, 2, 5, 3, 8, 4, 6, 5, 5], '3.9/10'],
  [2017, [5, 4, 1, 3, 4, 2, 5, 5, 6, 2, 2, 2, 4], '4/10'],
  [2018, [7, 4, 4, 7, 6, 4, 2, 1, 5], '4/10'],
  [2019, [3, 5, 2, 5, 3, 1, 4, 7, 5, 6], '4/10'],
  [2021, [3, 5, 4, 3, 2, 2, 4, 3, 7, 6], '4/10'],
  [2022, [6, 4, 5, 1, 1, 4, 5, 6, 5], '4.1/10'],
  [2023, [4, 3, 2, 3, 4, 4, 3, 4, 5, 5], '4.3/10'],
  [2024, [7, 2, 5, 5, 2, 2, 4, 4, 6, 6], '4.1/10'],
  [2025, [5, 1, 4, 4, 4, 3, 3, 4, 4, 7, 6], '4.2/10'],
]) {
  test(`Waseda EPS ${year} rates every question and reports the scope of its overall score`, () => {
    const id = `waseda-eps-${year}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), counts);
    for (const question of Object.values(raw.questions)) {
      assert.equal(question.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.equal(raw.minutes, undefined);
    const allSubjects = ['physics', 'em', 'circuit'];
    const combinations = [['physics', 'em'], ['physics', 'circuit'], ['em', 'circuit']];
    assert.deepEqual(raw.routes, year <= 2017 ? combinations : [allSubjects]);
    assert.ok(raw.subjects.every(subject => subject.required === (year <= 2019 ? year >= 2018 : undefined)));
    assert.equal(raw.session, year >= 2021 ? '三科综合' : undefined);
    if (year >= 2021) assert.match(raw.selection, /按所附三科全部作答估算/);
    assert.equal(difficulty.format(rating.score), expected);
  });
}

for (const [exam, counts] of [
  ['1999-general', [2, 4, 1, 3]],
  ['2000-general', [4, 2, 2, 4, 1, 1, 2, 1, 1]],
  ['2001-general', [1, 1, 3, 3, 2, 1, 3, 1, 2, 1, 1]],
  ['2002-general', [10, 7, 2, 2, 1, 1, 3, 1, 1]],
  ['2004-general', [4, 8, 1, 1, 1, 4, 2, 3]],
  ['2005-general', [7, 5, 3, 3, 2, 1]],
  ['2007-general', [5, 7, 2, 3, 1, 4, 3, 3]],
  ['2008-general', [2, 3, 3, 3, 3, 3, 3, 10]],
  ['2009-general', [2, 2, 4, 3, 4, 4, 3, 10]],
  ['2010-general', [2, 3, 2, 3, 3, 3, 1, 3, 10]],
  ['2011-general', [2, 2, 1, 3, 3, 4, 1, 2]],
  ['2012-general', [2, 3, 3, 4, 3, 4, 1, 2]],
  ['2013-general', [2, 3, 4, 3, 6, 4, 2]],
  ['2014-general', [3, 2, 2, 3, 3, 3, 3, 2]],
  ['2015-general', [2, 2, 3, 3, 3, 5, 5, 2]],
  ['2016-general', [5, 4, 4, 3, 4, 2, 2, 4]],
  ['2021-general', [3, 2, 2, 3, 2, 3, 3, 3, 5, 3, 1]],
  ['2023-general', [1, 1, 3, 5, 3, 3, 5, 3, 3, 5, 1]],
  ['2024-general', [2, 2, 5, 3, 3, 3, 9, 3, 3, 4, 3]],
  ['2024-intl', [2, 2, 3, 2, 3, 3, 4, 5, 2, 1]],
  ['2025-general', [3, 2, 4, 4, 3, 3, 2, 2, 1, 1]],
  ['2025-intl', [3, 2, 3, 4, 4, 2, 3, 2, 3]],
]) {
  test(`TUS electrical ${exam} rates the collected subject papers`, () => {
    const id = `tus-electrical-${exam}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), counts);
    const subjectIds = { denshi: 'electronics', kairo: 'circuit', denjiki: 'em', english: 'english', tsushin: 'communications' };
    for (const question of source.questions) {
      const scored = raw.questions[question.id];
      assert.equal(scored.subject, subjectIds[question.sourceFileId.split('-').at(-1)]);
      assert.equal(scored.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of scored.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.ok(raw.subjects.every(subject => subject.required === undefined));
    assert.ok(rating.subjects.every(subject => Number.isFinite(subject.score)));
    const ids = source.source.files.map(file => subjectIds[file.id.split('-').at(-1)]);
    assert.deepEqual(raw.subjects.map(subject => subject.id), ids);
    if (source.source.year === 2008) {
      assert.deepEqual(raw.sessionMinutes, [60, 60, 60, 60]);
      assert.equal(raw.minutes, 240);
    }
    if (source.source.year >= 2016) assert.match(raw.selection, /各限时 60 分钟/);
    const partial = ['1999-general', '2001-general', '2002-general', '2004-general', '2007-general'].includes(exam);
    assert.equal(Boolean(raw.partial), partial);
    if (partial) {
      assert.deepEqual(raw.routes, []);
      assert.ok(!Number.isFinite(rating.score));
    } else {
      const scope = ids.length === 4 ? '四科' : '三科';
      assert.equal(raw.session, scope + '综合');
      assert.ok(raw.selection.includes('按所附' + scope + '全部作答估算'));
      assert.deepEqual(raw.routes, [ids]);
      assert.equal(rating.score, rating.subjects.reduce((sum, subject) => sum + subject.score, 0) / ids.length);
    }
  });
}

for (const [year, counts] of [
  [2012, [6, 7, 6, 6, 5, 6, 7, 8, 9, 4]],
  [2013, [7, 5, 6, 9, 6, 6, 7, 6, 4, 5]],
  [2014, [6, 6, 5, 5, 6, 5, 9, 7, 4, 7]],
  [2015, [5, 7, 6, 5, 5, 7, 11, 11, 4, 5]],
  [2016, [7, 6, 7, 6, 11, 7, 9, 7, 7, 6]],
  [2017, [6, 7, 7, 11, 5, 7, 6, 8, 6, 5]],
  [2018, [7, 6, 7, 5, 7, 9, 6, 7, 5, 6]],
  [2019, [7, 10, 7, 6, 12, 9, 8, 12, 8, 4]],
  [2021, [10, 11, 9, 10, 12, 12]],
  [2022, [10, 12, 11, 13, 13, 10]],
  [2023, [12, 10, 11, 10, 10, 14]],
  [2024, [12, 13, 10, 12, 15, 10]],
  [2025, [13, 13, 9, 13, 15, 10]],
]) {
  test(`University of Tokyo electrical ${year} rates every original question and identifies the overall estimate`, () => {
    const id = `utokyo-ee-${year}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(raw.questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), counts);
    const communications = {2012: 'network', 2013: 'network', 2014: 'cryptography', 2015: 'network', 2016: 'network'};
    const subjects = year < 2020
      ? ['em', 'circuit', 'info', 'algorithm', 'digital', communications[year] ?? 'signal',
        'solid', 'device', year === 2019 ? 'machines' : 'control', 'power']
      : ['em', 'circuit', 'info1', 'info2', 'solid', 'control'];
    assert.deepEqual(raw.subjects.map(subject => subject.id), subjects);
    assert.deepEqual(Object.values(raw.questions).map(question => question.subject), subjects);
    assert.deepEqual(raw.routes, [subjects]);
    assert.ok(raw.subjects.every(subject => subject.required === undefined));
    assert.equal(raw.minutes, undefined);
    assert.equal(raw.session, '专业科目综合');
    assert.match(raw.selection, year < 2020 ? /按十道大题等权估算/ : /按六道大题等权估算/);
    for (const question of Object.values(raw.questions)) {
      assert.equal(question.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.equal(rating.score, rating.subjects.reduce((sum, subject) => sum + subject.score, 0) / subjects.length);
  });
}

test('University of Tokyo electrical ratings cover all indexed question sets', () => {
  const index = require('../question-bank-index.json');
  const entries = index.papers.filter(entry => entry.id.startsWith('utokyo-ee-'));
  assert.equal(entries.length, 18);
  for (const { id } of entries) {
    const source = require(`../assets/question-bank/${id}/paper.json`);
    assert.deepEqual(Object.keys(ratings[id].questions), source.questions.map(question => question.id), id);
  }
});

for (const [year, energyRequired, energyOptional, energyRoutes] of [
  [2005, 0, 4, 5], [2006, 0, 4, 5], [2007, 1, 2, 10],
  [2008, 0, 3, 10], [2009, 1, 2, 6], [2010, 1, 2, 6],
]) {
  test(`Osaka legacy electrical ${year} follows each booklet and estimates four subject combinations`, () => {
    const id = `osaka-ee-${year}`;
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    const foundation = ['math', 'denjiki', 'kairo'];
    const specialist = ['denjien', 'seigyo', 'joho', 'ryoushi'];
    const subjects = [...foundation, ...specialist];
    assert.deepEqual(raw.paperIds, subjects.map(subject => `${id}-${subject}`));
    assert.deepEqual(raw.routes, specialist.map(subject => [...foundation, subject]));
    assert.equal(raw.equalSubjectWeights, true);
    assert.match(raw.selection, /跨科报考规则和年度权重资料不全.*每个组合四科等权/);
    const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
    const rules = {
      denjien: [energyRequired, energyOptional, energyRoutes],
      seigyo: [2, 2, 10],
      joho: [3, 2, 6],
    };
    const averaged = new Map();
    const questionIds = [];
    for (const [index, subject] of subjects.entries()) {
      const source = require(`../assets/question-bank/${id}-${subject}/paper.json`);
      const ids = source.questions.map(question => question.id);
      questionIds.push(...ids);
      const stored = ids.map(key => raw.questions[key]);
      if (foundation.includes(subject)) {
        assert.equal(rating.subjects[index].minutes, 120);
        assert.ok(stored.every(question => question.points === 100 / ids.length), `${id}-${subject}`);
      }
      const scores = stored.map((question, position) => {
        assert.equal(question.subject, subject);
        const { parts, chooseOne } = question;
        assert.ok(parts.length);
        assert.equal(new Set(parts.map(([label]) => label)).size, parts.length);
        assert.ok(parts.every(([label, score, reason]) => label && score >= 1 && score <= 10 && Number.isInteger(score * 2) && reason.trim()));
        const alternatives = parts.filter(([label]) => chooseOne?.includes(label));
        const items = parts.filter(([label]) => !chooseOne?.includes(label));
        if (chooseOne) {
          assert.equal(alternatives.length, chooseOne.length);
          items.push(['选答', mean(alternatives.map(part => part[1]))]);
        }
        const hasMarks = items.every(part => part[3] > 0);
        const points = items.reduce((sum, part) => sum + (hasMarks ? part[3] : 1), 0);
        const expected = items.reduce((sum, part) => sum + part[1] * (hasMarks ? part[3] : 1), 0) / points;
        assert.ok(Math.abs(rating.questions[ids[position]].score - expected) < 1e-12, ids[position]);
        return expected;
      });
      const usePoints = stored.every(question => question.points > 0);
      const weight = position => usePoints ? stored[position].points : 1;
      const routeScore = route => route.reduce((sum, position) => sum + weight(position) * scores[position], 0) /
        route.reduce((sum, position) => sum + weight(position), 0);
      const positions = ids.map((_, position) => position);
      let expected = routeScore(positions);
      if (rules[subject]) {
        const [requiredCount, optionalCount, routeCount] = rules[subject];
        const valid = Array.from({ length: 2 ** ids.length }, (_, mask) => positions.filter(position => mask & (1 << position)))
          .filter(route => route.length === requiredCount + optionalCount && positions.slice(0, requiredCount).every(position => route.includes(position)));
        assert.equal(valid.length, routeCount);
        expected = mean(valid.map(routeScore));
      }
      assert.equal(rating.subjects[index].id, subject);
      assert.ok(Math.abs(rating.subjects[index].score - expected) < 1e-12, subject);
      averaged.set(subject, expected);
    }
    assert.deepEqual(Object.keys(raw.questions), questionIds);
    for (const number of [5, 6, 7]) {
      assert.deepEqual(raw.questions[`${id}-joho-q${number}`].parts, raw.questions[`${id}-seigyo-q${number}`].parts);
    }
    assert.ok(Math.abs(rating.score - mean(raw.routes.map(route => mean(route.map(subject => averaged.get(subject)))))) < 1e-12);
  });
}

for (const [year, fieldSizes, specialistRouteCount, expected] of [
  [2011, [2, 1, 1, 1, 1], 16, '4.1/10'],
  [2012, [2, 1, 1, 1, 1], 16, '3.7/10'],
  [2013, [2, 1, 1, 1, 1], 16, '3.9/10'],
  [2014, [2, 1, 1, 1, 1], 16, '4/10'],
  [2015, [2, 1, 1, 1, 1], 16, '3.8/10'],
  [2016, [1, 1, 2, 4, 1], 80, '3.5/10'],
  [2017, [1, 1, 2, 4, 1], 80, '3.7/10'],
  [2018, [1, 1, 2, 4, 1], 80, '3.5/10'],
  [2019, [1, 1, 2, 4, 1], 80, '3.6/10'],
  [2020, [1, 1, 2, 4, 1], 80, '3.7/10'],
  [2021, [1, 1, 4, 1], 31, '3.7/10'],
  [2022, [1, 1, 3, 1], 19, '3.8/10'],
  [2023, [1, 1, 3, 1], 19, '4.1/10'],
  [2024, [1, 1, 3, 1], 19, '3.9/10'],
  [2025, [1, 1, 3, 1], 19, '4/10'],
  [2026, null, null, '3.7/10'],
]) {
  test(`Osaka electrical ${year} covers the indexed questions and averages the legal answer combinations`, () => {
    const id = `osaka-ee-${year}`;
    const sources = year === 2026 ? [`${id}-electrical`] : [`${id}-kiso`, `${id}-electrical`];
    const raw = ratings[year === 2026 ? sources[0] : id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, sources);
    const sourceQuestions = sources.map(source => require(`../assets/question-bank/${source}/paper.json`).questions);
    assert.deepEqual(Object.keys(raw.questions), sourceQuestions.flat().map(question => question.id));
    for (const question of Object.values(raw.questions)) {
      assert.equal(question.points, undefined);
      assert.ok(question.parts.length);
      assert.equal(new Set(question.parts.map(([label]) => label)).size, question.parts.length);
      assert.ok(question.parts.every(([label, score, reason, points]) => label && score >= 1 && score <= 10 &&
        Number.isInteger(score * 2) && reason.trim() && points === undefined));
    }
    const mean = items => items.reduce((sum, item) => sum + item, 0) / items.length;
    const routeScores = (items, accepts) => Array.from({ length: 2 ** items.length }, (_, mask) =>
      items.filter((_, index) => (mask & (1 << index)) !== 0)
    ).filter(accepts).map(route => mean(route.map(question => rating.questions[question.id].score)));
    if (year === 2026) {
      const [items] = sourceQuestions;
      assert.equal(raw.minutes, 180);
      assert.deepEqual(raw.subjects.map(subject => [subject.id, subject.required]), [['math', true], ['em', false], ['circuit', false]]);
      assert.match(raw.selection, /数学三题必答.*四选二/);
      const scores = routeScores(items, route => route.length === 5 && items.slice(0, 3).every(question => route.includes(question)));
      assert.equal(scores.length, 6);
      assert.ok(Math.abs(rating.score - mean(scores)) < 1e-12);
    } else {
      const [basics, specialist] = sourceQuestions;
      assert.deepEqual(raw.sessionMinutes, [180, 120]);
      assert.deepEqual(raw.routes, [['kiso', 'electrical']]);
      assert.match(raw.selection, /数学五选三.*四选二/);
      assert.match(raw.selection, year <= 2015 ? /六选三，至少包含一道控制工学题/ : /至少跨两个领域/);
      const basicsScores = routeScores(basics, route => route.length === 5 && route.filter(question => basics.indexOf(question) < 5).length === 3);
      const fields = fieldSizes.flatMap((size, field) => Array(size).fill(field));
      const specializedScores = routeScores(specialist, route => {
        const chosenFields = new Set(route.map(question => fields[specialist.indexOf(question)]));
        return route.length === 3 && (year <= 2015 ? chosenFields.has(0) : chosenFields.size >= 2);
      });
      assert.equal(basicsScores.length, 60);
      assert.equal(specializedScores.length, specialistRouteCount);
      const means = [mean(basicsScores), mean(specializedScores)];
      rating.subjects.forEach((subject, index) => assert.ok(Math.abs(subject.score - means[index]) < 1e-12));
      assert.ok(Math.abs(rating.score - mean(means)) < 1e-12);
    }
    assert.equal(difficulty.format(rating.score), expected);
  });
}

for (const [year, sources, counts, expected, selection, combined] of [
  [2007, [['math', 'math', 120, '3.5/10'], ['phys', 'physics', 180, '4.3/10']],
    [3, 4, 5, 5, 5, 5, 3, 8, 6, 7, 4, 6], '3.9/10', /数学四选二，物理八选四/, '数学 + 物理'],
  [2008, [['phys-info', 'physics-info', 180, '4.2/10'], ['math', 'math', 120, '3.6/10']],
    [6, 5, 6, 5, 3, 6, 5, 5, 4, 5, 5, 4, 4, 5, 5, 6, 9], '3.9/10', /物理・信息十二选四，数学五选二/, '物理・信息 + 数学'],
]) {
  test(`University of Tokyo electrical ${year} covers both sessions and labels the equal-subject estimate`, () => {
    const id = `utokyo-ee-${year}`;
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id]);
    assert.deepEqual(raw.sessionMinutes, sources.map(source => source[2]));
    assert.match(raw.selection, selection);
    assert.match(raw.selection, /合法选答组合的等权平均.*两科等权估算/);
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), counts);
    for (const [suffix, subject, , score] of sources) {
      const paper = require(`../assets/question-bank/${id}-${suffix}/paper.json`);
      assert.deepEqual(paper.questions.map(question => question.id), Object.keys(raw.questions).filter(key => raw.questions[key].subject === subject));
      const section = rating.subjects.find(item => item.id === subject);
      assert.equal(section.required, undefined);
      assert.equal(difficulty.format(section.score), score);
    }
    assert.deepEqual(rating.routes, [{ label: combined, score: (rating.subjects[0].score + rating.subjects[1].score) / 2 }]);
    assert.equal(difficulty.format(rating.score), expected);
  });
}

test('University of Tokyo electrical 2011 publishes a math score with the printed choices and no annual score', () => {
  const raw = ratings['utokyo-ee-2011-math'];
  const rating = difficulty.summarize(raw);
  assert.equal(raw.partial, true);
  assert.equal(raw.session, '数学');
  assert.equal(raw.minutes, 150);
  assert.match(raw.selection, /六选三.*年度整卷难度暂缺/);
  assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), [5, 5, 3, 4, 4, 6]);
  assert.deepEqual(raw.routes, []);
  assert.ok(!Number.isFinite(rating.score));
  assert.equal(difficulty.format(rating.subjects[0].score), '4.8/10');
});

test('1997 and 1998 TUS electronic circuit fragments disclose rating coverage', () => {
  for (const [year, count] of [[1997, 5], [1998, 7]]) {
    const id = `tus-electrical-${year}-general`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    assert.deepEqual([...Object.keys(raw.questions), ...Object.keys(raw.unratedQuestions || {})],
      source.questions.map(question => question.id));
    assert.ok(raw.partial);
    assert.deepEqual(raw.routes, []);
    assert.equal(Object.values(raw.questions)[0].parts.length, count);
    assert.ok(!Number.isFinite(difficulty.summarize(raw).score));
  }
  const blocked = ratings['tus-electrical-1997-general'].unratedQuestions;
  assert.match(blocked['tus-electrical-1997-general-denshi-logic-fragment'], /卡诺图表体缺损/);
});

test('TUS electrical and electronic information 2025 keeps general and international scores separate', () => {
  const general = ratings['tus-ee-2025-general'];
  const intl = ratings['tus-ee-2025-intl'];
  const expectedSources = general.paperIds.map(id => require(`../assets/question-bank/${id}/paper.json`));
  assert.deepEqual(Object.keys(general.questions), expectedSources.flatMap(paper => paper.questions.map(question => question.id)));
  assert.deepEqual(Object.values(general.questions).map(question => question.parts.length), [3, 4, 3, 4, 2, 3, 4, 9, 5, 6, 5, 2, 3, 4]);
  assert.match(general.selection, /各限时 70 分钟.*四选三/);
  assert.deepEqual(general.routes, [['math', 'em', 'circuit', 'electronics']]);
  const rating = difficulty.summarize(general);
  const math = Object.values(rating.questions).filter(question => question.subject === 'math');
  const combinations = math.map((_, omitted) => math.filter((_, i) => i !== omitted).reduce((sum, question) => sum + question.score, 0) / 3);
  assert.ok(Math.abs(rating.subjects[0].score - combinations.reduce((sum, score) => sum + score, 0) / 4) < 1e-12);
  assert.equal(difficulty.format(rating.score), '4.1/10');
  assert.equal(intl.minutes, 60);
  assert.deepEqual(Object.keys(intl.questions), ['tus-ee-2025-intl-q1']);
  assert.equal(intl.questions['tus-ee-2025-intl-q1'].parts.length, 12);
  assert.equal(difficulty.format(difficulty.summarize(intl).score), '3.5/10');
});

test('2007 electromagnetism scores one of the three examples alongside the shared prompt', () => {
  const raw = structuredClone(ratings['tus-electrical-2007-general']);
  const id = 'tus-electrical-2007-general-denjiki-q2';
  const question = raw.questions[id];
  assert.deepEqual(question.chooseOne, ['①（任选）', '②（任选）', '③（任选）']);
  assert.deepEqual(question.parts.slice(1).map(([label]) => label), question.chooseOne);
  question.parts[0][1] = 3;
  question.parts[1][1] = 5;
  question.parts[2][1] = 6;
  question.parts[3][1] = 7;
  assert.equal(difficulty.summarize(raw).questions[id].score, 4.5);
});

test('2010 continuation pages share a score and count only once toward the subject', () => {
  const { questions, subjects } = difficulty.summarize(ratings['science-tokyo-ee-2010']);
  const circuit = Object.values(questions).filter(question => question.subject === 'circuit');
  const em = Object.values(questions).filter(question => question.subject === 'em');
  assert.deepEqual(circuit.map(question => question.score), [23.5 / 5, 23.5 / 5, 42 / 12, 42 / 12]);
  assert.deepEqual(em.map(question => question.score), [42 / 8, 42 / 8, 27 / 6]);
  assert.equal(subjects[0].score, (23.5 / 5 + 42 / 12) / 2);
  assert.equal(subjects[1].score, (42 / 8 + 27 / 6) / 2);
});

test('2008 circuit scores follow the original questions across the practice entries', () => {
  const { questions, subjects } = difficulty.summarize(ratings['science-tokyo-ee-2008']);
  const [start, continuation, combined] = Object.values(questions).filter(question => question.subject === 'circuit');
  assert.equal(start.score, 4.7);
  assert.equal(continuation.score, start.score);
  assert.deepEqual(continuation.parts.map(part => part[0]), ['3', '4', '5']);
  assert.deepEqual(combined.sections.map(section => [section.originalQuestion, section.score]), [[2, 3.75], [3, 3.3]]);
  assert.equal(combined.score, (3.75 + 3.3) / 2);
  assert.equal(subjects[0].score, (4.7 + 3.75 + 3.3) / 3);
  assert.deepEqual(difficulty.questionLabels(combined), ['原卷第 2 大题难度 3.8/10', '原卷第 3 大题难度 3.3/10']);
});

test('Kyushu ratings preserve the early exam choices and printed points', () => {
  const routes = ['a', 'b', 'c'].flatMap(first => ['d', 'e', 'f'].map(second => ['math', first, second]));
  for (const [year, partCount, choices, weights] of [
    [2008, 115, { math: 4, f: 4 }, [25, 25, 20, 30]],
    [2009, 79, { math: 3, a: 2, f: 3 }, [25, 20, 25, 30]],
    [2010, 74, { math: 3, a: 3 }, [30, 20, 20, 30]]
  ]) {
    const id = `kyushu-isee-ee-${year}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const { questions, subjects, score } = difficulty.summarize(raw);
    assert.deepEqual(Object.keys(questions), source.questions.map(question => question.id));
    assert.equal(Object.values(questions).flatMap(question => question.parts).length, partCount);
    assert.deepEqual(Object.fromEntries(subjects.filter(subject => subject.questionSelection).map(subject =>
      [subject.id, subject.questionSelection.groupCounts.elective])), choices);
    const devices = Object.values(questions).filter(question => question.subject === 'e');
    assert.deepEqual(devices.map(question => question.points), weights);
    const weighted = devices.reduce((sum, question) => sum + question.score * question.points, 0) / 100;
    assert.equal(subjects.find(subject => subject.id === 'e').score, weighted);
    if (year === 2008) {
      assert.equal(raw.partial, true);
      assert.deepEqual(raw.routes, []);
      assert.equal(Number.isFinite(score), false);
      assert.equal(subjects.length, 9);
      const circuit = questions[id + '-a4'];
      assert.deepEqual(circuit.chooseOne, ['[4a]', '[4b]']);
      assert.equal(circuit.score, 5.5);
    } else {
      assert.deepEqual(raw.routes, routes);
      assert.equal(difficulty.format(score), year === 2009 ? '4.6/10' : '5.1/10');
    }
  }
  assert.ok(Object.values(ratings['kyushu-isee-ee-2009'].questions)
    .filter(question => question.subject === 'math').every(question => question.points === 100 / 3));
});

test('Kyushu ratings cover every question and follow the two exam structures', () => {
  const partCounts = [71, 93, 87, 81, 85, 81, 76, 70, 70, 81, 77, 57, 64, 55, 50, 51];
  const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
  for (const [index, partCount] of partCounts.entries()) {
    const year = 2011 + index;
    const id = `kyushu-isee-ee-${year}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const { questions, subjects, routes, score } = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id]);
    assert.deepEqual(Object.keys(questions), source.questions.map(question => question.id));
    assert.equal(Object.values(questions).flatMap(question => question.parts).length, partCount);
    const subjectScores = Object.fromEntries(subjects.map(subject => [subject.id, subject.score]));
    const [m1, m2, m3, m4] = Object.values(questions).filter(question => question.subject === 'math');
    if (year < 2022) {
      assert.deepEqual(raw.subjects[0].questionSelection.groupCounts, { elective: 3 });
      assert.deepEqual(raw.routes, ['a', 'b', 'c'].flatMap(first => ['d', 'e', 'f'].map(second => ['math', first, second])));
    } else {
      assert.deepEqual(raw.subjects[0].questionSelection.groupCounts, { required: 2, elective: 1 });
      assert.deepEqual(raw.routes, ['a', 'b', 'c', 'd', 'e'].flatMap((first, position, fields) =>
        fields.slice(position + 1).map(second => ['math', first, second])));
      closeTo(subjectScores.math, average([m1.score, m2.score, average([m3.score, m4.score])]));
    }
    assert.deepEqual(raw.subjects[1].questionSelection?.groupCounts, year <= 2023 ? { elective: 3 } : undefined);
    for (const [routeIndex, [math, first, second]] of raw.routes.entries()) {
      const specialty = average([subjectScores[first], subjectScores[second]]);
      const expected = year < 2022
        ? average([subjectScores[math], subjectScores[first], subjectScores[second]])
        : average([subjectScores[math], specialty]);
      closeTo(routes[routeIndex].score, expected);
    }
    closeTo(score, average(routes.map(route => route.score)));
  }
});

test('Tohoku ratings use the engineering paper choices for each exam month', () => {
  const papers = [['2023-08', 56], ['2024-02', 58], ['2024-08', 30], ['2025-03', 34], ['2025-08', 35], ['2026-03', 43]];
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
  for (const [date, partCount] of papers) {
    const id = `tohoku-ee-${date}`;
    const raw = ratings[id];
    const { score, questions, subjects, routes } = difficulty.summarize(raw);
    const split = date < '2024-08';
    const ids = split ? [id + '-kiso', id + '-senmon'] : [id];
    assert.deepEqual(raw.paperIds, ids);
    const sourceQuestions = ids.flatMap(paper => require(`../assets/question-bank/${paper}/paper.json`).questions);
    assert.deepEqual(Object.keys(questions), sourceQuestions.map(question => question.id));
    assert.equal(Object.values(questions).flatMap(question => question.parts).length, partCount);
    assert.ok(raw.session.includes(`${date.slice(0, 4)} 年 ${Number(date.slice(5))} 月`));
    if (split) {
      assert.equal(routes.length, 1);
      assert.match(raw.selection, /各六选二.*60 分钟/);
      for (const subject of subjects) {
        assert.deepEqual(subject.questionSelection.groupCounts, { elective: 2 });
        const items = Object.values(questions).filter(question => question.subject === subject.id);
        assert.equal(items.length, 6);
        const pairs = items.flatMap((first, index) => items.slice(index + 1).map(second => mean([first.score, second.score])));
        closeTo(subject.score, mean(pairs));
      }
      closeTo(score, mean(subjects.map(subject => subject.score)));
    } else {
      assert.equal(raw.minutes, 150);
      assert.deepEqual(raw.questionSelection.groupCounts, { elective: 3 });
      assert.deepEqual(subjects.map(subject => subject.label), sourceQuestions.map(question => question.title));
      const values = Object.values(questions).map(question => question.score);
      const triplets = values.flatMap((first, index) => values.slice(index + 1).flatMap((second, offset) =>
        values.slice(index + offset + 2).map(third => mean([first, second, third]))));
      assert.equal(triplets.length, 20);
      closeTo(score, mean(triplets));
    }
  }
});

test('Tohoku 2005–2008 covers establish six-choose-two and seven-choose-two for the two booklets', () => {
  const archives = [
    ['2005-02', 63], ['2005-08', 61], ['2006-02', 58], ['2006-08', 65],
    ['2007-02', 51], ['2007-08', 59], ['2008-02', 52], ['2008-08', 56],
  ];
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  for (const [date, partCount] of archives) {
    const id = `tohoku-ee-${date}`;
    const raw = ratings[id];
    const { questions, subjects, routes, score } = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id + '-kiso', id + '-senmon']);
    assert.deepEqual(raw.routes, [['kiso', 'senmon']]);
    assert.equal(routes.length, 1);
    assert.equal(Object.values(questions).flatMap(question => question.parts).length, partCount);
    assert.match(raw.selection, /六选二.*七选二/);
    if (date === '2005-02') {
      assert.match(raw.selection, /2 月 28 日.*3 月 1 日.*原卷未标明限时/);
    } else {
      assert.match(raw.selection, /两册各限时 120 分钟/);
    }
    const combinations = subjects.map((subject, index) => {
      const source = require(`../assets/question-bank/${raw.paperIds[index]}/paper.json`);
      const questionsForBooklet = Object.entries(questions).filter(([, question]) => question.subject === subject.id);
      assert.deepEqual(questionsForBooklet.map(([qid]) => qid), source.questions.map(question => question.id));
      assert.deepEqual(subject.questionSelection.groupCounts, { elective: 2 });
      const scores = questionsForBooklet.map(([, question]) => question.score);
      const pairs = scores.flatMap((first, offset) => scores.slice(offset + 1).map(second => mean([first, second])));
      assert.equal(pairs.length, index === 0 ? 15 : 21);
      assert.ok(Math.abs(subject.score - mean(pairs)) < 1e-12);
      return pairs;
    });
    const [basicPairs, specialtyPairs] = combinations;
    const examChoices = basicPairs.flatMap(basic => specialtyPairs.map(specialty => mean([basic, specialty])));
    assert.equal(examChoices.length, 315);
    assert.ok(Math.abs(score - mean(examChoices)) < 1e-12);
  }
});

test('Tohoku September 2003 and 2004 scans have no cover and leave the whole-exam score unset', () => {
  const archives = [
    ['2003-09', [6, 4, 3, 2, 6, 3, 3, 4, 5, 3, 2, 9, 2], ['4.6/10', '4.7/10']],
    ['2004-09', [6, 4, 4, 4, 7, 5, 6, 5, 6, 6, 2, 6, 4], ['4.3/10', '4.4/10']],
  ];
  for (const [date, partCounts, subjectScores] of archives) {
    const id = `tohoku-ee-${date}`;
    const paper = ratings[id];
    const rating = difficulty.summarize(paper);
    assert.equal(paper.partial, true);
    assert.match(paper.selection, new RegExp(`${date.slice(0, 4)} 年 9 月.*未见原卷封面.*整卷难度暂缺`));
    assert.deepEqual(paper.paperIds, [id + '-kiso', id + '-senmon']);
    assert.deepEqual(paper.routes, []);
    assert.equal(Number.isFinite(rating.score), false);
    assert.deepEqual(Object.values(rating.questions).map(question => question.parts.length), partCounts);
    for (const [subjectIndex, subject] of rating.subjects.entries()) {
      const source = require(`../assets/question-bank/${paper.paperIds[subjectIndex]}/paper.json`);
      const items = Object.entries(rating.questions).filter(([, question]) => question.subject === subject.id);
      assert.deepEqual(items.map(([qid]) => qid), source.questions.map(question => question.id));
      assert.equal(subject.score, items.reduce((total, [, question]) => total + question.score, 0) / items.length);
      assert.equal(difficulty.format(subject.score), subjectScores[subjectIndex]);
      assert.ok(items.every(([, question]) => question.points === undefined));
    }
  }
});

test('Tohoku archives without covers give two booklet ratings and leave the whole-exam score unset', () => {
  const archives = [
    ['2009-03', 55], ['2009-08', 57], ['2010-03', 58], ['2010-08', 65],
    ['2011-02', 57], ['2011-08', 67], ['2012-02', 62], ['2012-08', 58],
    ['2013-03', 58], ['2013-08', 65], ['2014-03', 59], ['2014-08', 63],
    ['2015-03', 56], ['2015-08', 58], ['2016-03', 64], ['2016-08', 66]
  ];
  for (const [date, partCount] of archives) {
    const id = `tohoku-ee-${date}`;
    const paper = ratings[id];
    const rating = difficulty.summarize(paper);
    assert.equal(paper.partial, true);
    assert.match(paper.selection, /未见原卷封面.*整卷难度暂缺/);
    assert.deepEqual(paper.paperIds, [id + '-kiso', id + '-senmon']);
    assert.deepEqual(paper.routes, []);
    assert.equal(Number.isFinite(rating.score), false);
    assert.equal(Object.values(rating.questions).flatMap(question => question.parts).length, partCount);
    for (const [subjectIndex, subject] of rating.subjects.entries()) {
      const source = require(`../assets/question-bank/${paper.paperIds[subjectIndex]}/paper.json`);
      const items = Object.entries(rating.questions).filter(([, question]) => question.subject === subject.id);
      assert.deepEqual(items.map(([id]) => id), source.questions.map(question => question.id));
      assert.equal(subject.score, items.reduce((total, [, question]) => total + question.score, 0) / items.length);
    }
  }
});

test('Kobe electrical 2025 and 2026 weight the two specialty tracks equally', () => {
  const physics = ['math', 'kairo', 'denjiki', 'ryoushi', 'device'];
  const info = ['ronri', 'joho', 'datakozo', 'data'];
  const infoRoutes = info.map((_, index) => ['math', 'kairo', ...info.filter((__, other) => other !== index)]);
  const expectedRoutes = [...Array.from({ length: 4 }, () => physics), ...infoRoutes];
  const weights = { math: 100, kairo: 60, denjiki: 60, ryoushi: 60, device: 60, ronri: 60, joho: 60, datakozo: 60, data: 60 };
  const years = [
    [2025, [3, 4, 2, 2, 6, 6, 8, 8, 6, 6, 3, 3, 4, 4, 3, 5, 5, 4, 4, 3, 3],
      ['4.8/10', '4.3/10', '3.7/10', '3.9/10', '4.3/10', '4.5/10', '2.8/10', '4/10', '4.3/10'], '4.2/10', 92],
    [2026, [3, 4, 3, 3, 9, 9, 30, 5, 8, 6, 8, 3, 3, 2, 15, 2, 4, 5, 3, 3],
      ['4.1/10', '3.3/10', '3.2/10', '4.2/10', '4.5/10', '4.8/10', '3.5/10', '4/10', '4.3/10'], '4/10', 128],
  ];
  for (const [year, partCounts, subjectScores, exam, partTotal] of years) {
    const id = `kobe-ee-${year}`;
    const raw = ratings[id];
    const rating = difficulty.summarize(raw);
    assert.equal(raw.partial, undefined);
    assert.equal(raw.unratedQuestions, undefined);
    assert.equal(raw.minutes, 270);
    assert.deepEqual(raw.sessionMinutes, [90, 60, 120]);
    assert.deepEqual(raw.subjectWeights, weights);
    assert.deepEqual(raw.routes, expectedRoutes);
    assert.match(raw.selection, /电子物理路线写入四次/);
    assert.match(raw.selection, /四门中选三门/);
    const sources = raw.paperIds.map(paperId => require(`../assets/question-bank/${paperId}/paper.json`));
    assert.deepEqual(Object.keys(raw.questions), sources.flatMap(source => source.questions.map(question => question.id)));
    assert.deepEqual(Object.values(raw.questions).map(question => question.parts.length), partCounts);
    assert.equal(Object.values(raw.questions).flatMap(question => question.parts).length, partTotal);
    const scores = {};
    for (const [subjectIndex, subject] of rating.subjects.entries()) {
      const items = Object.entries(rating.questions).filter(([, question]) => question.subject === subject.id);
      const source = require(`../assets/question-bank/${raw.paperIds[subjectIndex]}/paper.json`);
      assert.deepEqual(items.map(([questionId]) => questionId), source.questions.map(question => question.id));
      assert.equal(subject.score, items.reduce((total, [, question]) => total + question.score, 0) / items.length);
      assert.equal(difficulty.format(subject.score), subjectScores[subjectIndex]);
      scores[subject.id] = subject.score;
    }
    const track = ids => ids.reduce((total, subjectId) => total + scores[subjectId] * weights[subjectId], 0) / 340;
    const infoScore = infoRoutes.reduce((total, route) => total + track(route), 0) / infoRoutes.length;
    assert.ok(Math.abs(rating.score - (track(physics) + infoScore) / 2) < 1e-12);
    assert.equal(difficulty.format(rating.score), exam);
    for (const question of Object.values(raw.questions)) {
      assert.equal(question.points, undefined);
      for (const part of question.parts) {
        assert.equal(part.length, 3);
        assert.ok(part[1] >= 1 && part[1] <= 10 && Number.isInteger(part[1] * 2));
        assert.ok(part[1] < 8);
        assert.ok(part[2].trim());
      }
    }
  }
  assert.match(ratings['kobe-ee-2025'].questions['kobe-ee-2025-kairo-q2'] && ratings['kobe-ee-2025'].selection, /三道设问选两道/);
  assert.match(ratings['kobe-ee-2026'].selection, /電子情報（データサイエンス）/);
  assert.match(ratings['tus-electrical-1997-general'].unratedQuestions['tus-electrical-1997-general-denshi-logic-fragment'], /卡诺图/);
});

test('difficulty sorting shares the practice queue and places unrated questions last', () => {
  const data = { [paper.id]: difficulty.summarize(ratings[paper.id]) };
  const config = { topic: 'em', sort: 'difficulty-desc' };
  const all = topic.queue(index, config, data);
  const high = paper.id + '-em-2';
  const low = paper.id + '-em-1';
  assert.deepEqual(all.slice(0, 3).map(row => row.q), [high, paper.id + '-qm-2', low]);
  assert.equal(topic.neighbors(all, high).next.q, paper.id + '-qm-2');
  assert.equal(topic.list(index, config, {}, data)[0].q, high);
  assert.match(topic.practiceURL(all[0], config), /sort=difficulty-desc/);
  assert.equal(topic.queue(index, { ...config, sort: 'difficulty-asc' }, data)[0].q, low);
  assert.notEqual(all[3].p, paper.id);
});

test('Sophia information ratings cover seven questions and score all 21 five-question choices', () => {
  for (const [month, start, partCounts] of [
    ['february', 38, [5, 11, 2, 3, 4, 5, 4]],
    ['september', 43, [5, 6, 3, 4, 4, 5, 4]],
  ]) {
    const id = `sophia-scitec-2025-${month}-information`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const { questions, subjects, score } = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id]);
    assert.equal(raw.minutes, 150);
    assert.equal(source.commonParts[0].page, start);
    assert.deepEqual(source.questions.map(question => question.parts[0].page), [1, 2, 3, 4, 5, 6, 7].map(offset => start + offset));
    assert.deepEqual(Object.keys(questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(questions).map(question => question.parts.length), partCounts);
    assert.deepEqual(raw.questionSelection.groupCounts, { elective: 5 });
    const entries = Object.values(questions);
    assert.ok(entries.every(question => question.choiceGroup === 'elective'));
    assert.ok(subjects.every(subject => subject.required === false));
    const choices = entries.flatMap((_, first) => entries.slice(first + 1).map((_, offset) => {
      const second = first + offset + 1;
      return entries.filter((_, index) => index !== first && index !== second)
        .reduce((sum, question) => sum + question.score, 0) / 5;
    }));
    assert.equal(choices.length, 21);
    assert.ok(Math.abs(score - choices.reduce((sum, choice) => sum + choice, 0) / choices.length) < 1e-12);
  }
});

test('Sophia electrical booklets require every original question and keep intake months distinct', () => {
  const cases = [
    ['2016-september', '2015 年 9 月 16 日', [6, 6, 3, 6, 6, 3, 5]],
    ['2017-september', '2016 年 9 月 14 日', [7, 3, 3, 5, 5, 3, 3]],
    ['2018-september', '2017 年 9 月 13 日', [7, 6, 1, 2, 7, 3, 4]],
    ['2025-february', '2025 年 2 月 16 日', [4, 3, 2, 4, 3, 3]],
    ['2025-september', '2024 年 9 月 11 日', [8, 5, 3, 3, 3, 2]],
    ['2026-february', '2026 年 2 月 15 日', [7, 6, 3, 4, 4, 3]],
    ['2026-september', '2025 年 9 月 10 日', [9, 7, 2, 2, 3, 5]],
  ];
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12);
  for (const [session, heldOn, partCounts] of cases) {
    const id = `sophia-scitec-${session}-electrical`;
    const raw = ratings[id];
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const { questions, subjects, score } = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id]);
    assert.equal(raw.minutes, 150);
    assert.ok(raw.selection.includes(heldOn));
    assert.equal(raw.selection.includes('计算器'), session === '2016-september');
    const [year, season] = session.split('-');
    assert.equal(raw.session, `${year} 年度 ${season === 'february' ? 2 : 9} 月电气整卷`);
    assert.deepEqual(raw.questionSelection.groupCounts, { required: partCounts.length });
    assert.deepEqual(Object.keys(questions), source.questions.map(question => question.id));
    const entries = Object.values(questions);
    assert.deepEqual(entries.map(question => question.parts.length), partCounts);
    assert.ok(entries.every(question => question.choiceGroup === 'required' && question.points === undefined));
    for (const question of entries) {
      const labels = question.parts.map(([label, grade, reason, points]) => {
        assert.ok(label && reason.trim() && grade >= 1 && grade <= 10 && Number.isInteger(grade * 2));
        assert.equal(points, undefined);
        return label;
      });
      assert.ok(labels.length > 0);
      assert.equal(new Set(labels).size, labels.length);
    }
    assert.deepEqual(subjects.map(subject => subject.label), ['数学', '电磁学', '电子电路', '电路']);
    for (const subject of subjects) {
      assert.equal(subject.required, true);
      closeTo(subject.score, mean(entries.filter(question => question.subject === subject.id).map(question => question.score)));
    }
    closeTo(score, mean(entries.map(question => question.score)));
  }
});

test('Keio electrical ratings cover I1–I4 and average the legal essay pairs in 2021', () => {
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12);
  for (const [year, counts] of [
    [2021, [4, 5, 6, 3]], [2022, [4, 4, 5, 7]], [2023, [6, 5, 6, 10]], [2024, [6, 5, 6, 8]],
  ]) {
    const id = `keio-i-electrical-${year}`;
    const source = require(`../assets/question-bank/${id}/paper.json`);
    const raw = ratings[id];
    const { questions, subjects, score } = difficulty.summarize(raw);
    assert.deepEqual(raw.paperIds, [id]);
    assert.deepEqual(Object.keys(questions), source.questions.map(question => question.id));
    assert.deepEqual(Object.values(questions).map(question => question.parts.length), counts);
    assert.deepEqual(raw.routes, [subjects.map(subject => subject.id)]);
    assert.ok(subjects.every(subject => subject.required));
    for (const [index, question] of Object.values(questions).entries()) {
      assert.equal(question.subject, subjects[index].id);
      assert.equal(question.points, undefined);
      const grades = question.parts.map(([, grade, , points]) => {
        assert.ok(Number.isInteger(grade * 2));
        assert.equal(points, undefined);
        return grade;
      });
      if (year === 2021 && index === 3) {
        assert.equal(question.chooseParts, 2);
        assert.match(raw.selection, /小论文三选二/);
        const [first, second, third] = grades;
        closeTo(question.score, mean([mean([first, second]), mean([first, third]), mean([second, third])]));
      } else {
        assert.equal(question.chooseParts, undefined);
        closeTo(question.score, mean(grades));
      }
      closeTo(question.score, subjects[index].score);
    }
    closeTo(score, mean(subjects.map(subject => subject.score)));
  }
});

test('a choose-two question weights the parts inside each admissible pair', () => {
  const result = difficulty.summarize({
    subjects: [{ id: 'essay', label: '小论文' }],
    routes: [['essay']],
    questions: { essay: {
      subject: 'essay', chooseParts: 2,
      parts: [['(1)', 2, '第一题', 10], ['(2)', 4, '第二题', 20], ['(3)', 8, '第三题', 60]],
    } },
  });
  const pairAverage = (100 / 30 + 500 / 70 + 560 / 80) / 3;
  assert.ok(Math.abs(result.questions.essay.score - pairAverage) < 1e-12);
});

test('Kobe EE 2019–2021 ratings stay inside this batch and keep the 1997 fragment', () => {
  const years = {
    2021: ['bussei', 'denjiki', 'denryoku', 'it', 'kairo', 'math', 'ronri', 'ryoushi', 'seigyo'],
    2020: ['bussei', 'denjiki', 'denryoku', 'it', 'ronri', 'seigyo', 'math', 'kairo', 'ryoushi'],
    2019: ['denjiki', 'denryoku', 'it', 'kairo', 'ryoushi', 'seigyo', 'math', 'bussei', 'ronri'],
  };
  for (const [year, suffixes] of Object.entries(years)) {
    const id = `kobe-ee-${year}`;
    const raw = ratings[id];
    const paperIds = suffixes.map(suffix => `${id}-${suffix}`);
    assert.deepEqual(raw.paperIds, paperIds);
    const questionIds = paperIds.flatMap(paperId =>
      require(`../assets/question-bank/${paperId}/paper.json`).questions.map(question => question.id));
    const covered = [...Object.keys(raw.questions), ...Object.keys(raw.unratedQuestions || {})];
    assert.deepEqual(covered.slice().sort(), questionIds.slice().sort());
    for (const question of Object.values(raw.questions)) {
      const labels = new Set();
      for (const [label, score, reason] of question.parts) {
        assert.equal(labels.has(label), false);
        labels.add(label);
        assert.equal(score, Math.round(score * 2) / 2);
        assert.ok(score >= 1 && score <= 10);
        assert.ok(reason.trim());
        assert.ok(score < 8);
      }
    }
  }
  const year2021 = ratings['kobe-ee-2021'];
  assert.equal(year2021.partial, undefined);
  assert.equal(year2021.minutes, 300);
  assert.deepEqual(year2021.sessionMinutes, [90, 90, 120]);
  assert.equal(year2021.routes.length, 8);
  assert.match(year2021.unratedQuestions['kobe-ee-2021-denjiki-q2'], /两种读法改变可解内容/);
  assert.equal(year2021.questions['kobe-ee-2021-denjiki-q2'], undefined);
  const summarized = difficulty.summarize(year2021);
  assert.equal(difficulty.format(summarized.score), '4.2/10');
  assert.deepEqual(summarized.subjects.map(subject => [subject.id, difficulty.format(subject.score)]), [
    ['math', '4.7/10'], ['denjiki', '3.6/10'], ['kairo', '4.2/10'],
    ['bussei', '4.1/10'], ['ryoushi', '4.1/10'], ['denryoku', '3.9/10'],
    ['seigyo', '4.7/10'], ['it', '4.5/10'], ['ronri', '5.4/10'],
  ]);
  assert.deepEqual(year2021.subjectWeights, {
    math: 100, denjiki: 100, kairo: 100,
    bussei: 50, ryoushi: 50, denryoku: 50, seigyo: 50, it: 50, ronri: 50,
  });
  const weighted = summarized.routes.map(route => route.score);
  assert.ok(Math.abs(summarized.score - weighted.reduce((sum, score) => sum + score, 0) / weighted.length) < 1e-12);
  for (const year of [2020, 2019]) {
    const raw = ratings[`kobe-ee-${year}`];
    assert.equal(raw.partial, true);
    assert.deepEqual(raw.routes, []);
    assert.equal(raw.minutes, undefined);
    assert.equal(Number.isFinite(difficulty.summarize(raw).score), false);
    assert.match(raw.selection, /不套用其他入学年度/);
  }
  assert.deepEqual(difficulty.summarize(ratings['kobe-ee-2020']).subjects.map(subject => difficulty.format(subject.score)),
    ['3.6/10', '3.4/10', '4.2/10', '4.7/10', '4.7/10', '4.3/10', '4.2/10', '3.5/10', '3.3/10']);
  assert.deepEqual(difficulty.summarize(ratings['kobe-ee-2019']).subjects.map(subject => difficulty.format(subject.score)),
    ['3.6/10', '4.4/10', '3.5/10', '3.4/10', '5.1/10', '5/10', '4.3/10', '2.7/10', '5.1/10']);
  const high = ratings['kobe-ee-2019'].questions['kobe-ee-2019-seigyo-q1'].parts.find(([label]) => label === '3.');
  assert.equal(high[1], 7.5);
  assert.match(ratings['tus-electrical-1997-general'].unratedQuestions['tus-electrical-1997-general-denshi-logic-fragment'], /卡诺图表体缺损/);
});

test('Kobe EE 2022 and 2024 keep subject scores and use the official 400-point written exam routes', () => {
  const batches = [
    ['2022', [4, 3, 3, 3, 6, 5, 7, 2, 6, 4, 8, 7, 1, 3, 4, 3, 2, 2, 1, 1, 2, 3, 1, 1, 4],
      ['4.4/10', '3.9/10', '4.2/10', '4.4/10', '4.1/10', '3.7/10', '4.9/10', '5.3/10', '4/10'], '4.2/10', '2021-08-23'],
    ['2024', [4, 3, 3, 2, 6, 10, 5, 8, 11, 6, 8, 4, 2, 7, 3, 4, 4, 3, 3, 2, 2, 1],
      ['4.3/10', '4/10', '4.5/10', '3.7/10', '4/10', '3.8/10', '5.4/10', '4.4/10', '3.8/10'], '4.3/10', '2023-08-28'],
  ];
  const year2021 = ratings['kobe-ee-2021'];
  for (const [year, partCounts, subjectScores, total, examDate] of batches) {
    const id = `kobe-ee-${year}`;
    const entry = ratings[id];
    const rating = difficulty.summarize(entry);
    assert.equal(entry.partial, undefined);
    assert.equal(entry.minutes, 300);
    assert.deepEqual(entry.sessionMinutes, [90, 90, 120]);
    assert.deepEqual(entry.subjectWeights, year2021.subjectWeights);
    assert.deepEqual(entry.routes, year2021.routes);
    assert.equal(new Set(entry.routes.map(route => route.join())).size, 8);
    assert.deepEqual(entry.subjects.filter(subject => subject.required).map(subject => subject.id), ['math', 'kairo', 'denjiki']);
    assert.match(entry.selection, new RegExp(`${year}年度一般入试要项.*笔试 ${examDate}`));
    assert.match(entry.selection, /笔试共 400 分/);
    assert.doesNotMatch(entry.selection, /整卷分暂缺/);
    assert.equal(difficulty.format(rating.score), total);
    const routeScores = rating.routes.map(route => route.score);
    assert.ok(Math.abs(rating.score - routeScores.reduce((sum, score) => sum + score, 0) / routeScores.length) < 1e-12);
    assert.deepEqual(entry.paperIds, ['math', 'kairo', 'denjiki', 'ryoushi', 'bussei', 'denryoku', 'seigyo', 'ronri', 'it'].map(subject => `${id}-${subject}`));
    const questionIds = entry.paperIds.flatMap(paperId => require(`../assets/question-bank/${paperId}/paper.json`).questions.map(question => question.id));
    assert.deepEqual(Object.keys(entry.questions), questionIds);
    assert.deepEqual(Object.values(entry.questions).map(question => question.parts.length), partCounts);
    const high = [];
    for (const [qid, question] of Object.entries(entry.questions)) {
      assert.equal(question.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score <= 10 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
        if (score >= 8) high.push(`${qid} ${label}`);
      }
    }
    assert.deepEqual(high, year === '2024' ? ['kobe-ee-2024-denjiki-q1 (5)'] : []);
    assert.deepEqual(rating.subjects.map(subject => difficulty.format(subject.score)), subjectScores);
  }
  assert.equal(
    ratings['tus-electrical-1997-general'].unratedQuestions['tus-electrical-1997-general-denshi-logic-fragment'],
    '卡诺图表体缺损，无法确定逻辑函数及所需的 NOR 门实现。'
  );
});

test('Kobe EE 2008–2015 rate every collected booklet and leave the whole-exam score unset', () => {
  const batches = {
    2008: [['ryoushi', 'bussei'], [10, 5, 16], ['3.5/10', '2.7/10']],
    2009: [['kairo', 'denjiki', 'ryoushi', 'bussei'], [4, 3, 8, 3, 9, 4, 10], ['4.3/10', '3.1/10', '3.4/10', '2.7/10']],
    2013: [['math', 'kairo', 'denjiki', 'ryoushi', 'bussei', 'seigyo', 'ronri', 'it', 'denryoku'],
      [2, 3, 3, 2, 10, 9, 7, 3, 8, 12, 10, 3, 4, 1, 2, 3, 3, 6, 8],
      ['3.7/10', '3/10', '3/10', '3.2/10', '2.3/10', '4/10', '4.4/10', '3.6/10', '3.5/10']],
    2014: [['math', 'kairo', 'denjiki', 'ryoushi', 'bussei', 'denryoku', 'seigyo', 'ronri', 'it'],
      [2, 2, 3, 3, 9, 8, 8, 3, 10, 14, 14, 5, 6, 3, 4, 4, 3, 1, 1, 1, 1, 1, 1],
      ['3.7/10', '3.1/10', '3.6/10', '3.3/10', '2.4/10', '2.7/10', '4.6/10', '4/10', '3.7/10']],
    2015: [['denjiki', 'bussei', 'denryoku', 'seigyo', 'it', 'math', 'kairo', 'ronri', 'ryoushi'], [8, 3, 17, 8, 1, 5, 5, 4, 3, 3, 3, 2, 2, 2, 3, 7, 7, 2, 2, 10],
      ['3.1/10', '2.3/10', '2.6/10', '4.7/10', '3.3/10', '3.9/10', '3.7/10', '4.9/10', '3.6/10']],
  };
  for (const [year, [suffixes, partCounts, subjectScores]] of Object.entries(batches)) {
    const id = `kobe-ee-${year}`;
    const entry = ratings[id];
    const rating = difficulty.summarize(entry);
    assert.equal(entry.partial, true);
    assert.deepEqual(entry.routes, []);
    assert.equal(entry.minutes, undefined);
    assert.equal(Number.isFinite(rating.score), false);
    assert.match(entry.selection, /不套用其他入学年度/);
    assert.match(entry.selection, /整卷分暂缺/);
    assert.deepEqual(entry.paperIds, suffixes.map(suffix => `${id}-${suffix}`));
    assert.deepEqual(entry.subjects.map(subject => subject.id), suffixes);
    const questionIds = entry.paperIds.flatMap(paperId =>
      require(`../assets/question-bank/${paperId}/paper.json`).questions.map(question => question.id));
    assert.deepEqual(Object.keys(entry.questions), questionIds);
    assert.equal(entry.unratedQuestions, undefined);
    assert.deepEqual(Object.values(entry.questions).map(question => question.parts.length), partCounts);
    for (const question of Object.values(entry.questions)) {
      assert.equal(question.points, undefined);
      assert.equal(question.chooseOne, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score < 8 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.deepEqual(rating.subjects.map(subject => difficulty.format(subject.score)), subjectScores);
    assert.ok(rating.subjects.every(subject => subject.required === undefined));
  }
  assert.match(ratings['kobe-ee-2013'].selection, /选 2 问.*组合平均等于九个小问的等权平均/);
  assert.match(ratings['kobe-ee-2009'].selection, /选 2 问.*组合平均等于三问平均/);
});

test('Kobe EE 2002–2007 rate every collected booklet, apply printed choices and points, and leave the whole-exam score unset', () => {
  const batches = {
    2002: [['denjiki'], ['denjiki'], [4, 7, 3], ['2.9/10']],
    2003: [['denjikigaku', 'busseikougaku', 'denshidebaisu', 'denshi-enzan', 'jidouseigyo', 'jyouhouriron'],
      ['denjiki', 'bussei', 'device', 'enzan', 'seigyo', 'it'],
      [2, 1, 2, 2, 4, 3, 4, 3, 2, 2, 4, 1, 1, 2, 1, 1, 1, 1, 1, 8],
      ['3.4/10', '3.8/10', '2.9/10', '2.8/10', '4.9/10', '3.4/10']],
    2004: [['suugaku', 'denjiki', 'denshi-device', 'denshi-enzan', 'denryoku-kiki', 'denryoku-kiki2', 'jidou-seigyo', 'jouhou-riron'],
      ['math', 'denjiki', 'device', 'enzan', 'denryoku', 'seigyo', 'it'],
      [4, 3, 3, 4, 1, 1, 1, 3, 3, 3, 1, 4, 3, 3, 5, 6, 3, 5, 3, 4],
      ['3.1/10', '2.7/10', '3.7/10', '3.6/10', '2.8/10', '3.9/10', '5/10']],
    2005: [['suugaku', 'denjiki', 'bussei', 'jidou-seigyo', 'ronri-kairo', 'jouhou-riron'],
      ['math', 'denjiki', 'bussei', 'seigyo', 'ronri', 'it'],
      [2, 1, 2, 3, 3, 2, 2, 7, 4, 7, 7, 4, 2, 6],
      ['3/10', '3/10', '2.9/10', '2.6/10', '3.7/10', '3.2/10']],
    2007: [['bussei'], ['bussei'], [8, 2], ['2.7/10']],
  };
  const pointed = {
    'kobe-ee-2003-denshi-enzan': [4, 4, 46, 16, 10, 20],
    'kobe-ee-2003-jidouseigyo': [20, 20, 20, 20, 20],
    'kobe-ee-2004-jidou-seigyo': [50, 50],
  };
  const elective = { 2003: 'denjiki', 2004: 'denryoku' };
  for (const [year, [booklets, subjects, partCounts, subjectScores]] of Object.entries(batches)) {
    const id = `kobe-ee-${year}`;
    const entry = ratings[id];
    const rating = difficulty.summarize(entry);
    assert.equal(entry.partial, true);
    assert.deepEqual(entry.routes, []);
    assert.equal(entry.minutes, undefined);
    assert.equal(Number.isFinite(rating.score), false);
    assert.match(entry.selection, /不套用其他入学年度/);
    assert.match(entry.selection, /整卷分暂缺/);
    assert.deepEqual(entry.paperIds, booklets.map(suffix => `${id}-${suffix}`));
    assert.deepEqual(entry.subjects.map(subject => subject.id), subjects);
    const questionIds = entry.paperIds.flatMap(paperId =>
      require(`../assets/question-bank/${paperId}/paper.json`).questions.map(question => question.id));
    assert.deepEqual(Object.keys(entry.questions), questionIds);
    assert.equal(entry.unratedQuestions, undefined);
    assert.deepEqual(Object.values(entry.questions).map(question => question.parts.length), partCounts);
    for (const subject of entry.subjects) {
      if (elective[year] === subject.id) assert.deepEqual(subject.questionSelection, { groupCounts: { elective: 3 } });
      else assert.equal(subject.questionSelection, undefined);
    }
    for (const [questionId, question] of Object.entries(entry.questions)) {
      assert.equal(question.chooseOne, undefined);
      assert.equal(question.choiceGroup, elective[year] === question.subject ? 'elective' : undefined);
      const paperId = entry.paperIds.find(paperId => questionId.startsWith(paperId + '-q'));
      const expectedPoints = pointed[paperId]?.[Number(questionId.slice(paperId.length + 2)) - 1];
      assert.equal(question.points, expectedPoints);
      const partPoints = [];
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score < 8 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        if (points !== undefined) partPoints.push(points);
      }
      if (partPoints.length) {
        assert.equal(partPoints.length, question.parts.length);
        assert.equal(partPoints.reduce((sum, points) => sum + points, 0), question.points);
      }
    }
    assert.deepEqual(rating.subjects.map(subject => difficulty.format(subject.score)), subjectScores);
  }
  assert.match(ratings['kobe-ee-2003'].selection, /4 题中选 3 题/);
  assert.match(ratings['kobe-ee-2004'].selection, /4 问中选 3 问.*跨两册/);
});

test('Hokkaido JOELE 2005 and 2012 rate each booklet as its own session with the printed choose-k rule', () => {
  const booklets = {
    'hokkaido-joele-2005-1': [180, 4, ['math', 'info', 'physics'], [7, 5, 4, 5, 3, 5, 4, 6, 5, 6, 6], ['3.7/10', '2.8/10', '3.2/10'], '3.3/10'],
    'hokkaido-joele-2005-2': [180, 2, ['math', 'physics', 'ee'], [4, 5, 5, 7, 7, 3, 6, 6, 4, 3], ['3.8/10', '3.2/10', '3.1/10'], '3.3/10'],
    'hokkaido-joele-2012-1': [120, 3, ['math1', 'math2', 'device', 'em', 'circuit', 'electronic'], [9, 4, 6, 6, 4, 6],
      ['1.9/10', '3/10', '3.5/10', '2.7/10', '4.1/10', '1.6/10'], '2.8/10'],
    'hokkaido-joele-2012-2': [120, 2, ['digital', 'quantum', 'solid', 'network', 'optics'], [5, 4, 8, 5, 6],
      ['3.2/10', '3/10', '2.3/10', '2.1/10', '2.9/10'], '2.7/10'],
  };
  for (const [id, [minutes, choose, subjects, partCounts, subjectScores, whole]] of Object.entries(booklets)) {
    const entry = ratings[id];
    const rating = difficulty.summarize(entry);
    assert.deepEqual(entry.paperIds, [id]);
    assert.equal(entry.partial, undefined);
    assert.equal(entry.minutes, minutes);
    assert.match(entry.session, /^平成(16|23)年8月\d+日 /);
    assert.match(entry.selection, new RegExp(`选 ${choose} 问`));
    assert.match(entry.selection, /不与其他分册合成整年分/);
    assert.deepEqual(entry.questionSelection, { groupCounts: { elective: choose } });
    assert.deepEqual(entry.routes, []);
    assert.deepEqual(entry.subjects.map(subject => subject.id), subjects);
    assert.ok(entry.subjects.every(subject => subject.required === false));
    const questionIds = require(`../assets/question-bank/${id}/paper.json`).questions.map(question => question.id);
    assert.deepEqual(Object.keys(entry.questions), questionIds);
    assert.deepEqual(Object.values(entry.questions).map(question => question.parts.length), partCounts);
    for (const question of Object.values(entry.questions)) {
      assert.equal(question.choiceGroup, 'elective');
      assert.equal(question.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score < 8 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.deepEqual(rating.subjects.map(subject => difficulty.format(subject.score)), subjectScores);
    assert.equal(difficulty.format(rating.score), whole);
  }
});

test('北大 2022 数学前两问共答，后两组只能整组选一', () => {
  const paper = ratings['hokkaido-joele-2022-1'];
  const math = paper.questions['hokkaido-joele-2022-1-q1'];
  assert.deepEqual(math.parts.map(part => part[0]), ['1','2','3(1)','3(2)','4(1)','4(2)']);
  assert.deepEqual(math.partSelection, { requiredPrefix: 2, sizes: [2,2], count: 1 });
  assert.equal(difficulty.summarize(paper).subjects[0].score, (4 + 3.5) / 2);
});

test('Hokkaido JOELE 2016–2024 rate each specialised-subject booklet as its own choose-k session', () => {
  const sets = {
    'hokkaido-joele-2016-2': [2, /^平成27年8月20日 /, [7, 6, 9, 7, 6], ['3.6/10', '3.1/10', '2.3/10', '2.5/10', '2.4/10'], '2.8/10'],
    'hokkaido-joele-2019-1': [3, /^平成30年11月10日 /, [6, 9, 6, 6, 9], ['2.5/10', '2.1/10', '2.3/10', '2.3/10', '1.9/10'], '2.2/10'],
    'hokkaido-joele-2019-2': [2, /^平成30年11月10日 /, [4, 6, 8, 6, 7], ['3.9/10', '2/10', '1.7/10', '2.7/10', '2.6/10'], '2.6/10'],
    'hokkaido-joele-2022-1': [3, /^令和3年8月19日 10:00–12:00$/, [6, 10, 6, 7, 9], ['3.8/10', '2.9/10', '2.8/10', '2.6/10', '2.2/10'], '2.9/10'],
    'hokkaido-joele-2022-2': [2, /^令和3年8月19日 13:00–15:00$/, [9, 7, 6, 6, 6], ['3.9/10', '2.6/10', '3/10', '3.2/10', '3.6/10'], '3.3/10'],
    'hokkaido-joele-2023-1': [3, /^令和4年8月18日 /, [5, 6, 8, 5, 7], ['3.2/10', '2.4/10', '2.3/10', '2.8/10', '1.7/10'], '2.5/10'],
    'hokkaido-joele-2023-2': [2, /^令和4年8月18日 /, [10, 5, 8, 6, 6], ['2.4/10', '2.3/10', '2.4/10', '2.3/10', '1.8/10'], '2.2/10'],
    'hokkaido-joele-2024-1': [3, /^令和5年8月24日 /, [7, 8, 8, 6, 12], ['2/10', '2.1/10', '2.2/10', '2.5/10', '1.7/10'], '2.1/10'],
    'hokkaido-joele-2024-2': [2, /^令和5年8月24日 /, [11, 5, 8, 7, 6], ['2.4/10', '2.7/10', '1.9/10', '2.5/10', '2.2/10'], '2.3/10'],
  };
  for (const [id, [choose, session, partCounts, subjectScores, whole]] of Object.entries(sets)) {
    const entry = ratings[id];
    const rating = difficulty.summarize(entry);
    const subjects = choose === 3 ? ['math', 'device', 'em', 'circuit', 'electronic'] : ['digital', 'quantum', 'solid', 'network', 'optics'];
    assert.deepEqual(entry.paperIds, [id]);
    assert.equal(entry.partial, undefined);
    assert.equal(entry.minutes, 120);
    assert.match(entry.session, session);
    assert.match(entry.selection, new RegExp(`5 问中选 ${choose} 问`));
    assert.match(entry.selection, /不与其他分册合成整年分/);
    assert.deepEqual(entry.questionSelection, { groupCounts: { elective: choose } });
    assert.deepEqual(entry.routes, []);
    assert.deepEqual(entry.subjects.map(subject => subject.id), subjects);
    assert.ok(entry.subjects.every(subject => subject.required === false));
    const questions = require(`../assets/question-bank/${id}/paper.json`).questions;
    assert.deepEqual(Object.keys(entry.questions), questions.map(question => question.id));
    assert.deepEqual(Object.values(entry.questions).map(question => question.subject), subjects);
    assert.deepEqual(Object.values(entry.questions).map(question => question.parts.length), partCounts);
    for (const question of Object.values(entry.questions)) {
      assert.equal(question.choiceGroup, 'elective');
      assert.equal(question.points, undefined);
      const labels = new Set();
      for (const [label, score, reason, points] of question.parts) {
        assert.ok(label && !labels.has(label));
        labels.add(label);
        assert.ok(score >= 1 && score < 8 && Number.isInteger(score * 2));
        assert.ok(reason.trim());
        assert.equal(points, undefined);
      }
    }
    assert.deepEqual(rating.subjects.map(subject => difficulty.format(subject.score)), subjectScores);
    assert.equal(difficulty.format(rating.score), whole);
  }
  assert.match(ratings['hokkaido-joele-2016-2'].selection, /专门科目1 未收录/);
});
