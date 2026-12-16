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
    for (const [index, page] of event.refs) {
      assert.ok(schools[event.school].sources[index]);
      assert.ok(Number.isInteger(page) && page > 0);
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
