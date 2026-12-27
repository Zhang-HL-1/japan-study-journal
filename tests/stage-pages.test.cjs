const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { stagePages } = require('../scripts/stage-pages.cjs');

test('Pages staging keeps local assets and rewrites shared and collected parts after hash verification', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-stage-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const image = 'assets/question-bank/osaka-example/q1-01.png';
  const nagoyaImage = 'assets/question-bank/nagoya-example/q1-01.png';
  const nitechImage = 'assets/question-bank/nitech-example/q1-01.png';
  const localImage = 'assets/question-bank/tohoku-example/q1-01.png';
  const bytes = Buffer.from('PNG fixture');
  const hash = createHash('sha256').update(bytes).digest('hex');
  function write(file, body) {
    const destination = path.join(root, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, body);
  }

  write(image, bytes);
  write(nagoyaImage, bytes);
  write(nitechImage, bytes);
  write(localImage, bytes);
  write('docs/screenshots/example.png', bytes);
  write('docs/example.png', bytes);
  write('docs/screenshots/example.md', 'notes');
  write('assets/question-bank/osaka-example/paper.json', JSON.stringify({
    commonParts: [{ src: image, sha256: hash }],
    questions: [{ id: 'original-q1', parts: [{ src: image, sha256: hash }] }],
  }));
  write('assets/question-bank/nagoya-example/paper.json', JSON.stringify({
    questions: [{ id: 'nagoya-q1', parts: [{ src: nagoyaImage, sha256: hash }] }],
  }));
  write('assets/question-bank/nitech-example/paper.json', JSON.stringify({
    questions: [{ id: 'nitech-q1', parts: [{ src: nitechImage, sha256: hash }] }],
  }));
  write('assets/question-bank/tohoku-example/paper.json', JSON.stringify({
    questions: [{ id: 'local-q1', parts: [{ src: localImage, sha256: hash }] }],
  }));

  const inventory = path.join(root, 'inventory.json');
  write('inventory.json', JSON.stringify({ schemaVersion: 1, images: {} }));
  assert.throws(() => stagePages(root, inventory), /missing or outdated/);
  assert.deepEqual(fs.readFileSync(path.join(root, image)), bytes);
  write('inventory.json', JSON.stringify({ schemaVersion: 1, images: { [image]: hash, [nagoyaImage]: hash, [nitechImage]: hash } }));

  assert.equal(stagePages(root, inventory).hostedImages, 3);
  assert.equal(fs.existsSync(path.join(root, 'docs/screenshots/example.png')), false);
  assert.equal(fs.existsSync(path.join(root, 'docs/example.png')), true);
  assert.equal(fs.existsSync(path.join(root, 'docs/screenshots/example.md')), true);
  for (const file of [image, nagoyaImage, nitechImage]) assert.equal(fs.existsSync(path.join(root, file)), false);
  assert.deepEqual(fs.readFileSync(path.join(root, localImage)), bytes);
  const paper = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/osaka-example/paper.json')));
  const expected = 'https://zhang-hl-1.github.io/japan-study-journal-question-images/' + image;
  assert.equal(paper.commonParts[0].src, expected);
  assert.deepEqual(paper.questions[0], { id: 'original-q1', parts: [{ src: expected, sha256: hash }] });
  const nagoya = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/nagoya-example/paper.json')));
  const nitech = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/nitech-example/paper.json')));
  assert.equal(nagoya.questions[0].parts[0].src, 'https://zhang-hl-1.github.io/japan-study-journal-question-images/' + nagoyaImage);
  assert.equal(nitech.questions[0].parts[0].src, 'https://zhang-hl-1.github.io/japan-study-journal-question-images/' + nitechImage);
  const localPaper = JSON.parse(fs.readFileSync(path.join(root, 'assets/question-bank/tohoku-example/paper.json')));
  assert.deepEqual(localPaper.questions[0].parts, [{ src: localImage, sha256: hash }]);
});

test('东北大仅补录的两册外托，跨月按目录编号，2023 年 8 月仍用主站', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tohoku-pages-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const inventory = { schemaVersion: 1, images: {} };
  const files = ['2017-03-kiso', '2022-02-senmon', '2023-02-kiso', '2023-08-kiso', '2016-08-senmon']
    .map(session => 'assets/question-bank/tohoku-ee-' + session + '/q1.png');
  for (const src of files) {
    const folder = path.join(root, path.dirname(src));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(root, src), src);
    const sha256 = createHash('sha256').update(src).digest('hex');
    inventory.images[src] = sha256;
    fs.writeFileSync(path.join(folder, 'paper.json'), JSON.stringify({ questions: [{ parts: [{ src, sha256 }] }] }));
  }
  const manifest = path.join(root, 'inventory.json');
  fs.writeFileSync(manifest, JSON.stringify(inventory));
  assert.equal(stagePages(root, manifest).hostedImages, 3);
  assert.deepEqual(files.map(src => fs.existsSync(path.join(root, src))), [false, false, false, true, true]);
});

test('九大仅在 1999–2007 年度外托题图', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kyushu-pages-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const inventory = { schemaVersion: 1, images: {} };
  const files = [1999, 2003, 2007, 1998, 2008]
    .map(session => 'assets/question-bank/kyushu-isee-ee-' + session + '/q1.png');
  for (const src of files) {
    const folder = path.join(root, path.dirname(src));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(root, src), src);
    const sha256 = createHash('sha256').update(src).digest('hex');
    inventory.images[src] = sha256;
    fs.writeFileSync(path.join(folder, 'paper.json'), JSON.stringify({ questions: [{ parts: [{ src, sha256 }] }] }));
  }
  const manifest = path.join(root, 'inventory.json');
  fs.writeFileSync(manifest, JSON.stringify(inventory));
  assert.equal(stagePages(root, manifest).hostedImages, 3);
  assert.deepEqual(files.map(src => fs.existsSync(path.join(root, src))), [false, false, false, true, true]);
});
