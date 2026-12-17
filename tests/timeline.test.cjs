const test = require('node:test');
const assert = require('node:assert/strict');
const { schools, events } = require('../timeline-data');
const { records } = require('../exam-scope-data');
const { papers } = require('../data/topics/topic-index.json');

test('时间线每校独立配色，学校来自逐题库，链接与已收录的招生原文对应', () => {
  const ids = new Set(Object.values(papers).map(p => p.schoolId));
  assert.deepEqual(new Set(Object.keys(schools)), ids);
  assert.equal(new Set(Object.values(schools).map(s => s.color)).size, ids.size);
  for (const [id, school] of Object.entries(schools)) {
    assert.ok(school.sources.length && school.program);
    for (const source of school.sources) {
      const record = records.find(r => r.id === source.record);
      assert.equal(record.universityId, id);
      assert.match(record.entryYear, /2027/);
      const url = new URL(source.url);
      if (source.notice) {
        // 网页公告（无 PDF 页码）只允许登记在下面明确列出的官网新闻页
        const notices = { 'science-ee-b': 'https://admissions.isct.ac.jp/ja/news/bdwcizfikwvv' };
        assert.equal(source.url, notices[record.id]);
        assert.equal(url.hash, '');
        assert.match(source.label, /预告/);
        continue;
      }
      assert.match(url.hash, /^#page=[1-9]\d*$/);
      if (record.id === 'science-ee-b' || record.id === 'science-ee-igpc-m') {
        // 官网重新发布后下载密钥改变，仍应指向同一招生页面的同名文件。
        const guide = href => {
          const pdf = new URL(href);
          pdf.hash = '';
          pdf.searchParams.delete('key');
          return pdf.href;
        };
        assert.match(url.searchParams.get('key'), /^[a-f0-9]{32}\.pdf$/);
        assert.ok(record.sources.some(s => guide(s.url) === guide(source.url)));
      } else {
        const extra = {
          'utokyo-eng-ee': 'https://www.t.u-tokyo.ac.jp/hubfs/admission/2026/0403/Guidelines_gse_m_2027.pdf#page=2',
          'kobe-ee-physics-international': 'https://www.eng.kobe-u.ac.jp/wp-content/uploads/2026/09/tsuika_eng_20260918.pdf#page=1'
        };
        assert.ok(source.url === extra[record.id] ||
          record.sources.some(s => s.url + (s.pdfPage ? '#page=' + s.pdfPage : '') === source.url), source.url);
      }
    }
  }
});

test('节点保留日期精度和同日事件，引用对应学校的文件', () => {
  for (const event of events) {
    assert.ok(event.refs.length);
    for (const [index, page, ...extra] of event.refs) {
      const source = schools[event.school].sources[index];
      assert.ok(source);
      assert.equal(extra.length, 0);
      if (source.notice) assert.equal(page, undefined);
      else assert.ok(Number.isInteger(page) && page > 0);
    }
    for (const date of [event.date, event.end].filter(Boolean)) {
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(new Date(date).toISOString().slice(0, date.length), date);
    }
    if (event.end) assert.ok(event.end > event.date);
  }
  assert.deepEqual(new Set(events.filter(e => e.date === '2026-11-27').map(e => e.school)), new Set(['keio','sophia']));
  for (const school of Object.keys(schools)) {
    const items = events.filter(e => e.school === school);
    assert.ok(items.some(e => /出愿|网申/.test(e.title)), school);
    assert.ok(items.some(e => /笔试/.test(e.title)), school);
  }
  assert.deepEqual(events.filter(e => e.school === 'waseda' && /一般笔试|一般面试/.test(e.title)).map(e => e.date),
    ['2026-07-11', '2026-07-12', '2027-07-10', '2027-07-11']);
  const waseda = events.filter(e => e.school === 'waseda');
  const next = waseda.filter(e => e.date >= '2027-03-01');
  assert.deepEqual(next.map(e => e.date), ['2027-03-24', '2027-05-24', '2027-06-03', '2027-07-05',
    '2027-07-07', '2027-07-10', '2027-07-11', '2027-07-23']);
  assert.ok(waseda.every(e => e.refs.every(([index]) => index === (next.includes(e) ? 1 : 0))));
  assert.match(next[2].note, /17:00.*当日送达/);
  assert.match(next.at(-1).note, /17:00 前邮件通知/);
  assert.equal(events.find(e => e.school === 'utokyo' && e.title === '常规口试').end, '2026-09-03');
});

test('东京科学大学下一轮（2027 年 9 月／2028 年 4 月入学）按官网日程预告补入', () => {
  const sources = schools['science-tokyo'].sources;
  const notice = sources.findIndex(s => s.notice);
  assert.equal(sources.filter(s => s.notice).length, 1);
  const next = events.filter(e => e.school === 'science-tokyo' && e.date >= '2027-04-01');
  assert.deepEqual(next.map(e => [e.date, e.end || '', e.title]), [
    ['2027-05-10', '', '出愿资格审查截止'],
    ['2027-05-31', '', '网申登记开放'],
    ['2027-06-03', '2027-06-09', '出愿期间'],
    ['2027-07-01', '', '准考证与 A/B 日程通知'],
    ['2027-07-09', '2027-07-14', 'A日程口述考试'],
    ['2027-07-23', '', 'A日程结果'],
    ['2027-08-17', '', 'B日程笔试'],
    ['2027-08-17', '2027-08-24', 'B日程口头试问'],
    ['2027-09-06', '', '合格发表']
  ]);
  // 只有新一轮引用预告，本轮节点仍然引用 PDF 要项
  for (const e of events.filter(e => e.school === 'science-tokyo'))
    assert.equal(e.refs.some(([i]) => i === notice), next.includes(e));
  assert.match(next[4].note, /11 日不安排/);
  assert.match(next[6].note, /共用同一份笔试题.*原子核理工学除外/);
  assert.match(next.map(e => e.note).join(''), /设置构想中.*トラック/);
  assert.match(next[2].note, /2025 年 6 月 10 日（预定）以后.*G179/);
});
