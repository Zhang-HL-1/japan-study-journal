(function (root) {
  'use strict';

  function program(paper) {
    return [paper.graduate, paper.major, paper.track, { exam: '实施年', academic: '入学年度' }[paper.yearBasis] || '原卷年份']
      .filter(Boolean).join(' · ');
  }

  function stats(rows) {
    const scores = rows.map(r => r.score).filter(Number.isFinite);
    return {
      rows, rated: scores.length,
      mean: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
      done: rows.filter(r => r.done).length,
      years: new Set(rows.map(r => r.year)).size
    };
  }

  function analyze(index, ratings, records, school, major, span) {
    const rows = [];
    for (const q of index.questions) {
      const paper = index.papers[q.p];
      if (paper.schoolId !== school || program(paper) !== major || !Number.isInteger(paper.year)) continue;
      rows.push({ ...q, year: paper.year, score: ratings[q.p]?.questions[q.q]?.score,
        done: Boolean(records[q.q]?.completed) });
    }
    rows.sort((a, b) => b.year - a.year);
    if (!rows.length) return null;
    const end = rows[0].year;
    const start = span ? end - span + 1 : rows.at(-1).year;
    const sample = rows.filter(r => r.year >= start);
    const years = [...new Set(sample.map(r => r.year))].map(year => ({
      year, ...stats(sample.filter(r => r.year === year)),
      rules: [...new Set(sample.filter(r => r.year === year).map(r => ratings[r.p]?.selection).filter(Boolean))]
    }));
    const subjects = index.subjects.map(s => ({
      name: s.name, ...stats(sample.filter(r => r.s?.includes(s.id) || r.k.some(k => k.startsWith(s.id + '.'))))
    })).filter(s => s.rows.length);
    const topics = index.subjects.flatMap(s => s.topics.map(t => ({
      topic: t.id, name: t.name, ...stats(sample.filter(r => r.k.includes(t.id)))
    }))).filter(t => t.rows.length).sort((a, b) => b.years - a.years || b.rows.length - a.rows.length);
    return { start, end, total: stats(sample), papers: new Set(sample.map(r => r.p)).size,
      tagged: sample.filter(r => r.k.length).length, years, subjects, topics };
  }

  root.SchoolReport = { program, analyze };
  if (typeof module !== 'undefined') module.exports = root.SchoolReport;
})(globalThis);
