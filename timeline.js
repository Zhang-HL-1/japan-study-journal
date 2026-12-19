(() => {
  'use strict';
  const { schools, events } = AdmissionTimeline;
  const route = document.getElementById('route');
  const list = route.querySelector('ol');
  const dialog = document.querySelector('dialog');
  const detail = document.getElementById('detail');
  const dates = [...events].sort((a, b) => a.date.localeCompare(b.date));

  function el(tag, text, cls) {
    const item = document.createElement(tag);
    item.textContent = text;
    if (cls) item.className = cls;
    return item;
  }
  function link(source) {
    const anchor = el('a', source.label + ' ↗');
    anchor.href = source.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  }
  function show(title, content) {
    document.getElementById('heading').textContent = title;
    detail.replaceChildren(...content);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function schoolHeading(school) {
    const heading = el('h3', school.name);
    heading.style.setProperty('--school', school.color);
    return heading;
  }
  document.getElementById('guides').onclick = () => {
    const items = [el('p', '按 2027 入学募集要项及追加公告整理，下一轮（2027 年 9 月／2028 年 4 月入学）按已公布的要项或日程预告补充。区间按首日排列，时间均为日本时间。个别面试场次以学校通知为准。')];
    for (const [id, school] of Object.entries(schools)) {
      const count = dates.filter(d => d.school === id).length;
      const section = document.createElement('section');
      section.append(schoolHeading(school), el('p', school.program + ' · ' + count + ' 个节点'), ...school.sources.map(link));
      items.push(section);
    }
    show('逐题专攻 · 募集要项', items);
  };
  dialog.onclick = e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  };

  for (const event of dates) {
    const school = schools[event.school];
    const [year, month, day] = event.date.split('-');
    const until = event.end && (event.end.slice(5, 7) === month ? event.end.slice(-2) : event.end.slice(5).replace('-', '.'));
    const stamp = event.schedule || month + '.' + day + (until ? '–' + until : '');
    const date = el('time', stamp, 'date');
    date.dateTime = event.date;
    if (event.schedule) date.classList.add('split-date');
    date.prepend(el('small', year));
    const dot = el('span', '', 'dot');
    const label = el('span', event.title, 'label');
    label.prepend(el('b', school.name));
    const button = el('button', '', 'node');
    button.dataset.school = event.school;
    button.setAttribute('aria-haspopup', 'dialog');
    button.append(date, dot, label);
    button.onclick = () => {
      const links = event.refs.map(([index, page]) => {
        const source = school.sources[index];
        // 官网网页公告没有页码，直接链接原网页
        if (source.notice) return link({ label: source.label + ' · 官网公告', url: source.url });
        return link({ label: source.label + ' · PDF 第 ' + page + ' 页', url: source.url.split('#')[0] + '#page=' + page });
      });
      show(year + ' · ' + stamp + '　' + event.title,
        [schoolHeading(school), el('p', school.program), el('p', event.note), ...links]);
    };
    const li = document.createElement('li');
    li.style.setProperty('--school', school.color);
    li.append(button);
    list.append(li);
  }

  const picker = document.getElementById('school');
  for (const [id, school] of Object.entries(schools)) {
    picker.add(new Option(school.name, id));
  }
  const nodes = list.querySelectorAll('.node');
  function highlight() {
    const id = picker.value;
    let count = 0;
    for (const node of nodes) {
      const match = node.dataset.school === id;
      node.classList.toggle('highlight', match);
      node.classList.toggle('dim', !!id && !match);
      if (!id || match) count++;
    }
    document.getElementById('count').textContent = count + ' 个节点';
  }
  picker.addEventListener('change', highlight);
  highlight();

  // 所有节点与唯一主线使用同一组坐标。每排交替方向，末排只画到最后一个节点。
  function draw() {
    const width = route.clientWidth;
    const columns = Math.max(2, Math.min(6, Math.floor((width - 48) / 162)));
    const step = width <= 640 ? 162 : 176;
    const inset = width <= 640 ? 24 : 48;
    const gap = (width - 2 * inset) / columns;
    const rows = Math.ceil(dates.length / columns);
    route.style.height = rows * step + 'px';
    let path = '', arrows = '';
    for (let row = 0; row < rows; row++) {
      const y = row * step + step / 2;
      const dir = row % 2 ? -1 : 1;
      const count = Math.min(columns, dates.length - row * columns);
      let x;
      for (let j = 0; j < count; j++) {
        x = inset + gap * ((dir === 1 ? j : columns - 1 - j) + .5);
        const item = list.children[row * columns + j];
        Object.assign(item.style, { left: x + 'px', top: y + 'px', width: gap + 'px' });
        path += path ? ' H' + x : 'M' + x + ' ' + y;
        if (j) arrows += 'M' + (x - dir * (gap / 2 + 3)) + ' ' + (y - 4) + 'l' + dir * 5 + ' 4l' + -dir * 5 + ' 4';
      }
      if (row + 1 === rows) continue;
      const edge = dir === 1 ? width - 4 : 4;
      const radius = Math.min(step / 2, gap / 2 + inset - 6);
      const bend = edge - dir * radius;
      const sweep = dir === 1 ? 1 : 0;
      const arc = ' A' + radius + ' ' + radius + ' 0 0 ' + sweep + ' ';
      path += ' H' + bend + arc + edge + ' ' + (y + radius) + ' V' + (y + step - radius) + arc + bend + ' ' + (y + step);
    }
    route.querySelector('#line').setAttribute('d', path);
    route.querySelector('#arrows').setAttribute('d', arrows);
  }
  new ResizeObserver(draw).observe(route);
  draw();
})();
