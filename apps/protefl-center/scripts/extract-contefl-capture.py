#!/usr/bin/env python3
"""Extract reviewed ConTEFL capture text into PRIVATE staging, never publish.
Requires beautifulsoup4. Run against a bounded, authenticated takeout manifest.
"""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
from bs4 import BeautifulSoup


def normalize(text):
    return re.sub(r'\s+', ' ', text).strip()


def extract(root):
    rows = json.loads((root / 'manifest.json').read_text())
    result = {'schemaVersion': 'contefl-text-staging.v1', 'status': 'unreviewed',
              'structure': {'completion': [], 'errorIdentification': []}, 'reading': [], 'sourceFiles': [], 'gaps': []}
    seen = set()
    for row in rows:
        section, number = row['section'], row['question']
        assert (section, number) not in seen, 'duplicate item'
        seen.add((section, number))
        source = root / row['html']
        assert source.parent == root, 'source outside capture'
        raw = source.read_bytes()
        assert hashlib.sha256(raw).hexdigest() == row['sha256'], 'capture digest mismatch'
        doc = BeautifulSoup(raw, 'html.parser')
        boxes = doc.select('table.box')
        assert len(boxes) == 1, 'ambiguous question table'
        box = boxes[0]
        if section == 'structure-b':
            result['gaps'].append({'section': section, 'question': number, 'reason': 'image_requires_exact_text_and_underline_review', 'assets': row['assets']})
            continue
        options = {}
        for radio in box.select('input[type=radio][name=radiobutton]'):
            letter = radio.get('value')
            assert letter in 'ABCD' and letter not in options, 'invalid options'
            tr = radio.find_parent('tr')
            options[letter] = re.sub(r'^\([A-D]\)\s*', '', normalize(tr.get_text(' ', strip=True)))
        assert list(options) == list('ABCD') and all(options.values()), 'incomplete options'
        prompts = [normalize(tr.get_text(' ', strip=True)) for tr in box.select('tr') if not tr.select('input[type=radio]')]
        matches = [text for text in prompts if re.match(r'^' + str(number) + r'\.', text)]
        assert len(matches) == 1, 'missing/ambiguous prompt'
        prompt = re.sub(r'^\d+\.\s*', '', matches[0])
        item = {'number': number, 'prompt': prompt, 'options': options, 'sourceCapture': row['html'], 'sourceAssets': row['assets']}
        if section == 'structure-a':
            if not re.search(r'_{2,}', prompt):
                result['gaps'].append({'section': section, 'question': number, 'reason': 'source_blank_missing_requires_review'})
            result['structure']['completion'].append(item)
        else:
            assert section == 'reading', 'unsupported section'
            result['reading'].append(item)
        result['sourceFiles'].append({'path': row['html'], 'sha256': row['sha256']})
    assert len(result['structure']['completion']) == 15 and len(result['reading']) == 50, 'incomplete capture'
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--capture', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists():
        raise SystemExit('Refusing to overwrite existing extraction; use a new revision path')
    if 'private' not in output.parts and '.secrets' not in output.parts:
        raise SystemExit('Output must be under private/ or .secrets/')
    os.umask(0o077)
    result = extract(args.capture.resolve())
    output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(f"Private staging: 15 Structure A, 50 Reading; {len(result['gaps'])} review gaps; not published")


if __name__ == '__main__':
    main()
