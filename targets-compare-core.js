(function (root) {
  'use strict';

  // 按招生记录白名单关联历史试卷。不能用学校名、关键词或相似专攻名代替。
  const routes = new Map();
  function register(ids, pattern, rule, required = [], optional = [], note = '') {
    for (const id of ids) routes.set(id, { pattern, rule, required, optional, note });
  }
  register(['utokyo-eng-ee'], /^utokyo-ee-/, '专业选答 2 题，共 150 分钟', [],
    ['electromagnetism','circuits','information','solid-state','control','power']);
  register(['science-ee-b'], /^science-tokyo-ee-/, '数学、电磁必答，电路与量子／物性二选一。A、B 由学校指定',
    ['math','electromagnetism'], ['circuits','quantum','solid-state'], '含旧制电气电子、电子物理卷');
  register(['electrical-energy','communication','electronics'].map(k => 'tohoku-eng-' + k + '-general'),
    /^tohoku-ee-/, '基础专业 6 题选 3', [], ['math','electromagnetism','circuits','information','physics'], '三专攻共用卷，含早期分册');
  register(['waseda-electronic-physical'], /^waseda-eps-/, '新版問題一覧待更新，旧科目仅供参考');
  register(['tus-eng-electrical'], /^tus-electrical-\d+-general$/, '电磁、电气回路、电子回路及面试');
  register(['tus-eng-electrical-foreign'], /^tus-electrical-\d+-intl$/, '材料审查后进行专业考试和面试');
  register(['tus-creative-electrical'], /^tus-ee-\d+-(denshi|kairo|sugaku|denjiki)$/, '电气数学、电磁、电气回路、电子回路及面试');
  register(['tus-creative-electrical-foreign'], /^tus-ee-\d+-intl$/, '专业笔试、口试及面试');
  register(['kobe-ee-physics-general'], /^kobe-ee-(2025|2026)-(math|kairo|denjiki|ryoushibussei|device)$/,
    '数学、回路与电子物理三个分野', ['math','circuits','electromagnetism','solid-state'], [], '仅分流后电子物理与共同卷');
  register(['kobe-ee-information-general'], /^kobe-ee-(2025|2026)-(math|kairo|ronri|joho|datakozo|data)$/,
    '数学、回路必答，电子信息四选三', ['math','circuits'], ['information','communications'], '仅分流后电子信息与共同卷');
  register(['keio-st-electrical-august'], /^keio-i-electrical-/, '四科各一题，全答',
    ['math','circuits','information','solid-state'], [], '对应旧 I 电气电子卷，含小论文选题');
  register(['information','energy'].map(k => 'kyushu-isee-' + k + '-devices-general-written'),
    /^kyushu-isee-ee-/, '数学有必选与选答，专业五选二', [], ['circuits','electromagnetism','control','solid-state'], '两课程共用电气电子卷');
  register(['osaka-eng-electrical-general','osaka-eng-electrical-foreign-summer'], /^osaka-ee-/,
    '数学 3 题，电磁及电气电子回路中选 2 题', ['math'], ['electromagnetism','circuits'], '电气方向及共通基础卷，含旧制');
  register([1,2,3].map(n => 'nagoya-electrical-' + n + '-general'), /^nagoya-ee-\d{4}$/,
    '基础 5 题选 3，专业 6 题选 3，电气、电子、逻辑回路最多选 2 题', [],
    ['math','electromagnetism','circuits','information','power','solid-state'], '三专攻共用卷，含旧制');
  register(['nitech-ee-general'], /^nitech-ee-202[0-7]$/,
    '控制、电气回路、电磁学、电子回路四题全答，180 分钟', ['circuits','electromagnetism','control'], [], '仅一般卷，2020 年度起');
  register(['nitech-ee-international'], /^nitech-ee-202[1-7]-international$/,
    '电气回路、电磁学两题全答，120 分钟', ['circuits','electromagnetism'], [], '仅私费留学生卷，2021 年度起');
  register(['hokkaido-ist-electronics-general'], /^hokkaido-joele-/, '专业一五选三，专业二五选二', [],
    ['math','electromagnetism','circuits','quantum','solid-state','communications'], '含不完整分册');
  for (const term of ['april','october']) {
    register([1,2,3].map(n => 'uec-engineering-science-' + n + '-' + term + '-general'),
      /^uec-fundamental-/, '11 科选 4，至少一科来自群 I', [],
      ['math','circuits','physics','electromagnetism','quantum','chemistry','biology'], '基盘理工共用卷');
  }
  for (const term of ['september','february']) {
    register(['electrical','information','mechanical'].map(k => 'sophia-st-' + k + '-' + term + '-general'),
      /^sophia-scitec-/, '出愿时七选一，领域不限定题群', [], [], '仅收录电气电子及信息学题群，含两场');
  }

  const examples = ['utokyo-eng-ee','science-ee-b','tohoku-eng-electrical-energy-general'];
  function available(data) {
    return data.records.filter(r => !r.publicationStatus && r.sources.length);
  }
  function preferred(records, school) {
    const options = records.filter(r => r.universityId === school);
    return options.find(r => routes.has(r.id)) || options.find(r => r.admissionType === 'general') || options[0];
  }

  // skip 为考生不打算选答的知识点科目。只去掉这些科目的标签，跨科题仍按其余标签计入。
  function groups(index, record, span, paperGroup, skip = new Set(), eligible) {
    const route = routes.get(record.id);
    if (!route) return null;
    let rows = index.questions.filter(r => {
      const p = index.papers[r.p];
      return p && p.schoolId === record.universityId && route.pattern.test(r.p) &&
        (!paperGroup || record.universityId !== 'sophia' || r.p.endsWith('-' + paperGroup));
    });
    if (eligible) rows = rows.filter(r => eligible(index.papers[r.p],r.p,record));
    if (!rows.length) return null;
    const year = r => index.papers[r.p].year;
    const years = [...new Set(rows.map(year))].sort((a,b) => b-a);
    if (span) years.splice(span);
    const sample = rows.filter(r => years.includes(year(r))).sort((a,b) => year(b)-year(a));
    const topics = new Map();
    for (const row of sample) {
      for (const id of new Set(row.k)) {
        if (skip.has(id.split('.')[0])) continue;
        if (!topics.has(id)) topics.set(id, { years: new Set(), rows: [] });
        const hit = topics.get(id);
        hit.years.add(year(row));
        hit.rows.push(row);
      }
    }
    return { record, years, rows: sample, topics };
  }

  function compare(index, records, span = 0, paperGroup = '', skip = new Set(), eligible) {
    const columns = records.map(r => groups(index, r, span, paperGroup, skip, eligible));
    // 缺题库时不缩小分母，也不把缺失列当作未出题。
    if (columns.length < 2 || columns.includes(null)) return { columns, topics: null };
    const topics = [];
    for (const subject of index.subjects) for (const { id, name } of subject.topics) {
      if (skip.has(subject.id)) continue;
      const hits = columns.map(c => c.topics.get(id));
      const count = hits.filter(Boolean).length;
      if (!count) continue;
      const ratios = hits.map((h,i) => h ? h.years.size / columns[i].years.length : 0);
      const min = Math.min(...ratios);
      const mean = ratios.reduce((sum,n) => sum+n,0) / columns.length;
      topics.push({ id, name, subject: subject.name, hits, count, min, mean });
    }
    topics.sort((a,b) => b.count-a.count || b.min-a.min || b.mean-a.mean || a.id.localeCompare(b.id));
    return { columns, topics };
  }

  // 按考点、学校轮流取题，综合题只出现一次。保留命中它的全部共同考点。
  function sheet(model, records, todo) {
    const items = new Map();
    for (const t of model.topics || []) {
      if (t.count !== model.columns.length) continue;
      const depth = Math.max(...t.hits.map(h => h.rows.length));
      for (let i = 0; i < depth; i++) t.hits.forEach((hit, school) => {
        const row = hit.rows[i];
        if (!row) return;
        const done = records[row.q]?.completed === true;
        if (todo && done) return;
        if (!items.has(row.q)) items.set(row.q, { row, school, done, topics: [] });
        items.get(row.q).topics.push(t.name);
      });
    }
    return [...items.values()];
  }
  const api = { routes, examples, available, preferred, compare, sheet };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TargetComparison = api;
})(globalThis);
