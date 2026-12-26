const test = require('node:test');
const assert = require('node:assert/strict');
const { periods, sample } = require('../report-nitech.js');
const index = require('../data/topics/topic-index.json');
const ratings = require('../data/difficulty/ratings.json').papers;
const { summarize } = require('../question-difficulty.js');
const { paperNeighborRow, adjacentPaperTargets } = require('../question-bank.js');
const papers = require('../past-papers-data.js').papers.filter(p => p.universityId === 'nitech');
const load = id => require('../assets/question-bank/' + id + '/paper.json');

test('名工大分开统计两种选拔和四段历史选录，所有题号、标签、小问均能定位', () => {
  const ids = new Set();
  const stats = periods.map(period => {
    const rows = sample(index, period);
    assert.equal(new Set(rows.map(r => index.papers[r.p].year)).size, period.end - period.start + 1);
    for (const r of rows) {
      assert.ok(!ids.has(r.q) && r.k.length);
      ids.add(r.q);
      const { parts, subject, partSelection } = ratings[r.p].questions[r.q];
      assert.ok(period.fields[subject === 'math' && r.q.endsWith('-q12') ? 'numerical' : subject]);
      assert.equal(new Set(parts.map(p => p[0])).size, parts.length);
      assert.ok(parts.every(([name, score, reason]) => name && Number.isInteger(score * 2) && score >= 1 && score <= 10 && reason));
      if (partSelection) {
        assert.equal(partSelection.sizes.reduce((a,b) => a+b), parts.length);
        assert.equal(partSelection.count, r.q.endsWith('-q14') ? 2 : 1);
      }
    }
    return [rows.length, rows.reduce((n, r) => n + ratings[r.p].questions[r.q].parts.length, 0)];
  });
  assert.deepEqual(stats, [[32,263],[14,152],[12,112],[53,424],[17,153],[13,83]]);
  assert.deepEqual(ids, new Set(papers.flatMap(p => load(p.id).questions.map(q => q.id))));
});

test('名工大卷首、图页与整卷分限定在对应选拔内，历史选录不出整场分', () => {
  let images = 0;
  for (const { id, files: [file], paperYear } of papers) {
    const paper = load(id), score = summarize(ratings[id]);
    const parts = [...paper.commonParts, ...paper.questions.flatMap(q => q.parts)];
    images += parts.length;
    // 旧合册 startPage 仅定位电路，数学和电磁学可能在前。
    const first = paperYear >= 2020 ? file.startPage : 1;
    assert.ok(parts.every(p => p.page >= first && p.page <= file.endPage));
    assert.deepEqual(Object.keys(score.questions), paper.questions.map(q => q.id));
    assert.ok(Object.values(score.questions).every(q => Number.isFinite(q.score)));
    assert.equal(Number.isFinite(score.score), paperYear >= 2020);
    if (paperYear >= 2020) {
      assert.equal(paper.commonParts[0].page, file.startPage);
      assert.equal(score.routes.length, 1);
      assert.equal(score.routes[0].label.split(' + ').length, id.endsWith('international') ? 2 : 4);
    }
  }
  assert.equal(images, 263);
  assert.deepEqual(load('nitech-ee-2026-international').questions[1].parts.map(p => p.page), [22, 23, 24]);
  const neighbors = adjacentPaperTargets(papers.map((p,i) => paperNeighborRow(load(p.id),i)), 'nitech-ee-2021-international');
  assert.equal(neighbors.next, null);
  assert.equal(neighbors.previous.id, 'nitech-ee-2022-international');
});

test('题内选答按合法组合等权，分支长短不影响被选概率', () => {
  const id = 'nitech-ee-2005';
  const raw = ratings[id];
  for (const [num, lengths] of [[11,[7,6]], [14,[3,4,3]]]) {
    const q = id + '-q' + num;
    const values = raw.questions[q].parts.map(p => p[1]);
    const mean = scores => scores.reduce((x,y) => x+y) / scores.length;
    const groups = lengths.map(n => values.splice(0,n));
    const scores = groups.map((_, i) => mean(groups.filter((_, j) => i !== j).flat()));
    assert.equal(summarize(raw).questions[q].score, mean(scores.reverse()));
  }
});
