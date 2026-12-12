(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const school = $('school'), major = $('major'), span = $('span');
  const { program, analyze } = SchoolReport;
  const score = group => group.mean === null ? '暂无评分' : group.mean.toFixed(1) + ' / 10';
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function link(text, url) {
    const a = el('a', text);
    a.href = url;
    return a;
  }

  function bar(fraction) {
    const track = el('span', undefined, 'track');
    const fill = el('span');
    fill.style.width = fraction * 100 + '%';
    track.append(fill);
    return track;
  }

  function groupRow(label, value, fraction, group, index) {
    const details = el('details');
    const head = el('summary');
    const body = el('div', undefined, 'row-body');
    head.append(el('strong', label), el('b', value), bar(fraction),
      el('small', group.rows.length + ' 题 · 已练 ' + group.done + ' · 已评分 ' + group.rated));
    details.append(head, body);
    details.addEventListener('toggle', () => {
      if (!details.open || body.childElementCount) return;
      for (const rule of group.rules || []) body.append(el('p', rule));
      if (group.topic && group.years >= 2) {
        // 每年取列表中的第一题，避免同年多题挤掉另一个年份。
        const pair = [group.rows[0], group.rows.find(r => r.year !== group.rows[0].year)];
        const query = new URLSearchParams({ q: pair.map(r => r.q).join(','), topic: group.topic, school: school.value });
        body.append(link('对比 ' + pair[0].year + ' 与 ' + pair[1].year + ' 年首题 ↗', 'compare.html?' + query));
      }
      for (const row of group.rows) {
        const a = link('', TopicIndex.practiceURL(row, {}));
        a.append(el('small', index.papers[row.p].title),
          el('span', (Number.isFinite(row.score) ? row.score.toFixed(1) + '/10 · ' : '') + (row.done ? '✓ ' : '') + row.n + '　' + row.t + ' ↗'));
        if (row.unrated) a.append(el('small', '未评分 · ' + row.unrated));
        body.append(a);
      }
    });
    return details;
  }

  function choicePanel(data, onSelect) {
    const eps = data.eps.length > 0;
    const tus = data.tus.length > 0;
    const bySubject = eps || tus;
    const options = tus ? data.tus : eps ? data.eps : data.options;
    const panel = el('section', undefined, bySubject ? 'ee-options eps-options' : 'ee-options');
    if (tus) {
      panel.classList.add('tus-options');
      panel.append(el('h2', '工学研究科 · ' + data.track),
        el('p', '仅统计电气工学专攻已拆题的试卷。同场分科卷合并计算。电磁回路对应原卷「電磁気学」。'),
        el('p', '各年选答要求见下方年份详情。原卷未注明跨科规则时，按收录科目估算。缺卷和未评分题不计入难度均值。'));
    } else if (eps) {
      panel.append(el('h2', '按原卷科目复习'), el('p', '按 9 月入学年归组，同卷也适用于次年 4 月入学。力学含经典力学与量子力学。'));
      const periods = [];
      for (const year of data.years) {
        const rule = year.rules[0] || '暂无选科说明。';
        const prev = periods.at(-1);
        if (prev && prev.rule === rule && prev.first === year.year + 1) prev.first = year.year;
        else periods.push({ first: year.year, last: year.year, rule });
      }
      for (const { first, last, rule } of periods) {
        const note = el('p');
        note.append(el('strong', first === last ? first : first + '–' + last), '　' + rule);
        panel.append(note);
      }
    } else {
      panel.append(el('h2', '选考组合'), el('p', '数学、电磁气学必答。选择一门选考科目，查看对应的题目与考点。'));
    }
    const buttons = el('div');
    for (const option of [{ id: '', name: '全部题目' }, ...options]) {
      const button = el('button');
      button.type = 'button';
      button.value = option.id;
      button.setAttribute('aria-pressed', String(option.id === (data.choice || '')));
      const hint = option.id ? (bySubject ? '科目均分 ' : '组合难度 ') + option.mean.toFixed(2) + ' / 10'
        : (tus ? '全部科目' : eps ? '查看三科' : '含两门选考');
      button.append(el('strong', option.name), el('small', hint));
      if (tus && option.id) button.append(el('small', option.count + ' 年有评分'));
      button.onclick = () => {
        onSelect(option.id);
        document.querySelector('.ee-options button[aria-pressed="true"]').focus({ preventScroll: true });
      };
      buttons.append(button);
    }
    panel.append(buttons, el('p', bySubject ? '科目均分按各年科目难度等权计算。选中科目只筛选练习，不代表可以单科应试。' : '组合难度按各年选答组合分取平均。下方平均题目难度按当前题目等权计算。'));
    const details = el('details', undefined, 'more');
    details.append(el('summary', tus ? '逐年对比科目难度（— 表示无评分）' : eps ? '逐年对比三科难度' : '逐年对比两种选考组合'));
    const table = el('table');
    table.setAttribute('aria-label', bySubject ? '各入学年科目难度，满分 10 分' : '各实施年选考组合难度，满分 10 分');
    const header = table.createTHead().insertRow();
    for (const name of [bySubject ? '入学年' : '实施年', ...options.map(o => o.name)]) header.append(el('th', name));
    const body = table.createTBody();
    data.comparisonYears.forEach((year, i) => {
      const row = body.insertRow();
      row.append(el('th', year));
      for (const option of options) row.append(el('td', Number.isFinite(option.scores[i]) ? option.scores[i].toFixed(2) : '—'));
    });
    details.append(table);
    panel.append(details);
    return panel;
  }

  function render(index, ratings, choice) {
    const id = school.value;
    const query = new URLSearchParams({ school: id, major: major.value, span: span.value });

    $('back').href = 'schools.html?school=' + encodeURIComponent(id);
    let records = {};
    try { records = QuestionBank.loadQuestionRecords(localStorage).records; } catch { /* Storage disabled */ }
    const data = analyze(index, ratings, records, id, major.value, Number(span.value), choice);
    if (data?.choice) query.set('choice', data.choice);
    history.replaceState(null, '', '?' + query);
    for (const key of ['summary', 'topics', 'years', 'breakdown']) $(key).replaceChildren();
    const name = school.selectedOptions[0].text;
    document.querySelector('.report h1').textContent = name + ' · 修考分析';
    document.title = name + '修考分析报告｜留日手记';
    if (!data) {
      $('status').textContent = '尚无可分析的逐题卷。请切换学校或返回院校资料。';
      return;
    }
    const { total, start, end, years, subjects, topics } = data;
    $('status').textContent = major.value + '　' + start + ' – ' + end + '　从最新收录年份回溯，实际覆盖 ' + years.length +
      ' 年。' + data.tagged + ' 题有细分考点，' + total.rated + ' 题有难度评分。';
    const missing = [];
    for (let y = start; y <= end; y++) {
      if (!years.some(group => group.year === y)) missing.push(y);
    }
    if (missing.length) {
      const scope = data.tus.length && data.choice ? '所选科目' : '';
      $('status').append(' ' + scope + '无逐题数据的年份为 ' + missing.join('、') + '，不计入频率分母。');
    }
    const metrics = el('div', undefined, 'metrics');
    for (const [key, value] of [['逐题卷', data.papers], ['练习条目', total.rows.length],
      ['平均题目难度', score(total)], ['本机已练', total.done + ' / ' + total.rows.length]]) {
      const item = el('div');
      item.append(el('small', key), el('strong', value));
      metrics.append(item);
    }
    const nav = el('div', undefined, 'related');
    nav.append(link('本校历年原卷 ↗', 'past-papers.html?school=' + id),
      link('本校知识点热力图 ↗', 'topics.html?school=' + id));
    if (data.options.length || data.eps.length || data.tus.length) $('summary').append(choicePanel(data, value => render(index, ratings, value)));
    if (id === 'science-tokyo') {
      const note = el('p', '按试卷实施年统计。2016 年起为工学院电气电子系，2015 年及以前的旧制分科卷可在上方切换研究科查看。');
      if (years.some(y => y.partial)) note.append(' 标为「部分收录」的年份只计已收录题目。');
      $('summary').append(note);
    }
    $('summary').append(metrics, nav);
    $('topics').append(el('h2', '高频考点'), el('p', '按出现年数排序，展开可选题练习。'));
    const topicRow = t => groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
    $('topics').append(...topics.slice(0, 5).map(topicRow));
    if (topics.length > 5) {
      const extra = el('div');
      extra.id = 'extra-topics';
      extra.hidden = true;
      extra.append(...topics.slice(5).map(topicRow));
      const label = '展开其余 ' + (topics.length - 5) + ' 个考点';
      const toggle = el('button', label, 'topic-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', extra.id);
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', () => {
        const expand = extra.hidden;
        extra.hidden = !expand;
        toggle.textContent = expand ? '收起其余考点' : label;
        toggle.setAttribute('aria-expanded', String(expand));
        if (expand) {
          extra.querySelector('summary').focus({ preventScroll: true });
        } else {
          for (const row of extra.querySelectorAll('details[open]')) row.open = false;
          toggle.focus({ preventScroll: true });
          toggle.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      });
      $('topics').append(extra, toggle);
    }
    if (!topics.length) $('topics').append(el('p', '暂无细分考点。'));
    $('years').append(el('h2', '历年题目难度'), el('p', '同年各场次合计，展开查看原卷和已收录的选答说明。'));
    for (const y of years) $('years').append(groupRow(y.partial ? y.year + ' · 部分收录' : y.year, score(y), y.mean / 10, y, index));
    if (data.examSubjects.length) {
      $('breakdown').append(el('h2', '原卷科目'), el('p', '按试卷上的科目归属统计，每道题只计一次。'));
      for (const s of data.examSubjects) $('breakdown').append(groupRow(s.name, score(s), s.mean / 10, s, index));
      return;
    }
    $('breakdown').append(el('h2', '分科难度'), el('p', '一道题涉及多科时，在每科各计一次。'));
    for (const s of subjects) $('breakdown').append(groupRow(s.name, score(s), s.mean / 10, s, index));
  }

  async function start() {
    const [index, ratings] = await Promise.all([
      fetch(TopicIndex.INDEX_PATH + '?v=20261212-tus').then(r => {
        if (!r.ok) throw new Error('index');
        return r.json();
      }), QuestionDifficulty.load()
    ]);
    const schools = TopicIndex.schools(index);
    school.append(...schools.map(s => new Option(s.name, s.id)));
    const requested = params.get('school');
    if (requested && !schools.some(s => s.id === requested)) school.add(new Option('未收录院校', requested));
    if (requested) school.value = requested;
    if (['0', '5', '10'].includes(params.get('span'))) span.value = params.get('span');
    function updatePrograms(preferred, choice) {
      const papers = Object.values(index.papers).filter(p => p.schoolId === school.value);
      if (school.value === 'science-tokyo') papers.sort((a, b) => b.year - a.year);
      const names = [...new Set(papers.map(program))];
      major.replaceChildren(...names.map(n => new Option(n, n)));
      if (names.includes(preferred)) major.value = preferred;
      render(index, ratings, choice);
    }
    school.onchange = () => updatePrograms();
    major.onchange = () => render(index, ratings);
    const selectedChoice = () => new URLSearchParams(location.search).get('choice');
    span.onchange = () => render(index, ratings, selectedChoice());
    window.addEventListener('pageshow', event => { if (event.persisted) render(index, ratings, selectedChoice()); });
    updatePrograms(params.get('major'), params.get('choice'));
    document.querySelector('.filters').hidden = false;
  }
  start().catch(error => {
    console.error(error);
    $('status').textContent = '报告加载失败，请刷新重试。';
  });
})();
