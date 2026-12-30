(() => {
  'use strict';
  const regions = {
    '北海道': '北海道',
    '东北': '青森 岩手 宫城 秋田 山形 福岛',
    '关东': '茨城 栃木 群马 埼玉 千叶 东京 神奈川',
    '中部': '新潟 富山 石川 福井 山梨 长野 岐阜 静冈 爱知',
    '关西': '三重 滋贺 京都 大阪 兵库 奈良 和歌山',
    '中国地方': '鸟取 岛根 冈山 广岛 山口',
    '四国': '德岛 香川 爱媛 高知',
    '九州与冲绳': '福冈 佐贺 长崎 熊本 大分 宫崎 鹿儿岛 冲绳'
  };
  const byId = id => document.getElementById('hsp-' + id);
  const query = byId('query'), region = byId('region'), known = byId('known');
  const reset = byId('reset'), count = byId('count');
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function init(schools) {
    const params = new URLSearchParams(location.search);
    const types = ['', ...new Set(schools.map(s => s.type))];
    let type = types.includes(params.get('type')) ? params.get('type') : '';
    const tabs = types.map(value => {
      const total = value ? schools.filter(s => s.type === value).length : schools.length;
      const button = element('button', value || '全部');
      button.type = 'button';
      button.value = value;
      button.append(element('span', total));
      button.onclick = () => { type = value; render(); };
      document.querySelector('.hsp-types').append(button);
      return button;
    });
    const locations = new Map();
    for (const [area, names] of Object.entries(regions)) {
      const prefs = names.split(' ').filter(pref => schools.some(s => s.pref === pref));
      locations.set(area, prefs);
      region.add(new Option(area, area));
      if (prefs.length > 1) for (const pref of prefs) {
        locations.set(pref, [pref]);
        region.add(new Option('　' + pref, pref));
      }
    }
    query.value = (params.get('q') || '').slice(0, query.maxLength);
    if (locations.has(params.get('region'))) region.value = params.get('region');
    known.checked = params.get('profiles') === '1';

    function render() {
      const term = normalize(query.value);
      const prefs = locations.get(region.value);
      const matches = schools.filter(s =>
        (!type || s.type === type) && (!prefs || prefs.includes(s.pref)) && (!known.checked || s.school) &&
        [s.name, s.ja, s.pref, s.school || '', ...(s.aliases || [])].some(v => normalize(v).includes(term)));
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.value === type));
      const result = matches.map(s => {
        const row = document.createElement('li');
        const title = element('strong', s.name);
        const original = element('span', s.ja);
        original.lang = 'ja';
        const info = element('small', s.type + ' · ' + s.pref);
        row.append(title, original, info);
        if (s.school) {
          const link = element('a', '院校资料 →');
          link.href = 'schools.html?school=' + s.school;
          link.setAttribute('aria-label', s.name + '院校资料');
          row.append(link);
        }
        return row;
      });
      byId('list').replaceChildren(...result);
      count.textContent = '显示 ' + matches.length + ' / ' + schools.length + ' 所';
      byId('empty').hidden = matches.length > 0;
      const url = new URL(location.href);
      const state = { q: query.value.trim(), type, region: region.value, profiles: known.checked ? '1' : '' };
      for (const [key, value] of Object.entries(state)) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      reset.hidden = !Object.values(state).some(Boolean);
      if (url.href !== location.href) history.replaceState(null, '', url);
    }
    query.oninput = region.onchange = known.onchange = render;
    reset.onclick = () => {
      type = query.value = region.value = '';
      known.checked = false;
      render();
      query.focus();
    };
    render();
    byId('tools').hidden = false;
  }

  fetch('data/hsp.json?v=20261230').then(response => {
    if (!response.ok) throw new Error('名单读取失败');
    return response.json();
  }).then(init).catch(() => {
    count.textContent = '名单暂时无法加载，请刷新重试，或展开上方说明查看官方名单。';
  });
})();
