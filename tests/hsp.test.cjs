const test = require('node:test');
const assert = require('node:assert/strict');
const schools = require('../data/hsp.json');
const hub = require('../school-hub-data.js').schools;

test('日本境内高才名单按日文校名去重，按 2026 年 10 月重建版分组', () => {
  assert.equal(schools.length, 124);
  assert.equal(new Set(schools.map(s => s.ja)).size, schools.length);
  assert.equal(new Set(schools.map(s => s.name)).size, schools.length);
  assert.deepEqual(['国立', '公立', '私立及其他'].map(type => schools.filter(s => s.type === type).length), [59, 14, 51]);
  for (const s of schools) assert.ok(s.name && s.ja && s.pref);
});

test('高才名单只给已有院校资料的学校加链接，真实校名与入口一致', () => {
  const linked = schools.filter(s => s.school);
  assert.equal(linked.length, 32);
  for (const row of linked) assert.equal(hub.find(s => s.id === row.school)?.name, row.ja);
});
