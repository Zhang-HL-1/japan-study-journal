(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const basisName = { exam: '实施年', academic: '入学年度', mixed: '实施年／入学年度' };
  let data, range = 10;
  try { if (new URLSearchParams(location.search).get('range') === 'all') range = 0; } catch { /* 无网址参数时用默认 */ }

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function summary() {
    const schools = data.schools;
    const sum = key => schools.reduce((n, s) => n + s[key], 0);
    const box = $('summary');
    box.replaceChildren();
    for (const [label, value] of [['学校', schools.length], ['原卷', sum('papers') + ' 份'],
      ['已拆分册', sum('split') + ' 册'], ['逐题', sum('questions').toLocaleString('en-US') + ' 题']]) {
      const item = el('div');
      item.append(el('small', label), el('strong', String(value)));
      box.append(item);
    }
  }

  function cellLabel(school, year, hit) {
    if (!hit) return school.name + ' ' + year + ' 年：未收录';
    const parts = [];
    if (hit.papers) parts.push(hit.papers + ' 份原卷');
    if (hit.split) parts.push(hit.split + ' 册已拆题，共 ' + hit.questions + ' 题');
    return school.name + ' ' + year + ' 年：' + parts.join('，');
  }

  function matrix() {
    const all = data.schools.flatMap(s => s.years.map(y => y.year));
    const latest = Math.max(...all), earliest = Math.min(...all);
    const first = range ? latest - range + 1 : earliest;
    const years = [];
    for (let y = latest; y >= first; y--) years.push(y);
    const table = $('matrix');
    table.replaceChildren();
    const caption = el('caption', '各校 ' + first + '–' + latest + ' 年收录情况', 'sr-only');
    const head = table.createTHead().insertRow();
    head.append(el('th', '学校'));
    for (const y of years) {
      const th = el('th', String(y));
      th.scope = 'col';
      head.append(th);
    }
    table.prepend(caption);
    const body = table.createTBody();
    for (const school of data.schools) {
      const row = body.insertRow();
      const th = el('th');
      th.scope = 'row';
      const splitYears = school.years.filter(y => y.split).length;
      const name = el('a', school.name);
      name.href = 'past-papers.html?' + new URLSearchParams({ school: school.id });
      th.append(name, el('small', (splitYears ? splitYears + ' 年已拆 · ' + school.questions + ' 题' : '暂无逐题') + ' · ' + basisName[school.yearBasis]));
      row.append(th);
      const byYear = new Map(school.years.map(y => [y.year, y]));
      for (const year of years) {
        const td = row.insertCell();
        const hit = byYear.get(year);
        const state = hit?.split ? 'is-split' : hit?.papers ? 'is-paper' : '';
        const dot = el('span', undefined, 'cv-dot ' + state);
        dot.setAttribute('aria-hidden', 'true');
        const label = cellLabel(school, year, hit);
        if (hit) {
          const a = el('a');
          a.href = 'past-papers.html?' + new URLSearchParams(hit.papers ? { school: school.id, year } : { school: school.id });
          a.title = label;
          a.append(dot, el('span', label, 'sr-only'));
          td.append(a);
        } else {
          td.title = label;
          td.append(dot, el('span', label, 'sr-only'));
        }
      }
    }
    for (const button of $('range').children) button.setAttribute('aria-pressed', String(Number(button.value) === range));
  }

  $('range').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !data) return;
    range = Number(button.value);
    try { history.replaceState(null, '', range ? location.pathname : '?range=all'); } catch { /* 忽略 */ }
    matrix();
    button.focus({ preventScroll: true });
  });

  fetch('data/coverage.json?v=20261225-nitech-ee').then(r => {
    if (!r.ok) throw new Error('coverage');
    return r.json();
  }).then(json => {
    data = json;
    summary();
    matrix();
  }).catch(() => { $('summary').textContent = '收录数据加载失败，请刷新重试。'; });
})();
