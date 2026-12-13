(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const school = $('school'), major = $('major'), span = $('span');
  const { program, analyze, combinedEE } = SchoolReport;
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

  function eeNumber(row) {
    if (row.q === 'science-tokyo-ee-2008-kairo-q3') return '原题 2、3';
    return '第 ' + row.n.normalize('NFKC').replace('.', '') + ' 题';
  }

  function patternRow(group) {
    const box = el('details');
    const head = el('summary');
    const earlier = group.earlier ? ' · 更早 ' + group.earlier : '';
    head.append(el('strong', group.name), el('b', group.rows.length + ' 题 · ' + group.mean.toFixed(1) + '/10'),
      el('small', group.frequency || '近 3 年 ' + group.recent + ' · 近 5 年 ' + group.five + earlier));
    box.append(head);
    box.addEventListener('toggle', () => {
      if (!box.open || box.children.length > 1) return;
      box.append(el('p', group.note, 'ee-note'));
      const pair = [group.rows[0], group.rows.find(r => r.year !== group.rows[0].year) || group.rows[1]];
      if (pair[1]) {
        const query = new URLSearchParams({ q: pair.map(r => r.q).join(','), school: 'science-tokyo' });
        box.append(link('对比 ' + pair.map(r => r.year + ' 年' + eeNumber(r)).join(' 与 ') + ' ↗', 'compare.html?' + query));
      }
      for (const { row, parts } of group.questions) {
        const item = el('article');
        item.append(link(row.year + ' · ' + (group.historical ? group.subject + ' ' +
          eeNumber(row) : row.t) + '　' + row.score.toFixed(1) + '/10 ↗', TopicIndex.practiceURL(row, {})));
        const peak = parts.reduce((a, b) => b[1] > a[1] ? b : a);
        item.append(el('p', '起手（' + parts[0][0] + '） ' + parts[0][2]));
        if (peak !== parts[0]) item.append(el('p', '难点（' + peak[0] + '） ' + peak[2]));
        else item.append(el('p', '首问已是本题难度最高的小问之一。'));
        const steps = el('details', undefined, 'more');
        steps.append(el('summary', '查看全部 ' + parts.length + ' 个小问'));
        for (const [label, difficulty, reason] of parts) {
          steps.append(el('p', label + ' · ' + difficulty + '/10　' + reason));
        }
        item.append(steps);
        box.append(item);
      }
    });
    return box;
  }

  function eeInsights(data, ratings) {
    const section = el('section', undefined, 'ee-analysis ee-insights');
    const groups = EEReport.groups(data, ratings);
    const [circuit, qm] = data.options;
    const gaps = circuit.scores.map((value, i) => value - qm.scores[i]);
    const largest = gaps.reduce((a, b) => Math.abs(a) >= Math.abs(b) ? a : b);
    const year = data.comparisonYears[gaps.indexOf(largest)];
    section.append(el('h2', '新制 · 命题分析'),
      el('p', '所选区间内，电路组合难度较低的有 ' + gaps.filter(g => g < 0).length +
        ' 年，量子组合较低的有 ' + gaps.filter(g => g > 0).length + ' 年。差距最大的是 ' + year +
        ' 年，两种组合相差 ' + Math.abs(largest).toFixed(2) + ' / 10。站内难度不能换算成得分。', 'ee-note'),
      el('p', '2021–2025 年数学和电磁各占 300 分，选考占 200 分。2024 年电路要联立匹配条件并筛选可行根，量子第 1 题有 14 个填空，后面的混合角取决于前面的本征矢。选科时可对照自己更容易在哪一步出错。'));
    if (data.start <= 2018) section.append(el('p', '2016–2018 年为 240 分钟，数学、电磁各 3 题。2019 年起已收录试卷为 160 分钟，两科各 2 题。2020 年缺卷，比较频率时应考虑题量变化。'));
    section.append(el('p', '每题按主要解法归一组。出现年数按有卷年份去重，近 5 年包含近 3 年。难度按大题等权平均。展开查看解题关键与逐小问评分。' +
      (data.start > 2018 ? '切换到近 10 年可对照更早试卷。' : '')));
    const tabs = el('div', undefined, 'ee-subjects');
    const list = el('div');
    section.append(tabs, list);
    for (const subject of data.examSubjects) {
      const id = subject.rows[0].examSubject;
      const button = el('button', subject.name);
      button.type = 'button';
      button.onclick = () => {
        for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === button));
        list.replaceChildren(el('p', EEReport.trends[id], 'ee-note'), ...groups.filter(g => g.subject === id).map(patternRow));
      };
      tabs.append(button);
    }
    const selected = data.examSubjects.findIndex(s => s.rows[0].examSubject === data.choice);
    tabs.children[Math.max(0, selected)].click();
    return section;
  }

  function eraControls(index, ratings) {
    const controls = $('eras');
    controls.replaceChildren();
    controls.hidden = school.value !== 'science-tokyo';
    span.disabled = false;
    if (controls.hidden) return;
    const combined = major.value === combinedEE;
    if (combined) span.value = '0';
    span.disabled = combined;
    const labels = ['只看新制', '只看旧制', '新旧合看'];
    for (const [i, option] of Array.from(major.options).entries()) {
      const button = el('button', labels[i]);
      button.title = option.text;
      button.type = 'button';
      button.setAttribute('aria-pressed', String(option.selected));
      button.onclick = () => {
        if (option.selected) return;
        major.value = option.value;
        span.value = '0';
        render(index, ratings);
        controls.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      };
      controls.append(button);
    }
  }

  function historyPanel(data, ratings) {
    const section = el('section', undefined, 'ee-insights ee-history');
    const groups = EEHistory.groups(data, ratings);
    section.append(el('h2', '旧制 · 分科命题分析'),
      el('p', '按小问内容归类，题号沿用原卷。频率只计算当前区间内收录该科的年份，部分卷缺题不能说明当年未考。数学 A/B 合并统计，选答规则见历年说明。'));
    const tabs = el('div', undefined, 'ee-subjects');
    const list = el('div');
    section.append(tabs, list);
    for (const subject of new Set(groups.map(g => g.subject))) {
      const items = groups.filter(g => g.subject === subject);
      const button = el('button', subject + ' · ' + items.reduce((n, g) => n + g.rows.length, 0));
      button.type = 'button';
      button.onclick = () => {
        for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === button));
        list.replaceChildren();
        if (data.start <= 1990) list.append(el('p', EEHistory.trends[subject], 'ee-note'));
        list.append(...items.map(patternRow));
      };
      tabs.append(button);
    }
    tabs.firstChild?.click();
    return section;
  }

  function eraSummary(data, combined) {
    const section = el('section', undefined, 'ee-periods');
    const rules = el('details', undefined, 'more');
    rules.open = combined;
    rules.append(el('summary', '科目、时长与选答规则的变化'));
    for (const [first, last, rule] of EEHistory.periods) {
      const years = data.years.filter(y => y.year >= first && y.year <= last);
      if (!years.length) continue;
      const line = el('p');
      line.append(el('strong', first + '–' + last), '　' + rule);
      rules.append(line);
    }
    section.append(rules);
    if (combined) {
      section.append(el('h2', '跨制度真题对比'),
        el('p', '2016 年起从理工学研究科两专攻转为工学院电气电子系。电路由必答改为选考，旧制电气物性中的部分考法也出现在新制量子题中。'));
      for (const [oldId, newId, title, note] of EEHistory.pairs) {
        const ids = [oldId, newId].map(id => 'science-tokyo-ee-' + id);
        const query = new URLSearchParams({ q: ids.join(','), school: school.value });
        section.append(link(title + ' · ' + oldId.slice(0, 4) + ' 与 ' + newId.slice(0, 4) + ' ↗', 'compare.html?' + query), el('p', note));
      }
    }
    return section;
  }

  function render(index, ratings, choice) {
    eraControls(index, ratings);
    const combined = major.value === combinedEE;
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
      const note = el('p', combined
        ? '合看覆盖全部年份。下方总数与高频考点合并计算，命题分析按新旧制度分别统计。平均题目难度不代表选答后的整卷难度。'
        : '按实施年统计。2016 年起为工学院电气电子系，2015 年及以前为理工学研究科旧制。');
      if (years.some(y => y.partial)) note.append(' 标为「部分收录」的年份只计已收录题目。');
      $('summary').append(note);
    }
    $('summary').append(metrics, nav);
    if (id === 'science-tokyo') {
      $('summary').append(eraSummary(data, combined));
      const period = i => analyze(index, ratings, records, id, major.options[i].value, 0);
      const modern = combined ? period(0) : data;
      const old = combined ? period(1) : data;
      if (modern.options.length) $('summary').append(eeInsights(modern, ratings));
      if (old.end <= 2015 && old.total.rated === old.total.rows.length) $('summary').append(historyPanel(old, ratings));
    }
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
      if (school.value === 'science-tokyo') names.push(combinedEE);
      major.replaceChildren(...names.map(n => new Option(n, n)));
      if (names.includes(preferred)) major.value = preferred;
      render(index, ratings, choice);
    }
    school.onchange = () => updatePrograms();
    major.onchange = () => {
      if (school.value === 'science-tokyo') span.value = '0';
      render(index, ratings);
    };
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
