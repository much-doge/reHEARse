#!/usr/bin/env python3
"""Merge private, image-compared transcriptions into reviewable content.
No database, registration, media upload or publication. Requires beautifulsoup4.
"""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
from bs4 import BeautifulSoup


def load(path):
    return json.loads(path.read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--staging', type=Path, required=True)
    parser.add_argument('--key-reference', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists() or 'private' not in output.parts:
        raise SystemExit('Use a new output path under private/')
    os.umask(0o077)
    staging = args.staging.resolve()
    extracted = load(staging/'text-extraction-r001.json')
    grammar = load(staging/'structure-b-image-transcription-r001.json')['items']
    passages = load(staging/'reading-lines-image-transcription-r001.json')['passages']
    assert [x['number'] for x in grammar] == list(range(16,41))
    for item in grammar:
        spans = [t for t in item['tokens'] if t.get('choice')]
        assert [x['choice'] for x in spans] == list('ABCD')
        assert {t['choice']:t['text'] for t in spans} == item['options']
        assert ''.join(t['text'] for t in item['tokens']) == item['prompt']
    for item in extracted['structure']['completion']:
        item['prompt'] = re.sub(r'_{2,}', '_____', item['prompt'])
        assert item['prompt'].count('_____') == 1
    assert [x['number'] for x in extracted['reading']] == list(range(1,51))
    coverage = [q for p in passages for q in range(p['questions'][0],p['questions'][1]+1)]
    assert coverage == list(range(1,51))
    paragraph_starts = [{1,6,14,20,25},{1,6,13},{1,12},{1,6,13,24},{1,11,20}]
    for passage, starts in zip(passages,paragraph_starts):
        for row in passage['lines']:
            row['line'] = row['number'] if row['number'] % 5 == 0 else None
            row['paragraphStart'] = row['number'] in starts
    line_checks = []
    for item in extracted['reading']:
        reference = re.search(r'\bin lines? (\d+)(?:\s*[-–]\s*(\d+))?', item['prompt'], re.I)
        if not reference:
            continue
        passage = next(p for p in passages if p['questions'][0] <= item['number'] <= p['questions'][1])
        first, last = int(reference[1]), int(reference[2] or reference[1])
        assert 1 <= first <= last <= len(passage['lines']), 'line reference outside passage'
        anchors = re.findall(r'["“]([^"”]+)["”]', item['prompt'][:reference.start()])
        line_text = ' '.join(row['text'] for row in passage['lines'][first-1:last]).casefold()
        matched = all(anchor.casefold() in line_text for anchor in anchors)
        line_checks.append({'question':item['number'],'first':first,'last':last,'quotedAnchorCount':len(anchors),'anchorsPresent':matched})
        assert matched, f"Reading Q{item['number']}: quoted anchor not at source line"
    ref = args.key_reference.read_bytes()
    soup = BeautifulSoup(ref,'html.parser')
    for tag in soup(['script','style']):tag.decompose()
    text = soup.get_text(' ',strip=True)
    tables = text.split('Practice Test G- Answers')[1:]
    keys = {}
    for section,table,count in zip(['structure','reading'],tables,[40,50]):
        pairs = re.findall(r'(?<!\d)(\d{1,2})\s+([ABCD])(?![A-Za-z])', table)
        pairs = pairs[:count]
        assert [int(q) for q,_ in pairs] == list(range(1,count+1)), 'invalid key table'
        keys[section] = [letter for _,letter in pairs]
    assert set(keys) == {'structure','reading'}
    result = {
        'schemaVersion':'contefl-reviewed-text-staging.v1',
        'title':'TOEFL Exercise Package 1',
        'status':'partial_source_checkpoint_not_publishable',
        'questions':{'structure':{'completion':extracted['structure']['completion'],'errorIdentification':grammar},'reading':{'passages':passages,'questions':extracted['reading']}},
        'lineReferenceChecks':line_checks,
        'secondaryReferenceKeys':keys,
        'keyReferenceSha256':hashlib.sha256(ref).hexdigest(),
        'review':{'imageTranscription':'machine-compared','keys':'secondary-reference-only-needs-final-item-review','listening':'missing-options-key-acceptance','renderedAcceptance':'pending','publication':'blocked'},
    }
    output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Prepared 40 Structure, 50 Reading, 5 line-preserving passages and 90 secondary-reference keys; publication blocked')


if __name__ == '__main__':
    main()
