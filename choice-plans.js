(function (root) {
  'use strict';
  // Scope: matched admissions records only (TargetComparison.groups). Freeze the verified
  // sessions explicitly so an imported year cannot silently inherit another year's rules.
  const rules = {
    utokyo: ['专业六选二。按 2027 年 4 月入学要项套用六题卷，历史卷未注明选数。', [2021,2022,2023,2024,2025]],
    'science-tokyo': ['B 日程 160 分钟卷，数学、电磁必答，电路与量子／物性二选一。', [2019,2021,2022,2023,2024,2025]],
    tohoku: ['仅合卷，六选三。2024 年 2 月双册排除。', [2024,2025,2026]],
    hokkaido: ['仅完整新制卷，第一册五选三，第二册五选二。2022 数学考点含两组选答。', [2019,2022,2023,2024]],
    kyushu: ['数学前两题必答，向量分析与概率统计二选一。专业五选二，选科后全答。', [2024,2025,2026]],
    osaka: ['只计合卷，数学三题必答，电磁与回路共四题选二。', [2026]],
    uec: ['十一选四，至少一门来自群 I。', [2019,2020,2021,2022,2023,2024,2025]],
    nagoya: ['基础五选三，专业六选三，电气、电子、逻辑回路最多选两题。2026 年度缺基础卷，不计。', [2014,2015,2016,2017,2018,2019,2020,2022,2023,2025]],
    kobe: ['只计回路 A、B 全答的 2026 年卷。数学、回路必答，电子物理三科全答，电子信息四选三。', [2026]]
  };
  // Use admission IDs for programs sharing a university but not a paper.
  const profiles = {
    'tus-eng-electrical': ['工学一般 · 三科各 60 分钟。卷面未注明跨科选答，合看电磁、电气回路和电子回路。', [2016,2021,2023,2024,2025]],
    'tus-eng-electrical-foreign': ['工学留学生 · 仅用留学生三科卷。卷面未注明跨科选答，按三科合看。', [2024,2025]],
    'tus-creative-electrical': ['创域一般 · 电气数学四选三，其余电磁、电气回路、电子回路按收录全卷纳入。未注明跨科选答。', [2025]],
    'tus-creative-electrical-foreign': ['创域留学生 · 仅收录专业卷一道 RL 与开关电路题，不套用一般入试数学规则。', [2025]],
    waseda: ['近年卷没有注明跨科选答，按收录三科合看。新版問題一覧待公布，不据此认定必答。', [2021,2022,2023,2024,2025,2026]],
    pair: ['历史卷 · 力学、电磁气学、回路理论三选二，每科两部分均答。不能沿用到本期。', [2014,2015,2016,2017]],
    triple: ['历史卷 · 三科全答，每科两部分均答。不能沿用到本期。', [2018,2019]],
    keio: ['旧 I 卷 · 电路、信息、物性、数学各一题全答。现行 H 分野请以要项为准。', [2022,2023,2024]],
    essay: ['旧 I 卷 · I1–I3 全答，I4 小论文三选二。已练按整道 I4 记录，现行第四题为数学。', [2021]],
    sophia: ['出愿时七选一。仅比较同时有两份卷的年度，电气电子六题全答，信息学七选五。', [2025]],
    early: ['电气电子旧卷 · 只收录 9 月场，数学分两题，七题全答。', [2016,2017,2018]],
    electrical: ['出愿时七选一 · 电气电子分卷六题全答。', [2025,2026]],
    information: ['出愿时七选一 · 信息学分卷七选五。', [2025]]
  };
  function profile(record, filters = {}) {
    const school = record.universityId;
    if (school === 'tus') return profiles[record.id];
    if (school === 'waseda' && ['pair','triple'].includes(filters.waseda)) return profiles[filters.waseda];
    if (school === 'keio' && filters.keio === 'essay') return profiles.essay;
    if (school === 'sophia' && ['electrical','information','early'].includes(filters.group)) return profiles[filters.group];
    return profiles[school] || rules[school];
  }
  function description(record, filters) {
    const rule = profile(record, filters);
    const month = record.id.includes('-february-') ? '2 月场' : '9 月场';
    return (record.universityId === 'sophia' ? month + ' · ' : '') + rule[0];
  }
  function choose(items, n) {
    if (!n) return [[]];
    return items.flatMap((x,i) => choose(items.slice(i+1),n-1).map(t => [x,...t]));
  }
  function blocks(record, filters) {
    switch (record.universityId) {
      case 'waseda': {
        const subjects = ['physics','em','circuit'];
        return filters.waseda === 'pair' ? choose(subjects,2) : [subjects];
      }
      case 'keio': return [['circuit','info','materials','math']];
      case 'tus': {
        const fixed = ['em','circuit','electronics'];
        if (record.id === 'tus-creative-electrical-foreign') return [['specialty']];
        if (record.id === 'tus-creative-electrical') return choose(['q1','q2','q3','q4'],3).map(b => fixed.concat(b));
        return [fixed];
      }
      case 'sophia': {
        const electrical = ['ee-math','ee-em','ee-electronics','ee-circuit'];
        const info = choose(['hardware','languages','numerical','signal','algorithms','database','math'],5);
        if (['early','electrical'].includes(filters.group)) return [electrical];
        return filters.group === 'information' ? info : [electrical,...info];
      }
      case 'utokyo': return choose(['em','circuit','info1','info2','solid','control'],2);
      case 'science-tokyo': return [['math','em','circuit'],['math','em','qm']];
      case 'tohoku': return choose(['em','circuit','hardware','software','physics','math'],3);
      case 'hokkaido': return choose(['math','device','em','circuit','electronic'],3)
        .flatMap(a => choose(['digital','quantum','solid','network','optics'],2).map(b => a.concat(b)));
      case 'kyushu': return ['m3','m4'].flatMap(m => choose(['a','b','c','d','e'],2).map(b => ['m1','m2',m,...b]));
      case 'osaka': return choose(['q4','q5','q6','q7'],2).map(b => ['q1','q2','q3',...b]);
      case 'uec': {
        const first = ['circuit','optics','quantum','chem','molbio'];
        return choose([...first,'math','mechanics','em','device','pchem','cell'],4).filter(b => b.some(x => first.includes(x)));
      }
      case 'nagoya': {
        const { combinations } = root.NagoyaReport || require('./report-nagoya');
        return combinations('基础').flatMap(a => combinations('专业').map(b => a.concat(b)));
      }
      case 'kobe': return record.id === 'kobe-ee-physics-general'
        ? [['math','kairo','denjiki','ryoushi','device']]
        : choose(['ronri','joho','datakozo','data'],3).map(b => ['math','kairo',...b]);
      default: return [];
    }
  }
  function stats(rows) {
    const scores = rows.flatMap(r => r.scores);
    return { total:scores.length, hard:scores.filter(s => s >= 6).length,
      mean:scores.length ? scores.reduce((a,b) => a+b,0)/scores.length : null,
      peak:scores.length ? Math.max(...scores) : null, done:rows.filter(r => r.done).length };
  }
  function eligible(paper, id, record, filters = {}) {
    if (paper.schoolId === 'sophia') {
      const term = record.id.includes('-february-') ? 'february' : 'september';
      const group = filters.group === 'early' ? 'electrical' : filters.group;
      if (!id.includes('-'+term+'-') || (group && !id.endsWith('-'+group))) return false;
    }
    return profile(record,filters)?.[1].includes(paper.year) &&
      (paper.schoolId !== 'tohoku' || /^tohoku-ee-(2024-08|2025-0[38]|2026-03)$/.test(id));
  }
  function summarizeChoice(id, label, rows) {
    const topics = new Set(rows.flatMap(r => r.k));
    const practiced = new Set(rows.filter(r => r.done).flatMap(r => r.k));
    return { id, label, rows, topics, practiced, ...stats(rows) };
  }
  function essayOptions(col, index, ratings, progress) {
    const report = root.KeioReport || require('./report-keio');
    const source = col.rows.filter(r => index.papers[r.p].year === 2021);
    if (source.length !== 4 || !source.every(r => ratings[r.p]?.questions[r.q]?.parts)) return [];
    return report.choices.map(choice => {
      const sample = report.sample(index,ratings,'old',choice);
      const rows = sample.questions.map(r => {
        const parts = sample.ratings[r.p].questions[r.q].parts;
        return { ...r, session:'2021', parts, scores:parts.map(p => p[1]), done:!!progress[r.q]?.completed };
      });
      return summarizeChoice('essay-'+choice,'小论文 · '+Array.from(choice,n => report.prompts[n-1][0]).join(' ＋ '),rows);
    });
  }
  function choiceLabel(record, choice, variable, filters) {
    switch (record.universityId) {
      case 'keio': return '电路、信息、物性、数学全答';
      case 'waseda':
        if (!variable.length) return filters.waseda === 'triple' ? '三科全答（旧制）' : '三科合看（参考）';
        break;
      case 'tus':
        if (record.id === 'tus-creative-electrical-foreign') return '专业卷样本';
        if (variable.length) return '电气数学第 ' + choice.filter(k => k.startsWith('q')).map(k => k.slice(1)).join('、') + ' 题';
        return '三科合看（参考）';
      case 'sophia':
        if (choice[0].startsWith('ee-')) return filters.group === 'early' ? '电气电子 · 七题全答' : '电气电子 · 六题全答';
        return '信息学 · ' + variable.join(' ＋ ');
    }
    return variable.join(' ＋ ') || '全答';
  }
  function options(col, index, ratings, progress, filters = {}) {
    const school = col.record.universityId;
    if (!profile(col.record,filters)) return [];
    if (school === 'keio' && filters.keio === 'essay') return essayOptions(col,index,ratings,progress);
    const choices = blocks(col.record,filters);
    const labels = { m3:'向量分析', m4:'概率统计' };
    const sessions = new Map();
    for (const r of col.rows) {
      const year = index.papers[r.p].year;
      if (!eligible(index.papers[r.p],r.p,col.record,filters)) continue;
      const session = school === 'tohoku' ? r.p.slice(-7) : String(year);
      const paper = ratings[r.p], q = paper?.questions[r.q];
      if (!q?.parts || q.chooseParts || q.chooseOne) return [];
      let key = q.subject;
      if (school === 'sophia' && r.p.endsWith('-electrical')) key = 'ee-' + key;
      if (school === 'tus' && key === 'math') key = r.q.split('-').at(-1);
      if (school === 'osaka' || (school === 'kyushu' && key === 'math')) key = r.q.split('-').at(-1);
      if (school === 'nagoya') {
        const report = root.NagoyaReport || require('./report-nagoya');
        key = report.fieldOf(r.q);
        labels[key] ||= report.fields.find(f => f.key === key).name;
      }
      labels[key] ||= school === 'osaka' ? r.n : paper.subjects.find(s => s.id === q.subject).label;
      if (!sessions.has(session)) sessions.set(session, []);
      sessions.get(session).push({ ...r, key, session, parts:q.parts, scores:q.parts.map(p => p[1]), done:!!progress[r.q]?.completed });
    }
    const keys = new Set(choices.flat());
    if (!sessions.size || [...sessions.values()].some(rows => rows.some(r => !keys.has(r.key)) ||
        [...keys].some(key => !rows.some(r => r.key === key)))) return [];
    const fixed = new Set([...keys].filter(k => choices.every(c => c.includes(k))));
    const all = [...sessions.values()].flat();
    return choices.map(c => {
      const rows = all.filter(r => c.includes(r.key));
      const label = choiceLabel(col.record,c,c.filter(x => !fixed.has(x)).map(k => labels[k]),filters);
      return summarizeChoice(c.join('-'),label,rows);
    });
  }
  function measure(parts) {
    const union = new Set(parts.flatMap(p => [...p.topics]));
    const common = [...parts[0].topics].filter(t => parts.every(p => p.topics.has(t)));
    const learned = new Set(parts.flatMap(p => [...p.practiced]));
    const sum = key => parts.reduce((n,p) => n+p[key],0);
    return { parts, common, extra:[...union].filter(t => !common.includes(t)),
      overlap:union.size ? common.length/union.size : 0, practiced:learned.size, size:union.size,
      done:sum('done'), hard:sum('hard'), total:sum('total') };
  }
  function rank(lists, sort) {
    const results = [];
    function walk(parts) {
      if (parts.length === lists.length) results.push(measure(parts));
      else for (const option of lists[parts.length]) walk([...parts,option]);
    }
    walk([]);
    return results.sort((a,b) =>
      (sort === 'extra' ? a.extra.length-b.extra.length :
        sort === 'progress' ? b.practiced/b.size-a.practiced/a.size :
        sort === 'hard' ? a.hard/a.total-b.hard/b.total : 0) ||
      b.overlap-a.overlap || b.common.length-a.common.length || a.extra.length-b.extra.length);
  }
  function warning({record, years, rows}) {
    const has = test => years.some(test);
    const school = record.universityId;
    switch (school) {
      case 'hokkaido':
        return [has(y => y < 2019) && '含旧制卷', years.includes(2016) && '2016 仅收录第二册，第一册考点覆盖可能偏低'].filter(Boolean).join('。');
      case 'tohoku':
        return rows.some(r => r.p.slice(10,17) < '2024-08') ? '含 2024 年 8 月改革前的分册，不能将其视为六选三合卷。' : '';
      case 'science-tokyo':
        return has(y => y < 2016) ? '含旧制电气电子、电子物理卷。' : has(y => y < 2019) ? '含 2016–2018 年 240 分钟卷。' : '';
      case 'utokyo': return has(y => y < 2021) ? '含六题卷之前的试题，题数及分科不同。' : '六题卷未注明当年选答数量。';
      case 'osaka': return has(y => y < 2026) ? '含 2026 年合卷改革前的共通基础与专业分册。' : '';
      case 'nagoya': return [has(y => y < 2014) && '含 2013 年度以前的六题基础卷', years.includes(2026) && '2026 年度仅收录专业卷，基础考点覆盖可能偏低'].filter(Boolean).join('。');
      case 'kyushu': return has(y => y < 2024) ? '含 2024 年以前电路科内选答的旧卷。' : '';
      case 'waseda': return has(y => y >= 2021) ? '2021–2026 年所收录卷未注明选科规则。' : '';
      case 'sophia': return '仅收录电气电子及信息学题群。';
      case 'keio': return has(y => y === 2021) ? '旧 I 电气电子卷，2021 年第四题为小论文。' : '旧 I 电气电子卷。';
      case 'kobe': return '只计分流后的对应方向和共同卷。';
      default: return '';
    }
  }
  const api = { profile, description, options, rank, stats, warning, eligible };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ChoicePlans = api;
})(globalThis);
