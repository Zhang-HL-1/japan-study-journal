"""Run from repo root with Pillow and the three publishing repositories checked out alongside it."""
import json
import hashlib
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html.parser import HTMLParser
from PIL import Image


def read(path):
    return json.loads(Path(path).read_text())


def check_file(path, sha):
    if '--urls' in sys.argv:
        return False
    if not path.is_file():
        issues['missing'].append(str(path))
        return False
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        issues['hash'].append(str(path))
    return True


class SiteLinks(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for attr, url in attrs:
            if attr not in ('src', 'href') or not url:
                continue
            parts = urlsplit(url)
            if parts.scheme or parts.netloc or not parts.path:
                continue
            if not Path(unquote(parts.path)).is_file():
                issues['site_link'].append([self.page, url])


issues = defaultdict(list)
for page in Path('.').glob('*.html'):
    parser = SiteLinks()
    parser.page = str(page)
    parser.feed(page.read_text())
    parser.close()
index = read('data/topics/topic-index.json')
topics = {(r['p'], r['q']): r for r in index['questions']}
search = {(r[0], r[1]): r for r in read('data/search-questions.json')['questions']}
known = {t['id'] for s in index['subjects'] for t in s['topics']}
catalog = json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(require('./past-papers-data.js').papers)"]))
pdfs = set()
for paper in catalog:
    for f in paper['files']:
        url = urlsplit(f['url'])
        if url.hostname != 'zhang-hl-1.github.io':
            issues['external'].append(f['url'])
            continue
        key = (url.path, f['sha256'])
        if key not in pdfs:
            check_file(Path('..') / unquote(url.path.lstrip('/')), f['sha256'])
            pdfs.add(key)

images, signatures, ids = set(), defaultdict(list), Counter()
urls = set()
for entry in read('question-bank-index.json')['papers']:
    p = read(entry['data'])
    source = p['source']
    for f in source.get('files') or [source]:
        if (urlsplit(f.get('pdf', '')).path, f.get('sha256')) not in pdfs:
            issues['source'].append(entry['id'])
    parts = list(p.get('commonParts', []))
    for q in p['questions']:
        key = (entry['id'], q['id'])
        ids[q['id']] += 1
        r = topics.pop(key, {})
        row = search.pop(key, None)
        if not row or not r or row[3] != source['year'] or row[2] != index['papers'][entry['id']]['schoolId']:
            issues['index'].append(q['id'])
        elif row[6] is None:
            issues['unrated'].append(q['id'])
        if not r.get('k') or set(r['k']) - known:
            issues['tags'].append(q['id'])
        parts.extend(q['parts'])
        signatures[tuple(part['sha256'] for part in q['parts'])].append(q['id'])
    for part in parts:
        path = Path(part['src'])
        if entry['id'].startswith(('osaka-', 'utokyo-')):
            path = Path('../japan-study-journal-question-images') / path
        urls.add('https://zhang-hl-1.github.io/' + ('japan-study-journal-question-images/' if '..' in path.parts else 'japan-study-journal/') + part['src'])
        key = (str(path), part['sha256'], part['width'], part['height'])
        if key in images:
            continue
        images.add(key)
        if not check_file(path, part['sha256']):
            continue
        try:
            with Image.open(path) as im:
                if im.size != key[2:]:
                    issues['size'].append(str(path))
                gray = im.convert('L')
                if not gray.point(lambda v: 255 if v < 180 else 0).getbbox():
                    issues['blank'].append(str(path))
                elif min(im.size) < 80:
                    issues['narrow'].append(str(path))
        except OSError:
            issues['decode'].append(str(path))
if '--urls' in sys.argv:
    print('\n'.join(sorted(urls)))
    sys.exit()
print(json.dumps(dict(questions=sum(ids.values()), pdfs=len(pdfs), images=len(images),
                      duplicate_ids=[q for q in ids if ids[q] > 1],
                      duplicate_images=[v for v in signatures.values() if len(v) > 1],
                      orphan_index=list(topics) + list(search), issues=issues), ensure_ascii=False, indent=2))
