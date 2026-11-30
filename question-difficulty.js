(function (root) {
  'use strict';
  const path = 'data/difficulty/ratings.json?v=5';
  let pending;

  function average(items) {
    const weighted = items.every(item => item.points > 0);
    const weight = item => weighted ? item.points : 1;
    return items.reduce((total, item) => total + item.score * weight(item), 0) /
      items.reduce((total, item) => total + weight(item), 0);
  }

  function summarize(paper) {
    const questions = Object.fromEntries(Object.entries(paper.questions).map(([id, question]) => [id, { ...question }]));
    const subjects = paper.subjects.map(subject => {
      const groups = new Map();
      for (const [id, question] of Object.entries(questions)) {
        if (question.subject !== subject.id) continue;
        const key = question.originalQuestion ?? id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(question);
      }
      const items = Array.from(groups.values(), group => {
        const parts = group.flatMap(question => question.parts);
        const score = average(parts.map(([, score, , points]) => ({ score, points })));
        const points = group.every(question => question.points > 0)
          ? group.reduce((sum, question) => sum + question.points, 0)
          : undefined;
        for (const question of group) question.score = score;
        return { score, points };
      });
      const points = items.every(item => item.points > 0) ? items.reduce((sum, item) => sum + item.points, 0) : undefined;
      return { ...subject, points, score: average(items) };
    });
    const routes = (paper.routes || []).map(ids => {
      const selected = ids.map(id => subjects.find(subject => subject.id === id));
      return { label: selected.map(subject => subject.label).join(' + '), score: average(selected) };
    });
    return { ...paper, questions, subjects, routes, score: average(routes) };
  }

  function load() {
    if (!pending) pending = fetch(path).then(response => {
      if (!response.ok) throw new Error('难度数据加载失败');
      return response.json();
    }).then(data => data.schemaVersion === 1 ? Object.fromEntries(
      Object.entries(data.papers).flatMap(([id, paper]) => {
        const rating = summarize(paper);
        return (paper.paperIds || [id]).map(paperId => [paperId, rating]);
      })
    ) : {}).catch(() => ({}));
    return pending;
  }

  function format(score) {
    return Number(score.toFixed(1)) + '/10';
  }

  const api = { load, format, summarize };
  root.QuestionDifficulty = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
