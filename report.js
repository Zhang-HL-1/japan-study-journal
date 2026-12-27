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

  function partBar(stats) {
    const track = el('span', undefined, 'part-bar');
    track.setAttribute('role', 'img');
    track.setAttribute('aria-label', ['低于 4 分', '4 至不足 6 分', '6 分及以上'].map((label, i) =>
      label + ' ' + stats.counts[i] + ' 问').join('，'));
    for (const count of stats.counts) {
      const segment = el('span');
      segment.style.width = (100 * count / stats.total) + '%';
      track.append(segment);
    }
    return track;
  }

  function hardQuestion(part) {
    const { row, label, score, reason } = part;
    const a = link('', TopicIndex.practiceURL(row, {}));
    const partLabel = row.p.startsWith('hokkaido-joele-') ? label : row.reference && /^\(.*\)$/.test(label) ? label : '（' + label + '）';
    a.append(el('strong', row.year + ' · ' + (row.reference || (/^(waseda-eps|utokyo-ee)-/.test(row.p) ? row.n : row.t.split('：')[0] + ' ' + eeNumber(row))) +
      partLabel + ' · ' + score + '/10 ↗'), el('span', reason));
    return a;
  }

  function difficultyRow(name, group, index, ratings) {
    const useParts = ['keio', 'sophia', 'hokkaido', 'uec', 'kobe', 'tohoku', 'science-tokyo', 'waseda', 'utokyo', 'osaka', 'kyushu', 'nagoya', 'nitech'].includes(school.value) ||
      group.rows.every(row => row.p.startsWith('tus-electrical-'));
    const stats = useParts && EEReport.distribution(group.rows, ratings);
    if (!stats?.total) return groupRow(name, score(group), group.mean / 10, group, index);
    return groupRow(name, '最高 ' + stats.peak + '/10', null, group, index, stats);
  }

  function subjectComparison(data) {
    const section = el('section', undefined, 'ee-comparison');
    section.append(el('h3', '选考科目难度 · 满分 10 分'),
      el('p', '只比较选考科目。2021–2025 年选考占 200/800 分，计入必答科目后，组合分差只有单科差距的四分之一。'));
    const table = el('table');
    table.setAttribute('aria-label', '逐年比较电路与量子／物性科目难度');
    const header = table.createTHead().insertRow();
    for (const label of ['实施年', '电路', '量子／物性', '相差']) header.append(el('th', label));
    const body = table.createTBody();
    for (const { year, circuit, qm, gap, close } of EEReport.comparisons(data)) {
      const row = body.insertRow();
      row.append(el('th', year), el('td', circuit.toFixed(2)), el('td', qm.toFixed(2)),
        el('td', gap.toFixed(2) + (close ? ' ≈' : ''), close ? '' : 'wide-gap'));
    }
    section.append(table, el('p', '≈ 相差不超过 0.20 分，可视作接近。评分来自单一评分者，0.20 是阅读参考，未经统计校准。科目均分按年份等权计算。'));
    return section;
  }

  function groupRow(label, value, fraction, group, index, stats) {
    const details = el('details');
    const head = el('summary');
    const body = el('div', undefined, 'row-body');
    head.append(el('strong', label), el('b', value), stats ? partBar(stats) : bar(fraction));
    if (stats) head.append(el('span', '≥6 分 ' + stats.hard.length + '/' + stats.total +
      (['keio', 'sophia', 'hokkaido', 'uec', 'kobe', 'tohoku', 'nagoya', 'nitech'].includes(school.value) ? ' 问（' + Math.round(100 * stats.hard.length / stats.total) + '%）' : ' 问') + ' · 大题均分 ' + group.mean.toFixed(1), 'part-summary'));
    head.append(
      el('small', group.rows.length + ' 题 · 已练 ' + group.done + ' · 已评分 ' + group.rated));
    details.append(head, body);
    details.addEventListener('toggle', () => {
      if (!details.open || body.childElementCount) return;
      if (stats?.hard.length) {
        body.append(el('p', '难度 ≥6 分的小问 · 从高到低'));
        for (const part of stats.hard) body.append(hardQuestion(part));
        body.append(el('p', '全部题目'));
      }
      for (const rule of group.rules || []) body.append(el('p', rule));
      if (group.topic && group.years >= 2 && !['uec', 'sophia'].includes(school.value)) {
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
      panel.id = 'ee-choice';
      panel.append(el('h2', '选考组合'), el('p', '数学、电磁气学必答。选择一门选考科目，查看对应的题目与考点。'));
    }
    const buttons = el('div');
    for (const option of [{ id: '', name: '全部题目' }, ...options]) {
      const button = el('button');
      button.type = 'button';
      button.value = option.id;
      button.setAttribute('aria-pressed', String(option.id === (data.choice || '')));
      const hint = option.id ? '科目均分 ' + (bySubject ? option.mean : option.subjectMean).toFixed(2) + ' / 10'
        : (tus ? '全部科目' : eps ? '查看三科' : '含两门选考');
      button.append(el('strong', option.name), el('small', hint));
      if (tus && option.id) button.append(el('small', option.count + ' 年有评分'));
      button.onclick = () => {
        onSelect(option.id);
        document.querySelector('.ee-options button[aria-pressed="true"]').focus({ preventScroll: true });
      };
      buttons.append(button);
    }
    panel.append(buttons, bySubject ? el('p', '科目均分按各年科目难度等权计算。选中科目只筛选练习，不代表可以单科应试。') : subjectComparison(data));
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
    if (row.reference) return row.reference;
    if (/^(waseda-eps|utokyo-ee)-/.test(row.p) || row.q.endsWith('-fragment')) return row.n;
    if (row.q === 'science-tokyo-ee-2008-kairo-q3') return '原题 2、3';
    return '第 ' + row.n.normalize('NFKC').replace('.', '') + ' 题';
  }

  function patternRow(group) {
    const box = el('details');
    const head = el('summary');
    const earlier = group.earlier ? ' · 更早 ' + group.earlier : '';
    head.append(el('strong', group.name), el('b', group.rows.length + ' 题 · ' + (group.mean === null ? '未评分' : group.mean.toFixed(1) + '/10')),
      el('small', group.frequency || '近 3 年 ' + group.recent + ' · 近 5 年 ' + group.five + earlier));
    box.append(head);
    box.addEventListener('toggle', () => {
      if (!box.open || box.children.length > 1) return;
      box.append(el('p', group.note, 'ee-note'));
      const pair = group.pair || [group.rows[0], group.rows.find(r => r.year !== group.rows[0].year) || group.rows[1]];
      if (pair[1]) {
        const query = new URLSearchParams({ q: pair.map(r => r.q).join(','), school: school.value });
        box.append(link('对比 ' + pair.map(r => r.year + ' 年' + eeNumber(r)).join(' 与 ') + ' ↗', 'compare.html?' + query));
      }
      for (const { row, parts } of group.questions) {
        const item = el('article');
        const title = group.historical ? group.subject + ' ' + eeNumber(row)
          : row.reference || /^(waseda-eps|utokyo-ee)-/.test(row.p) || row.p.startsWith('tus-electrical-') ? eeNumber(row) + ' · ' + row.t : row.t;
        const mark = Number.isFinite(row.score) ? row.score.toFixed(1) + '/10' : '未评分';
        item.append(link(row.year + ' · ' + title + '　' + mark + ' ↗', TopicIndex.practiceURL(row, {})));
        if (!parts.length) {
          item.append(el('p', row.unrated));
          box.append(item);
          continue;
        }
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

  function subjectTabs(section, data, options, show, initial) {
    if (!data.choice) {
      const tabs = el('div', undefined, 'ee-subjects');
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', '切换命题解读科目');
      for (const subject of options) {
        const button = el('button', subject.name);
        button.type = 'button';
        button.onclick = () => {
          for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === button));
          show(subject.id);
        };
        tabs.append(button);
      }
      section.append(tabs);
      tabs.children[initial].click();
    } else {
      section.append(el('h3', data.examSubjects[0].name));
      show(data.choice);
    }
  }

  function tusInsights(data, ratings) {
    const section = el('section', undefined, 'ee-insights tus-analysis');
    const intl = data.track === '留学生入试';
    section.append(el('h2', '东理工学电气 · ' + data.track));
    appendDistribution(section, data, ratings);
    const caveats = [];
    if (!intl && data.start > 2010) caveats.push('切换到全部年份可查看早期的英语和电气通信题。');
    if (!intl && data.start === 2016 && data.end === 2025) caveats.push('近十年仅有 2016、2021、2023–2025 五份卷，年份间存在空档。');
    if (intl) caveats.push('仅有 2024、2025 两年样本，不能据此推断固定题型。');
    if (data.total.rows.some(r => r.unrated)) caveats.push('1997 年卡诺图残题保留练习入口，不计入难度。');
    if (data.total.rows.some(r => r.q === 'tus-electrical-2007-general-denjiki-q2')) {
      caveats.push('2007 年电磁第 2 题的三项示例任选一项，小问分布展示全部选项。');
    }
    section.append(el('p', '按主要解法分组，频率只计算当前入试中收录该科的年份。' + caveats.join('')));
    const groups = TUSReport.groups(data, ratings);
    const list = el('div');
    function show(id) {
      list.replaceChildren();
      const note = (intl ? TUSReport.intl : TUSReport.general)[id];
      const old = !intl && data.start <= 2008 && TUSReport.earlier[id];
      list.append(el('p', note + (old ? ' ' + old : ''), 'ee-note'));
      const comparisons = el('details', undefined, 'more tus-pairs');
      comparisons.append(el('summary', '同年对比 · 一般入试与留学生入试'));
      for (const [subject, year, title, a, b, text] of TUSReport.pairs) {
        if (subject !== id || !data.years.some(y => y.year === year)) continue;
        const prefix = 'tus-electrical-' + year;
        const query = new URLSearchParams({ school: 'tus', q: prefix + '-general-' + a + ',' + prefix + '-intl-' + b });
        comparisons.append(link(year + ' · ' + title + ' ↗', 'compare.html?' + query), el('p', text));
      }
      if (comparisons.childElementCount > 1) list.append(comparisons);
      list.append(...groups.filter(g => g.subject === id).map(patternRow));
    }
    subjectTabs(section, data, data.tus, show, 0);
    section.append(list);
    return section;
  }

  function epsInsights(data, ratings) {
    const section = el('section', undefined, 'ee-insights eps-analysis');
    section.append(el('h2', '早大 EPS · 命题分析'));
    appendDistribution(section, data, ratings);
    section.append(el('p', '力学包含经典力学和量子力学。每道题按主要解法归一组，分段统计出现年数与有卷年数。展开可对比同类原题、查看小问难点。'));
    const groups = EPSReport.groups(data, ratings);
    const list = el('div');
    const show = id => {
      list.replaceChildren();
      for (const period of EPSReport.periods) {
        if (data.years.some(y => y.year >= period.start && y.year <= period.end)) {
          const note = el('p', undefined, 'ee-note');
          note.append(el('strong', period.label + '　'), EPSReport.trends[id][period.id]);
          list.append(note);
        }
      }
      list.append(...groups.filter(g => g.subject === id).map(patternRow));
    };
    subjectTabs(section, data, data.eps, show, data.eps.length - 1);
    section.append(list);
    return section;
  }

  function utokyoInsights(data, ratings) {
    const section = el('section', undefined, 'ee-insights ut-analysis');
    section.append(el('h2', '东大电气系 · 命题分析'));
    appendDistribution(section, data, ratings);
    const groups = UTokyoReport.groups(data, ratings);
    const modern = groups.filter(g => g.split.length);
    if (modern.length) {
      section.append(el('h3', '六题卷 · 两部分的难点分布'),
        el('p', '各格显示「难度 ≥6 分的小问数 / 该部分小问数」。按题号汇总当前范围内的六题卷，两个部分的小问数量和配分可能不同。'));
      const table = el('table');
      table.setAttribute('aria-label', '六题卷两部分高难小问数');
      const header = table.createTHead().insertRow();
      for (const text of ['题号', 'Ⅰ', 'Ⅱ']) header.append(el('th', text));
      const body = table.createTBody();
      for (const group of modern) {
        const row = body.insertRow();
        row.append(el('th', group.name.split(' · ')[0]));
        for (const part of group.split) {
          const cell = el('td', part.label);
          cell.append(el('strong', part.hard + ' / ' + part.count));
          row.append(cell);
        }
      }
      section.append(table);
      section.classList.add('ee-comparison');
    }
    const ids = new Set(data.total.rows.map(r => r.q));
    const links = el('details', undefined, 'more ut-bridges');
    links.append(el('summary', '跨卷型对比 · 从十题卷到六题卷'));
    for (const [, old, recent, title, note] of UTokyoReport.bridges) {
      const pair = [old, recent].map(key => 'utokyo-ee-' + key);
      if (!pair.every(id => ids.has(id))) continue;
      const query = new URLSearchParams({ school: 'utokyo', q: pair.join(',') });
      links.append(link(title + ' · ' + old.slice(0, 4) + ' 与 ' + recent.slice(0, 4) + ' ↗', 'compare.html?' + query), el('p', note));
    }
    if (links.childElementCount > 1) section.append(links);
    appendPatterns(section, data, groups);
    return section;
  }

  function osakaInsights(data, ratings) {
    const section = el('section', undefined, 'ee-insights osaka-analysis');
    section.append(el('h2', '阪大电气 · 命题分析'));
    appendDistribution(section, data, ratings);
    if (data.tagged < data.total.rows.length) {
      section.append(el('p', '仅有物理大类标签的旧题计入练习和难度，在下方「电磁能源与等离子体」中单列解法，不计入细分考点。'));
    }
    const pairs = OsakaReport.combinations(data);
    if (pairs.length) {
      const panel = el('details', undefined, 'more ee-comparison');
      panel.open = data.years.length === 1;
      panel.append(el('summary', '2026 · 电磁与回路的六种选法'),
        el('p', '只比较所选两道题，数学三题均必答。≥6 分的小问按数量统计，未按配分加权。点击组合可并排查看原题。'));
      const table = el('table');
      const head = table.createTHead().insertRow();
      for (const label of ['选题', '≥6 分', '最高难度']) head.append(el('th', label));
      const body = table.createTBody();
      for (const pair of pairs) {
        const stats = EEReport.distribution(pair, ratings);
        const query = new URLSearchParams({ school: 'osaka', q: pair.map(r => r.q).join(',') });
        const cell = el('td');
        cell.append(link(pair.map(r => r.n.replace('電磁理論', '电磁').replace('電気電子回路', '回路')).join(' + ') + ' ↗', 'compare.html?' + query));
        body.insertRow().append(cell, el('td', stats.hard.length + ' / ' + stats.total), el('td', stats.peak + '/10'));
      }
      panel.append(table);
      section.append(panel);
    }
    const ids = new Set(data.total.rows.map(row => row.q));
    const bridges = el('details', undefined, 'more ut-bridges');
    bridges.append(el('summary', '对照旧基础卷与 2026 合卷'));
    for (const [old, current, title, note] of OsakaReport.bridges) {
      const pair = [old, current].map(key => 'osaka-ee-' + key);
      if (!pair.every(id => ids.has(id))) continue;
      const query = new URLSearchParams({ school: 'osaka', q: pair.join(',') });
      bridges.append(link(title + ' · ' + old.slice(0, 4) + ' 与 2026 ↗', 'compare.html?' + query), el('p', note));
    }
    if (bridges.childElementCount > 1) section.append(bridges);
    appendPatterns(section, data, OsakaReport.groups(data, ratings));
    return section;
  }

  function kyushuInsights(data, ratings) {
    const section = el('section', undefined, 'ee-insights kyushu-analysis');
    section.append(el('h2', '九大电气电子 · 命题分析'));
    appendDistribution(section, data, ratings);
    if (data.years.some(y => y.year <= 2007)) {
      section.append(el('p', '1999–2007 年按入学年度计。A–H 是本站跨年科目标识，旧卷卷首的 A、B 分别指电磁气学和计算机工学。英语不计入难度。'));
    }
    const table = el('table');
    const head = table.createTHead().insertRow();
    for (const label of ['入学年', '向量分析', '概率统计']) head.append(el('th', label));
    const body = table.createTBody();
    for (const year of data.years) {
      if (year.year < 2022) continue;
      const pair = ['vec', 'prob'].map(code => year.rows.find(r => KyushuReport.directions.get(r.q).code === code));
      if (!pair.every(Boolean)) continue;
      const tr = body.insertRow();
      const query = new URLSearchParams({ school: 'kyushu', q: pair.map(r => r.q).join(',') });
      const th = el('th');
      th.append(link(year.year + ' ↗', 'compare.html?' + query));
      tr.append(th);
      for (const row of pair) {
        const stats = EEReport.distribution([row], ratings);
        tr.append(el('td', stats.peak + ' 分 · ' + stats.hard.length + '/' + stats.total));
      }
    }
    if (body.rows.length) {
      const box = el('details', undefined, 'more ee-comparison');
      box.open = true;
      box.append(el('summary', '数学二选一 · 2022 年起'), el('p', '每格显示最高小问难度和达到 6 分的小问数／总数。点击年份并排看两题。'), table);
      section.append(box);
    }
    const selectedPair = data.pairs.find(p => p.id === data.choice);
    if (selectedPair) {
      const subjects = selectedPair.subjects.map(id => data.tracks.find(t => t.id === id));
      const compare = el('details', undefined, 'more ee-comparison kyushu-subjects');
      compare.open = data.years.length <= 5;
      compare.append(el('summary', '两科逐年对比 · ' + subjects.map(s => s.name).join(' 与 ')),
        el('p', '每格显示最高小问难度和达到 6 分的小问数／总数。点击数字可练该科当年最难小问所在的大题。科内可选题也计入。'));
      const grid = el('table');
      const header = grid.createTHead().insertRow();
      for (const text of ['入学年', ...subjects.map(s => s.id.toUpperCase())]) header.append(el('th', text));
      const rows = grid.createTBody();
      for (const year of data.years) {
        const tr = rows.insertRow();
        tr.append(el('th', year.year));
        for (const subject of subjects) {
          const questions = year.rows.filter(r => r.direction === subject.id);
          const stats = EEReport.distribution(questions, ratings);
          const peak = questions.find(q => ratings[q.p].questions[q.q].parts.some(part => part[1] === stats.peak));
          const cell = el('td');
          cell.append(link(stats.peak + ' 分 · ' + stats.hard.length + '/' + stats.total, TopicIndex.practiceURL(peak, {})));
          tr.append(cell);
        }
      }
      compare.append(grid);
      section.append(compare);
    }
    const ids = new Set(data.total.rows.map(row => row.q));
    const links = el('details', undefined, 'more ut-bridges');
    links.append(el('summary', '跨年对比 · 同一考点怎么变'));
    for (const [old, recent, title, note] of KyushuReport.bridges) {
      const pair = [old, recent].map(key => 'kyushu-isee-ee-' + key);
      if (!pair.every(id => ids.has(id))) continue;
      const query = new URLSearchParams({ school: 'kyushu', q: pair.join(',') });
      links.append(link(title + ' · ' + old.slice(0, 4) + ' 与 ' + recent.slice(0, 4) + ' ↗', 'compare.html?' + query), el('p', note));
    }
    if (links.childElementCount > 1) section.append(links);
    section.append(el('p', '下方各组的年份分母只算收录该科的年份。科内选答题也保留，频率表示出题情况。'));
    appendPatterns(section, data, KyushuReport.groups(data, ratings));
    return section;
  }

  function appendPatterns(section, data, groups) {
    section.append(el('h3', '按解法看真题'), el('p', '每题只归入一个方向。展开可看解题思路、逐小问难度与原题对比。'));
    for (const direction of data.tracks) {
      const items = groups.filter(g => g.subject === direction.id);
      if (!items.length) continue;
      if (groups.length > 6) {
        const box = el('details', undefined, 'more ut-direction');
        const count = items.reduce((sum, group) => sum + group.rows.length, 0);
        box.append(el('summary', direction.name + ' · ' + count + ' 题'), ...items.map(patternRow));
        section.append(box);
      } else section.append(...items.map(patternRow));
    }
  }

  function directionControls(data, periods, select) {
    const section = el('section', undefined, 'ut-controls');
    if (school.value === 'osaka' && data.comparisonYears.some(y => y >= 2011 && y <= 2025)) {
      section.append(el('p', '2011–2025 共通基础卷均为数学五选三，电磁理论与电气电子回路合计四选二。专业卷规则按入学年度分列。'));
    }
    for (const period of periods) {
      if (data.comparisonYears.some(y => y >= period.start && y <= period.end)) {
        if (school.value === 'osaka' && major.value.includes('基礎科目共通')) continue;
        const note = el('p');
        note.append(el('strong', period.label + '　'), period.rule);
        section.append(note);
      }
    }
    if (school.value === 'kyushu') {
      if (data.comparisonYears.some(y => y >= 2022)) section.append(el('p', '2022 年起数学前两题必答，向量分析与概率统计二选一。'));
      if (data.pairs.length) {
        const label = el('label', '按专业组合查看');
        const picker = el('select', undefined, 'kyushu-pair');
        picker.add(new Option('选择两门专业科目', ''));
        for (const pair of data.pairs) {
          const text = pair.subjects.map(id => data.tracks.find(t => t.id === id).name).join(' + ');
          const scope = 'gh'.includes(pair.subjects[1]) ? '系统专攻' : pair.subjects[1] === 'e' ? '器件专攻' : '两专攻均可';
          const optionText = pair.early ? '1999–2007 · ' + scope + ' · ' + text : text;
          picker.add(new Option(optionText, pair.id, false, pair.id === data.choice));
        }
        picker.onchange = () => {
          select(picker.value);
          document.querySelector('.kyushu-pair').focus({ preventScroll: true });
        };
        label.append(picker);
        section.append(label, el('p', '组合只统计允许这样选的年份和两门专业科目，包含科内备选题。数学单独查看。1999–2007 年还需另答电气回路，不计入选科对比。'));
      }
      section.append(el('h3', '按原卷科目筛选'));
    } else section.append(el('h3', '按题目方向筛选'), el('p', '按题目内容归类，仅用于筛选真题，不代表原卷选答组合。'));
    const buttons = el('div', undefined, 'ee-subjects');
    for (const item of [{ id: '', name: school.value === 'kyushu' ? '全部科目' : '全部方向' }, ...data.tracks]) {
      const button = el('button', item.name + (item.count ? ' · ' + item.count : ''));
      button.type = 'button';
      button.value = item.id;
      button.setAttribute('aria-pressed', String((data.choice || '') === item.id));
      button.onclick = () => {
        select(item.id);
        document.querySelector('.ut-controls [aria-pressed=true]').focus({ preventScroll: true });
      };
      buttons.append(button);
    }
    section.append(buttons);
    return section;
  }

  function periodButtons(index, ratings, choice, selected, periods) {
    const buttons = el('div', undefined, 'ee-subjects eps-periods');
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', '按卷型和选答规则查看');
    const choices = [{ id: '', label: '全部时期' }, ...periods];
    for (const period of choices) {
      const button = el('button', period.label);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(selected ? period.id === selected.id : !period.id && span.value === '0'));
      button.onclick = () => {
        span.value = '0';
        render(index, ratings, choice, period.id);
        document.querySelector('.eps-periods [aria-pressed=true]').focus({ preventScroll: true });
      };
      buttons.append(button);
    }
    return buttons;
  }

  function appendDistribution(section, data, ratings) {
    const stats = EEReport.distribution(data.total.rows, ratings);
    if (stats.total) {
      const overview = el('div', undefined, 'ee-note part-overview');
      overview.append(el('strong', stats.total + ' 个小问中，' + stats.hard.length + ' 问达到 6 分及以上'),
        partBar(stats));
      const legend = el('div', undefined, 'part-legend');
      ['低于 4 分', '4 至不足 6 分', '6 分及以上'].forEach((label, i) => {
        const entry = el('div');
        entry.append(el('small', label), el('strong', stats.counts[i] + ' 问'));
        legend.append(entry);
      });
      overview.append(legend);
      if ((data.tus.length || data.tracks.length) && !stats.hard.length) {
        overview.append(el('strong', '本组最高难度 ' + stats.peak + '/10'));
        const peaks = data.total.rows.flatMap(row => (ratings[row.p].questions[row.q]?.parts || [])
          .filter(part => part[1] === stats.peak).map(([label, score, reason]) => ({ row, score, label, reason })));
        for (const part of peaks.slice(0, 2)) overview.append(hardQuestion(part));
      } else {
        for (const part of stats.hard.filter(p => p.score === stats.peak)) overview.append(hardQuestion(part));
      }
      section.append(overview);
    }
    section.append(el('p', '6 分起通常需要额外处理边界、状态或参数条件。小问按数量统计，不代表配分。展开下方年份或科目可查看难点，点击小问进入对应大题。'));
  }

  function eeInsights(data, ratings) {
    const section = el('section', undefined, 'ee-analysis ee-insights');
    const groups = EEReport.groups(data, ratings);
    section.append(el('h2', '新制 · 命题分析'));
    appendDistribution(section, data, ratings);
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
    controls.setAttribute('aria-label', '考试制度');
    controls.hidden = school.value !== 'science-tokyo';
    const hideProgram = !controls.hidden || ['kyushu', 'tohoku', 'kobe', 'uec', 'hokkaido', 'sophia', 'keio', 'nagoya', 'nitech'].includes(school.value);
    major.closest('label').hidden = hideProgram;
    document.querySelector('.filters').classList.toggle('ee-filters', hideProgram);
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

  function appendFoldableRows(section, rows, noun) {
    const limit = 5;
    section.append(...rows.slice(0, limit));
    if (rows.length <= limit) return;
    const extra = el('div');
    extra.id = 'extra-' + section.id;
    extra.hidden = true;
    extra.append(...rows.slice(limit));
    const label = '展开其余 ' + (rows.length - limit) + ' 个' + noun;
    const toggle = el('button', label, 'topic-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', extra.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const expand = extra.hidden;
      extra.hidden = !expand;
      toggle.textContent = expand ? '收起其余' + noun : label;
      toggle.setAttribute('aria-expanded', String(expand));
      if (expand) {
        extra.querySelector('summary').focus({ preventScroll: true });
      } else {
        for (const row of extra.querySelectorAll('details[open]')) row.open = false;
        toggle.focus({ preventScroll: true });
        toggle.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
    section.append(extra, toggle);
  }

  function tohoku(index, ratings, records, requested) {
    const { periods, periodOf, slots, slotOf, combinations } = TohokuReport;
    const mode = ['new', 'old'].includes(requested) ? requested : 'all';
    const query = new URLSearchParams(location.search);
    const url = new URLSearchParams({ school: 'tohoku', period: mode });
    const controls = $('eras');
    controls.hidden = false;
    for (const [id, label] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
      const button = el('button', label);
      button.setAttribute('aria-pressed', mode === id);
      button.onclick = () => render(index, ratings, null, id);
      controls.append(button);
    }
    const summary = $('summary');
    $('status').textContent = major.value + '。2024 年 2 月仍分两册，8 月改为合卷。2017–2020 年的两册均缺卷首，仅比较已收录题目。各阶段独立统计，未核实官方配分，不折算整卷分。';
    const nav = el('div', undefined, 'related');
    nav.append(link('2027 年 4 月一般选拔 · 六选三，150 分钟 ↗',
      'https://www.eng.tohoku.ac.jp/media/files/pdf/admission/grad/1_m1_r0904.pdf#page=15'),
      link('历年原卷 ↗', 'past-papers.html?school=tohoku'), link('知识点热力图 ↗', 'topics.html?school=tohoku'));
    summary.append(nav);
    const bank = index.questions.filter(r => r.p.startsWith('tohoku-ee-'));
    if (mode !== 'new') {
      summary.append(el('p', '旧卷按现有题库归档。2005.02 卷首写「電気系・物理情報系群」，2008.08 为「電気・通信工学専攻」「電子工学専攻」，2021.03 已列现三专攻。仅据卷首不能确定更名时间。'));
    }
    for (const period of periods) {
      const { id, title, rule, size, choose, note } = period;
      if (mode !== 'all' && (mode === 'new') !== (id === 'new')) continue;
      const questions = bank.filter(r => periodOf(r.p) === id);
      const fields = slots(period);
      const section = el('section', undefined, 'tohoku-era');
      section.id = 'tohoku-' + id;
      const filter = el('div', undefined, 'tohoku-filter');
      const picker = el('select');
      picker.add(new Option('全部出题方向', ''));
      for (const s of fields) picker.add(new Option(s.name, s.book + s.number));
      function addChoices(select, book, n) {
        for (const digits of combinations(n, choose)) {
          const names = [...digits].map(d => fields.find(s => s.book === book && s.number === d).name.split(' · ')[1]);
          select.add(new Option((book || '选答') + ' ' + digits + ' · ' + names.join(' + '), digits));
        }
      }
      function addFilter(select, label, key) {
        const wrap = el('label', label);
        select.id = id + '-' + key;
        wrap.append(select);
        filter.append(wrap);
        if ([...select.options].some(o => o.value === query.get(select.id))) select.value = query.get(select.id);
        if (select.value) url.set(select.id, select.value);
        select.onchange = () => {
          const next = new URLSearchParams(url);
          next.set(select.id, select.value);
          history.replaceState(null, '', '?' + next);
          render(index, ratings, null, mode);
          $(select.id).focus({ preventScroll: true });
        };
      }
      if (choose) addChoices(picker, size ? '基础' : '', 6);
      addFilter(picker, choose ? (size ? '单科或基础二题组合' : '单科或三题组合') : '按题号查看', 'subject');
      const pair = size && /^\d{2}$/.test(picker.value);
      const second = el('select');
      if (pair) {
        addChoices(second, '专门', size);
        addFilter(second, '专门二题组合', 'second');
      }
      const selected = new Set(fields.filter(s => {
        if (!picker.value) return true;
        if (pair) return (s.book === '基础' ? picker : second).value.includes(s.number);
        return size ? picker.value === s.book + s.number : picker.value.includes(s.number);
      }).map(s => s.book + s.number));
      const sample = questions.filter(q => selected.has(slotOf(q)));
      const data = analyze({ ...index, questions: sample }, ratings, records, 'tohoku', major.value, 0);
      const { total, years } = data;
      const date = r => r.p.slice(10, 17);
      total.rows.sort((a, b) => date(b).localeCompare(date(a)));
      for (const row of total.rows) row.reference = date(row).slice(-2) + ' 月 · ' + slotOf(row) + ' · ' + row.t;
      const sessions = [...new Set(total.rows.map(date))];
      const dist = EEReport.distribution(total.rows, ratings);
      section.append(el('h2', title), el('p', rule), filter,
        el('p', years.length + ' 年 · ' + sessions.length + ' 场 · ' + data.papers + ' 册 · ' + total.rows.length +
          ' 题 · 已练 ' + total.done + ' 题 · 已评分 ' + total.rated + ' 题 / ' + dist.total + ' 小问', 'tohoku-count'));
      if (total.rated !== total.rows.length) section.append(el('p', '部分评分缺失，分布只计已评分小问。'));
      else if (!picker.value) section.append(el('p', note, 'ee-note'));
      if (picker.value && dist.hard.length) {
        const peak = dist.hard[0];
        const example = el('div', undefined, 'row-body');
        example.append(hardQuestion(peak));
        section.append(el('p', '所选题目中，' + dist.hard.length + '/' + dist.total + ' 问达到 6 分。最高难度实例'), example);
      }
      const comparison = el('details', undefined, 'more ee-comparison');
      comparison.append(el('summary', '按场比较各题难度 · 点击分数看原题'),
        el('p', '列为实施年月，数值为单道大题难度。单一评分体系下，相差不超过 0.2 分视为接近。'));
      for (let i = 0; i < sessions.length; i += 4) {
        const dates = sessions.slice(i, i + 4);
        const table = el('table');
        const header = table.createTHead().insertRow();
        header.append(el('th', '题号'), ...dates.map(d => el('th', d.replace('-', '.'))));
        const body = table.createTBody();
        for (const s of fields) {
          const rows = total.rows.filter(r => slotOf(r) === s.book + s.number);
          if (!rows.length) continue;
          const tr = body.insertRow();
          tr.append(el('th', s.name));
          for (const d of dates) {
            const r = rows.find(row => date(row) === d);
            const cell = tr.insertCell();
            if (Number.isFinite(r?.score)) cell.append(link(r.score.toFixed(2), TopicIndex.practiceURL(r, {})));
            else cell.textContent = '—';
          }
        }
        comparison.append(table);
      }
      section.append(comparison, el('h3', '分科命题与难点'),
        el('p', '小问占比由浅至深依次为低于 4 分、4 至不足 6 分、6 分及以上。展开查看题型、难问和原题。'));
      const subjects = el('div');
      subjects.id = id + '-fields';
      const subjectRows = [];
      for (const field of fields) {
        const rows = total.rows.filter(r => slotOf(r) === field.book + field.number);
        if (!rows.length) continue;
        const item = difficultyRow(field.name, SchoolReport.stats(rows), index, ratings);
        const topics = data.topics.filter(t => t.rows.some(r => rows.includes(r))).map(t =>
          [t.name, t.rows.filter(r => rows.includes(r)).length]).sort((a, b) => b[1] - a[1]);
        const intro = el('div', undefined, 'tohoku-method');
        intro.append(el('p', topics.slice(0, 3).map(([name, n]) => name + ' ' + n + '/' + rows.length + ' 题').join(' · ')),
          el('p', field.note));
        if (id !== 'new') {
          for (const r of [rows.at(-1), rows[0]]) {
            const part = ratings[r.p]?.questions[r.q]?.parts.at(-1);
            if (part) intro.append(el('p', date(r) + ' · ' + part[0] + '　' + part[2]));
          }
        }
        const pair = [rows[0], rows.at(-1)];
        const params = new URLSearchParams({ school: 'tohoku', q: pair.map(r => r.q).join(',') });
        intro.append(link('对比 ' + pair.map(date).join(' 与 ') + ' ↗', 'compare.html?' + params));
        item.querySelector('summary').after(intro);
        subjectRows.push(item);
      }
      appendFoldableRows(subjects, subjectRows, '方向');
      const columns = el('div', undefined, 'columns');
      const topics = el('section'), annual = el('section');
      topics.id = id + '-topics';
      annual.id = id + '-years';
      topics.append(el('h2', '高频考点'), el('p', '按实施年去重，展开查看月份和题号。同年多场分别计题。'));
      appendFoldableRows(topics, data.topics.map(t => {
        const item = groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
        const marks = [...new Set(t.rows.map(slotOf))];
        const dates = [...new Set(t.rows.map(date))];
        item.querySelector('strong').append(el('span', (choose ? '选答 ' : '题号 ') + marks.join(' / '), 'ee-badge'));
        const split = Math.floor(sessions.length / 2);
        const recent = dates.filter(d => sessions.indexOf(d) < split).length;
        item.querySelector('summary').after(el('p', '前 ' + (sessions.length - split) + ' 场出现 ' + (dates.length - recent) +
          ' 场，后 ' + split + ' 场出现 ' + recent + ' 场。' + dates.join('、')));
        return item;
      }), '考点');
      annual.append(el('h2', '历年题目难度'), el('p', '同年合计，展开定位高分小问。缺卷首的场次不估算整卷分。'));
      appendFoldableRows(annual, years.map(y => difficultyRow(y.year, { ...y, rules: [] }, index, ratings)), '年份');
      columns.append(topics, annual);
      section.append(subjects, columns);
      summary.append(section);
    }
    history.replaceState(null, '', '?' + url);
  }

  function nitech(index, ratings, records, requested) {
    const { periods, sample } = NitechReport;
    const options = [...periods, { id: 'all', label: '全部分列' }];
    const mode = options.find(p => p.id === requested)?.id || 'general';
    const controls = $('eras');
    controls.hidden = false;
    controls.setAttribute('aria-label', '选拔方式与历史合册');
    for (const { id, label } of options) {
      const button = el('button', label);
      button.id = 'nitech-' + id;
      button.setAttribute('aria-pressed', mode === id);
      button.onclick = () => {
        render(index, ratings, null, id);
        $(button.id).focus({ preventScroll: true });
      };
      controls.append(button);
    }
    $('status').textContent = '电气电子 · 1991–2027 年度。一般卷和私费卷有同题，按各自卷首分列。早期按合册内容分段，分界年份不代表官方改革时间。';
    const summary = $('summary');
    const nav = el('div', undefined, 'related');
    nav.append(link('一般募集要项 ↗', 'exam-scope.html?record=nitech-ee-general'),
      link('私费募集要项 ↗', 'exam-scope.html?record=nitech-ee-international'),
      link('历年原卷 ↗', 'past-papers.html?school=nitech'), link('知识点热力图 ↗', 'topics.html?school=nitech'));
    summary.append(nav, el('p', '2027 年度要项规定一般卷 180 分钟、私费卷 120 分钟，专业考试各 300 分，英语 100 分，另有面试。电路不含三相交流，电磁学不含电磁波。单题配分未列，难度按站内十分制估计。'));
    const fieldOf = r => r.examSubject === 'math' && r.q.endsWith('-q12') ? 'numerical' : r.examSubject;
    const nameOf = r => fieldOf(r) === 'numerical' ? '计测数理解析' :
      ratings[r.p].subjects.find(s => s.id === r.examSubject).label;
    for (const period of periods) {
      const { id, label, start, end, rule, finding, fields } = period;
      if (mode !== 'all' && mode !== id) continue;
      const bank = sample(index, period);
      const data = analyze({ ...index, questions: bank }, ratings, records, 'nitech', major.value, 0);
      const { total, years } = data;
      for (const r of total.rows) r.reference = id === 'single' ? r.n : nameOf(r) + ' · ' + r.n;
      const section = el('section', undefined, 'tohoku-era');
      section.id = 'nitech-' + id + '-report';
      section.append(el('h2', start >= 2020 ? label + ' · ' + start + '–' + end : label), el('p', rule),
        el('p', years.length + ' 年 · ' + total.rows.length + ' 道大题 · 已练 ' + total.done + ' 题', 'tohoku-count'),
        el('p', finding));
      appendDistribution(section, data, ratings);
      if (id === 'options') {
        const choices = el('details', undefined, 'more ee-comparison');
        choices.append(el('summary', '题内选答对比 · 按原卷分支'));
        choices.append(el('p', '每个分支单列小问均分与 ≥6 分问数。0.2 分以内视为接近。大题难度按各合法组合等权估计。'));
        for (const row of total.rows) {
          const { parts, partSelection } = ratings[row.p].questions[row.q];
          if (!partSelection) continue;
          let offset = 0;
          const labels = row.year >= 2006 && row.q.endsWith('-q14') ? ['I', 'II', 'III'] : ['A', 'B', 'C'];
          const values = partSelection.sizes.map((size, i) => {
            const group = parts.slice(offset, offset + size);
            offset += size;
            const average = group.reduce((sum, p) => sum + p[1], 0) / size;
            return labels[i] + ' ' + average.toFixed(1) + ' 分（' + group.filter(p => p[1] >= 6).length + '/' + size + '）';
          });
          choices.append(link(row.year + ' · ' + row.n + ' ↗', TopicIndex.practiceURL(row, {})), el('p', values.join(' · ')));
        }
        section.append(choices);
      }
      const subjects = el('div'), topics = el('section'), annual = el('section');
      subjects.id = 'nitech-' + id + '-fields';
      topics.id = 'nitech-' + id + '-topics';
      annual.id = 'nitech-' + id + '-years';
      subjects.append(el('h2', '分科命题特点'), el('p', '展开查看常见设问、失分环节和跨年原题。'));
      appendFoldableRows(subjects, Object.entries(fields).map(([key, notes]) => {
        const rows = total.rows.filter(r => fieldOf(r) === key);
        const item = difficultyRow(nameOf(rows[0]), SchoolReport.stats(rows), index, ratings);
        const intro = el('div', undefined, 'tohoku-method');
        const pair = [rows[0], rows.at(-1)];
        intro.append(el('p', notes), link('对比 ' + pair.map(r => r.year).join(' 与 ') + ' 年度 ↗',
          'compare.html?' + new URLSearchParams({ school: 'nitech', q: pair.map(r => r.q).join(',') })));
        item.querySelector('summary').after(intro);
        return item;
      }), '科目');
      topics.append(el('h2', '高频考点'), el('p', '同年命中多题只算一年，一道题可以涉及多个考点。'));
      appendFoldableRows(topics, data.topics.map(t => {
        const ratio = t.years / years.length;
        const hits = [...new Set(t.rows.map(r => r.year))];
        const item = groupRow(t.name, t.years + '/' + years.length + ' 年 · ' + Math.round(ratio * 100) + '%', ratio, t, index);
        item.querySelector('summary').after(el('p', '出现年度 · ' + hits.join('、'), 'ee-note'));
        return item;
      }), '考点');
      annual.append(el('h2', '历年题目难度'), el('p', '按小问计数，展开可跳转到难题。历史选录不计算整卷分。'));
      appendFoldableRows(annual, years.map(y => difficultyRow(y.year, y, index, ratings)), '年份');
      const columns = el('div', undefined, 'columns');
      columns.append(topics, annual);
      section.append(subjects, columns);
      summary.append(section);
    }
    history.replaceState(null, '', '?school=nitech&period=' + mode);
  }

  function nagoya(index, ratings, records, requested) {
    const { fields, periods, fieldOf, combinations, compare } = NagoyaReport;
    const mode = ['new', 'old'].includes(requested) ? requested : 'all';
    const query = new URLSearchParams(location.search);
    const url = new URLSearchParams({ school: 'nagoya', period: mode });
    const nameOf = key => fields.find(f => f.key === key).name;
    const controls = $('eras');
    controls.hidden = false;
    for (const [id, label] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
      const button = el('button', label);
      button.id = 'nagoya-' + id;
      button.setAttribute('aria-pressed', mode === id);
      button.onclick = () => {
        render(index, ratings, null, id);
        $(button.id).focus({ preventScroll: true });
      };
      controls.append(button);
    }
    $('status').textContent = '工学研究科 · 电气工学、电子工学、信息与通信工学三专攻共用卷。按入学年度统计，2012–2017 年度封面专攻名为电子信息系统专攻。未逐题收录 2021、2024 年度与 2026 年度基础卷，缺失年份不计入频率分母。';
    const summary = $('summary');
    const nav = el('div', undefined, 'related');
    nav.append(link('2027 年度专攻案内 · 选题规则 ↗', 'https://www.nuee.nagoya-u.ac.jp/g_admission/files/2027admission.pdf#page=3'),
      link('历年原卷 ↗', 'past-papers.html?school=nagoya&department=' + encodeURIComponent('電気工学専攻')),
      link('知识点热力图 ↗', 'topics.html?school=nagoya'),
      link('2025 年度外国人留学生卷 ↗', 'question-practice.html?paper=nagoya-ee-foreign-2025'));
    summary.append(nav, el('p', '难度为站内十分制，按大题等权估算。原卷未注明配分，相差 0.2 分以内视为接近。外国人留学生卷只有基础科目，不并入下方统计。'));
    for (const period of periods) {
      const { id, title, rule } = period;
      if (mode !== 'all' && mode !== id) continue;
      const recent = id === 'new';
      const bank = index.questions.filter(r => fieldOf(r.q) &&
        index.papers[r.p].year >= period.start && index.papers[r.p].year <= period.end);
      const present = new Set(bank.map(r => fieldOf(r.q)));
      const section = el('section', undefined, 'tohoku-era');
      section.id = 'nagoya-' + id + '-report';
      const filter = el('div', undefined, 'tohoku-filter');
      const picks = {};
      for (const [book, key] of [['基础', 'basic'], ['专业', 'special']]) {
        const select = el('select');
        select.id = id + '-' + key;
        select.add(new Option('全部' + book + '题', ''));
        select.add(new Option('不看' + book + '科目', 'none'));
        for (const f of fields) if (f.book === book && present.has(f.key)) select.add(new Option(f.name, f.key));
        if (recent) for (const keys of combinations(book)) select.add(new Option(keys.map(nameOf).join(' + '), keys.join(',')));
        if ([...select.options].some(o => o.value === query.get(select.id))) select.value = query.get(select.id);
        picks[key] = select.value;
        select.onchange = () => {
          const next = new URLSearchParams(location.search);
          next.set(select.id, select.value);
          history.replaceState(null, '', '?' + next);
          render(index, ratings, null, mode);
          $(select.id).focus({ preventScroll: true });
        };
        const wrap = el('label', book + (recent ? ' · 单科或三题组合' : ' · 单科'));
        wrap.append(select);
        filter.append(wrap);
      }
      // 两科都隐藏时没有内容可看，恢复为全部。
      if (picks.basic === 'none' && picks.special === 'none') {
        picks.basic = picks.special = '';
        for (const select of filter.querySelectorAll('select')) select.value = '';
      }
      for (const key of ['basic', 'special']) if (picks[key]) url.set(id + '-' + key, picks[key]);
      const chosen = f => {
        const value = picks[f.book === '基础' ? 'basic' : 'special'];
        return !value || value.split(',').includes(f.key);
      };
      const shown = fields.filter(f => present.has(f.key) && chosen(f));
      const keys = new Set(shown.map(f => f.key));
      const data = analyze({ ...index, questions: bank.filter(r => keys.has(fieldOf(r.q))) }, ratings, records, 'nagoya', major.value, 0);
      const { total, years } = data;
      for (const r of total.rows) r.reference = (r.examSubject === 'basic' ? '基础 ' : '专业 ') + r.n.replace(/\D/g, '') + ' · ' + nameOf(fieldOf(r.q));
      const dist = EEReport.distribution(total.rows, ratings);
      section.append(el('h2', title), el('p', rule), filter,
        el('p', years.length + ' 年 · ' + total.rows.length + ' 题 · 已练 ' + total.done + ' 题 · ' + dist.total + ' 小问，≥6 分 ' +
          dist.hard.length + ' 问 · 最高 ' + dist.peak + '/10', 'tohoku-count'));
      if (recent) {
        const box = el('details', undefined, 'more ee-comparison');
        box.id = 'nagoya-combinations';
        box.append(el('summary', '选题组合难度对比 · 基础 10 种，专业 19 种'),
          el('p', '先算每年三题均分，再按年份等权平均，从低到高排列。同一组合逐年主题会变，分差小于 0.2 时优先选自己准备充分的科目。'));
        const all = analyze({ ...index, questions: bank }, ratings, records, 'nagoya', major.value, 0).total.rows;
        for (const book of ['基础', '专业']) {
          const table = el('table');
          table.setAttribute('aria-label', book + '三题组合平均难度');
          table.createTHead().insertRow().append(el('th', book + '三题组合'), el('th', '覆盖年数'), el('th', '平均难度'));
          const body = table.createTBody();
          for (const c of compare(all, book)) {
            body.insertRow().append(el('th', c.keys.map(nameOf).join(' + ')), el('td', c.years), el('td', c.mean.toFixed(2)));
          }
          box.append(table);
        }
        section.append(box);
      }
      const comparison = el('details', undefined, 'more ee-comparison');
      comparison.append(el('summary', '逐年比较各题难度 · 点击分数看原题'), el('p', '— 表示当年没有这类题或未收录。'));
      for (let i = 0; i < years.length; i += 4) {
        const block = years.slice(i, i + 4);
        const table = el('table');
        table.createTHead().insertRow().append(el('th', '科目'), ...block.map(y => el('th', y.year)));
        const body = table.createTBody();
        for (const f of shown) {
          const rows = block.map(y => y.rows.find(r => fieldOf(r.q) === f.key));
          if (!rows.some(Boolean)) continue;
          const tr = body.insertRow();
          tr.append(el('th', f.name));
          for (const r of rows) {
            const cell = tr.insertCell();
            if (r) cell.append(link(r.score.toFixed(2), TopicIndex.practiceURL(r, {})));
            else cell.textContent = '—';
          }
        }
        comparison.append(table);
      }
      section.append(comparison, el('h3', '分科命题与难点'),
        el('p', '小问占比由浅至深依次为低于 4 分、4 至不足 6 分、6 分及以上。展开查看题型变化、难问和原题。'));
      const subjects = el('div');
      subjects.id = 'nagoya-' + id + '-fields';
      appendFoldableRows(subjects, shown.map(f => {
        const rows = total.rows.filter(r => fieldOf(r.q) === f.key);
        const item = difficultyRow(f.book + ' · ' + f.name, SchoolReport.stats(rows), index, ratings);
        const hits = data.topics.map(t => [t.name, t.rows.filter(r => rows.includes(r)).length])
          .filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
        const intro = el('div', undefined, 'tohoku-method');
        intro.append(el('p', hits.slice(0, 3).map(([name, n]) => name + ' ' + n + '/' + rows.length + ' 题').join(' · ')), el('p', f.notes[id]));
        const pair = [rows[0], rows.at(-1)];
        intro.append(link('对比 ' + pair.map(r => r.year).join(' 与 ') + ' 年度 ↗',
          'compare.html?' + new URLSearchParams({ school: 'nagoya', q: pair.map(r => r.q).join(',') })));
        item.querySelector('summary').after(intro);
        return item;
      }), '科目');
      const columns = el('div', undefined, 'columns');
      const topics = el('section'), annual = el('section');
      topics.id = 'nagoya-' + id + '-topics';
      annual.id = 'nagoya-' + id + '-years';
      topics.append(el('h2', '高频考点'), el('p', '按出现年数排序，展开可选题练习。'));
      appendFoldableRows(topics, data.topics.map(t => {
        const item = groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
        const names = [...new Set(t.rows.map(r => nameOf(fieldOf(r.q))))];
        item.querySelector('strong').append(el('span', names.slice(0, 2).join(' / ') + (names.length > 2 ? ' 等' : ''), 'ee-badge'));
        return item;
      }), '考点');
      annual.append(el('h2', '历年题目难度'), el('p', '展开定位高分小问，并查看当年选题规则。'));
      appendFoldableRows(annual, years.map(y => difficultyRow(y.year, y, index, ratings)), '年份');
      columns.append(topics, annual);
      section.append(subjects, columns);
      summary.append(section);
    }
    history.replaceState(null, '', '?' + url);
  }

  function keio(index, ratings, records, choice, requested) {
    const mode = ['new', 'old'].includes(requested) ? requested : 'all';
    const picked = mode !== 'new' && KeioReport.choices.includes(choice) ? choice : '';
    const url = new URLSearchParams({ school: 'keio', period: mode });
    if (picked) url.set('choice', picked);
    history.replaceState(null, '', '?' + url);
    const controls = $('eras'), summary = $('summary');
    controls.hidden = false;
    function change(period, value, focus) {
      render(index, ratings, value, period);
      $(focus).focus({ preventScroll: true });
    }
    for (const [key, name] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
      const button = el('button', name);
      button.id = 'keio-' + key;
      button.setAttribute('aria-pressed', mode === key);
      button.onclick = () => change(key, picked, button.id);
      controls.append(button);
    }
    $('status').textContent = '理工学研究科 · I 電気電子工学　按 8 月实施年统计。四卷均须回答 I1–I4，前三题固定为电气回路、信息工学、物性工学。I4 从 2021 年小论文换为 2022 年电气信息数学，2023、2024 年题名为数学。';
    const rule = el('details', undefined, 'more');
    const source = 'https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09';
    rule.append(el('summary', '2026 年度改组后的分野、时间与考试范围'),
      el('p', '现行総合デザイン工学専攻 H「電気情報工学」按志愿导师所属分野报考，不能沿用旧卷字母 I。2026 年 8 月 26 日笔试 10:00–12:00，电气回路、信息工学、物性工学（含量子力学基础）、数学各一题，全答。另有口试及外部英语成绩要求。现行分野与旧卷按领域对应，不推定为一对一改名。'),
      link('庆应官方要项 · 第 18–19 页 ↗', source + '#page=18'), '　',
      link('新旧年度课程说明 ↗', 'https://www.students.keio.ac.jp/yg/gsst/class/registration/index.html'));
    const nav = el('nav', undefined, 'related');
    nav.append(link('历年原卷 ↗', 'past-papers.html?school=keio'), link('知识点热力图 ↗', 'topics.html?school=keio'));
    summary.append(rule, nav, el('p', '历史卷未标时长和配分。难度为站内十分制，按大题等权估算，单一评分体系下相差 0.2 分以内视为接近。'));
    if (index.questions.some(r => r.p.startsWith('keio-i-electrical-') && !ratings[r.p]?.questions[r.q]?.parts?.length)) {
      summary.append(el('p', '小问评分不完整，暂无法生成分卷分析。'));
      return;
    }
    if (mode === 'all') {
      const bridge = el('details', undefined, 'more');
      bridge.append(el('summary', '跨卷型对照 · 前三题哪些设问反复出现？'));
      for (const [n, year, note] of [
        [1, 2024, '四年都是交流与暂态配对。两端年份考 RL，中间两年考 RC，电阻网络改变后时间常数也随之改变。'],
        [2, 2023, '两次从码串数量求每秒容量。2021 要按不等时长分支递推，2023 每个符号都用两秒，可按相同长度分组。'],
        [3, 2024, '2021 由复合动力学讨论少子，2024 用平衡浓度连接掺杂与势垒。同属载流子问题，前者求随时间的变化，后者求空间两侧的差异。']
      ]) {
        const q = [2021, year].map(y => 'keio-i-electrical-' + y + '-i' + n).join(',');
        bridge.append(link('I' + n + ' · 对比 2021 与 ' + year + ' ↗', 'compare.html?' + new URLSearchParams({ school: 'keio', q })), el('p', note));
      }
      summary.append(bridge);
    }
    for (const key of mode === 'all' ? ['new', 'old'] : [mode]) {
      const pool = KeioReport.sample(index, ratings, key, picked);
      const data = analyze({ ...index, questions: pool.questions }, pool.ratings, records, 'keio', major.value, 0);
      const section = el('section', undefined, 'keio-era');
      section.id = 'keio-' + key + '-report';
      section.append(el('h2', key === 'new' ? '2022–2024 · 数学卷' : '2021 · 小论文卷'));
      if (key === 'old') {
        const label = el('label', 'I4 小论文 · 每篇 350–500 个日文字符');
        const select = el('select');
        select.id = 'keio-essay';
        select.add(new Option('全部三个设问（实际答两篇）', ''));
        for (const pair of KeioReport.choices) {
          select.add(new Option(Array.from(pair, n => n + ' ' + KeioReport.prompts[n - 1][0]).join(' ＋ '), pair));
        }
        select.value = picked;
        select.onchange = () => change(mode, select.value, select.id);
        label.append(select);
        section.append(label);
        const box = el('details', undefined, 'more ee-comparison');
        box.append(el('summary', '三种组合对比 · 仅 2021 年有选答'));
        const table = el('table');
        table.createTHead().insertRow().append(...['选题', '单篇分', '两篇均分', '全卷均分'].map(t => el('th', t)));
        const body = table.createTBody();
        for (const pair of KeioReport.choices) {
          const sample = KeioReport.sample(index, ratings, key, pair);
          const scores = sample.ratings[data.total.rows[0].p].questions;
          const essay = Object.values(scores).find(q => q.subject === 'essay');
          const mean = SchoolReport.stats(sample.questions.map(r => ({ score: scores[r.q].score }))).mean;
          body.insertRow().append(el('th', pair.split('').join('＋') + (picked === pair ? ' ✓' : '')),
            el('td', essay.parts.map(p => p[1]).join(' / ')), el('td', essay.score.toFixed(2)), el('td', mean.toFixed(2)));
        }
        box.append(table, el('p', '① 高频回路　② 傅里叶级数　③ 载流子极性。仅①达到 6 分。两篇均分最大相差 0.75 分，加入共同必答后差距不足 0.2 分。只有一场，不能推断跨年优势。'));
        section.append(box);
      }
      keioSection(section, key, data, index, pool.ratings, picked);
      summary.append(section);
    }
  }

  function keioSection(section, key, data, index, ratings, picked) {
    const { total, topics, years } = data;
    const modern = key === 'new';
    const fields = KeioReport.fields[key];
    for (const r of total.rows) r.reference = r.n + ' · ' + fields[r.n[1] - 1][0] + ' ';
    const dist = EEReport.distribution(total.rows, ratings);
    section.append(el('p', years.length + ' 年 · ' + total.rows.length + ' 题 · 已练 ' + total.done + ' 题 · 最高 ' +
      dist.peak + '/10 · 难题占 ' + (100 * dist.hard.length / dist.total).toFixed(1) + '%', 'keio-count'),
      el('p', modern ? '2022 年有四问达到 5 分或以上，集中在 I1、I2。2023 年虽有 27 问，但 I4 的七条判断都不超过 2 分，全卷最高仅 4.5。2024 年唯一达到 6 分的是 I2 末问，难在同时处理非对称信道与偶校验。' :
        (picked ? '按已选两篇统计。' : '分布计入全部三个备选设问，实际作答 17 问。I4 均分按三种组合等权估算。') + '前三题最高 5.5 分，分别在 I2 容量递推和 I3 有效质量推导。'));
    appendDistribution(section, data, ratings);
    section.append(el('h3', '分科命题特点'), el('p', '展开查看常见设问与失分点。下方分布条沿用上方三档小问难度。'));
    function addPeaks(intro, rows) {
      const dist = EEReport.distribution(rows, ratings);
      if (dist.hard.length) return; // 共用难度行会自动列出 ≥6 分小问。
      const peak = el('div', undefined, 'part-overview');
      for (const row of rows) {
        const part = ratings[row.p].questions[row.q].parts.find(p => p[1] === dist.peak);
        if (part) peak.append(hardQuestion({ row, label: part[0], score: part[1], reason: part[2] }));
      }
      intro.append(peak);
    }
    fields.forEach(([name, note], i) => {
      const rows = total.rows.filter(r => r.n === 'I' + (i + 1));
      const item = difficultyRow(rows[0].n + ' · ' + name, SchoolReport.stats(rows), index, ratings);
      const intro = el('div', undefined, 'keio-method');
      intro.append(el('p', note));
      if (!modern && i === 3) {
        for (const [label, score, reason] of ratings[rows[0].p].questions[rows[0].q].parts) {
          if (score < 6) intro.append(el('p', label + ' ' + score + ' 分 · ' + reason));
        }
      } else {
        if (modern) intro.append(el('p', rows.map(r => r.year + ' 最高 ' + EEReport.distribution([r], ratings).peak + ' 分').join('　')));
        addPeaks(intro, rows);
      }
      item.querySelector('summary').after(intro);
      section.append(item);
    });
    const columns = el('div', undefined, 'columns');
    const freq = el('section'), annual = el('section');
    freq.id = 'keio-' + key + '-topics';
    annual.id = 'keio-' + key + '-years';
    freq.append(el('h3', '高频考点'), el('p', modern ? '按出现年数排序，一题可含多个考点。' : '仅一卷。I4 按备选设问标记，同年重复只计一年。'));
    appendFoldableRows(freq, topics.map(t => {
      const item = groupRow(t.name, t.years + '/' + years.length + ' 年 · ' + Math.round(t.years * 100 / years.length) + '%', t.years / years.length, t, index);
      const marks = t.rows.map(r => !modern && r.n === 'I4' ? '选答 I4(' +
        (KeioReport.prompts.findIndex(p => p[1] === t.topic) + 1) + ')' : '必答 ' + r.n);
      item.querySelector('strong').append(el('span', [...new Set(marks)].join('、'), 'ee-badge'));
      const intro = el('div', undefined, 'keio-method');
      const examples = el('div', undefined, 'part-overview');
      for (const row of t.rows) {
        const part = KeioReport.example(row, t.topic, ratings);
        if (part) examples.append(hardQuestion(part));
      }
      intro.append(examples);
      item.querySelector('summary').after(intro);
      return item;
    }), '考点');
    annual.append(el('h3', '历年难度'), el('p', '按 8 月考试年份。展开查看评分依据与原题。'));
    appendFoldableRows(annual, years.map(y => {
      const item = difficultyRow(y.year + ' 年', y, index, ratings);
      const intro = el('div', undefined, 'keio-method');
      addPeaks(intro, y.rows);
      if (intro.childElementCount) item.querySelector('summary').after(intro);
      return item;
    }), '年份');
    columns.append(freq, annual);
    section.append(columns);
  }

  function sophia(index, ratings, records, choice, requested) {
    const { periods, select, choose } = SophiaReport;
    const info = requested === 'info';
    const mode = ['new', 'old', 'info'].includes(requested) ? requested : 'all';
    const picked = info ? choose(choice) : [];
    const url = new URLSearchParams({ school: 'sophia', period: mode });
    if (picked.length) url.set('choice', picked.join(','));
    history.replaceState(null, '', '?' + url);
    const summary = $('summary');
    const controls = $('eras');
    controls.hidden = false;
    controls.setAttribute('aria-label', '理工基础题群');
    function change(period, values, focus) {
      render(index, ratings, values.join(','), period);
      $(focus).focus({ preventScroll: true });
    }
    function button(id, label, active, period) {
      const b = el('button', label);
      b.id = 'sophia-' + id;
      b.setAttribute('aria-pressed', active);
      b.onclick = () => { if (!active) change(period, [], b.id); };
      return b;
    }
    controls.append(button('ee', '电气电子工学基础', !info, 'all'), button('info', '信息学基础', info, 'info'));
    $('status').textContent = '理工学研究科 · 理工学専攻　按入学年度统计，9 月场在入学前一年，2 月场在入学当年。两场分别计题，同年度只计一年。';
    const rule = el('p');
    rule.append(link('2027 年一般入试要项 · 第 4 页 ↗', 'https://adm.sophia.ac.jp/assets/uploads/sites/2/2026/04/9_rikougakukenkyuuka_2027.pdf#page=4'),
      '　出愿时从七个理工基础题群选一，笔试 9:30–12:00，另有口试与外语成绩要求。这里只分析有逐题的两个题群。历年原卷均为 150 分钟，未标题目配分。');
    const nav = el('div', undefined, 'related');
    nav.append(link('历年原卷 ↗', 'past-papers.html?school=sophia'), link('知识点热力图 ↗', 'topics.html?school=sophia'));
    summary.append(rule, nav);
    if (index.questions.some(r => r.p.startsWith('sophia-scitec-') && !ratings[r.p]?.questions[r.q]?.parts?.length)) {
      summary.append(el('p', '小问评分未完整加载，请刷新重试。'));
      return;
    }
    if (info) {
      const picker = el('div', undefined, 'book-picker');
      const box = el('fieldset');
      box.append(el('legend', '2025 入学年度 · 每场七选五，不得多答'));
      periods.info.fields.forEach(([name], i) => {
        const n = i + 1;
        const label = el('label'), input = el('input');
        input.type = 'checkbox';
        input.id = 'sophia-q' + n;
        input.checked = picked.includes(n);
        input.disabled = !input.checked && picked.length === 5;
        input.onchange = () => change('info', input.checked ? [...picked, n] : picked.filter(k => k !== n), input.id);
        label.append(input, n + ' ' + name);
        box.append(label);
      });
      const reset = el('button', '清空选择');
      reset.disabled = !picked.length;
      reset.onclick = () => change('info', [], 'sophia-q1');
      const state = el('p', !picked.length ? '当前展示全部备选题。每场有 21 种合法组合。' :
        picked.length === 5 ? '已选满五题。两场按同一组合分别计算。' : '已选 ' + picked.length + ' 题，仅比较题目，未满五题。');
      state.append(reset);
      picker.append(box, state);
      summary.append(picker);
    } else {
      const bar = el('div', undefined, 'ee-subjects');
      for (const [id, name] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
        bar.append(button(id, name, mode === id, id));
      }
      summary.append(bar, el('p', '2016–2018 年度只收录 9 月场，数学两题。2025、2026 年度各有两场，数学合为一题，后续题号前移。2019–2024 年度缺卷，无法确定调整年份。各卷均全答，分制度统计。'));
      if (mode === 'all') {
        const bridges = el('details', undefined, 'more');
        bridges.append(el('summary', '新旧题位对照 · 同一主题怎样换问法'));
        for (const [a, b, label, note] of [
          ['2017-september-electrical-q1', '2025-september-electrical-q1', '数学 1 → 1', '两题都有一阶线性方程。2017 还要匹配矩阵特征多项式，2025 则将过去第 2 题的傅里叶级数放进同一道题。'],
          ['2018-september-electrical-q4', '2025-september-electrical-q3', '磁场 4 → 3', '两套都按环路所包围的电流分区。2018 外层导体要扣掉部分回流，2025 还要从分段曲线找最大值。'],
          ['2018-september-electrical-q5', '2026-september-electrical-q4', '电子电路 5 → 4', '同为晶体管小信号增益，2018 保留反向电压反馈，2026 画完整等效图后才按题意略去该项。'],
          ['2016-september-electrical-q6', '2025-february-electrical-q5', '暂态 6 → 5', '两题换接后都是无源 LC 振荡。电容电压和电感电流要从前一阶段取得，不能继续套用单一指数。']
        ]) {
          const query = new URLSearchParams({ school: 'sophia', q: [a,b].map(k => 'sophia-scitec-' + k).join(',') });
          bridges.append(link(label + ' ↗', 'compare.html?' + query), el('p', note));
        }
        summary.append(bridges);
      }
    }
    const keys = { info: ['info'], all: ['modern', 'legacy'], new: ['modern'], old: ['legacy'] };
    for (const key of keys[mode]) {
      const pool = select(index, key, picked);
      const data = analyze({ ...index, questions: pool }, ratings, records, 'sophia', major.value, 0);
      summary.append(sophiaSection(key, data, index, ratings, picked));
    }
  }

  function sophiaSection(key, data, index, ratings, picked) {
    const { session, periods } = SophiaReport;
    const { fields, title, note } = periods[key];
    const { total, topics, years } = data;
    const info = key === 'info';
    const section = el('section', undefined, 'sophia-era');
    section.id = 'sophia-' + key + '-report';
    const dist = EEReport.distribution(total.rows, ratings);
    for (const row of total.rows) {
      row.reference = session(row).split(' · ')[1] + '场 · ' + fields[row.n - 1][0] + ' 第 ' + row.n + ' 题';
    }
    const sessions = [...new Set(total.rows.map(r => r.p))].map(p => {
      const rows = total.rows.filter(r => r.p === p);
      return { p, label: session(rows[0]), rules: [ratings[p].selection], ...SchoolReport.stats(rows) };
    });
    section.append(el('h2', title), el('p', years.length + ' 年 · ' + sessions.length + ' 场 · ' + total.rows.length +
      ' 题 · 已练 ' + total.done + ' 题 · ' + dist.total + ' 个小问 · ≥6 分 ' + dist.hard.length + ' 问 · 最高 ' + dist.peak + '/10', 'sophia-count'));
    if (!picked.length) section.append(el('p', note));
    else {
      const peaks = sessions.map(s => {
        const d = EEReport.distribution(s.rows, ratings);
        return s.label + '场最高 ' + d.peak + ' 分，≥6 分 ' + d.hard.length + '/' + d.total + ' 问';
      });
      section.append(el('p', peaks.join('。') + '。只收录一个年度，两场差异不能推作年度趋势。'));
    }
    const groups = fields.map(([name, analysis], i) => ({ name, analysis, number: i + 1,
      ...SchoolReport.stats(total.rows.filter(r => Number(r.n) === i + 1)) })).filter(g => g.rows.length);
    const tableBox = el('details', undefined, 'more ee-comparison');
    tableBox.append(el('summary', info ? '七选五 · 按题比较两场难度' : '逐场比较同一题位的难度'),
      el('p', '列名为入学年度与场次，9 月场实际在前一年举行。按小问均分，满分 10。点击分数进入原题。单一评分体系下，相差 0.2 分以内视为接近。'));
    const table = el('table');
    table.createTHead().insertRow().append(el('th', '题号／年度'), ...sessions.map(s => el('th', s.label)));
    const body = table.createTBody();
    for (const g of groups) {
      const tr = body.insertRow();
      tr.append(el('th', g.number + ' ' + g.name));
      for (const s of sessions) {
        const row = g.rows.find(r => r.p === s.p);
        tr.insertCell().append(link(row.score.toFixed(2), TopicIndex.practiceURL(row, {})));
      }
    }
    tableBox.append(table);
    if (info && (!picked.length || picked.length === 5)) {
      tableBox.append(el('p', '两个题群只有 2025 年度可以同场比较。按大题等权，将电气电子全答与信息学' +
        (picked.length ? '所选五题' : '全部 21 种组合的均值') + '对照。两科考查内容不同，分差不能直接换算为录取优势。'));
      for (const s of sessions) {
        const ee = ratings[s.p.replace('-information', '-electrical')];
        tableBox.append(el('p', s.label + '场　电气电子 ' + ee.score.toFixed(2) + '　信息学 ' + s.mean.toFixed(2)));
      }
    }
    section.append(tableBox, el('h3', '分题命题特点'), el('p', '分布条从浅到深表示小问低于 4 分、4 至不足 6 分、6 分及以上。展开查看具体设问和失分点。'));
    function compare(rows, topic) {
      const a = rows[0];
      const b = rows.find(r => r.year !== a.year && r.n === a.n && r.p.includes('-february-') === a.p.includes('-february-')) ||
        rows.find(r => r.p !== a.p && r.n === a.n) || rows.find(r => r.p !== a.p);
      if (!b) return null;
      const query = new URLSearchParams({ school: 'sophia', q: a.q + ',' + b.q });
      if (topic) query.set('topic', topic);
      return link('对比 ' + session(a) + ' 与 ' + session(b) + ' ↗', 'compare.html?' + query);
    }
    const list = el('div');
    list.id = key + '-sophia-fields';
    appendFoldableRows(list, groups.map(g => {
      const item = difficultyRow('第 ' + g.number + ' 题 · ' + g.name, g, index, ratings);
      const intro = el('div', undefined, 'sophia-method');
      const hits = topics.map(t => ({ name: t.name, n: g.rows.filter(r => r.k.includes(t.topic)).length }))
        .filter(t => t.n).sort((a,b) => b.n - a.n);
      intro.append(el('p', hits.map(t => t.name + ' ' + t.n + '/' + sessions.length + ' 场').join('，')), el('p', g.analysis), compare(g.rows));
      if (!EEReport.distribution(g.rows, ratings).hard.length) {
        const parts = g.rows.flatMap(row => ratings[row.p].questions[row.q].parts.map(([label, score, reason]) => ({ row, label, score, reason })));
        const peak = el('div', undefined, 'part-overview');
        peak.append(hardQuestion(parts.reduce((a,b) => a.score >= b.score ? a : b)));
        intro.append(peak);
      }
      item.querySelector('summary').after(intro);
      return item;
    }), '题位');
    const columns = el('div', undefined, 'columns');
    const freq = el('section'), annual = el('section');
    freq.id = key + '-sophia-topics';
    annual.id = key + '-sophia-years';
    freq.append(el('h3', '高频考点'), el('p', info ? '仅一个入学年度，重点看两场是否重复。' : '按出现年度排序，场次和大题数另计。'));
    appendFoldableRows(freq, topics.map(t => {
      const item = groupRow(t.name, t.years + '/' + years.length + ' 年', t.years / years.length, t, index);
      const count = new Set(t.rows.map(r => r.p)).size;
      const marks = [...new Set(t.rows.map(r => r.n))].join('、');
      item.querySelector('strong').append(el('span', (info ? '选答' : '必答') + ' ' + marks + ' · ' + count + '/' + sessions.length + ' 场', 'ee-badge'));
      const intro = el('div', undefined, 'sophia-method');
      if (key === 'modern') {
        intro.append(el('p', years.map(y => y.year + ' 年度 ' +
          new Set(t.rows.filter(r => r.year === y.year).map(r => r.p)).size + '/2 场').join('，')));
      }
      intro.append(el('p', t.rows.map(r => session(r) + ' 第' + r.n + '题').join('，')));
      const pair = compare(t.rows, t.topic);
      if (pair) intro.append(pair);
      item.querySelector('summary').after(intro);
      return item;
    }), '考点');
    annual.append(el('h3', '历年与场次难度'), el('p', '按入学年度标注。展开查看实施日、题目与评分。'));
    for (const y of years) {
      const sittings = sessions.filter(s => s.rows[0].year === y.year);
      if (years.length > 1 && sittings.length > 1) {
        const stats = EEReport.distribution(y.rows, ratings);
        annual.append(el('p', y.year + ' 年度 · ≥6 分 ' + stats.hard.length + '/' + stats.total + ' 问 · 最高 ' + stats.peak + '/10'));
      }
      for (const s of sittings) annual.append(difficultyRow(s.label, s, index, ratings));
    }
    columns.append(freq, annual);
    section.append(list, columns);
    return section;
  }

  function hokkaido(index, ratings, records, requested) {
    const { books, selection, sample } = HokkaidoReport;
    const mode = ['new', 'old'].includes(requested) ? requested : 'all';
    const url = new URLSearchParams({ school: 'hokkaido', period: mode });
    const current = new URLSearchParams(location.search);
    const bank = index.questions.filter(r => r.p.startsWith('hokkaido-joele-'));
    const controls = $('eras');
    controls.hidden = false;
    const choices = new Map();
    for (const book of books) {
      const picked = selection(book, current.get(book.id));
      choices.set(book.id, picked);
      if (picked.length) url.set(book.id, picked.join(','));
    }
    function refresh(key, value, focus) {
      const top = $(focus).getBoundingClientRect().top;
      if (value) url.set(key, value);
      else url.delete(key);
      history.replaceState(null, '', '?' + url);
      render(index, ratings, null, url.get('period'));
      $(focus).focus({ preventScroll: true });
      if (key !== 'period') window.scrollBy({ top: $(focus).getBoundingClientRect().top - top, behavior: 'instant' });
    }
    for (const [id, label] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
      const button = el('button', label);
      button.id = 'hokkaido-' + id;
      button.setAttribute('aria-pressed', mode === id);
      button.onclick = () => refresh('period', id, button.id);
      controls.append(button);
    }
    history.replaceState(null, '', '?' + url);
    $('status').textContent = '情報科学専攻 · 情報エレクトロニクスコース　按入学年度分册统计。只收录 2005、2012、2016、2019、2022、2023、2024，2016 缺第一册。';
    const summary = $('summary');
    if (bank.some(r => !ratings[r.p]?.questions[r.q]?.parts?.length)) {
      summary.append(el('p', '小问评分未完整加载，请刷新重试。'));
      return;
    }
    const nav = el('div', undefined, 'related');
    const source = 'https://www.ist.hokudai.ac.jp/examinfo/files/R09_Apr_master_Adm';
    nav.append(link('2027 年 4 月一般选拔 ↗', source + '_Jp.pdf#page=10'),
      link('第二次募集科目表 ↗', source + '_2nd_Jp.pdf#page=10'),
      link('历年原卷 ↗', 'past-papers.html?school=hokkaido'), link('知识点热力图 ↗', 'topics.html?school=hokkaido'));
    summary.append(el('p', '现行一般选拔专业两册各 120 分钟，分别 5 选 3、5 选 2，另有口试和外部英语成绩。原卷未印各题配分，按大题等权看单册，不合成全年分。'),
      el('p', '2005、2016 卷面写作情報科学研究科・情報エレクトロニクス専攻，2019 已改为情報科学院・情報エレクトロニクスコース，2022、2023 封面同时列明所属的情報科学専攻。2019 入学卷在 2018 年 11 月实施，已采用现行题数。新旧以收录卷的选题结构划分，缺卷期间不推定改革年份。'), nav);
    const jump = el('div', undefined, 'related');
    summary.append(jump);
    if (mode === 'all') {
      const links = el('details', undefined, 'more');
      links.append(el('summary', '跨制度对照 · 同一知识点怎样换问法'));
      const visible = new Set(books.flatMap(b => sample(b, bank, choices.get(b.id)).map(r => r.q)));
      for (const [oldId, newId, name, note] of HokkaidoReport.pairs) {
        const pair = [oldId, newId].map(key => 'hokkaido-joele-' + key);
        if (!pair.every(q => visible.has(q))) continue;
        const query = new URLSearchParams({ school: 'hokkaido', q: pair.join(',') });
        links.append(link(name + ' · ' + oldId.slice(0, 4) + ' 与 ' + newId.slice(0, 4) + ' ↗', 'compare.html?' + query), el('p', note));
      }
      if (links.childElementCount > 1) summary.append(links);
    }
    for (const book of books) {
      if (mode !== 'all' && (mode === 'new') !== book.modern) continue;
      const { id, volume, fields, count } = book;
      const picked = choices.get(id);
      const pool = sample(book, bank, picked);
      const data = analyze({ ...index, questions: pool }, ratings, records, 'hokkaido', program(index.papers[pool[0].p]), 0);
      const { total, years, topics } = data;
      for (const r of total.rows) {
        r.field = fields[Number(r.q.split('-q')[1]) - 1];
        r.reference = '第 ' + volume + ' 册 · ' + r.field.name + ' ' + r.n + ' ';
      }
      const section = el('section', undefined, 'hokkaido-era');
      section.id = 'hokkaido-' + id;
      jump.append(link(book.title + ' ↓', '#' + section.id));
      section.append(el('h2', book.title));
      const picker = el('div', undefined, 'book-picker');
      const box = el('fieldset');
      const rule = ratings[pool[0].p].minutes + ' 分钟 · ' + fields.length + ' 选 ' + count;
      box.append(el('legend', rule + ' · ' + (picked.length === count ? '已选满本册' :
        picked.length ? '仅比较所选 ' + picked.length + ' 题' : '全册浏览，可单看一题')));
      for (const f of fields) {
        const label = el('label');
        const input = el('input');
        input.type = 'checkbox';
        input.id = section.id + '-' + f.number;
        input.checked = picked.includes(f.number);
        input.disabled = !input.checked && picked.length === count;
        input.onchange = () => {
          const next = input.checked ? [...picked, f.number] : picked.filter(n => n !== f.number);
          refresh(id, next.join(','), input.id);
        };
        label.append(input, '[' + f.number + '] ' + f.name);
        box.append(label);
      }
      picker.append(box);
      if (picked.length) {
        const clear = el('button', '清空本册选择');
        clear.onclick = () => refresh(id, '', section.id + '-1');
        picker.append(clear);
      }
      const stats = EEReport.distribution(total.rows, ratings);
      section.append(picker, el('p', years.map(y => y.year).join('、') + ' · ' + total.rows.length + ' 题 · 已练 ' + total.done +
        ' 题 · ' + stats.total + ' 个小问 · 最高 ' + stats.peak + '/10 · ≥6 分 ' + stats.hard.length + ' 问', 'hokkaido-count'));
      if (id === 'a' && (!picked.length || picked.includes(1))) {
        section.append(el('p', '2022 应用数学第 1、2 问共答，第 3 组（矩阵）和第 4 组（向量场）二选一。考点和分布展示全部 6 问，大题评分按两种合法答法各计 4 问。'));
      }
      if (!picked.length) section.append(el('p', book.note));
      const groups = fields.map(f => ({ ...f, ...SchoolReport.stats(total.rows.filter(r => r.field === f)) })).filter(g => g.rows.length);
      section.append(hokkaidoTable(groups, years));
      section.append(el('h3', '选题特点与小问难度'),
        el('p', '颜色由浅到深依次为低于 4 分、4 至不足 6 分、6 分及以上。展开可查看各题峰值和推导难点。'));
      const subjects = el('div');
      subjects.id = section.id + '-subjects';
      appendFoldableRows(subjects, groups.map(g => {
        const item = difficultyRow('[' + g.number + '] ' + g.name, g, index, ratings);
        const intro = el('div', undefined, 'hokkaido-method');
        if (g.note) intro.append(el('p', g.note));
        const hits = topics.map(t => ({ name: t.name, n: t.rows.filter(r => r.field.number === g.number).length }))
          .filter(t => t.n).sort((a, b) => b.n - a.n);
        intro.append(el('p', hits.map(t => t.name + ' ' + t.n + '/' + years.length + ' 年').join('，')));
        if (g.rows.length > 1) {
          const pair = [g.rows[0], g.rows.at(-1)];
          const query = new URLSearchParams({ school: 'hokkaido', q: pair.map(r => r.q).join(',') });
          intro.append(link('对比 ' + pair[0].year + ' 与 ' + pair[1].year + ' 年原题 ↗', 'compare.html?' + query));
        }
        for (const row of g.rows) intro.append(hokkaidoPeak([row], ratings));
        item.querySelector('summary').after(intro);
        return item;
      }), '选题');
      const columns = el('div', undefined, 'columns');
      const list = el('section'), annual = el('section');
      list.id = section.id + '-topics';
      annual.id = section.id + '-years';
      list.append(el('h3', '高频考点'), el('p', years.length === 1 ? '仅有一年样本，按本册题数查看。' : '同年跨题只计一年，展开查看年份与真题。'));
      appendFoldableRows(list, topics.map(t => {
        const item = groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
        const marks = [...new Set(t.rows.map(r => r.field.name))];
        item.querySelector('strong').append(el('span', '选答 · ' + marks.join(' / '), 'ee-badge'));
        const recent = book.modern ? '2023、2024 两年出现 ' + new Set(t.rows.filter(r => r.year >= 2023).map(r => r.year)).size +
          '/2 年，2019、2022 两年出现 ' + new Set(t.rows.filter(r => r.year < 2023).map(r => r.year)).size + '/2 年。' : '';
        item.querySelector('summary').after(el('p', recent + '对应题号　' + t.rows.map(r => r.year + ' ' + r.n).join('、')));
        return item;
      }), '考点');
      annual.append(el('h3', '历年本册难度'), el('p', '展开查看最高分小问示例、原卷选答说明和全部选中题目。'));
      appendFoldableRows(annual, years.map(y => {
        const item = difficultyRow(y.year + (y.year === 2016 ? ' · 仅第二册' : ''), y, index, ratings);
        const dist = EEReport.distribution(y.rows, ratings);
        item.querySelector('summary').after(el('p', '4 至不足 6 分　' + dist.counts[1] + '/' + dist.total + ' 问'), hokkaidoPeak(y.rows, ratings));
        return item;
      }), '年份');
      columns.append(list, annual);
      section.append(subjects, columns);
      summary.append(section);
    }
  }

  function hokkaidoPeak(rows, ratings) {
    const parts = rows.flatMap(row => ratings[row.p].questions[row.q].parts.map(([label, score, reason]) =>
      ({ row, label, score, reason })));
    const example = el('div', undefined, 'part-overview');
    example.append(hardQuestion(parts.reduce((a, b) => a.score >= b.score ? a : b)));
    return example;
  }

  function hokkaidoTable(groups, years) {
    const panel = el('details', undefined, 'more ee-comparison');
    panel.append(el('summary', '逐题比较选答难度'), el('p', '每格为该大题的小问均分（满分 10），点分数看原题。单一评分体系下，0.2 分以内视为接近。'));
    const table = el('table');
    table.createTHead().insertRow().append(el('th', '选答题'), ...years.map(y => el('th', y.year)));
    const body = table.createTBody();
    for (const g of groups) {
      const tr = body.insertRow();
      tr.append(el('th', '[' + g.number + '] ' + g.name));
      for (const year of years) {
        const row = g.rows.find(r => r.year === year.year);
        tr.insertCell().append(link(row.score.toFixed(2), TopicIndex.practiceURL(row, {})));
      }
    }
    panel.append(table);
    return panel;
  }

  function kobe(index, ratings, records, requested) {
    const { periods, fields, routes, subject } = KobeReport;
    const mode = ['new', 'old'].includes(requested) ? requested : 'all';
    const current = new URLSearchParams(location.search);
    const url = new URLSearchParams({ school: 'kobe', period: mode });
    const controls = $('eras');
    controls.hidden = false;
    for (const [id, label] of [['new', '只看新制'], ['old', '只看旧制'], ['all', '新旧合看']]) {
      const button = el('button', label);
      button.setAttribute('aria-pressed', mode === id);
      button.onclick = () => render(index, ratings, null, id);
      controls.append(button);
    }
    const bank = index.questions.filter(r => r.p.startsWith('kobe-ee-'));
    $('status').textContent = '电气电子工学专攻 · 按入学年度统计。2025 年起，电磁气学从共同必答转为电子物理方向必答。各时期单独计算，未收录年份不补零。';
    const nav = el('div', undefined, 'related');
    nav.append(link('2027 一般入试要项 · 科目与配分 ↗',
      'https://www.eng.kobe-u.ac.jp/wp-content/uploads/2026/05/master_eng_ippan_2027.pdf#page=14'),
      link('历年原卷 ↗', 'past-papers.html?school=kobe'), link('知识点热力图 ↗', 'topics.html?school=kobe'));
    $('summary').append(nav);
    if (bank.some(r => !ratings[r.p])) {
      $('summary').append(el('p', '评分数据未完整加载，暂时无法按原卷科目分析，请刷新重试。'));
      return;
    }

    const visible = new Set();
    const bridges = el('details', undefined, 'more');
    for (const period of periods) {
      const { id, title, rule, note } = period;
      if (mode !== 'all' && (mode === 'new') !== (id === 'modern')) continue;
      const pool = bank.filter(r => period.years.includes(index.papers[r.p].year));
      const subjects = fields(id).filter(f => pool.some(r => subject(r, ratings) === f.key));
      const { picker, limit, selected, sample } = kobeFilter(index, ratings, mode, current, url, id, subjects, pool);
      for (const row of sample) visible.add(row.q);
      const graduate = program(index.papers[sample[0].p]);
      const data = analyze({ ...index, questions: sample }, ratings, records, 'kobe', graduate, 0);
      const { total, years, topics } = data;
      const groups = subjects.filter(f => selected.includes(f.key)).map(f => {
        const rows = total.rows.filter(r => subject(r, ratings) === f.key);
        for (const r of rows) {
          r.reference = f.name + ' · ' + r.n;
          r.field = f;
        }
        return { ...f, ...SchoolReport.stats(rows) };
      });
      const dist = EEReport.distribution(total.rows, ratings);
      const section = el('section', undefined, 'kobe-era');
      section.id = 'kobe-' + id;
      const label = el('label', routes[id] ? '按第一志望选组合（含共同必答），或单看一科' : '按收录科目查看');
      label.append(picker);
      section.append(el('h2', title), el('p', rule), label,
        el('p', years.length + ' 年 · ' + data.papers + ' 册 · ' + total.rows.length + ' 题 · 已练 ' + total.done +
          ' 题 · 已评分 ' + total.rated + ' 题，' + dist.hard.length + '/' + dist.total + ' 小问 ≥6 分', 'kobe-count'));
      if (total.rated < total.rows.length) section.append(el('p', '2021 电磁第 2 题的电位适用区域有歧义，介质内部的场不能唯一确定。保留考点与练习入口，不计难度。'));
      if (!picker.value) section.append(el('p', note, 'ee-note'));
      else if (dist.hard.length) {
        const example = el('div', undefined, 'row-body');
        example.append(hardQuestion(dist.hard[0]));
        section.append(el('p', '当前选择中难度最高的小问举例'), example);
      }
      const circuits = groups.find(g => g.key === 'kairo');
      if (circuits) {
        const rules = { 2009: '三选二', 2013: '三选二', 2014: '全答', 2015: '全答', 2019: '全答', 2020: '三选二', 2021: '三选二',
          2022: '五选三', 2024: '三选二', 2025: '三选二', 2026: '全答' };
        const dates = circuits.rows.filter(r => r.q.endsWith('-q2'));
        section.append(el('p', '回路 B 的设问按卷内规则作答。' + dates.map(r => r.year + ' ' + rules[r.year]).join('，') +
          '。分布展示卷面全部已评分小问，包含备选设问。'));
      }
      if (!limit) section.append(subjectTable(groups, years, ratings, !!routes[id]));
      section.append(el('h3', '分科命题与难点'), el('p', '小问占比由浅至深为低于 4 分、4 至不足 6 分、6 分及以上。展开查看设问、解法与失分点。'));
      const subjectList = kobeSubjects(index, ratings, id, groups, topics, limit);
      const columns = el('div', undefined, 'columns');
      const list = el('section'), annual = el('section');
      list.id = id + '-topics';
      annual.id = id + '-years';
      list.append(el('h2', '高频考点'), el('p', '按当前有题的入学年度去重。分册缺失会影响覆盖率，单科频率见上方分科分析。'));
      appendFoldableRows(list, topics.map(t => {
        const item = groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
        const marks = [...new Set(t.rows.map(r => r.field.role + ' · ' + r.field.name))];
        item.querySelector('strong').append(el('span', marks.join(' / '), 'ee-badge'));
        const dates = [...new Set(t.rows.map(r => r.year))];
        const recent = years.slice(0, 2).filter(y => dates.includes(y.year)).length;
        const change = years.length >= 4 ? '最近两个收录年度出现 ' + recent + '/2，之前 ' +
          (dates.length - recent) + '/' + (years.length - 2) + '。' : '';
        item.querySelector('summary').after(el('p', change + '出现年度　' + dates.join('、')));
        return item;
      }), '考点');
      annual.append(el('h2', '历年题目难度'), el('p', '展开查看难问与当年选答说明。仅比较所选大题，均值未按整卷配分加权。'));
      appendFoldableRows(annual, years.map(y => difficultyRow(y.year, y, index, ratings)), '年份');
      columns.append(list, annual);
      section.append(subjectList, columns);
      $('summary').append(section);
    }
    if (mode === 'all') {
      for (const [before, after, title, text] of KobeReport.bridges) {
        const pair = [before, after].map(key => 'kobe-ee-' + key);
        if (!pair.every(q => visible.has(q))) continue;
        const params = new URLSearchParams({ school: 'kobe', q: pair.join(',') });
        bridges.append(link(title + ' · 2024 与 ' + after.slice(0, 4) + ' ↗', 'compare.html?' + params), el('p', text));
      }
      if (bridges.childElementCount) {
        bridges.prepend(el('summary', '改革前后，同类题怎么变了？'));
        nav.after(bridges);
      }
    }
    history.replaceState(null, '', '?' + url);
  }

  function kobeFilter(index, ratings, mode, current, url, id, subjects, pool) {
    const { routes, subject } = KobeReport;
    const picker = el('select');
    picker.id = 'kobe-' + id + '-choice';
    const options = new Map();
    function option(label, value, keys) {
      picker.add(new Option(label, value));
      options.set(value, keys);
    }
    option('全部已收录题目', '', subjects.map(f => f.key));
    for (const [label, codes] of routes[id] || []) {
      option(label, codes.replaceAll(' ', '-'), [...subjects.filter(f => f.required).map(f => f.key), ...codes.split(' ')]);
    }
    for (const f of subjects) option(f.role + ' · ' + f.name, f.key, [f.key]);
    // 这两次的四选三发生在科目内部，2004 的四题跨两个 PDF。
    const within = new Map();
    if (id === 'science') {
      for (const [year, key] of [[2003, 'denjiki'], [2004, 'denryoku']]) {
        const field = subjects.find(f => f.key === key);
        for (let omit = 1; omit <= 4; omit++) {
          const value = key + '-omit-' + omit;
          option(year + ' ' + field.name + ' · 不选第 ' + omit + ' 题', value, [key]);
          within.set(value, { year, omit });
        }
      }
    }
    if (options.has(current.get(id))) picker.value = current.get(id);
    if (picker.value) url.set(id, picker.value);
    picker.onchange = () => {
      const next = new URLSearchParams(url);
      next.set(id, picker.value);
      history.replaceState(null, '', '?' + next);
      render(index, ratings, null, mode);
      $(picker.id).focus({ preventScroll: true });
    };
    const selected = options.get(picker.value);
    const limit = within.get(picker.value);
    const sample = pool.filter(r => selected.includes(subject(r, ratings)) &&
      (!limit || (index.papers[r.p].year === limit.year && Number(r.n.match(/\d+/)[0]) !== limit.omit)));
    return { picker, limit, selected, sample };
  }

  function kobeSubjects(index, ratings, id, groups, topics, limit) {
    const subjectList = el('div');
    subjectList.id = id + '-subjects';
    appendFoldableRows(subjectList, groups.map(g => {
      const item = difficultyRow(g.name, g, index, ratings);
      const intro = el('div', undefined, 'kobe-method');
      const hits = topics.map(t => ({ name: t.name, ...SchoolReport.stats(t.rows.filter(r => r.field.key === g.key)) }))
        .filter(t => t.rows.length).sort((a, b) => b.years - a.years || b.rows.length - a.rows.length);
      intro.append(el('p', hits.slice(0, 3).map(t => t.name + ' ' + t.years + '/' + g.years + ' 年 · ' + t.rows.length + ' 题').join('，')),
        el('p', limit ? '只统计所选三道大题。' : g.note));
      const examples = [...new Set(g.rows.map(r => r.year))].map(y => {
        const rows = g.rows.filter(r => r.year === y && Number.isFinite(r.score));
        return rows.sort((a, b) => b.score - a.score)[0];
      }).filter(Boolean);
      const pair = [...new Set([examples[0], examples.at(-1)])].filter(Boolean);
      for (const row of pair) {
        const part = ratings[row.p].questions[row.q].parts.reduce((a, b) => a[1] >= b[1] ? a : b);
        intro.append(el('p', row.year + ' · ' + row.n + ' · ' + part[0] + '　' + part[2]));
      }
      if (pair.length === 2) {
        const params = new URLSearchParams({ school: 'kobe', q: pair.map(r => r.q).join(',') });
        intro.append(link('对比这两道题 ↗', 'compare.html?' + params));
      }
      item.querySelector('strong').append(el('span', g.role, 'ee-badge'));
      item.querySelector('summary').after(intro);
      return item;
    }), '科目');
    return subjectList;
  }

  function subjectTable(groups, years, ratings, known) {
    const panel = el('details', undefined, 'more ee-comparison');
    const choices = groups.filter(g => !g.required);
    const keys = new Set(choices.map(g => g.key));
    panel.append(el('summary', known && choices.length ? '逐年比较专门二 · 排除共同必答' : '逐年比较单科难度'),
      el('p', '按原卷科目评分，点击分数查看当年题目。— 表示未收录，* 表示评分不完整。单一评分体系下，0.2 分以内视为接近。'));
    if (keys.has('joho') && keys.has('ronri')) {
      panel.append(el('p', '电子信息中，信息通信两年均有定义与术语填空，逻辑则连续出现受限电路设计。两科差距从 2025 年的 1.69 分缩到 2026 年的 1.37 分，只有两年样本。'));
    }
    if (known && keys.has('seigyo') && keys.has('ronri')) {
      panel.append(el('p', '领域 6–10 中，2021、2022 年逻辑高于控制。2024 年次序反转，控制第 2 题引入时延，控制两题合计有 3 个小问达到 6 分。'));
    }
    if (known && keys.has('denryoku') && keys.has('ryoushi')) {
      panel.append(el('p', '量子与电力在 2022 年相差 0.70 分，2024 年仅差 0.09 分。2022 年量子有非简并性证明，不能把当年的差距套到其他年份。'));
    }
    for (let i = 0; i < years.length; i += 4) {
      const block = years.slice(i, i + 4);
      const table = el('table');
      table.createTHead().insertRow().append(el('th', '科目'), ...block.map(y => el('th', y.year)));
      const body = table.createTBody();
      for (const g of choices.length ? choices : groups) {
        if (!g.rows.some(r => block.some(y => y.year === r.year))) continue;
        const tr = body.insertRow();
        const name = el('th', g.name);
        if (known && choices.length && g.role !== '选答') name.append(el('small', g.role));
        tr.append(name);
        for (const { year } of block) {
          const rows = g.rows.filter(r => r.year === year);
          const cell = tr.insertCell();
          if (!rows.length) { cell.textContent = '—'; continue; }
          const subject = ratings[rows[0].p].subjects.find(s => s.id === g.key);
          const label = subject.score.toFixed(2) + (rows.some(r => r.unrated) ? '*' : '');
          cell.append(link(label, TopicIndex.practiceURL(rows[0], {})));
        }
      }
      panel.append(table);
    }
    return panel;
  }

  function uecPicker(picked, change) {
    const panel = el('div', undefined, 'uec-picker book-picker');
    panel.append(el('h2', '专业科目 · 11 选 4'),
      el('p', '2019–2025 实施年均为 180 分钟，I 组至少选一科，无固定必答科。七套卷均允许这 315 种组合，原卷未标各科分值。'));
    const note = el('p');
    note.append(link('2027 年 4 月入学一般选拔要项 ↗', 'https://www.uec.ac.jp/education/graduate/admission/pdf/ie-p-gene-itn_2027.pdf#page=16'),
      '　专业每科 100 分，共 400 分，外部英语另计 100 分。2026 年实施卷尚未收录。');
    panel.append(note);
    for (const group of ['I', 'II']) {
      const box = el('fieldset');
      box.append(el('legend', group === 'I' ? 'I 组 · 至少一科' : 'II 组 · 最多三科'));
      for (const f of UECReport.fields.filter(f => f.group === group)) {
        const label = el('label');
        const input = el('input');
        input.type = 'checkbox';
        input.id = 'uec-' + f.key;
        input.checked = picked.includes(f.key);
        const next = input.checked ? picked.filter(k => k !== f.key) : [...picked, f.key];
        input.disabled = !input.checked && !UECReport.selection(next.join(',')).length;
        input.onchange = () => {
          change(next.join(','));
          $(input.id).focus({ preventScroll: true });
        };
        label.append(input, f.number + ' ' + f.name);
        box.append(label);
      }
      panel.append(box);
    }
    const state = el('p', !picked.length ? '当前展示全部选考题，均分仅描述题库。' :
      picked.length === 4 ? '已选 4 科 · 符合七年选考规则，组合均分按四科等权。' :
        '已选 ' + picked.length + ' 科 · 仅作单科比较，尚未选满四科。');
    const reset = el('button', '清空选择');
    reset.type = 'button';
    reset.disabled = !picked.length;
    reset.onclick = () => { change(''); $('uec-circuit').focus({ preventScroll: true }); };
    state.append(reset);
    panel.append(state);
    return panel;
  }

  function uecInsights(data, ratings, picked, index) {
    const { years, total, topics } = data;
    const groups = UECReport.fields.filter(f => !picked.length || picked.includes(f.key)).map(f => {
      const rows = total.rows.filter(r => r.examSubject === f.key);
      for (const r of rows) r.reference = f.group + ' 组 · ' + r.n;
      return { ...f, name: f.number + ' ' + f.name, ...SchoolReport.stats(rows) };
    });
    const dist = EEReport.distribution(total.rows, ratings);
    const summary = el('div', undefined, 'uec-summary');
    const peak = dist.hard.filter(p => p.score === dist.peak);
    summary.append(el('h3', dist.total + ' 个小问 · ≥6 分 ' + dist.hard.length + ' 问 · 最高 ' + dist.peak + '/10'));
    if (!picked.length) {
      summary.append(el('p', '2021 年难问最多（9/108），其中电磁、力学、无机与有机化学各占两问。2022 年回落到 7/110，但量子的窄阱极限和力学的碰撞约束都达到 7 分。2025 年仅回路 (2)(e) 达到 6 分。七年合看，量子／统计有 8/54 问、力学有 7/58 问达到 6 分，基础数学为 0/57。'));
    } else if (peak.length) {
      const note = el('p', '所选科目的最高分出现在 ');
      for (const p of peak.slice(0, 3)) note.append(link(p.row.year + ' 年 ' + p.row.n + ' ' + p.label + ' ↗', TopicIndex.practiceURL(p.row, {})), '　');
      if (peak.length > 3) note.append('等 ' + peak.length + ' 问。');
      summary.append(note);
    }
    const errata = [['chem', '4(4)'], ['mechanics', '7(8)'], ['pchem', '10(1)']]
      .filter(([key]) => !picked.length || picked.includes(key));
    if (errata.length) summary.append(el('p', '2025 年科目 ' + errata.map(e => e[1]).join('、') + ' 有官方勘误，逐题页附原文。'));
    summary.append(subjectTable(groups, years, ratings));
    $('summary').append(summary);
    $('breakdown').append(el('h2', '分科命题特点'), el('p', '按原卷科目统计。展开查看考点组合、跨年题型变化与难问。'));
    appendFoldableRows($('breakdown'), groups.map(g => {
      const item = difficultyRow(g.group + ' 组 · ' + g.name, g, index, ratings);
      const intro = el('div', undefined, 'uec-method');
      const hits = topics.map(t => ({ name: t.name, count: g.rows.filter(r => r.k.includes(t.topic)).length }))
        .filter(t => t.count).sort((a,b) => b.count - a.count);
      intro.append(el('p', hits.slice(0, 4).map(t => t.name + ' ' + t.count + '/' + g.years + ' 年').join('，')), el('p', g.note));
      const pair = g.examples.map(y => g.rows.find(r => r.year === y));
      for (const r of pair) {
        const part = ratings[r.p].questions[r.q].parts.reduce((a,b) => a[1] >= b[1] ? a : b);
        if (part[1] < 6) intro.append(el('p', r.year + ' ' + part[0] + ' · ' + part[1] + ' 分　' + part[2]));
      }
      const query = new URLSearchParams({ school: 'uec', q: pair.map(r => r.q).join(',') });
      intro.append(link('对比 ' + g.examples.join(' 与 ') + ' 年原题 ↗', 'compare.html?' + query));
      item.querySelector('summary').after(intro);
      return item;
    }), '科目');
  }

  function uecTopic(topic, item) {
    const intro = el('div', undefined, 'uec-method');
    const dates = new Set(topic.rows.map(r => r.year));
    const recent = [...dates].filter(y => y >= 2023).length;
    intro.append(el('p', '2019–2022 出现 ' + (dates.size - recent) + '/4 年，2023–2025 出现 ' + recent + '/3 年。'));
    const subjects = [];
    function compare(a, b) {
      const params = new URLSearchParams({ school: 'uec', topic: topic.topic, q: a.q + ',' + b.q });
      return link('对比 ' + a.year + ' 与 ' + b.year + ' ↗', 'compare.html?' + params);
    }
    for (const f of UECReport.fields) {
      const rows = topic.rows.filter(r => r.examSubject === f.key);
      if (!rows.length) continue;
      subjects.push(f);
      const line = el('p', f.group + ' 组选考 · ' + f.name + '　' + rows.map(r => r.year).join('、'));
      if (rows.length > 1) line.append('　', compare(rows[0], rows[1]));
      intro.append(line);
    }
    if (topic.rows.length > 1 && subjects.length === topic.rows.length) {
      intro.append('跨科 ', compare(topic.rows[0], topic.rows.at(-1)));
    }
    item.querySelector('strong').append(el('span', subjects.length === 1 ? subjects[0].name + '选考' :
      subjects.length + ' 门选考', 'ee-badge'));
    item.querySelector('summary').after(intro);
  }

  function render(index, ratings, choice, periodId) {
    eraControls(index, ratings);
    const id = school.value;
    const uec = id === 'uec';
    span.closest('label').hidden = uec || id === 'keio' || id === 'sophia' || id === 'hokkaido' || id === 'tohoku' || id === 'kobe' || id === 'nagoya' || id === 'nitech';
    $('back').href = 'schools.html?school=' + encodeURIComponent(id);
    let records = {};
    try { records = QuestionBank.loadQuestionRecords(localStorage).records; } catch { /* Storage disabled */ }
    for (const key of ['summary', 'topics', 'years', 'breakdown']) $(key).replaceChildren();
    const name = school.selectedOptions[0].text;
    document.querySelector('.report h1').textContent = name + ' · 修考分析';
    document.title = name + '修考分析报告｜留日手记';
    if (id === 'keio') return keio(index, ratings, records, choice, periodId);
    if (id === 'sophia') return sophia(index, ratings, records, choice, periodId);
    if (id === 'hokkaido') return hokkaido(index, ratings, records, periodId);
    if (id === 'kobe') return kobe(index, ratings, records, periodId);
    if (id === 'tohoku') return tohoku(index, ratings, records, periodId);
    if (id === 'nitech') return nitech(index, ratings, records, periodId);
    if (id === 'nagoya') return nagoya(index, ratings, records, periodId);
    const combined = major.value === combinedEE;
    const report = id === 'utokyo' ? UTokyoReport : id === 'osaka' ? OsakaReport : id === 'kyushu' ? KyushuReport : null;
    let periods = id === 'waseda' ? EPSReport.periods : report?.periods || [];
    if (id === 'osaka' && major.value !== SchoolReport.combinedOsaka) {
      periods = periods.filter(p => Object.values(index.papers).some(paper =>
        paper.schoolId === id && program(paper) === major.value && paper.year >= p.start && paper.year <= p.end));
    }
    const period = periods.find(p => p.id === periodId);
    span.querySelector('option[value="period"]')?.remove();
    if (period) {
      span.add(new Option(period.start === period.end ? period.start : period.start + '–' + period.end, 'period'));
      span.value = 'period';
    }
    const query = new URLSearchParams({ school: id, major: major.value, span: period || uec ? '0' : span.value });
    if (period) query.set('period', period.id);

    const picked = uec ? UECReport.selection(choice) : [];
    if (picked.length) query.set('choice', picked.join(','));
    const sample = picked.length ? { ...index, questions: index.questions.filter(r =>
      index.papers[r.p].schoolId === id && picked.includes(ratings[r.p]?.questions[r.q]?.subject)) } : index;
    const data = analyze(sample, ratings, records, id, major.value, period || uec ? 0 : Number(span.value), choice, period, report?.directions);
    if (data?.choice) query.set('choice', data.choice);
    history.replaceState(null, '', '?' + query);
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
      const scope = data.tracks.length && data.choice ? '所选方向' : data.tus.length && data.choice ? '所选科目' : '';
      if (data.pairs.some(p => p.id === data.choice)) {
        $('status').append(' 仅统计允许该组合的 ' + years.at(-1).year + '–' + years[0].year + ' 年。');
      } else $('status').append(' ' + scope + '无逐题数据的年份为 ' + missing.join('、') + '，不计入频率分母。');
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
    if (data.eps.length || data.tracks.length) {
      $('summary').append(periodButtons(index, ratings, data.choice, period, periods));
      if (!period && span.value !== '0') $('summary').append(el('p', '当前按最近年份统计。点击时期按钮可切换到该时期的全部试卷。'));
    }
    if (data.tracks.length) $('summary').append(directionControls(data, periods, value => render(index, ratings, value, period?.id)));
    if (data.options.length || data.eps.length || data.tus.length) $('summary').append(choicePanel(data, value => render(index, ratings, value, period?.id)));
    if (id === 'science-tokyo') {
      const note = el('p', combined
        ? '合看覆盖全部年份。下方总数与高频考点合并计算，命题分析按新旧制度分别统计。平均题目难度不代表选答后的整卷难度。'
        : '按实施年统计。2016 年起为工学院电气电子系，2015 年及以前为理工学研究科旧制。');
      if (years.some(y => y.partial)) note.append(' 标为「部分收录」的年份只计已收录题目。');
      $('summary').append(note);
    }
    if (uec) {
      $('summary').append(uecPicker(picked, value => render(index, ratings, value)));
      nav.append(link('分科命题特点 ↓', '#breakdown'));
    }
    $('summary').append(metrics, nav);
    if (uec) uecInsights(data, ratings, picked, index);
    if (id === 'kyushu' && data.tracks.length) $('summary').append(kyushuInsights(data, ratings));
    else if (data.tracks.length) $('summary').append(id === 'osaka' ? osakaInsights(data, ratings) : utokyoInsights(data, ratings));
    if (data.eps.length) $('summary').append(epsInsights(data, ratings));
    if (data.tus.length) $('summary').append(tusInsights(data, ratings));
    if (id === 'science-tokyo') {
      $('summary').append(eraSummary(data, combined));
      const eraReport = i => analyze(index, ratings, records, id, major.options[i].value, 0);
      const modern = combined ? eraReport(0) : data;
      const old = combined ? eraReport(1) : data;
      if (combined && modern.options.length) $('summary').append(subjectComparison(modern));
      if (modern.options.length) $('summary').append(eeInsights(modern, ratings));
      if (old.end <= 2015 && old.total.rated === old.total.rows.length) $('summary').append(historyPanel(old, ratings));
    }
    $('topics').append(el('h2', '高频考点'), el('p', '按出现年数排序，展开可选题练习。'));
    if (data.options.length && !data.choice) {
      const hint = el('p', '当前包含两门选考。', 'ee-note');
      hint.append(link('选择电路或量子／物性 ↑', '#ee-choice'), '，只看自己要答的题。');
      $('topics').append(hint);
    }
    const topicRow = t => {
      const marks = [];
      if (data.options.length || combined) {
        const ids = new Set(t.rows.filter(r => r.year >= 2016).map(r => r.examSubject));
        if (ids.has('circuit')) marks.push('电路选考');
        if (ids.has('qm')) marks.push('量子选考');
        if (ids.has('math') || ids.has('em')) marks.push('必答');
      }
      for (const subject of [...data.eps, ...data.tus]) {
        if (t.rows.some(r => r.examSubject === subject.id)) marks.push(subject.name);
      }
      if ((id === 'osaka' && !data.choice) || (id === 'kyushu' && data.examSubjects.length > 1)) {
        for (const track of data.tracks) if (t.rows.some(r => r.direction === track.id)) marks.push(track.name);
      }
      if (data.ut.length) {
        const slots = new Set(t.rows.filter(r => r.year >= 2021).map(r => r.n.match(/\d+$/)?.[0]).filter(Boolean));
        if (slots.size) marks.push('六题卷 · 第 ' + [...slots].sort().join('、') + ' 题');
      }
      const item = groupRow(t.name, t.years + ' / ' + years.length + ' 年', t.years / years.length, t, index);
      if (uec) uecTopic(t, item);
      if (marks.length) item.querySelector('strong').append(el('span', (combined ? '新制·' : '') + marks.join(' / '), 'ee-badge'));
      return item;
    };
    appendFoldableRows($('topics'), topics.map(topicRow), '考点');
    if (!topics.length) $('topics').append(el('p', '暂无细分考点。'));
    $('years').append(el('h2', '历年题目难度'), el('p', '同年各场次合计，展开查看原卷和已收录的选答说明。'));
    if (uec || id === 'science-tokyo' || data.eps.length || data.tus.length || data.tracks.length) $('years').append(el('p', '颜色由浅到深表示小问占比，依次为低于 4 分、4 至不足 6 分、6 分及以上。展开可看难点。'));
    const yearRows = years.map(y => {
      const item = difficultyRow(y.partial ? y.year + ' · 部分收录' : y.year, y, index, ratings);
      if (uec) {
        const { hard } = EEReport.distribution(y.rows, ratings);
        const counts = UECReport.fields.map(f => [f.name, hard.filter(p => p.row.examSubject === f.key).length])
          .filter(([, count]) => count).sort((a, b) => b[1] - a[1]);
        if (counts.length) item.querySelector('summary').after(el('p', '≥6 分小问分布　' +
          counts.map(([name, count]) => name + ' ' + count + ' 问').join('、')));
      }
      return item;
    });
    appendFoldableRows($('years'), yearRows, '年份');
    if (uec) return;
    if (data.examSubjects.length) {
      if (data.tracks.length && id !== 'kyushu') $('breakdown').append(el('h2', '分方向难度'), el('p', '按主要内容归类，每道综合题只计一次。'));
      else $('breakdown').append(el('h2', '原卷科目'), el('p', '按试卷上的科目归属统计，每道题只计一次。'));
      for (const s of data.examSubjects) $('breakdown').append(difficultyRow(s.name, s, index, ratings));
      return;
    }
    $('breakdown').append(el('h2', '分科难度'), el('p', '一道题涉及多科时，在每科各计一次。'));
    for (const s of subjects) $('breakdown').append(difficultyRow(s.name, s, index, ratings));
  }

  async function start() {
    const [index, ratings] = await Promise.all([
      fetch(TopicIndex.INDEX_PATH + '?v=20261227-kb').then(r => {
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
    function updatePrograms(preferred, choice, period) {
      const papers = Object.values(index.papers).filter(p => p.schoolId === school.value);
      if (school.value === 'science-tokyo') papers.sort((a, b) => b.year - a.year);
      const names = [...new Set(papers.map(program))];
      if (school.value === 'science-tokyo') names.push(combinedEE);
      if (school.value === 'kyushu') {
        if (preferred && preferred.includes('電子デバイス工学専攻') && !period) period = 'legacy';
        names.splice(0, names.length, SchoolReport.combinedKyushu);
      }
      if (school.value === 'nagoya') names.splice(0, names.length, SchoolReport.combinedNagoya);
      if (school.value === 'osaka') names.unshift(SchoolReport.combinedOsaka);
      major.replaceChildren(...names.map(n => {
        if (school.value === 'osaka' && n !== SchoolReport.combinedOsaka) {
          return new Option(n.includes('基礎科目共通') ? '仅共通基础卷（2011–2025）' : '电气工学（不含共通基础卷）', n);
        }
        const shortName = school.value === 'tus' && n.startsWith('工学研究科 · 電気工学専攻 · ')
          ? '工学电气 · ' + n.split(' · ')[2] : n;
        return new Option(shortName, n);
      }));
      if (names.includes(preferred)) major.value = preferred;
      render(index, ratings, choice, period);
    }
    school.onchange = () => updatePrograms();
    major.onchange = () => {
      if (school.value === 'science-tokyo') span.value = '0';
      render(index, ratings);
    };
    const selectedChoice = () => new URLSearchParams(location.search).get('choice');
    span.onchange = () => render(index, ratings, selectedChoice());
    window.addEventListener('pageshow', event => { if (event.persisted) render(index, ratings, selectedChoice(), new URLSearchParams(location.search).get('period')); });
    updatePrograms(params.get('major'), params.get('choice'), params.get('period'));
    document.querySelector('.filters').hidden = false;
  }
  start().catch(error => {
    console.error(error);
    $('status').textContent = '报告加载失败，请刷新重试。';
  });
})();
