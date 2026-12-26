(function (root) {
  'use strict';
  // 全站搜索：学校、考试范围、过去问、逐题卷、知识点与页面。索引在第一次打开搜索时才下载。
  const INDEX_PATH = 'data/search-index.json?v=20261225-nitech-ee';
  const TYPES = {
    page: { label: '页面', weight: 6 },
    school: { label: '学校', weight: 5 },
    topic: { label: '知识点', weight: 4 },
    scope: { label: '考试范围', weight: 3 },
    practice: { label: '逐题练习', weight: 2 },
    paper: { label: '过去问', weight: 1 },
    question: { label: '真题', weight: 0 },
  };
  const normalize = text => (root.TextNormalize || require('./text-normalize.js')).normalizeSearch(text);

  function prepare(index) {
    return index.entries.map(([type, title, sub, url, extra]) => ({
      type, title, sub, url,
      titleKey: normalize(title),
      key: normalize([title, sub, extra].join(' ')),
    }));
  }

  // 每个词都要命中；标题命中、整句命中、类型和较短标题排在前面。
  function search(prepared, query, limit = 30) {
    const tokens = String(query || '').trim().split(/\s+/).map(normalize).filter(Boolean);
    if (!tokens.length) return [];
    const whole = tokens.join('');
    const out = [];
    for (const e of prepared) {
      if (!tokens.every(t => e.key.includes(t))) continue;
      let score = (TYPES[e.type] || { weight: 0 }).weight;
      score += tokens.filter(t => e.titleKey.includes(t)).length * 10;
      if (e.titleKey.startsWith(tokens[0])) score += 8;
      if (e.titleKey.includes(whole)) score += 6;
      if (e.titleKey === whole) score += 20;
      score -= Math.min(10, e.title.length / 12);
      out.push({ ...e, score });
    }
    out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ja'));
    return out.slice(0, limit);
  }

  // ---------- 组合搜索：学校、年份、近 N 年、科目或知识点、难度 ----------
  const QUESTIONS_PATH = 'data/search-questions.json?v=20261225-nitech';
  const NUMERALS = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  // 题目之外的常见附加词，出现时不影响筛选。
  const FILLERS = ['真题', '过去问', '过去题', '题目', '大学院', '的', '题', '年'].map(normalize).sort((a, b) => b.length - a.length);

  function numeral(text) {
    if (/^\d+$/.test(text)) return Number(text);
    const tens = /^([一二两三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(text);
    if (tens) return (NUMERALS[tens[1]] || 1) * 10 + (NUMERALS[tens[2]] || 0);
    return NUMERALS[text] || 0;
  }

  // 解析不了的词留在 rest 里，此时不进入真题筛选，交给普通搜索。
  function parseFilters(data, query) {
    let text = String(query || '').normalize('NFKC').toLowerCase();
    const take = (pattern, fn) => { text = text.replace(pattern, (...m) => { fn(m); return ' '; }); };
    const filters = { schools: [], topics: [], years: null, recent: 0, difficulty: null };
    take(/(?:难度|難度|难|難|difficulty)\s*(≥|>=|>|≧|≤|<=|<|≦)?\s*(\d+(?:\.\d+)?)(?:\s*(?:-|~|〜|–|到|至)\s*(\d+(?:\.\d+)?))?\s*(以上|以下|\+)?/, m => {
      const a = Number(m[2]), b = m[3] && Number(m[3]);
      if (b) filters.difficulty = { min: Math.min(a, b), max: Math.max(a, b), label: '难度 ' + Math.min(a, b) + '–' + Math.max(a, b) };
      else if (m[1] === '>') filters.difficulty = { min: a, max: 10, above: true, label: '难度 > ' + a };
      else if (m[1] === '<') filters.difficulty = { min: 0, max: a, below: true, label: '难度 < ' + a };
      else if (['≤','<=','≦'].includes(m[1])) filters.difficulty = { min: 0, max: a, label: '难度 ' + a + ' 以下' };
      else if (m[1] || m[4] === '以上' || m[4] === '+') filters.difficulty = { min: a, max: 10, label: '难度 ' + a + ' 以上' };
      else if (m[4] === '以下') filters.difficulty = { min: 0, max: a, label: '难度 ' + a + ' 以下' };
      else filters.difficulty = { min: a - 0.5, max: a + 0.49, label: '难度约 ' + a };
    });
    take(/(?:最近|近|过去|過去)\s*(\d+|[一二两三四五六七八九十]+)\s*年/, m => { filters.recent = numeral(m[1]); });
    take(/(?<!\d)((?:19|20)\d\d)\s*(?:-|~|〜|–|到|至)\s*((?:19|20)\d\d)(?!\d)/g, m => {
      filters.years = filters.years || new Set();
      const [a, b] = [Number(m[1]), Number(m[2])].sort((x, y) => x - y);
      for (let y = a; y <= b && y - a < 50; y++) filters.years.add(y);
    });
    take(/(?<!\d)((?:19|20)\d\d)(?!\d)/g, m => { (filters.years = filters.years || new Set()).add(Number(m[1])); });
    let rest = normalize(text);
    // 每轮取最长的校名或知识点词，避免“电磁”先吃掉“电磁学”这类重叠。
    const words = [...data.schools.flatMap(([id, , aliases]) => aliases.map(w => [w, 'school', id])),
      ...data.terms.map(([w, id]) => [w, 'topic', id])].sort((a, b) => b[0].length - a[0].length);
    for (let found = true; found && rest;) {
      found = false;
      for (const [word, kind, id] of words) {
        const at = rest.indexOf(word);
        if (at < 0) continue;
        const list = kind === 'school' ? filters.schools : filters.topics;
        if (!list.includes(id)) list.push(id);
        rest = rest.slice(0, at) + rest.slice(at + word.length);
        found = true;
        break;
      }
    }
    for (const word of FILLERS) rest = rest.split(word).join('');
    filters.rest = rest;
    filters.count = filters.schools.length + filters.topics.length + (filters.years ? 1 : 0) + (filters.recent ? 1 : 0) + (filters.difficulty ? 1 : 0);
    filters.active = !rest && (filters.count >= 2 || Boolean(filters.difficulty));
    return filters;
  }

  function filterQuestions(data, filters) {
    const recent = new Map();
    if (filters.recent) {
      const bySchool = new Map();
      for (const row of data.questions) {
        if (!bySchool.has(row[2])) bySchool.set(row[2], new Set());
        bySchool.get(row[2]).add(row[3]);
      }
      for (const [id, years] of bySchool) recent.set(id, new Set([...years].sort((a, b) => b - a).slice(0, filters.recent)));
    }
    const order = new Map(data.schools.map(([id], i) => [id, i]));
    return data.questions.filter(([, , school, year, , topics, score]) => {
      if (filters.schools.length && !filters.schools.includes(school)) return false;
      if (filters.years && !filters.years.has(year)) return false;
      if (filters.recent && !recent.get(school)?.has(year)) return false;
      const d = filters.difficulty;
      if (d && (score == null || (d.above ? score <= d.min : score < d.min) ||
        (d.below ? score >= d.max : score > d.max))) return false;
      const tags = topics ? topics.split(' ') : [];
      return filters.topics.every(id => id.includes('.') ? tags.includes(id) : tags.some(t => t.startsWith(id + '.')));
    }).sort((a, b) => b[3] - a[3] || order.get(a[2]) - order.get(b[2]) || a[1].localeCompare(b[1]));
  }

  function describe(data, filters) {
    const names = new Map(data.schools.map(([id, name]) => [id, name]));
    const parts = [...filters.schools.map(id => names.get(id))];
    if (filters.years) {
      const years = [...filters.years].sort((a, b) => a - b);
      parts.push(years.length > 2 && years.at(-1) - years[0] === years.length - 1 ? years[0] + '–' + years.at(-1) : years.join('、'));
    }
    if (filters.recent) parts.push('各校最近 ' + filters.recent + ' 个收录年');
    parts.push(...filters.topics.map(id => data.names[id] || id));
    if (filters.difficulty) parts.push(filters.difficulty.label);
    return parts.join(' · ');
  }

  function questionItems(data, rows) {
    const names = new Map(data.schools.map(([id, name]) => [id, name]));
    return rows.map(([paper, q, school, year, title, topics, score]) => ({
      type: 'question', url: 'question-practice.html?' + new URLSearchParams({ paper, q }),
      title: names.get(school) + ' ' + year + ' · ' + title,
      sub: [score != null ? '难度 ' + score + '/10' : '未评分', ...(topics ? topics.split(' ').slice(0, 3).map(id => data.names[id] || id) : [])].join(' · '),
    }));
  }

  const api = { INDEX_PATH, QUESTIONS_PATH, TYPES, prepare, search, parseFilters, filterQuestions, describe, questionItems };
  root.SiteSearch = api;
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  if (!root.document) return;

  // ---------- 页面上的搜索框 ----------
  const doc = root.document;
  let prepared = null, loading = null, questions = null, questionLoading = null, results = [], active = -1, dialog, input, list, statusLine, opener = null;

  function el(tag, className, text) { const n = doc.createElement(tag); if (className) n.className = className; if (text != null) n.textContent = text; return n; }

  function load() {
    if (!loading) loading = fetch(INDEX_PATH).then(r => { if (!r.ok) throw new Error('index'); return r.json(); }).then(data => { prepared = prepare(data); }).catch(err => { loading = null; throw err; });
    return loading;
  }

  function loadQuestions() {
    if (!questionLoading) questionLoading = fetch(QUESTIONS_PATH).then(r => { if (!r.ok) throw new Error('questions'); return r.json(); }).then(data => { questions = data; }).catch(err => { questionLoading = null; throw err; });
    return questionLoading;
  }

  // 只有像组合条件的输入才下载逐题表：多个词、数字、难度或“近 N 年”。
  function wantsQuestions(query) {
    return /\s\S/.test(query.trim()) || /\d|难|難|近|最近/.test(query);
  }

  function highlight(item, i) {
    const li = el('li', 'search-item');
    li.setAttribute('role', 'option');
    li.id = 'search-option-' + i;
    li.setAttribute('aria-selected', String(i === active));
    const a = el('a', 'search-link');
    a.href = item.url;
    a.tabIndex = -1;
    a.append(el('span', 'search-type search-type--' + item.type, TYPES[item.type].label), el('span', 'search-title', item.title), el('span', 'search-sub', item.sub));
    li.append(a);
    li.addEventListener('mousemove', () => { if (active !== i) { active = i; mark(); } });
    return li;
  }

  function mark() {
    list.querySelectorAll('.search-item').forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    const current = list.querySelector('[aria-selected="true"]');
    if (current) { input.setAttribute('aria-activedescendant', current.id); current.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  }

  function run() {
    const query = input.value;
    if (!query.trim()) { results = []; list.replaceChildren(); statusLine.textContent = '可以搜学校、研究科、专攻、年份或知识点，例如「东北 电气」「运放」。组合条件可直接列出真题，例如「东大 2024 电磁学」「东北大 电路 近五年」「阪大 难度 4」。'; return; }
    if (!prepared) { statusLine.textContent = '正在载入搜索索引……'; load().then(run).catch(() => { statusLine.textContent = '搜索索引加载失败，请检查网络后重试。'; }); return; }
    if (wantsQuestions(query) && !questions) {
      loadQuestions().then(() => { if (input.value === query) run(); }).catch(() => {});
    }
    const filters = questions && wantsQuestions(query) ? parseFilters(questions, query) : null;
    const matched = filters?.active ? filterQuestions(questions, filters) : [];
    const shown = questionItems(questions || { schools: [], names: {} }, matched.slice(0, 20));
    const plain = search(prepared, query, filters?.active ? 10 : 30);
    results = [...shown, ...plain];
    active = results.length ? 0 : -1;
    list.replaceChildren(...results.map(highlight));
    mark();
    const keys = '↑↓ 选择，Enter 打开';
    if (filters?.active) {
      const head = matched.length
        ? `${describe(questions, filters)}：${matched.length} 道真题${matched.length > 20 ? '，显示前 20 道' : ''}`
        : `${describe(questions, filters)}：没有符合条件的真题`;
      statusLine.textContent = head + (plain.length ? `；另有 ${plain.length} 条相关条目` : '') + (results.length ? ' · ' + keys : '');
    } else {
      statusLine.textContent = results.length ? `${results.length >= 30 ? '前 30' : results.length} 条结果 · ${keys}` : '没有找到。换个写法试试：校名、专攻名或知识点名。';
    }
  }

  function build() {
    dialog = el('dialog', 'search-dialog');
    dialog.setAttribute('aria-label', '全站搜索');
    const box = el('div', 'search-box');
    input = el('input', 'search-input');
    input.type = 'text'; input.enterKeyHint = 'search'; input.placeholder = '搜索学校、专攻、过去问、知识点……'; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-controls', 'search-results'); input.setAttribute('aria-label', '搜索');
    const close = el('button', 'search-close', 'Esc'); close.type = 'button'; close.setAttribute('aria-label', '关闭搜索');
    close.addEventListener('click', () => dialog.close());
    box.append(input, close);
    statusLine = el('p', 'search-status'); statusLine.setAttribute('role', 'status');
    list = el('ul', 'search-results'); list.id = 'search-results'; list.setAttribute('role', 'listbox');
    dialog.append(box, statusLine, list);
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    // Esc 触发的 cancel 是同步的，先在这里让输入框失焦，下一次按键就不会落在已关闭的对话框里。
    dialog.addEventListener('cancel', () => { if (dialog.contains(doc.activeElement)) doc.activeElement.blur(); });
    dialog.addEventListener('close', () => {
      // 关闭后焦点回到打开前的位置；原来在页面空白处时，至少让输入框失焦，免得方向键等快捷键被吞掉。
      if (opener && opener !== doc.body && opener.isConnected && opener.focus) opener.focus();
      if (dialog.contains(doc.activeElement)) doc.activeElement.blur();
    });
    let timer;
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 80); });
    input.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!results.length) return;
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
        mark();
      } else if (e.key === 'Enter' && active >= 0 && results[active]) {
        e.preventDefault();
        location.href = results[active].url;
      }
    });
    doc.body.append(dialog);
  }

  function open() {
    if (!dialog) build();
    if (dialog.open) return;
    opener = doc.activeElement;
    dialog.showModal();
    input.select();
    run();
    load().catch(() => {});
  }

  function addButton() {
    const button = el('button', 'search-trigger');
    button.type = 'button';
    button.setAttribute('aria-label', '全站搜索（快捷键 /）');
    button.title = '搜索（/ 或 Ctrl+K）';
    button.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>搜索</span>';
    button.addEventListener('click', open);
    const header = doc.querySelector('.site-header');
    const menu = header && header.querySelector('.menu-button');
    if (menu) header.insertBefore(button, menu);
    else if (header) header.append(button);
    else { const top = doc.querySelector('.site-top nav'); if (top) top.prepend(button); else return; }
  }

  function typing(target) {
    return target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));
  }

  function start() {
    api.open = open;
    addButton();
    doc.addEventListener('keydown', e => {
      if (e.isComposing || e.defaultPrevented) return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); open(); return; }
      if (k === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && !doc.querySelector('dialog[open]')) { e.preventDefault(); open(); }
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
