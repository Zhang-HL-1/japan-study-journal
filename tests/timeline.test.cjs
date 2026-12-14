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
      assert.ok(record.sources.some(s => s.url + (s.pdfPage ? '#page=' + s.pdfPage : '') === source.url), source.url);
    }
  }
});

test('节点保留日期精度和同日事件，引用对应学校的文件', () => {
  for (const event of events) {
    assert.ok(schools[event.school].sources[event.source]);
    for (const date of [event.date, event.end].filter(Boolean)) {
      assert.match(date, /^\d{4}-\d{2}(-\d{2})?$/);
      assert.equal(new Date(date).toISOString().slice(0, date.length), date);
    }
    if (event.end) assert.ok(event.end > event.date);
  }
  assert.deepEqual(new Set(events.filter(e => e.date === '2026-11-27').map(e => e.school)), new Set(['keio','sophia']));
  assert.ok(events.some(e => e.school === 'waseda' && e.date === '2026-07'));
  assert.equal(events.find(e => e.date === '2026-08-24').end, '2026-08-25');
});
