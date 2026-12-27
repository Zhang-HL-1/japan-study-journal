const { createHash } = require('node:crypto');
const { readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const imageHost = 'https://zhang-hl-1.github.io/japan-study-journal-question-images/';
const hostedPath = /^assets\/question-bank\/(?:(?:osaka|utokyo|nagoya|nitech)-[a-z0-9-]+|kyushu-isee-ee-(?:1999|200[0-7])|tohoku-ee-(?:201[789]-0[38]|202[01]-0[38]|2022-0[28]|2023-02)-(?:kiso|senmon))\/[a-z0-9-]+\.png$/;
const sizeBudget = 900_000_000;

function stagePages(directory, publishedInventory) {
  const root = path.resolve(directory);
  const checkout = path.resolve(__dirname, '..');
  if (root === checkout || root.startsWith(checkout + path.sep)) {
    throw new Error('Use a disposable site directory outside the repository.');
  }

  const bank = path.join(root, 'assets/question-bank');
  const folders = readdirSync(bank, { withFileTypes: true }).filter(entry => entry.isDirectory());
  const hostedImages = new Map();
  for (const folder of folders) {
    const relative = 'assets/question-bank/' + folder.name + '/';
    for (const name of readdirSync(path.join(bank, folder.name))) {
      const file = relative + name;
      if (!hostedPath.test(file)) continue;
      hostedImages.set(file, createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex'));
    }
  }
  if (!hostedImages.size) throw new Error('No hosted question images found in the staged checkout.');

  if (publishedInventory) {
    const inventory = JSON.parse(readFileSync(publishedInventory, 'utf8'));
    if (inventory.schemaVersion !== 1 || !inventory.images) throw new Error('Invalid hosted image inventory.');
    const missing = [...hostedImages].filter(([file, hash]) => inventory.images[file] !== hash);
    if (missing.length) {
      throw new Error(`${missing.length} image(s) missing or outdated on the image site. First mismatch: ${missing[0][0]}`);
    }
  }

  for (const folder of folders) {
    const manifest = path.join(bank, folder.name, 'paper.json');
    const paper = JSON.parse(readFileSync(manifest, 'utf8'));
    const parts = [...(paper.commonParts || []), ...paper.questions.flatMap(question => question.parts)];
    let changed = false;
    for (const part of parts) {
      if (!hostedPath.test(part.src)) continue;
      if (!hostedImages.has(part.src) || hostedImages.get(part.src) !== part.sha256) {
        throw new Error(`Image hash mismatch in ${manifest}: ${part.src}`);
      }
      part.src = imageHost + part.src;
      changed = true;
    }
    if (changed) writeFileSync(manifest, JSON.stringify(paper, null, 2) + '\n');
  }
  for (const file of hostedImages.keys()) unlinkSync(path.join(root, file));

  // Keep PR screenshots in Git, outside the public Pages payload.
  const screenshots = path.join(root, 'docs', 'screenshots');
  const size = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => {
      if (!entry.isFile() || entry.parentPath !== screenshots || !entry.name.endsWith('.png')) return true;
      unlinkSync(path.join(screenshots, entry.name));
      return false;
    })
    .filter(entry => entry.isFile())
    .reduce((sum, entry) => sum + statSync(path.join(entry.parentPath, entry.name)).size, 0);
  if (size > sizeBudget) throw new Error(`Pages source is ${size} bytes, over the ${sizeBudget} byte budget.`);
  return { size, hostedImages: hostedImages.size };
}

if (require.main === module) {
  const [, , directory, inventory] = process.argv;
  if (!directory) throw new Error('Usage: node scripts/stage-pages.cjs <disposable-site-directory> [published-inventory.json]');
  const result = stagePages(directory, inventory);
  console.log(`Pages source: ${result.size} bytes with ${result.hostedImages} images served separately.`);
}

module.exports = { stagePages };
