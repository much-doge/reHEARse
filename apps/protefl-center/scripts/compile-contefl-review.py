#!/usr/bin/env python3
"""Compile a complete PRIVATE review bundle from native per-clip STT.
This deliberately has no publication path and does not synthesize missing keys.
"""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path


def read(path):
    return json.loads(path.read_text())


def text(document):
    return ' '.join(row['text'].strip() for row in document['segments']).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--staging', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    root = args.staging.resolve()
    output = args.output.resolve()
    if output.exists() or 'private' not in output.parts:
        raise SystemExit('Use a new output path under private/')
    source = root/'native-stt-output-r001'
    expected = [f'{q}.json' for q in range(1,51)] + ['31_34_Dialog.json','35_37_Dialog.json','38_41_Talk.json','42_45_Talk.json','46_50_Talk.json']
    missing = [name for name in expected if not (source/name).exists()]
    if missing:
        raise SystemExit(f'Native STT incomplete: {len(missing)} clips pending')
    os.umask(0o077)
    content = read(root/'structured-text-r002.json')
    choices = read(root/'listening-choice-capture-r001.json')
    alignment = read(root/'sample-aligned-r001/sample-alignment.json')
    assert [q['number'] for q in choices] == list(range(1,51))
    groups = []
    questions = []
    flags = []
    native = {}
    for name in expected:
        doc = read(source/name)
        native[name] = doc
        # Compare each recognized clip with its verified original asset digest.
        asset = next(row for row in alignment['segments'] if row['source'] == 'package-audio/'+name.removesuffix('.json')+'.mp3')
        assert doc['source']['sha256'] == asset['sourceSha256'], 'ASR/audio lineage mismatch'
        if doc['qualityFlags']:
            flags.append({'clip':name,'flags':doc['qualityFlags']})
    for item in choices:
        q = item['number']
        recognized = text(native[f'{q}.json'])
        # Narrator asks the final question; preserve raw text separately for review.
        matches = list(re.finditer(r'\b(?:what|why|who|which|how|where|when)\b[^?]*\??$', recognized, re.I))
        cue = matches[-1][0] if matches else ''
        # Restrict to the last interrogative phrase when a speaker also asked one.
        starts = list(re.finditer(r'\b(?:what|why|who|which|how|where|when)\b', recognized,re.I))
        if starts:
            cue = recognized[starts[-1].start():].strip()
        timing = alignment['questions'][q-1]
        if q <= 30:
            context = recognized[:-len(cue)].strip() if cue else recognized
            groups.append({'id':timing['groupId'],'type':'question','questions':[q,q], 'segments':[{'speaker':'Speakers (unassigned ASR draft)','text':context}]})
        questions.append({'number':q,'part':'A' if q<=30 else 'B' if q<=37 else 'C','prompt':cue,'options':item['options'],'groupId':timing['groupId'],'nativeClipText':recognized,'sourceCapture':item['sourceCapture'],'sourceSha256':item['sourceSha256']})
    for first,last,kind,suffix in [(31,34,'conversation','Dialog'),(35,37,'conversation','Dialog'),(38,41,'talk','Talk'),(42,45,'talk','Talk'),(46,50,'talk','Talk')]:
        groups.append({'id':f'group-{first}-{last}','type':kind,'questions':[first,last],'segments':[{'speaker':'Speakers (unassigned ASR draft)' if kind=='conversation' else 'Speaker (ASR draft)','text':text(native[f'{first}_{last}_{suffix}.json'])}]})
    content['questions']['listening'] = questions
    content['listeningTranscript'] = {'groups':groups,'questions':[{'question':q['number'],'groupId':q['groupId'],'questionCue':q['prompt']} for q in questions]}
    content['listeningTiming'] = alignment
    content['nativeSTTQualityFlags'] = flags
    content['review'] = {'content':'machine-reconstructed-needs-final-review','listeningKeys':'not-found-no-key-generated','transcript':'native-per-clip-ASR-needs-correction','audibleBoundaries':'pending','candidateJourney':'not-run','publication':'blocked'}
    content['inputHashes'] = {name:hashlib.sha256((source/name).read_bytes()).hexdigest() for name in expected}
    output.write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n')
    print(f'Private review bundle: 140 questions, 35 Listening contexts, five Reading passages; {len(flags)} flagged native clips; no synthesized Listening key or publication')


if __name__ == '__main__':
    main()
