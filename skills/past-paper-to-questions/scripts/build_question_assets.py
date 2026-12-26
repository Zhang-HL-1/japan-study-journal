#!/usr/bin/env python3
"""Build a reviewed question manifest into PNG crops and portable JSON. No OCR/segmentation."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.request import urlopen
import fitz


def inside(root, relative):
    path = (root / relative).resolve()
    if not path.is_relative_to(root):
        raise ValueError('Path escapes repository: ' + str(relative))
    return path



PDF_URL = re.compile(r'https://zhang-hl-1\.github\.io/japan-study-journal-papers-[12]/(?:tohoku|tus|science-tokyo|kyushu|hokkaido|keio|uec|sophia|osaka|utokyo|nagoya|kobe|waseda|nitech)/([a-f0-9]{64})\.pdf')


def source_pdf(root, source):
    """Resolve legacy local sources or fetch immutable hosted originals outside the repo."""
    location, expected = source['pdf'], source['sha256']
    if not isinstance(expected, str) or not re.fullmatch(r'[a-f0-9]{64}', expected):
        raise ValueError('Invalid source SHA-256')
    if not isinstance(location, str):
        raise ValueError('Invalid source PDF location')
    if '://' not in location:
        path = inside(root, location)
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('Source SHA-256 mismatch; re-review before rebuilding')
        return path
    match = PDF_URL.fullmatch(location)
    if not match or match.group(1) != expected:
        raise ValueError('Source URL must be an approved papers-1/2 PDF matching SHA-256')
    cache = Path(os.environ.get('QUESTION_PDF_CACHE', str(Path(tempfile.gettempdir()) / 'japan-study-journal-pdfs'))).expanduser().resolve()
    if cache == root or cache.is_relative_to(root):
        raise ValueError('PDF cache must be outside the repository')
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / (expected + '.pdf')
    if path.is_symlink():
        raise ValueError('PDF cache entry must not be a symlink')
    if path.exists():
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('Cached source SHA-256 mismatch; remove the corrupt cache entry')
        return path
    temporary = None
    try:
        with urlopen(location, timeout=60) as response:
            if response.geturl() != location:
                raise ValueError('Unexpected source PDF redirect')
            digest = hashlib.sha256()
            with tempfile.NamedTemporaryFile(dir=cache, prefix=expected + '.', suffix='.tmp', delete=False) as output:
                temporary = Path(output.name)
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    digest.update(chunk)
                    output.write(chunk)
        if digest.hexdigest() != expected:
            raise ValueError('Downloaded source SHA-256 mismatch')
        temporary.replace(path)
        temporary = None
        return path
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def box_of(rect):
    return [float(rect.x0), float(rect.y0), float(rect.x1), float(rect.y1)]


def nearly(rect, recorded, tolerance=0.2):
    values = box_of(rect) if not isinstance(rect, (list, tuple)) else [float(v) for v in rect]
    return len(recorded) == 4 and all(abs(values[i] - float(recorded[i])) <= tolerance for i in range(4))


def open_render_document(root, source, original, referenced_pages=None):
    """Crop from an upright page. Rotated sources must name a derived PDF whose pixels match."""
    rotations = [page.rotation for page in original]
    normalization = source.get('normalization')
    if not any(rotations):
        if normalization:
            raise ValueError('Normalization recorded for an unrotated source')
        return original
    if not normalization:
        # Excluded pages remain covered by the source hash/page-count audit, but
        # do not need a derived PDF when none of their pixels are being cropped.
        used_pages = referenced_pages if referenced_pages is not None else range(1, len(original) + 1)
        if not any(original[page - 1].rotation for page in used_pages):
            return original
        raise ValueError('Rotated page: normalize a derived copy and re-review coordinates first')
    if normalization == {"method": "remove_rotation"}:
        # Use the hash-verified PDF in memory. Never save over the original.
        for number in sorted(referenced_pages or range(1, len(original) + 1)):
            page = original[number - 1]
            if page.rotation:
                before = page.get_pixmap(alpha=False).tobytes()
                page.remove_rotation()
                if page.rotation or before != page.get_pixmap(alpha=False).tobytes():
                    raise ValueError("Page rotation changed source pixels")
        return original
    derived_path = inside(root, normalization['derivedPdf'])
    if hashlib.sha256(derived_path.read_bytes()).hexdigest() != normalization['derivedSha256']:
        raise ValueError('Derived PDF SHA-256 mismatch; re-review before rebuilding')
    derived = fitz.open(derived_path)
    if len(derived) != len(original):
        raise ValueError('Derived page count mismatch')
    page_map = normalization.get('pages') or []
    if [item.get('page') for item in page_map] != list(range(1, len(original) + 1)):
        raise ValueError('Normalization page map must list every source page once')
    for index, spec in enumerate(page_map):
        source_page, derived_page = original[index], derived[index]
        if spec.get('sourceRotation') != source_page.rotation or spec.get('derivedRotation') != 0 or derived_page.rotation:
            raise ValueError('Rotation map does not match source and derived pages')
        if not nearly(derived_page.rect, spec.get('derivedRect') or []):
            raise ValueError('Derived page rectangle does not match the recorded map')
        if not nearly(source_page.mediabox, spec.get('sourceMediaBox') or []):
            raise ValueError('Source MediaBox does not match the recorded map')
        # Boxes are in the upright derived page.rect. Reject a derived file that changes appearance.
        source_view = source_page.get_pixmap(matrix=fitz.Matrix(1, 1), alpha=False).tobytes()
        derived_view = derived_page.get_pixmap(matrix=fitz.Matrix(1, 1), alpha=False).tobytes()
        if source_view != derived_view:
            raise ValueError('Derived page does not match the rotated source appearance')
    return derived


def build(root, manifest, check=False, preview_dir=None):
    output_root = preview_dir.resolve() if preview_dir else root
    if preview_dir and (output_root == root or output_root.is_relative_to(root / "assets") or output_root.is_relative_to(root / "data")):
        raise ValueError("Preview must use a separate temporary directory outside production assets/data")
    data = json.loads(manifest.read_text())
    if data.get('schemaVersion') != 1:
        raise ValueError('Unsupported manifest version')
    paper_id = data['id']
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,100}', paper_id):
        raise ValueError('Invalid paper id')
    source = data['source']
    pdf = source_pdf(root, source)
    original = fitz.open(pdf)
    if len(original) != source['pageCount']:
        raise ValueError('Source page count mismatch')
    regions = list(data.get('commonRegions', [])) + [r for q in data['questions'] for r in q.get('regions', [])]
    referenced_pages = {r.get('page') for r in regions if type(r.get('page')) is int and 1 <= r['page'] <= len(original)}
    doc = open_render_document(root, source, original, referenced_pages)
    questions = data['questions']
    ids = [q['id'] for q in questions]
    if not ids or len(set(ids)) != len(ids):
        raise ValueError('Questions must have unique stable ids')
    coverage = data['coverage']
    if sorted(c['page'] for c in coverage) != list(range(1, len(doc)+1)):
        raise ValueError('Coverage audit must account for every PDF page once')
    scale = data.get('renderScale', 2.5)
    if not isinstance(scale, (int, float)) or not 1 <= scale <= 4:
        raise ValueError('renderScale must be between 1 and 4')
    for q in questions:
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,120}', q['id']):
            raise ValueError('Invalid question id')
        if (not preview_dir and q.get('review', {}).get('status') != 'verified') or not q.get('regions'):
            raise ValueError('Only visually verified questions may be published')
        if any(k in q for k in ['answer', 'answerText', 'explanation']):
            raise ValueError('Answers are outside this pipeline scope')
    for c in coverage:
        expected = [q['id'] for q in questions if any(r['page'] == c['page'] for r in q['regions'])]
        common = any(r['page'] == c['page'] for r in data.get('commonRegions', []))
        if (not preview_dir and c.get('reviewed') is not True) or sorted(c['questionIds']) != sorted(expected) or c.get('common') != common:
            raise ValueError('Coverage does not match reviewed question/common regions')
    target = f'assets/question-bank/{paper_id}'
    assets = []

    def render(regions, prefix):
        parts = []
        for n, region in enumerate(regions, 1):
            page_num, box = region['page'], region['box']
            if type(page_num) is not int or not 1 <= page_num <= len(doc):
                raise ValueError('Invalid 1-based PDF page')
            if len(box) != 4 or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in box):
                raise ValueError('Invalid crop coordinates')
            page = doc[page_num-1]
            # Rotated PDFs need an explicit reviewed coordinate transformation first.
            if page.rotation:
                raise ValueError('Rotated page: normalize a derived copy and re-review coordinates first')
            rect = fitz.Rect(box)
            if rect.is_empty or not page.rect.contains(rect):
                raise ValueError('Crop is outside source page')
            # A scan can be sideways even when the PDF page has no /Rotate.
            # Keep the crop in the original coordinate system for reproducible review.
            angle = region.get('scanRotation', 0)
            if angle not in (0, 90, 180, 270):
                raise ValueError('Invalid scan rotation')
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale).prerotate(angle), clip=rect, alpha=False)
            png = pix.tobytes('png')
            relative = f'{target}/{prefix}-{n:02}.png'
            assets.append((inside(output_root, relative), png))
            parts.append({'src': relative, 'page': page_num, 'box': box, 'width': pix.width, 'height': pix.height,
                          'label': region['label'], 'sha256': hashlib.sha256(png).hexdigest()})
        return parts

    output = {k: data[k] for k in ['schemaVersion', 'id', 'title', 'source']}
    output['commonParts'] = render(data.get('commonRegions', []), 'common')
    output['questions'] = []
    for q in questions:
        item = {k: q[k] for k in ['id', 'number', 'title', 'titleKind', 'topics', 'summary', 'review']}
        if preview_dir:
            item['review'] = {**item['review'], 'status': 'draft'}
        item['parts'] = render(q['regions'], q['id'])
        output['questions'].append(item)
    output['coverage'] = coverage
    json_bytes = (json.dumps(output, ensure_ascii=False, indent=2) + '\n').encode()
    assets.append((inside(output_root, target + '/paper.json'), json_bytes))
    if check:
        for path, content in assets:
            if not path.exists() or path.read_bytes() != content:
                raise ValueError('Generated asset differs or missing: ' + str(path.relative_to(output_root)))
    else:
        for path, content in assets:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
    print(f'{paper_id}: {len(questions)} questions, {len(assets)-1} crops; ' + ('verified' if check else 'built'))
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=Path.cwd())
    parser.add_argument('--manifest', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--preview-dir', type=Path, help='Render draft assets outside production directories; keeps draft review status')
    args = parser.parse_args()
    try:
        root = args.repo.resolve()
        manifest = args.manifest if args.manifest.is_absolute() else root / args.manifest
        build(root, manifest, args.check, args.preview_dir)
    except (ValueError, KeyError, OSError) as error:
        sys.exit(str(error))
