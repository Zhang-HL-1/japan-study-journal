(() => {
  'use strict';
  const C = TargetComparison, $ = id => document.getElementById(id);
  const catalog = C.available(EXAM_SCOPE_DATA);
  const schools = EXAM_SCOPE_DATA.universities.filter(s => catalog.some(r => r.universityId === s.id));
  const names = new Map(schools.map(s => [s.id, s.name]));
  const banked = new Set(catalog.filter(r => C.routes.has(r.id)).map(r => r.universityId));
  const out = $('content'), params = new URLSearchParams(location.search);
  const tabs = ['topics','scope','sheet','plans'];
  let index, failed = false, model, selected = [], progress = {};
  let tab = tabs.includes(params.get('view')) ? params.get('view') : 'topics';
  let bucket = params.get('show') || 'all', onlyTodo = params.get('todo') === '1';
  let single = params.get('topic') || '';
  const skip = new Set((params.get('skip') || '').split(',').filter(Boolean));
  let limit = Math.max(20, Math.min(3000, Number(params.get('limit')) || 20));
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function action(text, click, cls) {
    const button = el('button', text, cls);
    button.type = 'button';
    button.onclick = click;
    return button;
  }
  function link(text, href) {
    const a = el('a', text);
    a.href = href;
    return a;
  }
  const name = r => names.get(r.universityId);
  const program = r => [r.department, r.course].filter(Boolean).join(' · ');
  const scopeURL = r => 'exam-scope.html?' + new URLSearchParams({record:r.id, admission:r.admissionType});
  function readProgress() {
    try { progress = QuestionBank.loadQuestionRecords(localStorage).records || {}; }
    catch { progress = {}; }
  }
  function fromDesk() {
    let targets = [];
    try { targets = StudyTargets.read(localStorage); } catch { /* 存储不可用时允许手选 */ }
    return targets.map(t => C.preferred(catalog,t.school)).filter(Boolean);
  }
  function load(list, message) {
    selected = list;
    $('origin').textContent = message + '　请核对专攻与选拔方式。这里的选择不会改动书桌。';
    if (!selected.length) selected = C.examples.map(id => catalog.find(r => r.id === id));
  }
  function reset() {
    locks.clear();
    bucket = 'all';
    single = '';
    limit = 20;
    if (tab === 'sheet') tab = 'topics';
    for (const id of ['group','waseda','keio']) $(id).selectedIndex = 0;
    render();
  }
  function edit(i, record) {
    if (record) selected[i] = record;
    else selected.splice(i,1);
    $('origin').textContent = '正在比较自选专攻。更改只保留在当前网址中，不会改动书桌。';
    reset();
  }
  function cards() {
    const box = $('choices');
    box.replaceChildren();
    box.style.setProperty('--n', selected.length);
    selected.forEach((r,i) => {
      const card = el('section'), head = el('div',null,'tc-head');
      const school = el('select'), course = el('select');
      school.setAttribute('aria-label','学校 ' + (i+1));
      course.setAttribute('aria-label',name(r) + ' 专攻与选拔');
      const withBank = el('optgroup'), scopeOnly = el('optgroup');
      withBank.label = '有逐题真题';
      scopeOnly.label = '仅有招生资料';
      for (const s of schools) {
        if (s.id !== r.universityId && selected.some(a => a.universityId === s.id)) continue;
        (banked.has(s.id) ? withBank : scopeOnly).append(new Option(s.name,s.id));
      }
      school.append(...[withBank,scopeOnly].filter(g => g.children.length));
      school.value = r.universityId;
      school.onchange = () => edit(i,C.preferred(catalog,school.value));
      const groups = new Map();
      const linked = catalog.filter(a => a.universityId === r.universityId && C.routes.has(a.id));
      if (linked.length) {
        const group = el('optgroup');
        group.label = '有逐题真题';
        for (const a of linked) group.append(new Option('● ' + program(a) + ' · ' + a.selectionName + ' · ' + a.entryYear,a.id));
        course.append(group);
      }
      for (const a of catalog.filter(a => a.universityId === r.universityId && !C.routes.has(a.id))) {
        if (!groups.has(a.graduateSchool)) {
          const group = el('optgroup');
          group.label = a.graduateSchool;
          course.append(group);
          groups.set(a.graduateSchool,group);
        }
        groups.get(a.graduateSchool).append(new Option(program(a) + ' · ' + a.selectionName + ' · ' + a.entryYear,a.id));
      }
      course.value = r.id;
      course.onchange = () => edit(i,catalog.find(a => a.id === course.value));
      head.append(school);
      if (selected.length > 1) {
        const remove = action('×',() => edit(i,null));
        remove.setAttribute('aria-label','移除' + name(r));
        head.append(remove);
      }
      const col = model?.columns[i];
      course.title = course.selectedOptions[0].text;
      const stamp = col && (index.papers[col.rows[0].p].yearBasis === 'exam' ? '实施年' : '年度');
      const years = col && (col.years.length <= 5 ? col.years.join('、') : col.years.at(-1) + '–' + col.years[0]);
      card.append(head,course,el('small', r.graduateSchool + ' · ' + r.selectionName + ' · ' + r.entryYear));
      if (index) {
        const line = el('small', col ? years + ' ' + stamp + ' · ' + col.years.length + ' 年 / ' + col.rows.length + ' 题' : '暂无对应逐题样本','tc-sample');
        card.append(line);
      }
      box.append(card);
    });
    $('add').disabled = selected.length >= StudyTargets.MAX;
    $('add').textContent = $('add').disabled ? '已选 4 所' : '＋ 添加学校';
  }
  function updateURL() {
    const u = new URLSearchParams({ records:selected.map(r => r.id).join(','), view:tab });
    if ($('span').value !== '5') u.set('span',$('span').value);
    if (!$('group-picker').hidden && $('group').value) u.set('group',$('group').value);
    for (const id of ['waseda','keio']) {
      if (selected.some(r => r.universityId === id) && $(id).selectedIndex > 0) u.set(id,$(id).value);
    }
    if (bucket !== 'all') u.set('show',bucket);
    if ($('verified').checked) u.set('verified','1');
    if (skip.size) u.set('skip',[...skip].join(','));
    if (tab === 'sheet' && onlyTodo) u.set('todo','1');
    if (tab === 'sheet' && limit > 20) u.set('limit',limit);
    if (tab === 'sheet' && single) u.set('topic',single);
    if (tab === 'plans') {
      u.set('order',order);
      for (const r of selected) if (locks.get(r.id)) u.set(r.id,locks.get(r.id));
    }
    history.replaceState(null,'','?' + u);
  }

  function table(label) {
    const t = el('table');
    t.setAttribute('aria-label',label);
    const row = t.createTHead().insertRow();
    for (const title of ['对比项目',...selected.map(name)]) row.append(el('th',title));
    out.append(t);
    const body = t.createTBody();
    return (title, fn) => {
      const row = body.insertRow();
      row.append(el('th',title));
      selected.forEach((r,i) => row.insertCell().append(fn(r,i)));
    };
  }
  function scope() {
    out.append(el('h2','招生要项对照'),el('p','“列出”表示原文提及，必选关系请看要项。“—”表示摘录中未识别，不能据此排除考试内容。'));
    const add = table('各校考试科目及原文');
    const hits = selected.map(r => ExamScopeSubjects.classify(r));
    const focus = ['math','electromagnetism','circuits','control','information','quantum','solid-state','power','communications'];
    const labels = { math:'数学', electromagnetism:'电磁学', circuits:'电路', control:'控制工学', information:'信息工学', 'solid-state':'物性与器件' };
    const rule = r => C.routes.get(r.id);
    add('专攻', r => program(r));
    add('笔试规则',r => {
      if (r.id === 'osaka-eng-electrical-general') return rule(r).rule + '。本选拔不接受留学生';
      return rule(r)?.rule || link('查看原文',scopeURL(r));
    });
    const categories = ExamScopeSubjects.categories.filter(c => c.id !== 'english');
    const visible = categories.filter(c => hits.some(h => h.some(x => x.id === c.id)) ||
      selected.some(r => rule(r)?.optional.includes(c.id) || rule(r)?.required.includes(c.id)));
    const ordered = [...focus.map(id => visible.find(c => c.id === id)).filter(Boolean), ...visible.filter(c => !focus.includes(c.id))];
    function subject(c) {
      add(labels[c.id] || c.label.replace('（总类）',''),(r,i) => {
        const hit = hits[i].find(x => x.id === c.id);
        if (hit?.historical) return '往年';
        if (rule(r)?.required.includes(c.id)) return el('strong','必答');
        if (rule(r)?.optional.includes(c.id)) return el('span','选考','tc-option');
        if (r.id.startsWith('kyushu-isee-') && rule(r) && c.id === 'math') return '必答＋选答';
        return hit ? '列出' : '—';
      });
    }
    ordered.slice(0,8).forEach(subject);
    add('英语要求',r => {
      const source = r.sources.find(s => /英語|英语|外国語|TOEFL|TOEIC|IELTS/.test(s.label));
      const cell = el('div');
      const english = (r.subjectsOriginal || '').split('\n').find(line => /TOEFL|TOEIC|IELTS|英語/.test(line));
      if (english && english.length <= 52) cell.append(el('small',english));
      cell.append(source ? link('查原文 ↗',ExamScopeCore.sourceURL(source)) : link('查看要项 ↗',scopeURL(r)));
      return cell;
    });
    add('历年真题',r => link('进入 ↗','past-papers.html?' + new URLSearchParams({school:r.universityId,graduate:r.graduateSchool,department:r.department,from:'scope'})));
    add('募集要项',r => link('原文 ↗',ExamScopeCore.sourceURL(r.sources[0])));
    if (ordered.length > 8) {
      const more = action('展开其余 ' + (ordered.length-8) + ' 个分类',() => {
        const open = more.getAttribute('aria-expanded') !== 'true';
        for (const tr of extra) tr.hidden = !open;
        more.textContent = open ? '收起其余分类' : '展开其余 ' + extra.length + ' 个分类';
        more.setAttribute('aria-expanded',String(open));
      });
      const body = out.querySelector('tbody');
      const before = body.rows.length;
      ordered.slice(8).forEach(subject);
      const extra = Array.from(body.rows).slice(before);
      for (const tr of extra) tr.hidden = true;
      more.setAttribute('aria-expanded','false');
      out.append(more);
    }
    out.append(el('h2','核对选答和外语条件'));
    for (const r of selected) {
      const d = el('details');
      d.append(el('summary', name(r) + ' · ' + program(r)));
      for (const text of [r.subjectsOriginal,r.conditionsOriginal,r.editorialNote]) if (text) d.append(el('p',text,'tc-copy'));
      d.append(link('完整范围与官方文件 →',scopeURL(r)));
      out.append(d);
    }
  }

  function question(row) {
    const p = index.papers[row.p];
    return link((progress[row.q]?.completed ? '✓ ' : '') + p.title + ' · ' + row.n + '　' + row.t + ' ↗', TopicIndex.practiceURL(row,{}));
  }
  function showSheet(topic = '') {
    single = topic;
    limit = 20;
    tab = 'sheet';
    onlyTodo = false;
    results();
    $('views').scrollIntoView({block:'start'});
  }
  function topicRow(t) {
    const d = el('details'), head = el('summary');
    head.append(el('strong',t.name),el('small', t.hits.map((h,i) => h ? name(selected[i]) + ' ' + h.years.size + '/' + model.columns[i].years.length + ' 年' : '').filter(Boolean).join('　')));
    d.append(head);
    d.ontoggle = () => {
      if (!d.open || d.childElementCount > 1) return;
      const pair = t.hits.filter(Boolean).map(h => h.rows[0].q);
      if (t.count === selected.length) d.append(action('生成此考点题单',() => showSheet(t.id)));
      t.hits.forEach((h,i) => {
        if (!h) return;
        const group = el('details');
        group.append(el('summary',name(selected[i]) + ' · ' + h.rows.length + ' 题 · 已练 ' + h.rows.filter(r => progress[r.q]?.completed).length));
        if (pair.length > 1 && h.rows[0].q !== pair[0]) {
          group.append(link('与' + name(selected[t.hits.findIndex(Boolean)]) + '对比最新题 ↗','compare.html?' + new URLSearchParams({q:pair[0]+','+h.rows[0].q,topic:t.id})));
        }
        for (const r of h.rows) group.append(question(r));
        d.append(group);
      });
    };
    return d;
  }
  function topics() {
    const n = selected.length;
    const filters = [['all','全部共同',t => t.count === n]];
    if (n > 2) filters.push(['some',n === 3 ? '仅两校' : '部分共同',t => t.count > 1 && t.count < n]);
    filters.push(['one','单校独有',t => t.count === 1]);
    if (!filters.some(f => f[0] === bucket)) bucket = 'all';
    const bar = el('div',null,'tc-counts');
    for (const [id,title,match] of filters) {
      const button = action('',() => { bucket=id; results(); $(id).focus({preventScroll:true}); });
      button.id = id;
      button.setAttribute('aria-pressed',String(id === bucket));
      button.append(el('span',title),el('strong', model.topics.filter(match).length));
      bar.append(button);
    }
    out.append(bar);
    const active = filters.find(f => f[0] === bucket);
    const list = model.topics.filter(active[2]);
    if (!list.length) { out.append(el('p','这个分组没有考点。可切换收录年份或更换专攻。')); return; }
    if (bucket === 'all') {
      const priority = el('section',null,'tc-priority');
      priority.append(el('h2','优先复习'),el('p','按各校最低年份覆盖率排序，持平时比较各校平均覆盖率。'));
      const top = el('ol');
      for (const t of list.slice(0,3)) {
        const li = el('li');
        li.append(action(t.name,() => showSheet(t.id)),el('small','最低覆盖 ' + Math.round(t.min*100) + '%'));
        top.append(li);
      }
      priority.append(top,action('生成共同考点题单 →',() => showSheet(),'tc-primary'));
      out.append(priority);
    }
    out.append(el('h2',active[1] + '考点'),el('p','出现年份 / 收录年份。展开查看各校真题，✓ 表示已练。'));
    for (const t of list) out.append(topicRow(t));
  }
  function sheet() {
    const shared = model.topics.filter(t => t.count === selected.length);
    if (!shared.length) { out.append(el('p','当前样本没有共同考点。')); return; }
    const filter = el('select');
    filter.setAttribute('aria-label','题单考点');
    filter.add(new Option('全部共同考点',''));
    for (const t of shared) filter.add(new Option(t.name,t.id));
    if (!shared.some(t => t.id === single)) single = '';
    filter.value = single;
    filter.onchange = () => { single = filter.value; limit = 20; results(); };
    const label = el('label'), checkbox = el('input');
    checkbox.type='checkbox'; checkbox.checked=onlyTodo;
    checkbox.onchange=() => { onlyTodo=checkbox.checked; limit=20; results(); };
    label.append(checkbox,' 只看未练');
    const tools = el('div',null,'tc-tools');
    tools.append(filter,label);
    const items = C.sheet({ ...model, topics:shared.filter(t => !single || t.id === single) },progress,onlyTodo);
    out.append(tools,el('h2','共同考点题单 · ' + items.length + ' 题'),el('p','按考点和学校交替列题，综合题去重。完成练习后用浏览器返回，✓ 表示已练。'));
    const list = el('ol',null,'tc-sheet');
    let shown = 0;
    const more = action('继续展开',() => { limit += 20; append(); updateURL(); });
    function append() {
      for (const item of items.slice(shown,limit)) {
        const li = el('li');
        li.append(question(item.row),el('small',item.topics.join(' · ')));
        list.append(li);
      }
      shown = list.children.length;
      more.hidden = shown >= items.length;
      more.textContent = '再显示 ' + Math.min(20,items.length-shown) + ' 题';
    }
    append();
    out.append(list,more);
  }
  let planRatings, loading = false;
  const locks = new Map([...C.routes.keys()].map(id => [id,params.get(id)]));
  let order = params.get('order') || 'overlap';
  const percent = (n,d) => d ? (100*n/d).toFixed(1) + '%' : '—';
  function planDetail(box, plan) {
    const names = new Map(index.subjects.flatMap(s => s.topics.map(t => [t.id,t.name])));
    const topics = list => list.map(t => names.get(t)).join('、') || '无';
    box.append(el('p','共同考点 · ' + topics(plan.common)));
    plan.parts.forEach((part,i) => {
      const school = el('details');
      const rows = part.rows;
      school.append(el('summary', name(selected[i]) + ' · 已练 ' + part.done + '/' + rows.length + ' 题 · 难问 ' + part.hard + '/' + part.total));
      school.append(el('p','本校涉及的额外考点 · ' + topics(plan.extra.filter(t => part.topics.has(t)))));
      for (const session of new Set(rows.map(r => r.session))) {
        const group = rows.filter(r => r.session === session);
        const stats = ChoicePlans.stats(group);
        const year = el('details');
        year.append(el('summary',session + ' · 小问均值 ' + stats.mean.toFixed(1) + ' / 峰值 ' + stats.peak +
          ' · 难问 ' + stats.hard + '/' + stats.total + '（' + percent(stats.hard,stats.total) + '）'));
        for (const r of group) {
          const a = question(r);
          const hard = r.parts.filter(p => p[1] >= 6);
          if (hard.length) a.append(el('small','难问 ' + hard.map(([n,s]) => n + ' ' + s + '分').join('、')));
          year.append(a);
        }
        school.append(year);
      }
      box.append(school);
    });
  }
  function planFilters() {
    return { group:$('group').value, waseda:$('waseda').value, keio:$('keio').value };
  }
  function plans() {
    if (!planRatings) {
      out.append(el('p','正在读取小问评分…'));
      if (!loading) {
        loading = true;
        QuestionDifficulty.load().then(data => { planRatings = data; if (tab === 'plans') results(); });
      }
      return;
    }
    const lists = model.columns.map(c => ChoicePlans.options(c,index,planRatings,progress,planFilters()));
    if (lists.some(list => !list.length)) {
      out.append(el('p','缺少对应的完整试卷或小问评分，暂不排名。请刷新后重试。'));
      return;
    }
    out.append(el('p','先按卷型取样，再按原卷题位组合。固定科目自动纳入，标为参考的样本仅用于对照。此处不使用共同考点页的排除项。'));
    const grid = el('div',null,'plan-grid');
    const filtered = lists.map((list,i) => {
      const r = selected[i], card = el('section'), select = el('select');
      const sessions = [...new Set(list[0].rows.map(x => x.session))];
      const basis = index.papers[list[0].rows[0].p].yearBasis === 'exam' ? '实施年' : '年度';
      card.append(link(name(r) + ' · 查要项 ↗',scopeURL(r)),el('small',ChoicePlans.description(r,planFilters())),
        el('small',basis + ' ' + sessions.join('、')));
      if (list.length === 1) {
        locks.delete(r.id);
        card.append(el('strong',list[0].label,'fixed-plan'));
        grid.append(card);
        return list;
      }
      select.setAttribute('aria-label',name(r) + '选考方案');
      select.add(new Option('全部 ' + list.length + ' 种方案',''));
      for (const option of list) select.add(new Option(option.label,option.id));
      const locked = list.find(o => o.id === locks.get(r.id));
      if (!locked) locks.delete(r.id);
      select.value = locked?.id || '';
      select.onchange = () => { locks.set(r.id,select.value); results(); gridFocus(i); };
      card.append(select);
      grid.append(card);
      return locked ? [locked] : list;
    });
    function gridFocus(i) { out.querySelectorAll('.plan-grid section')[i]?.querySelector('select')?.focus({preventScroll:true}); }
    out.append(grid);
    const count = filtered.reduce((n,list) => n*list.length,1);
    if (count > 40000) {
      out.append(el('p','共 ' + count.toLocaleString() + ' 种组合。请在上方固定部分学校的选答方案，将范围缩小至 40,000 种以内再排名。'));
      return;
    }
    const control = el('div',null,'tc-tools'), sort = el('select');
    sort.id = 'plan-order';
    sort.setAttribute('aria-label','组合排序');
    for (const [id,title] of [['overlap','重合度最高'],['extra','额外考点最少'],['hard','难问占比最低'],['progress','已练考点占比最高']]) sort.add(new Option(title,id));
    sort.value = order;
    if (!sort.value) order = sort.value = 'overlap';
    sort.onchange = () => { order = sort.value; results(); $('plan-order').focus({preventScroll:true}); };
    control.append(el('h2',count.toLocaleString() + ' 种组合'),sort);
    const ranked = ChoicePlans.rank(filtered,order);
    out.append(control,el('small','重合度为各校共有考点数 ÷ 去重总数，其余算额外考点。已练指本机至少完成一道入选关联题，不能据此判断正确率。难问按所有所选小问中 ≥6 分的比例统计，题量多的场次权重更高。本站估分差 0.2 以内不宜区分优劣。'));
    let shown = 0;
    const more = action('继续展开',append);
    function append() {
      for (const plan of ranked.slice(shown,shown+8)) {
        const box = el('details',null,'plan-item'), title = el('summary');
        const lines = el('span');
        plan.parts.forEach((p,i) => lines.append(el('span',name(selected[i]) + '　' + p.label)));
        const metrics = el('span');
        metrics.append(el('strong','重合 ' + percent(plan.common.length,plan.size) + ' · 共同 ' + plan.common.length + ' · 额外 ' + plan.extra.length),
          el('small','已练考点 ' + plan.practiced + '/' + plan.size + ' · 难问 ' + plan.hard + '/' + plan.total + '（' + percent(plan.hard,plan.total) + '）'));
        title.append(lines,metrics);
        box.append(title);
        box.addEventListener('toggle',() => { if (box.open && box.children.length === 1) planDetail(box,plan); });
        out.append(box);
        shown++;
      }
      more.hidden = shown >= count;
      out.append(more);
    }
    append();
  }
  function results() {
    out.replaceChildren();
    out.style.setProperty('--n',selected.length);
    for (const id of tabs) $(id).setAttribute('aria-pressed',String(tab === id));
    $('filters').hidden = tab === 'scope';
    $('same-system').hidden = tab === 'plans' || !selected.every(r => C.routes.has(r.id) && ChoicePlans.profile(r));
    for (const line of document.querySelectorAll('.tc-sample')) line.hidden = tab === 'plans';
    $('skip-box').hidden = tab === 'plans' || !model?.columns.every(Boolean);
    if (tab === 'scope') scope();
    else if (!index) out.append(el('p',failed ? '逐题索引加载失败，请刷新。仍可查看考试科目与要求。' : '正在读取逐题索引…'));
    else if (selected.length < 2) out.append(el('p','请再添加一所学校，查看共同考点。'));
    else if (!model.topics) {
      const missing = selected.filter((r,i) => !model.columns[i]);
      out.append(el('p',missing.map(name).join('、') + '所选专攻暂无对应逐题样本。请改选带 ● 的项目或移除该校，当前不计算交集。'),action('查看考试科目与要求 →',() => $('scope').click()));
    } else if (tab === 'plans') plans();
    else {
      out.append(el('p',$('verified').checked
        ? '仅统计选考组合对应的样本，先筛卷型再取最近收录年。含全部选答题，同年多场计一年。'
        : '各校独立取样，年份可能不连续。此处合看所选年份所有卷（含选答），交集不等于共同必考。同年多场计一年。选考组合页单独按同制卷计算。'));
      if (skip.size) out.append(el('small','不计入：' + index.subjects.filter(x => skip.has(x.id)).map(x => x.name).join('、') + '。跨科题按其余标签保留。'));
      for (const col of model.columns) {
        const note = $('verified').checked ? ChoicePlans.description(col.record,planFilters()) : ChoicePlans.warning(col);
        if (note) out.append(el('small',name(col.record) + ' · ' + note));
      }
      if (tab === 'sheet') sheet(); else topics();
    }
    updateURL();
  }
  // 只列出当前样本里出现过的科目，勾选后不计入共同考点和题单。
  function skipPicker() {
    const box = $('skip'), wrap = $('skip-box');
    wrap.hidden = !index || !model?.columns.every(Boolean);
    if (wrap.hidden) return;
    $('skip-count').textContent = skip.size ? '（已排除 ' + skip.size + ' 科）' : '';
    if (skip.size) wrap.open = true;
    const present = new Set(model.columns.flatMap(c => [...c.rows.flatMap(r => r.k.map(k => k.split('.')[0]))]));
    for (const id of skip) present.add(id);
    box.querySelectorAll('label').forEach(l => l.remove());
    for (const subject of index.subjects.filter(x => present.has(x.id))) {
      const label = el('label'), input = el('input');
      input.type = 'checkbox';
      input.value = subject.id;
      input.checked = skip.has(subject.id);
      input.onchange = () => {
        if (input.checked) skip.add(subject.id); else skip.delete(subject.id);
        limit = 20;
        render();
        $('skip').querySelector('input[value="' + subject.id + '"]').focus({preventScroll:true});
      };
      label.append(input,subject.name);
      box.append(label);
    }
  }
  function render() {
    $('group-picker').hidden = !selected.some(r => r.universityId === 'sophia' && C.routes.has(r.id));
    if (!selected.every(r => C.routes.has(r.id) && ChoicePlans.profile(r))) $('verified').checked = false;
    const filterRegime = $('verified').checked || tab === 'plans';
    for (const id of ['keio','waseda']) {
      $(id+'-picker').hidden = !filterRegime || !selected.some(r => r.universityId === id && C.routes.has(r.id));
    }
    const early = filterRegime && selected.some(r => r.universityId === 'sophia' && r.id.includes('-september-') && C.routes.has(r.id));
    $('sophia-old').hidden = $('sophia-old').disabled = !early;
    if (!early && $('group').value === 'early') $('group').value = filterRegime ? '' : 'electrical';
    const filters = planFilters();
    if (index) model = C.compare(index,selected,Number($('span').value),filters.group === 'early' ? 'electrical' : filters.group,skip,
      filterRegime ? (p,id,r) => ChoicePlans.eligible(p,id,r,filters) : null);
    skipPicker();
    cards();
    results();
  }
  function desk() {
    const records = fromDesk();
    load(records,records.length ? '已载入书桌目标，默认优先选择有逐题的项目。' : '尚未设置目标，当前展示三校示例。');
  }
  const initial = [];
  for (const id of (params.get('records') || '').split(',')) {
    const record = catalog.find(r => r.id === id);
    if (record && !initial.some(r => r.universityId === record.universityId)) initial.push(record);
    if (initial.length === StudyTargets.MAX) break;
  }
  if (initial.length) load(initial,'已按网址恢复对比。'); else desk();
  if (['0','3','5'].includes(params.get('span'))) $('span').value = params.get('span');
  if (['information','electrical','early'].includes(params.get('group'))) $('group').value = params.get('group');
  $('restore').onclick = () => { desk(); reset(); };
  $('example').onclick = () => { load([],'三校示例。'); reset(); };
  $('add').onclick = () => {
    const available = schools.filter(s => !selected.some(r => r.universityId === s.id));
    const records = available.map(s => C.preferred(catalog,s.id));
    edit(selected.length,records.find(r => C.routes.has(r.id)) || records[0]);
    $('choices').lastElementChild.querySelector('select').focus();
  };
  for (const id of tabs) $(id).onclick = () => { tab = id; single = ''; render(); };
  for (const id of ['waseda','keio']) {
    if ([...$(id).options].some(o => o.value === params.get(id))) $(id).value = params.get(id);
    $(id).onchange = () => { limit = 20; render(); };
  }
  $('verified').checked = params.get('verified') === '1';
  $('verified').onchange = $('span').onchange = $('group').onchange = () => { limit = 20; render(); };
  readProgress();
  render();
  window.addEventListener('pageshow',e => { if (e.persisted) { readProgress(); render(); } });
  fetch(TopicIndex.INDEX_PATH).then(r => {
    if (!r.ok) throw new Error('index');
    return r.json();
  }).then(data => {
    index = data;
    for (const id of skip) if (!data.subjects.some(x => x.id === id)) skip.delete(id);
    render();
  }).catch(() => { failed=true; results(); });
})();
