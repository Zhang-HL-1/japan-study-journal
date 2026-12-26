(async function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let topicMode = null, topicIndexPromise = null, topicIndexData = null, topicRows = null, paper, index = 0, records = {}, recordState = { writable: true, keepFormal: false, keepLegacy: false }, storageWritable = true, focused = false, zoom = 100;
  let ratings = {}, paperRating;
  const idPattern = /^[a-z0-9][a-z0-9-]{0,120}$/;
  const pdfPattern = /^https:\/\/zhang-hl-1\.github\.io\/japan-study-journal-papers-[12]\/(?:tohoku|tus|science-tokyo|kyushu|hokkaido|keio|uec|sophia|osaka|utokyo|nagoya|kobe|waseda|nitech)\/[a-f0-9]{64}\.pdf$/;
  const params = new URLSearchParams(location.search);
  let requested = params.get('paper');
  let aliasQuestion;
  const fetchJSON = async path => { const response = await fetch(path); if (!response.ok) throw new Error('资源加载失败'); return response.json(); };
  function text(tag, value, className) { const el = document.createElement(tag); el.textContent = value; if (className) el.className = className; return el; }
  function storageWarning() { $('storage-status').textContent = '浏览器记录无法读取或保存。请导出本次记录备份；原记录未主动覆盖。'; }
  function current() { return paper.questions[index]; }
  function yearPhrase(source) { return window.QuestionBank.yearPhrase(source); }
  function record(q = current()) { return records[q.id] || {}; }
  // 阅读偏好（放大比例）只是本机便利，存在独立的键里，读写失败时用默认值。
  const READER_KEY = 'japan-study-journal:reader:v1';
  function readerPrefs() {
    try { const value = JSON.parse(localStorage.getItem(READER_KEY) || '{}'); return value && typeof value === 'object' ? value : {}; }
    catch { return {}; }
  }
  function saveReaderPrefs(change) {
    try { localStorage.setItem(READER_KEY, JSON.stringify({ ...readerPrefs(), ...change })); } catch { /* 存储不可用时只在本次生效 */ }
  }
  // 预取前后两题的题图，切题时不用等图下载。
  const preloaded = new Set();
  function preloadNeighbors() {
    for (const q of [paper.questions[index + 1], paper.questions[index - 1]]) {
      if (!q) continue;
      for (const part of [...window.QuestionBank.commonPartsForQuestion(paper, q), ...q.parts]) {
        if (preloaded.has(part.src)) continue;
        preloaded.add(part.src);
        const img = new Image(); img.decoding = 'async'; img.src = part.src;
      }
    }
  }
  const wideNotes = () => focused && matchMedia('(min-width: 1200px)').matches;
  function save() {
    if (!storageWritable) return;
    try { window.QuestionBank.saveQuestionRecords(localStorage, records, recordState); }
    catch { storageWritable = false; storageWarning(); }
  }
  function patch(values) { records[current().id] = { ...record(), ...values, updatedAt: Date.now() }; save(); }
  function image(part) {
    const img = document.createElement('img'); img.src = part.src; img.alt = part.label + '（日文原卷裁图）';
    img.width = part.width; img.height = part.height; img.decoding = 'async';
    img.addEventListener('error', () => { $('storage-status').textContent = '部分题图加载失败，请刷新或点击「查看原卷」。'; });
    return img;
  }
  function crop(part) { const button = document.createElement('button'); button.type = 'button'; button.className = 'crop-button'; button.setAttribute('aria-label', '放大：' + part.label); button.append(image(part)); button.addEventListener('click', () => openZoom(part)); return button; }
  function questionParts(q, interactive = true) {
    if (q.layout !== 'source-page') return q.parts.map(interactive ? crop : image);
    const pages = new Map();
    for (const part of q.parts) {
      if (!pages.has(part.page)) pages.set(part.page, []);
      pages.get(part.page).push(part);
    }
    return [...pages.entries()].map(([page, parts]) => {
      const left = Math.min(...parts.map(p => p.box[0])), top = Math.min(...parts.map(p => p.box[1]));
      const width = Math.max(...parts.map(p => p.box[2])) - left, height = Math.max(...parts.map(p => p.box[3])) - top;
      const sheet = document.createElement('div'); sheet.className = 'source-page-parts'; sheet.dataset.page = page;
      sheet.style.cssText = `position:relative;width:100%;aspect-ratio:${width}/${height};background:white`;
      for (const part of parts) {
        const element = interactive ? crop(part) : image(part), box = part.box;
        element.style.cssText = `position:absolute;left:${(box[0]-left)/width*100}%;top:${(box[1]-top)/height*100}%;width:${(box[2]-box[0])/width*100}%;height:${(box[3]-box[1])/height*100}%;margin:0;min-height:0`;
        sheet.append(element);
      }
      return sheet;
    });
  }
  function refresh() {
    const count = paper.questions.filter(q => record(q).completed).length;
    $('completed-count').textContent = `${count} / ${paper.questions.length}`;
    $('paper-progress').max = paper.questions.length; $('paper-progress').value = count;
    const buttons = paper.questions.map((q, i) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'directory-button';
      button.setAttribute('aria-current', String(index === i));
      button.append(text('span', q.number + (record(q).completed ? '  ✓ 已练习' : '') + (record(q).bookmarked ? '  ★' : ''), record(q).completed ? 'done' : ''), text('strong', q.title));
      for (const label of window.QuestionDifficulty?.questionLabels(paperRating?.questions[q.id]) || []) {
        button.append(text('span', label, 'directory-difficulty'));
      }
      button.addEventListener('click', () => navigate(i)); return button;
    });
    const directory = $('question-directory');
    if (paperRating) {
      const nodes = paperRating.subjects.flatMap(subject => {
        const subjectButtons = buttons.filter((_button, i) => paperRating.questions[paper.questions[i].id]?.subject === subject.id);
        if (!subjectButtons.length) return [];
        const requirement = typeof subject.required === 'boolean' ? (subject.required ? ' · 必答' : ' · 选答') : '';
        const heading = text('h3', subject.label + requirement, 'directory-subject');
        if (Number.isFinite(subject.score)) {
          heading.append(' · ', text('span', window.QuestionDifficulty.format(subject.score), 'directory-difficulty'));
        }
        return [heading, ...subjectButtons];
      });
      const remaining = buttons.filter((_button, i) => !paperRating.questions[paper.questions[i].id]);
      if (remaining.length) nodes.push(text('h3', '其他题目', 'directory-subject'), ...remaining);
      directory.replaceChildren(...nodes);
    } else {
      directory.replaceChildren(...buttons);
    }
    const r = record();
    $('bookmark').textContent = r.bookmarked ? '★ 已收藏' : '☆ 收藏'; $('bookmark').setAttribute('aria-pressed', String(Boolean(r.bookmarked)));
    $('complete').textContent = r.completed ? '取消已练习标记' : '标记本题已练习';
    $('completion-status').textContent = r.completed ? '本题已练习 ✓' : '';
  }
  // 标记已练习时的轻量反馈：描线打勾 + 进度条一次脉冲；减少动态效果时只显示静态勾。
  function celebrate() {
    const status = $('completion-status'), ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'done-check');
    const circle = document.createElementNS(ns, 'circle'); circle.setAttribute('cx', '10'); circle.setAttribute('cy', '10'); circle.setAttribute('r', '9');
    const path = document.createElementNS(ns, 'path'); path.setAttribute('d', 'M5.8 10.4l2.8 2.8 5.6-6');
    svg.append(circle, path);
    status.replaceChildren(svg, document.createTextNode('本题已练习'));
    status.classList.remove('is-fresh'); void status.offsetWidth; status.classList.add('is-fresh');
    const box = document.querySelector('.progress-box');
    if (box) { box.classList.remove('is-fresh'); void box.offsetWidth; box.classList.add('is-fresh'); }
  }
  // 换题时题目区域从对应方向轻轻滑入；减少动态效果时不播放。
  function slideIn(direction) {
    const area = $('question-content');
    area.classList.remove('slide-next', 'slide-previous');
    if (!direction || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    void area.offsetWidth; area.classList.add('slide-' + direction);
  }
  // 键盘快捷键：输入框内、按住 Ctrl/⌘/Alt 或放大窗口打开时不拦截。
  function bindShortcuts() {
    const typing = target => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (typing(event.target) || document.querySelector('dialog[open]')) return;
      const key = event.key, act = fn => { event.preventDefault(); fn(); };
      if (key === 'ArrowLeft' && event.shiftKey) return act(() => { if (!$('previous-paper').disabled) $('previous-paper').click(); });
      if (key === 'ArrowRight' && event.shiftKey) return act(() => { if (!$('next-paper').disabled) $('next-paper').click(); });
      if (event.shiftKey && key !== '?') return;
      if (key === 'ArrowLeft') return act(() => step(-1));
      if (key === 'ArrowRight') return act(() => step(1));
      const lower = key.length === 1 ? key.toLowerCase() : key;
      if (lower === 'f') return act(() => $('bookmark').click());
      if (lower === 'd') return act(() => $('complete').click());
      if (lower === 'z') return act(() => $('enlarge').click());
      if (lower === 'n') return act(openNotes);
      if (/^[1-9]$/.test(key) && Number(key) <= paper.questions.length) return act(() => navigate(Number(key) - 1));
      if (key === '?') return act(() => $('shortcut-dialog').showModal());
    });
    $('show-shortcuts').addEventListener('click', () => $('shortcut-dialog').showModal());
    $('close-shortcuts').addEventListener('click', () => $('shortcut-dialog').close());
  }
  // 手机左右滑动换题：水平位移足够大、明显大于垂直位移且动作够快才算。
  function bindSwipe() {
    const area = $('question');
    let start = null;
    area.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || event.target.closest?.('textarea, input, summary, .crop-button[aria-expanded="true"]')) { start = null; return; }
      const t = event.touches[0]; start = { x: t.clientX, y: t.clientY, at: Date.now() };
    }, { passive: true });
    area.addEventListener('touchend', event => {
      if (!start || document.querySelector('dialog[open]')) { start = null; return; }
      const t = event.changedTouches[0], dx = t.clientX - start.x, dy = t.clientY - start.y, dt = Date.now() - start.at;
      start = null;
      if (dt > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
      step(dx < 0 ? 1 : -1);
    }, { passive: true });
    area.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  }
  function renderPaperDifficulty() {
    const panel = $('paper-difficulty');
    if (!panel || !paperRating) return;
    const format = window.QuestionDifficulty.format;
    const { routes, score, minutes, sessionMinutes, paperIds, subjects, selection, partial, session, equalSubjectWeights, subjectWeights } = paperRating;
    const title = session ? session + '难度' : paperIds ? '年度整卷难度' : '整卷难度';
    const heading = Number.isFinite(score) ? title + ' ' + format(score) : '已收录题目难度';
    panel.replaceChildren(text('summary', heading + ' · 估计'));
    if (selection) panel.append(text('p', selection));
    const subjectId = paperRating.questions[paper.questions[0].id]?.subject;
    const subject = subjects.find(item => item.id === subjectId);
    if (subject?.selection) {
      const timing = subject.minutes ? '限时 ' + subject.minutes + ' 分钟。' : '。';
      panel.append(text('p', subject.label + timing + subject.selection));
    }
    const scores = paperIds || partial ? subjects : routes;
    if (scores.length) {
      const list = document.createElement('ul');
      for (const item of scores) list.append(text('li', item.label + ' · ' + format(item.score)));
      const values = routes.map(route => route.score);
      if (routes.length > 1 && format(Math.min(...values)) !== format(Math.max(...values))) {
        const rangeLabel = equalSubjectWeights ? '按科目组合估算 ' : '按选考组合 ';
        panel.append(text('p', rangeLabel + format(Math.min(...values)) + ' ～ ' + format(Math.max(...values))));
      }
      panel.append(list);
    }
    const coverage = partial ? '当前年度资料不全，所列分数仅覆盖已收录题目。' : '';
    const timing = session && minutes ? session + '限时 ' + minutes + ' 分钟。' : sessionMinutes?.length
      ? '原卷分 ' + sessionMinutes.length + ' 场，各场限时 ' + sessionMinutes.join('、') + ' 分钟。'
      : minutes ? '原卷限时 ' + minutes + ' 分钟。' : '';
    panel.append(text('p', coverage + timing + '评分以学完本科对应课程、正在备考修考的考生为基准。5 分为常规推导，7 分通常需要自行选方法或综合知识。'));
    const aggregation = routes.length > 1 && !equalSubjectWeights ? (session || '整卷') + '难度取各合法作答组合的平均值。' : '';
    const weighting = equalSubjectWeights || subjectWeights ? '科目内有完整配分时按配分加权，其余等权。' : '有明确配分时按配分加权，其余等权。';
    panel.append(text('p', weighting + aggregation));
    panel.hidden = false;
  }

  function renderQuestionDifficulty(question) {
    const panel = $('question-difficulty');
    if (!panel) return;
    const rating = paperRating?.questions[question.id];
    const reason = paperRating?.unratedQuestions?.[question.id];
    panel.hidden = !rating && !reason;
    if (reason) {
      panel.replaceChildren(text('summary', '暂未评分 · 题面缺损'), text('p', reason));
      return;
    }
    if (!rating) return;
    const { format, questionLabels } = window.QuestionDifficulty;
    const sections = rating.sections || [rating];
    const labels = questionLabels(rating, '大题难度');
    panel.replaceChildren(text('summary', labels.join(' · ') + ' · 查看小问评分'));
    for (const section of sections) {
      if (rating.sections) panel.append(text('p', '原卷第 ' + section.originalQuestion + ' 大题'));
      const list = document.createElement('ul');
      for (const [label, score, reason] of section.parts) {
        list.append(text('li', '小问 ' + label + ' · ' + format(score) + '　' + reason));
      }
      panel.append(list);
    }
  }

  function render() {
    const q = current(), r = record();
    const rating = paperRating?.questions[q.id];
    $('position').textContent = rating?.originalQuestion || rating?.sections
      ? `练习条目 ${index+1} / ${paper.questions.length}`
      : `本卷第 ${index+1} 题 / 共 ${paper.questions.length} 道大题`;
    $('nav-position').textContent = `${index+1} / ${paper.questions.length}`;
    $('question-number').textContent = q.number; $('question-title').textContent = q.title;
    renderQuestionDifficulty(q);
    $('topics').replaceChildren(...q.topics.map(t => text('span', t)));
    const pages = [...new Set(q.parts.map(part => part.page))];
    const file = window.QuestionBank.sourceForQuestion(paper,q);
    const commonParts = window.QuestionBank.commonPartsForQuestion(paper,q);
    const common = $('common');
    // 不记住展开状态：每次进入一道题都从折叠开始，只在本题里点开。没有共用条件时不显示这块。
    common.hidden = commonParts.length === 0;
    common.open = false;
    $('common-content').replaceChildren(...commonParts.map(crop));
    $('question-source').textContent = `${paper.source.school} · ${yearPhrase(paper.source)} · ${file.displaySubject || file.originalSubject} · 原卷第 ${pages.join('、')} 页`;
    $('original-link').href = file.pdf + '#page=' + pages[0];
    $('question-content').replaceChildren(...questionParts(q));
    $('question-note').value = r.note || ''; $('notes').open = Boolean(r.note) || wideNotes() || document.body.classList.contains('notes-sheet');
    if ($('question-jump').value !== String(index)) $('question-jump').value = String(index);
    $('note-status').textContent = r.note ? '已有笔记' : '';
    $('previous').disabled = index === 0; $('next').disabled = index === paper.questions.length-1;
    updateTopicBar();
    renderTopicLinks();
    refresh();
    document.title = q.number + ' · ' + paper.title + ' · 留日手记';
    (window.requestIdleCallback || (fn => setTimeout(fn, 200)))(preloadNeighbors);
  }
  function navigate(next, historyMode = 'pushState') {
    if (!Number.isInteger(next) || next < 0 || next >= paper.questions.length) return;
    const direction = next > index ? 'next' : next < index ? 'previous' : '';
    index = next; render();
    slideIn(historyMode === 'replaceState' ? '' : direction);
    saveResume();
    const url = new URL(location.href); url.searchParams.set('paper', paper.id); url.searchParams.set('q', current().id);
    if (historyMode) history[historyMode](null, '', url);
    if (historyMode === 'pushState') { $('question').focus({preventScroll:true}); $('question').scrollIntoView({ block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
  }
  // 按知识点练：网址带 topic 时，上一题／下一题在同一知识点里跨卷切换；同卷内仍原地切换。
  function topicNeighbors() { return topicMode ? window.TopicIndex.neighbors(topicMode.rows, current().id) : null; }
  function describeRow(row) {
    const p = topicMode.index.papers[row.p];
    return `${p.school} ${window.TopicIndex.yearText(p)} · ${row.n}`;
  }
  function updateTopicBar() {
    const bar = $('topic-bar');
    if (!bar) return;
    if (!topicMode) { bar.hidden = true; return; }
    bar.hidden = false;
    $('topic-bar-name').textContent = topicMode.label;
    $('topic-bar-name').href = topicMode.listURL;
    const n = topicNeighbors();
    if (!n) {
      $('topic-bar-position').textContent = '本题不在这个知识点里，上一题／下一题按本卷切换';
      $('topic-bar-next').textContent = '';
      return;
    }
    $('topic-bar-position').textContent = `第 ${n.position} / ${n.total} 题`;
    $('nav-position').textContent = `知识点 ${n.position} / ${n.total}`;
    $('previous').disabled = !n.previous; $('next').disabled = !n.next;
    $('topic-bar-next').textContent = !n.next ? '这是这个知识点的最后一题' : n.next.p === paper.id ? '下一题在本卷' : '下一题：' + describeRow(n.next);
  }
  function step(delta) {
    const n = topicNeighbors();
    if (!n) return navigate(index + delta);
    const target = delta < 0 ? n.previous : n.next;
    if (!target) return;
    const at = target.p === paper.id ? paper.questions.findIndex(q => q.id === target.q) : -1;
    if (at >= 0) return navigate(at);
    location.href = window.TopicIndex.practiceURL(target, topicMode.opts);
  }
  // 知识点索引只取一次：知识点模式与题目下方的知识点链接共用。
  function loadTopicIndex() {
    if (!window.TopicIndex) return Promise.reject(new Error('no topic index'));
    if (!topicIndexPromise) topicIndexPromise = fetchJSON(window.TopicIndex.INDEX_PATH).then(data => {
      topicIndexData = data;
      topicRows = new Map(data.questions.map(row => [row.q, row]));
      return data;
    });
    return topicIndexPromise;
  }
  function renderTopicLinks() {
    const box = $('topic-links');
    if (!box) return;
    const row = topicRows && topicRows.get(current().id);
    const ids = row ? [...row.k, ...(row.s || [])] : [];
    if (!ids.length) { box.hidden = true; box.replaceChildren(); return; }
    const links = ids.map(id => window.TopicIndex.findTopic(topicIndexData, id)).filter(Boolean).map(info => {
      const a = document.createElement('a');
      a.href = window.TopicIndex.topicsURL({ topic: info.id });
      a.textContent = info.kind === 'subject' ? info.name + '（科目）' : info.name;
      a.title = '查看各校同类题：' + a.textContent;
      if (topicMode && topicMode.opts.topic === info.id) a.setAttribute('aria-current', 'true');
      return a;
    });
    box.replaceChildren(text('span', '知识点', 'topic-links-label'), ...links);
    box.hidden = false;
  }
  function saveResume() {
    window.StudyResume?.save({ paper: paper.id, q: current().id, paperTitle: paper.title, number: current().number, title: current().title, position: index + 1, total: paper.questions.length,
      ...(topicMode && topicNeighbors() ? { topic: topicMode.opts.topic, school: topicMode.opts.school, topicName: topicMode.label } : {}) });
  }
  async function loadTopicMode() {
    const topic = params.get('topic');
    if (!topic || !window.TopicIndex) return;
    try {
      const topicIndex = await loadTopicIndex();
      const opts = window.TopicIndex.normalizeOptions(topicIndex, { topic, school: params.get('school') || '', sort: params.get('sort') || '' });
      const info = window.TopicIndex.findTopic(topicIndex, opts.topic);
      if (!info) return;
      topicMode = { index: topicIndex, opts, rows: window.TopicIndex.queue(topicIndex, opts, ratings), label: info.kind === 'subject' ? info.name + ' · 全部' : info.name, listURL: window.TopicIndex.topicsURL(opts) };
      $('back-to-practice').href = topicMode.listURL; $('back-to-practice').textContent = '← 返回知识点列表';
      updateTopicBar(); renderTopicLinks(); saveResume();
    } catch { /* 知识点索引读不到时照常按整卷练习 */ }
  }
  function exitTopicMode() {
    topicMode = null;
    const url = new URL(location.href);
    for (const key of ['topic', 'school', 'sort']) url.searchParams.delete(key);
    history.replaceState(null, '', url);
    $('back-to-practice').href = 'drill.html#question-card'; $('back-to-practice').textContent = '← 返回刷题目录';
    render(); saveResume();
  }
  function setFocused(value) {
    focused = value;
    document.body.classList.toggle('is-focused', focused);
    $('focus-mode').setAttribute('aria-pressed', String(focused));
    $('focus-mode').textContent = focused ? '退出专注' : '专注模式';
    if (wideNotes()) $('notes').open = true;
  }
  // 手机上笔记做成底部抽屉，写笔记时仍能看到题图；宽屏直接展开。
  function openNotes() {
    if (matchMedia('(max-width: 800px)').matches) {
      document.body.classList.add('notes-sheet');
      $('notes-fab').setAttribute('aria-expanded', 'true');
    }
    $('notes').open = true;
    $('question-note').focus({ preventScroll: true });
  }
  function closeNotesSheet() {
    document.body.classList.remove('notes-sheet');
    $('notes-fab').setAttribute('aria-expanded', 'false');
    $('notes-fab').focus({ preventScroll: true });
  }
  function applyZoom() { $('zoom-content').style.width = Math.round(Math.max(760, Math.min(1100, innerWidth-100))*zoom/100) + 'px'; $('zoom-level').textContent = zoom + '%'; $('zoom-out').disabled = zoom <= 75; $('zoom-in').disabled = zoom >= 200; }
  function openZoom(part) {
    $('zoom-title').textContent = current().number + ' · 原题放大阅读';
    const content = part ? [image(part)] : [...window.QuestionBank.commonPartsForQuestion(paper,current()).map(image), ...questionParts(current(), false)];
    $('zoom-content').replaceChildren(...content); applyZoom(); $('image-dialog').showModal(); $('zoom-scroll').scrollTo(0,0);
  }
  let yearTargets = { previous: null, next: null };
  function yearLabel(target) { return target ? yearPhrase({ year: target.year, yearBasis: target.yearBasis }) : ''; }
  function showYearNav(targets, message) {
    yearTargets = targets || { previous: null, next: null };
    const previous = $('previous-paper'), next = $('next-paper');
    previous.disabled = !yearTargets.previous;
    next.disabled = !yearTargets.next;
    previous.title = yearTargets.previous ? '' : '暂无更晚年份';
    next.title = yearTargets.next ? '' : '暂无更早年份';
    previous.setAttribute('aria-label', yearTargets.previous ? '上一卷，' + yearLabel(yearTargets.previous) : '上一卷，暂无更晚年份');
    next.setAttribute('aria-label', yearTargets.next ? '下一卷，' + yearLabel(yearTargets.next) : '下一卷，暂无更早年份');
    if (message) { $('paper-year-status').textContent = message; return; }
    const prevText = yearTargets.previous ? '上一卷 ' + yearLabel(yearTargets.previous) : '上一卷：暂无更晚年份';
    const nextText = yearTargets.next ? '下一卷 ' + yearLabel(yearTargets.next) : '下一卷：暂无更早年份';
    $('paper-year-status').textContent = !yearTargets.previous && !yearTargets.next ? '暂无更早／更晚年份' : prevText + ' · ' + nextText;
  }
  function openNeighbor(direction) {
    const target = yearTargets[direction];
    if (!target) return;
    location.assign(window.QuestionBank.practiceURL(target.id, target.firstQuestionId || ''));
  }
  async function loadYearNav(catalog) {
    showYearNav(null, '正在查找相邻年份…');
    try {
      const prefix = (paper.id.match(/^(.*?)\d{4}/) || [])[1] || '';
      const family = prefix ? catalog.papers.filter(item => item && typeof item.id === 'string' && item.id.startsWith(prefix)) : [];
      if (!family.some(item => item.id === paper.id)) throw new Error('当前卷不在索引中');
      const rows = await Promise.all(family.map(async item => {
        const order = catalog.papers.findIndex(entry => entry.id === item.id);
        if (item.id === paper.id) return window.QuestionBank.paperNeighborRow(paper, order);
        const data = await fetchJSON(item.data);
        if (!data || data.id !== item.id || !data.source) throw new Error('相邻试卷无法读取');
        return window.QuestionBank.paperNeighborRow(data, order);
      }));
      showYearNav(window.QuestionBank.adjacentPaperTargets(rows, paper.id));
    } catch {
      showYearNav(null, '相邻年份暂时无法加载');
    }
  }
  function renderChooser(listings) {
    $('chooser').hidden = false; $('app').hidden = true; $('load-status').hidden = true;
    const emphasis = document.createElement('em'); emphasis.textContent = '逐题练习。';
    $('paper-heading').replaceChildren(document.createTextNode('已接入的过去问，'), emphasis);
    $('paper-source').textContent = listings.length ? `共 ${listings.length} 套已拆好的试卷` : '暂时没有可练习的逐题卷';
    document.title = '逐题练习 · 留日手记';
    $('paper-chooser').replaceChildren(...listings.map(item => {
      const link = document.createElement('a'); link.href = window.QuestionBank.practiceURL(item.id);
      link.append(text('strong', item.title), text('span', `${item.provenance.school} / ${item.provenance.graduate} / ${item.provenance.major} · ${item.provenance.year} · ${item.questions.length} 道大题`));
      return link;
    }));
  }
  try {
    if (!window.QuestionBank) throw new Error('逐题练习暂时无法加载');
    if (!requested) {
      const loaded = await window.QuestionBank.loadListings(fetch);
      if (!loaded.listings.length) throw new Error(loaded.failed ? '题库索引无法读取' : '暂时没有可练习的逐题卷');
      renderChooser(loaded.listings);
      return;
    }
    if (!idPattern.test(requested)) throw new Error('无效的试卷编号');
    const catalog = await fetchJSON('question-bank-index.json');
    const resolved = window.QuestionBank.resolveEntry(catalog,requested);
    const entry = resolved.entry; aliasQuestion = resolved.questionId;
    if (entry) requested = entry.id;
    if (!entry || entry.data !== `assets/question-bank/${requested}/paper.json`) throw new Error('这份试卷尚未接入逐题练习');
    paper = await fetchJSON(entry.data);
    if (![1,2].includes(paper.schemaVersion) || paper.id !== requested || (paper.schemaVersion === 1 && !pdfPattern.test(paper.source.pdf)) || !paper.questions.length || paper.questions.length !== entry.questionCount) throw new Error('试卷数据不完整');
    const seen = new Set();
    for (const q of paper.questions) {
      if (!idPattern.test(q.id) || seen.has(q.id) || q.review?.status !== 'verified' || !q.parts.length) throw new Error('题目尚未完成校对');
      seen.add(q.id);
    }
    const files = paper.schemaVersion === 2 ? paper.source.files : [paper.source];
    if (!Array.isArray(files) || !files.length || files.some(f => !pdfPattern.test(f.pdf) || !Number.isInteger(f.pageCount))) throw new Error('原卷来源不完整');
    for (const q of paper.questions) {
      const file = window.QuestionBank.sourceForQuestion(paper,q);
      for (const part of [...window.QuestionBank.commonPartsForQuestion(paper,q), ...q.parts]) {
        if (!window.QuestionBank.validAsset(part.src) || !Number.isFinite(part.width) || !Number.isFinite(part.height) || part.width <= 0 || part.height <= 0 || !Number.isInteger(part.page) || part.page < 1 || part.page > file.pageCount || (paper.schemaVersion === 2 && part.fileId !== q.sourceFileId)) throw new Error('题图数据不完整');
      }
    }
    try {
      recordState = window.QuestionBank.loadQuestionRecords(localStorage);
      records = recordState.records; storageWritable = recordState.writable;
      if (!storageWritable) storageWarning();
    } catch { storageWritable = false; recordState.writable = false; storageWarning(); }
    ratings = await window.QuestionDifficulty?.load() || {};
    paperRating = ratings[paper.id];
    renderPaperDifficulty();
    $('paper-source').textContent = `${paper.source.school} / ${paper.source.graduate} / ${paper.source.major} · ${yearPhrase(paper.source)}`;
    const emphasis = document.createElement('em');
    emphasis.textContent = '逐题练习。';
    $('paper-heading').replaceChildren(paper.title, document.createTextNode('，'), emphasis);
    $('paper-count').textContent = paper.questions.length + ' 道大题';
    $('source-note').textContent = paper.source.note;
    $('catalog-link').href = 'past-papers.html?' + new URLSearchParams({school:paper.source.schoolId,paper:paper.source.catalogId});
    $('chooser').hidden = true; $('load-status').hidden = true; $('app').hidden = false;
    const prefs = readerPrefs();
    if ([75, 100, 125, 150, 175, 200].includes(prefs.zoom)) zoom = prefs.zoom;
    const start = paper.questions.findIndex(q => q.id === (params.get('q') || aliasQuestion));
    navigate(Math.max(0,start),'replaceState');
    loadTopicMode();
    // 不在知识点模式时，空闲时再取索引，给题目补上可点的知识点链接。
    (window.requestIdleCallback || (fn => setTimeout(fn, 400)))(() => loadTopicIndex().then(renderTopicLinks).catch(() => {}));
    $('topic-bar-exit').addEventListener('click', event => { event.preventDefault(); exitTopicMode(); });
    $('bookmark').addEventListener('click', () => { patch({bookmarked:!record().bookmarked}); refresh(); });
    $('complete').addEventListener('click', () => { patch({completed:!record().completed}); refresh(); if (record().completed) celebrate(); });
    $('question-note').addEventListener('input', () => { patch({note:$('question-note').value}); $('note-status').textContent = storageWritable ? '已保存' : '仅本次保留'; });
    $('previous').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1));
    $('previous-paper').addEventListener('click', () => openNeighbor('previous'));
    $('next-paper').addEventListener('click', () => openNeighbor('next'));
    loadYearNav(catalog);
    bindShortcuts(); bindSwipe();
    $('focus-mode').addEventListener('click', () => setFocused(!focused));
    $('question-jump').replaceChildren(...paper.questions.map((q, i) => new Option((i + 1) + ' · ' + q.number + '　' + q.title, String(i))));
    $('question-jump').value = String(index);
    $('question-jump').addEventListener('change', () => navigate(Number($('question-jump').value)));
    $('notes-fab').addEventListener('click', () => document.body.classList.contains('notes-sheet') ? closeNotesSheet() : openNotes());
    $('notes').addEventListener('toggle', () => { if (!$('notes').open && document.body.classList.contains('notes-sheet')) closeNotesSheet(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.classList.contains('notes-sheet') && !document.querySelector('dialog[open]')) closeNotesSheet(); });
    $('enlarge').addEventListener('click', () => openZoom());
    $('close-zoom').addEventListener('click', () => $('image-dialog').close());
    $('zoom-out').addEventListener('click', () => { zoom = Math.max(75,zoom-25); applyZoom(); saveReaderPrefs({ zoom }); });
    $('zoom-in').addEventListener('click', () => { zoom = Math.min(200,zoom+25); applyZoom(); saveReaderPrefs({ zoom }); });
    $('export-records').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({version:1,records},null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = '逐题练习记录.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
    });
    window.addEventListener('popstate', () => { const id = new URLSearchParams(location.search).get('q'); navigate(Math.max(0,paper.questions.findIndex(q => q.id === id)),null); });
  } catch (error) {
    $('app').hidden = true; $('chooser').hidden = true; $('load-status').hidden = false;
    $('load-status').textContent = error.message + '。请刷新重试，或返回刷题练习。';
    $('paper-source').textContent = '题目暂时无法加载';
  }
})();
