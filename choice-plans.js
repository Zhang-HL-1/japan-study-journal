(function (root) {
  'use strict';
  // Scope: matched admissions records only (TargetComparison.groups). Freeze the verified
  // sessions explicitly so an imported year cannot silently inherit another year's rules.
  const rules = {
    utokyo: ['专业六选二。按 2027 年 4 月入学要项套用六题卷，历史卷未注明选数。', [2021,2022,2023,2024,2025]],
    'science-tokyo': ['B 日程 160 分钟卷，数学、电磁必答，电路与量子／物性二选一。', [2019,2021,2022,2023,2024,2025]],
    tohoku: ['仅合卷，六选三。2024 年 2 月双册排除。', [2024,2025,2026]],
    hokkaido: ['仅完整新制卷，第一册五选三，第二册五选二。', [2019,2023,2024]],
    kyushu: ['数学前两题必答，向量分析与概率统计二选一。专业五选二，选科后全答。', [2024,2025,2026]],
    osaka: ['只计合卷，数学三题必答，电磁与回路共四题选二。', [2026]],
    uec: ['十一选四，至少一门来自群 I。', [2019,2020,2021,2022,2023,2024,2025]],
    kobe: ['只计回路 A、B 全答的 2026 年卷。数学、回路必答，电子物理三科全答，电子信息四选三。', [2026]]
  };
  function choose(items, n) {
    if (!n) return [[]];
    return items.flatMap((x,i) => choose(items.slice(i+1),n-1).map(t => [x,...t]));
  }
  function blocks(record) {
    switch (record.universityId) {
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
  function eligible(paper, id) {
    return rules[paper.schoolId]?.[1].includes(paper.year) &&
      (paper.schoolId !== 'tohoku' || /^tohoku-ee-(2024-08|2025-0[38]|2026-03)$/.test(id));
  }
  function options(col, index, ratings, progress) {
    const school = col.record.universityId;
    const rule = rules[school];
    if (!rule) return [];
    const choices = blocks(col.record);
    const labels = { m3:'向量分析', m4:'概率统计' };
    const sessions = new Map();
    for (const r of col.rows) {
      const year = index.papers[r.p].year;
      if (!eligible(index.papers[r.p],r.p)) continue;
      const session = school === 'tohoku' ? r.p.slice(-7) : String(year);
      const paper = ratings[r.p], q = paper?.questions[r.q];
      if (!q?.parts || q.chooseParts || q.chooseOne) return [];
      let key = q.subject;
      if (school === 'osaka' || (school === 'kyushu' && key === 'math')) key = r.q.split('-').at(-1);
      labels[key] ||= school === 'osaka' ? r.n : paper.subjects.find(s => s.id === q.subject).label;
      if (!sessions.has(session)) sessions.set(session, []);
      sessions.get(session).push({ ...r, key, session, scores:q.parts.map(p => p[1]), done:!!progress[r.q]?.completed });
    }
    const keys = new Set(choices.flat());
    if (!sessions.size || [...sessions.values()].some(rows => rows.some(r => !keys.has(r.key)) ||
        [...keys].some(key => !rows.some(r => r.key === key)))) return [];
    const fixed = new Set([...keys].filter(k => choices.every(c => c.includes(k))));
    const all = [...sessions.values()].flat();
    return choices.map(c => {
      const rows = all.filter(r => c.includes(r.key));
      const topics = new Set(rows.flatMap(r => r.k));
      const done = new Set(rows.filter(r => r.done).flatMap(r => r.k));
      return { id:c.join('-'), label:c.filter(x => !fixed.has(x)).map(k => labels[k]).join(' ＋ ') || '全答',
        rows, topics, practiced:done, ...stats(rows) };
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
      case 'kyushu': return has(y => y < 2024) ? '含 2024 年以前电路科内选答的旧卷。' : '';
      case 'waseda': return '2021–2026 年所收录卷未注明选科规则。';
      case 'sophia': return '仅收录电气电子及信息学题群。';
      case 'keio': return '旧 I 电气电子卷含小论文选题。';
      case 'kobe': return '只计分流后的对应方向和共同卷。';
      default: return '';
    }
  }
  const api = { rules, options, rank, stats, warning, eligible };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ChoicePlans = api;
})(globalThis);
