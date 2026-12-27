(function (root) {
  'use strict';

  const combinedEE = '东科 EE · 新旧合看 · 实施年';

  const combinedKyushu = '九大电气电子 · 入学年度';

  function kyushuPairs(years) {
    const pairs = new Map();
    for (const year of years) {
      // 旧卷按两层选科的顺序编码，避免与 2009 年起的组合混算。
      if (year >= 1999 && year <= 2007) {
        for (const first of 'df') for (const second of 'bcghe') {
          const id = first + '-' + second;
          if (!pairs.has(id)) pairs.set(id, { id, subjects: [first, second], years: [], early: true });
          pairs.get(id).years.push(year);
        }
      }
      if (year < 2009) continue;
      const subjects = year < 2022 ? 'abcdef' : 'abcde';
      for (const a of subjects) for (const b of subjects) {
        if (a >= b || (year < 2022 && (a > 'c' || b < 'd'))) continue;
        const id = a + b;
        if (!pairs.has(id)) pairs.set(id, { id, subjects: [a, b], years: [] });
        pairs.get(id).years.push(year);
      }
    }
    return [...pairs.values()];
  }

  const combinedOsaka = '阪大电气 · 共通基础与专业合看 · 入学年度';

  const combinedNagoya = '名大电气系 · 三专攻共用卷 · 入学年度';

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

  // 按原卷科目筛选。知识点可跨科，不能用于判断选考归属。
  function eeOptions(rows, ratings) {
    const exams = [...new Set(rows.map(row => ratings[row.p]))];
    if (!rows.length || !rows.every(r => r.p.startsWith('science-tokyo-ee-') &&
      ['math', 'em', 'circuit', 'qm'].includes(ratings[r.p]?.questions[r.q]?.subject))) return [];
    if (exams.length !== new Set(rows.map(r => r.year)).size) return [];
    const options = [];
    for (const id of ['circuit', 'qm']) {
      const subject = exams[0].subjects.find(s => s.id === id);
      if (!subject) return [];
      const scores = exams.map(exam => {
        const labels = ['math', 'em', id].map(key => exam.subjects.find(s => s.id === key)?.label);
        return exam.routes.find(route => route.label === labels.join(' + '))?.score;
      });
      const subjectScores = exams.map(exam => exam.subjects.find(s => s.id === id)?.score);
      if (!scores.every(Number.isFinite) || !subjectScores.every(Number.isFinite)) return [];
      options.push({ id, name: subject.label, scores, subjectScores,
        subjectMean: subjectScores.reduce((a, b) => a + b, 0) / subjectScores.length, mean: scores.reduce((a, b) => a + b, 0) / scores.length });
    }
    return options;
  }

  // EPS 的原卷「力学」含量子力学，不能从考点标签反推科目。
  function epsOptions(rows, ratings) {
    const subjects = ['physics', 'em', 'circuit'];
    if (!rows.every(r => r.p.startsWith('waseda-eps-') &&
      subjects.includes(ratings[r.p]?.questions[r.q]?.subject))) return [];
    const exams = [...new Set(rows.map(r => ratings[r.p]))];
    if (exams.length !== new Set(rows.map(r => r.year)).size) return [];
    const options = subjects.map(id => {
      const scores = exams.map(exam => exam.subjects.find(s => s.id === id)?.score);
      return { id, name: exams[0].subjects.find(s => s.id === id)?.label, scores,
        mean: scores.reduce((sum, n) => sum + n, 0) / scores.length };
    });
    return options.every(o => o.name && o.scores.every(Number.isFinite)) ? options : [];
  }

  // 工学电气各年收录科目不同，缺失年份不补零。仅处理逐题合卷。
  function tusOptions(rows, ratings) {
    if (!rows.every(r => r.p.startsWith('tus-electrical-') && r.examSubject)) return [];
    const exams = [...new Map(rows.map(r => [r.year, ratings[r.p]])).values()];
    const options = [];
    for (const id of new Set(rows.map(r => r.examSubject))) {
      const scores = exams.map(exam => exam.subjects.find(s => s.id === id)?.score);
      const rated = scores.filter(Number.isFinite);
      if (!rated.length) continue;
      const subject = exams.flatMap(exam => exam.subjects).find(s => s.id === id);
      options.push({ id, name: id === 'em' ? '电磁回路' : subject.label, scores,
        count: rated.length, mean: rated.reduce((a, b) => a + b, 0) / rated.length });
    }
    return options;
  }

  function yearNotes(rows, ratings, options) {
    const exams = [...new Set(rows.map(r => ratings[r.p]).filter(Boolean))];
    const rules = [...new Set(exams.map(exam => exam.selection).filter(Boolean))];
    if (options.length) {
      const exam = exams[0];
      rules.unshift(exam.minutes + ' 分钟。' + exam.routes.map(route =>
        route.label + ' ' + route.score.toFixed(2) + '/10').join('，') + '。');
    }
    if (rows[0].p.startsWith('waseda-eps-') && exams.length === 1 && exams[0].routes.length > 1) {
      rules.push('当年可选组合难度：' + exams[0].routes.map(r => r.label + ' ' + r.score.toFixed(2)).join('，') + '。');
    }
    return { rules, partial: exams.some(exam => exam.partial) };
  }

  function analyze(index, ratings, records, school, major, span, choice, period, directions) {
    const rows = [];
    for (const q of index.questions) {
      const paper = index.papers[q.p];
      if (paper.schoolId !== school || !Number.isInteger(paper.year)) continue;
      const combined = school === 'science-tokyo' && major === combinedEE;
      if (school === 'kyushu' && major === combinedKyushu) {
        if (!q.p.startsWith('kyushu-isee-ee-')) continue;
      } else if (school === 'osaka' && major === combinedOsaka) {
        if (!q.p.startsWith('osaka-ee-')) continue;
      } else if (school === 'nagoya' && major === combinedNagoya) {
        // 三专攻共用卷，历年专攻名不同。留学生卷只有基础科目，不并入。
        if (!/^nagoya-ee-\d{4}$/.test(q.p)) continue;
      } else if (combined ? !q.p.startsWith('science-tokyo-ee-') : program(paper) !== major) continue;
      if (period && ['waseda', 'utokyo', 'osaka', 'kyushu'].includes(school) && (paper.year < period.start || paper.year > period.end)) continue;
      const exam = ratings[q.p];
      // 1997 年卡诺图残题属于电子回路，但原表缺损，不能据此赋分。
      const examSubject = exam?.questions[q.q]?.subject ??
        (q.q === 'tus-electrical-1997-general-denshi-logic-fragment' && exam ? 'electronics' : undefined);
      rows.push({ ...q, year: paper.year, examSubject, score: exam?.questions[q.q]?.score,
        unrated: exam?.unratedQuestions?.[q.q],
        done: Boolean(records[q.q]?.completed) });
    }
    rows.sort((a, b) => b.year - a.year);
    if (!rows.length) return null;
    const end = rows[0].year;
    const start = span && major !== combinedEE ? end - span + 1 : rows.at(-1).year;
    const interval = rows.filter(r => r.year >= start);
    const options = school === 'science-tokyo' ? eeOptions(interval, ratings) : [];
    const eps = school === 'waseda' ? epsOptions(interval, ratings) : [];
    const tus = school === 'tus' ? tusOptions(interval, ratings) : [];
    const tracks = [];
    if (['utokyo', 'osaka', 'kyushu'].includes(school) && directions && interval.every(r => directions.has(r.q) && Number.isFinite(r.score))) {
      const counts = new Map();
      for (const row of interval) {
        row.direction = directions.get(row.q).id;
        if (school === 'osaka') {
          const booklet = row.year <= 2010 ? ratings[row.p].subjects.find(s => s.id === row.examSubject).label
            : row.year === 2026 ? '合卷' : row.examSubject === 'kiso' ? '基础' : '专业';
          row.reference = booklet + ' · ' + row.n;
        }
        if (school === 'kyushu') {
          row.reference = directions.get(row.q).name + ' · 第 ' + row.q.slice(-1) + ' 题';
        }
        counts.set(row.direction, (counts.get(row.direction) || 0) + 1);
      }
      for (const { id, name } of directions.values()) {
        if (counts.has(id)) {
          tracks.push({ id, name, count: counts.get(id) });
          counts.delete(id);
        }
      }
    }
    const comparisonYears = [...new Set(interval.map(row => row.year))];
    const pairs = school === 'kyushu' && tracks.length ? kyushuPairs(comparisonYears) : [];
    const selected = [...options, ...eps, ...tus, ...tracks, ...pairs].find(option => option.id === choice);
    const sample = interval.filter(r => {
      if (!selected) return true;
      if (pairs.includes(selected)) return selected.years.includes(r.year) && selected.subjects.includes(r.direction);
      if (tracks.length) return r.direction === selected.id;
      return options.length ? ['math', 'em', selected.id].includes(r.examSubject) : r.examSubject === selected.id;
    });
    const groups = tracks.length ? tracks : tus.length ? tus : (options.length || eps.length) ? ratings[sample[0].p].subjects : [];
    const examSubjects = groups.map(subject => ({
      name: subject.label || subject.name, ...stats(sample.filter(r => (r.direction || r.examSubject) === subject.id))
    })).filter(group => group.rows.length);
    const years = [...new Set(sample.map(r => r.year))].map(year => {
      const annual = sample.filter(r => r.year === year);
      return { year, ...stats(annual), ...yearNotes(annual, ratings, options) };
    });
    const subjects = index.subjects.map(s => ({
      name: s.name, ...stats(sample.filter(r => r.s?.includes(s.id) || r.k.some(k => k.startsWith(s.id + '.'))))
    })).filter(s => s.rows.length);
    const topics = index.subjects.flatMap(s => s.topics.map(t => ({
      topic: t.id, name: t.name, ...stats(sample.filter(r => r.k.includes(t.id)))
    }))).filter(t => t.rows.length).sort((a, b) => b.years - a.years || b.rows.length - a.rows.length);
    return { start, end, options, eps, tus, tracks, pairs, ut: school === 'utokyo' ? tracks : [], track: index.papers[rows[0].p].track, comparisonYears, examSubjects, choice: selected?.id, total: stats(sample), papers: new Set(sample.map(r => r.p)).size,
      tagged: sample.filter(r => r.k.length).length, years, subjects, topics };
  }

  root.SchoolReport = { program, analyze, stats, combinedEE, combinedOsaka, combinedKyushu, combinedNagoya };
  if (typeof module !== 'undefined') module.exports = root.SchoolReport;
})(globalThis);
