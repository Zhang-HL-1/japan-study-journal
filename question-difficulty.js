(function (root) {
  'use strict';
  const path = 'data/difficulty/ratings.json?v=53';
  let pending;

  function average(items, usePoints = true) {
    const weighted = usePoints && items.every(item => item.points > 0);
    const weight = item => weighted ? item.points : 1;
    return items.reduce((total, item) => total + item.score * weight(item), 0) /
      items.reduce((total, item) => total + weight(item), 0);
  }

  function scoredParts(question) {
    const parts = question.parts.map(([label, score, , points]) => ({ label, score, points }));
    if (!question.chooseOne) return parts;
    const alternatives = new Set(question.chooseOne);
    return [
      ...parts.filter(part => !alternatives.has(part.label)),
      { score: average(parts.filter(part => alternatives.has(part.label))) }
    ];
  }

  function questionCombinations(items, count) {
    if (count === 0) return [[]];
    if (count > items.length) return [];
    return items.flatMap((item, index) => questionCombinations(items.slice(index + 1), count - 1)
      .map(rest => [item, ...rest]));
  }

  function selectedQuestionScore(items, selection) {
    if (!selection) return average(items);
    const combinations = selection.groupCounts
      ? Object.entries(selection.groupCounts).reduce((routes, [group, count]) => {
        const choices = questionCombinations(items.filter(item => item.choiceGroup === group), count);
        return routes.flatMap(route => choices.map(choice => [...route, ...choice]));
      }, [[]])
      : questionCombinations(items, selection.count).filter(route => {
        const groups = new Set(route.map(item => item.choiceGroup));
        return selection.requiredGroup ? groups.has(selection.requiredGroup) : groups.size >= selection.minGroups;
      });
    const usePoints = items.every(item => item.points > 0);
    return average(combinations.map(route => ({ score: average(route, usePoints) })));
  }

  function summarize(paper) {
    const questions = Object.fromEntries(Object.entries(paper.questions).map(([id, question]) => [
      id, question.sections ? { ...question, sections: question.sections.map(section => ({ ...section })) } : { ...question }
    ]));
    const paperItems = [];
    const subjects = paper.subjects.map(subject => {
      const groups = new Map();
      for (const [id, question] of Object.entries(questions)) {
        if (question.subject !== subject.id) continue;
        for (const section of question.sections || [question]) {
          const key = section.originalQuestion ?? id;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(section);
        }
      }
      const items = Array.from(groups.values(), group => {
        const combinations = group.reduce((routes, question) => {
          const parts = scoredParts(question);
          // A printed option may itself contain several scored prompts (NITech 2004–07).
          if (question.partSelection) {
            const { sizes, count, requiredPrefix = 0 } = question.partSelection;
            const required = parts.slice(0, requiredPrefix);
            let start = requiredPrefix;
            const groups = sizes.map(size => {
              const group = parts.slice(start, start + size);
              start += size;
              return group;
            });
            const selections = questionCombinations(groups, count);
            return routes.flatMap(route => selections.map(selection => [...route, ...required, ...selection.flat()]));
          }
          const choices = question.chooseParts ? questionCombinations(parts, question.chooseParts) : [parts];
          return routes.flatMap(route => choices.map(choice => [...route, ...choice]));
        }, [[]]);
        const score = average(combinations.map(parts => ({ score: average(parts) })));
        const points = group.every(question => question.points > 0)
          ? group.reduce((sum, question) => sum + question.points, 0)
          : undefined;
        for (const question of group) question.score = score;
        return { score, points, choiceGroup: group[0].choiceGroup };
      });
      paperItems.push(...items);
      const points = !subject.questionSelection && items.every(item => item.points > 0)
        ? items.reduce((sum, item) => sum + item.points, 0) : undefined;
      return { ...subject, points, score: selectedQuestionScore(items, subject.questionSelection) };
    });
    for (const question of Object.values(questions)) {
      if (question.sections) question.score = average(question.sections);
    }
    const routes = (paper.routes || []).map(ids => {
      const selected = ids.map(id => subjects.find(subject => subject.id === id));
      const items = paper.subjectWeights
        ? selected.map(subject => ({ score: subject.score, points: paper.subjectWeights[subject.id] ?? 1 }))
        : selected;
      return { label: selected.map(subject => subject.label).join(' + '), score: average(items, !paper.equalSubjectWeights) };
    });
    const score = paper.questionSelection ? selectedQuestionScore(paperItems, paper.questionSelection) : average(routes);
    return { ...paper, questions, subjects, routes, score };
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

  function questionLabels(rating, label = '难度') {
    if (!rating || !Number.isFinite(rating.score)) return [];
    return (rating.sections || [rating]).map(section => {
      const heading = section.originalQuestion ? '原卷第 ' + section.originalQuestion + ' 大题难度' : label;
      return heading + ' ' + format(section.score);
    });
  }

  const api = { load, format, questionLabels, summarize };
  root.QuestionDifficulty = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
