#!/usr/bin/env python3
"""Materialize an immutable classroom-pilot package from private reviewed inputs.
No database writes or publication. Corrections require a new code/revision.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--staging',type=Path,required=True)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--pilot-authorized',action='store_true')
    args=p.parse_args()
    if not args.pilot_authorized:
        raise SystemExit('Requires explicit owner-authorized provisional pilot policy D052')
    root=args.staging.resolve();out=args.output.resolve()
    if out.exists():raise SystemExit('Refusing to overwrite package; use a new revision')
    bundle=json.loads((root/'full-review-r002.json').read_text())
    draft=json.loads((root/'listening-provisional-key-r001.json').read_text())
    timing=json.loads((root/'sample-aligned-r001/sample-alignment.json').read_text())
    code='toefl-exercise-package-1'
    key={**bundle['secondaryReferenceKeys'],'listening':[i['key'] for i in draft['items']]}
    questions=bundle['questions']
    assert [len(key[x]) for x in ['listening','structure','reading']]==[50,40,50]
    for q,k in zip(questions['listening'],draft['items']):
        assert q['number']==k['question'] and q['options'][k['key']]==k['selectedText']
    assert sha(root/'sample-aligned-r001/listening.mp3')==timing['audioSha256']
    out.mkdir(parents=True)
    (out/'metadata').mkdir();(out/'teacher').mkdir();(out/'source').mkdir()
    def write(name,value):
        (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
    runtime={}
    def clean(item):
        result={k:item[k] for k in ['number','prompt','options','part'] if k in item}
        result['sourcePage']=0
        return result
    runtime['listening']=[clean(q) for q in questions['listening']]
    # Keep the complete native cue, including any introductory clause.
    runtime['listening'][41]['prompt']='The lecturer is speaking about what subject?'
    runtime['structure']={'completion':[clean(q) for q in questions['structure']['completion']], 'errorIdentification':[]}
    for q in questions['structure']['errorIdentification']:
        runtime['structure']['errorIdentification'].append({'number':q['number'],'prompt':q['prompt'],'tokens':q['tokens'],'exactTokenSpacing':True,'options':q['options'],'sourcePage':0})
    runtime['reading']={'passages':questions['reading']['passages'],'questions':[clean(q) for q in questions['reading']['questions']]}
    write('metadata/questions-exercise-v1.json',runtime)
    write('metadata/answer-key-exercise-v1.json',{'schemaVersion':'1.0.0','status':'provisional-pilot','source':'Listening: owner-authorized transcript/options adjudication, D052. Structure/Reading: matched Practice Test G secondary reference; not publisher-authenticated.','sections':key})
    instructions={
      'schemaVersion':'1.0.0','source':'ConTEFL 1161 classroom exercise; web-adapted directions.',
      'listening':{'overview':'This classroom pilot uses a provisional answer key. Responses are retained for teacher review. Listen to the conversations and talks, then choose the best answer to each question.','partA':'Questions 1–30: listen to each short conversation and the spoken question. Choose the best of the four options during the response interval.','partB':'Questions 31–37: listen to each complete conversation, then answer its associated questions.','partC':'Questions 38–50: listen to each complete talk, then answer its associated questions.'},
      'structure':{'overview':'Choose the answer that fits standard written English. The two parts have different tasks.','time':'25 minutes, including directions.','partA':'Questions 1–15: choose the word or phrase that completes the blank in each sentence.','partB':'Questions 16–40: choose the underlined word or phrase that must be changed to make the sentence correct.'},
      'reading':{'overview':'Read each passage and answer its questions. Original passage lines are retained for line-reference questions.','time':'55 minutes, including directions.','basis':'Choose the best answer based on what is stated or implied in the passage.'}}
    write('metadata/instructions-exercise-v1.json',instructions)
    write('metadata/score-conversion-exercise-v1.json',{'schemaVersion':'1.0.0','source':'No authenticated score conversion supplied for this mixed classroom exercise. Raw provisional exercise counts only.','ranges':[]})
    write('metadata/listening-pauses-v1.json',{'schemaVersion':'1.0.0','audioDurationMs':timing['durationMs'],'source':'Decoded native source clips with exactly 12 seconds of inserted PCM response silence per item.','nativeAnswerWindowsPreserved':False,'pauses':[{'question':q['question'],'answerWindowStartMs':q['answerWindowStartMs'],'answerWindowEndMs':q['answerWindowEndMs'],'durationMs':12000} for q in timing['questions']]})
    write('metadata/listening-question-map-v1.json',{'schemaVersion':'1.0.0','source':'44,100-Hz decoded-sample assembly clock; complete native clip and group boundaries.','questions':timing['questions']})
    write('metadata/listening-alignment-audit-v1.json',{'version':1,'status':'sample-aligned-pilot-human-listening-pending','quietWindowCount':50,'sampleRate':timing['sampleRate'],'sampleCount':timing['sampleCount'],'sourceManifestSha256':timing['sourceManifestSha256'],'segments':timing['segments']})
    transcript=bundle['listeningTranscript']
    transcript={'schemaVersion':'teacher-listening-transcript.v1','package':code,'source':{'kind':'local-asr-pilot','label':'ConTEFL 1161 native clip transcript — pilot draft','note':'Owner-authorized classroom pilot. Listening key is provisional, adjudicated against native local-STT transcript and original options. Source wording/speaker labels may need teacher correction; no publisher-authenticated full key or score conversion is claimed. Future corrections use a new immutable revision.','url':'https://www.scribd.com/document/740655412/LISTENING-final'},**transcript}
    transcript['questions'][41]['questionCue']=runtime['listening'][41]['prompt']
    write('teacher/listening-transcript-v1.json',transcript)
    write('teacher/provisional-listening-key-review-v1.json',draft)
    shutil.copyfile(root/'sample-aligned-r001/listening.mp3',out/'source/listening.mp3')
    (out/'README.md').write_text('# TOEFL Exercise Package 1\n\nOwner-authorized classroom pilot, LFL-124/D052. 50 Listening, 40 Structure and\n50 Reading questions. Listening key is provisional; all source attempts and\nresponses remain immutable. No source-backed score conversion is available.\nOriginal captures and private reconstruction/STT evidence stay outside this\nruntime package. Human listening/classroom acceptance remains pending.\n')
    files=[{'path':str(f.relative_to(out)),'bytes':f.stat().st_size,'sha256':sha(f)} for f in sorted(out.rglob('*')) if f.is_file()]
    hashfor=lambda name:next(r['sha256'] for r in files if r['path']==name)
    content=hashlib.sha256('\n'.join(r['path']+':'+r['sha256'] for r in files).encode()).hexdigest()
    integrity={'contentHash':content,'answerKeyHash':hashfor('metadata/answer-key-exercise-v1.json'),'scoreTableHash':hashfor('metadata/score-conversion-exercise-v1.json'),'timingMapHash':hashlib.sha256((hashfor('metadata/listening-pauses-v1.json')+':'+hashfor('metadata/listening-question-map-v1.json')).encode()).hexdigest()}
    write('package-manifest.json',{'package':code,'version':1,'form':'TOEFL Exercise Package 1','scope':'full','pilot':True,'sourceOwnerAuthorization':'Owner requested full 1161 import and explicitly accepted provisional transcript-adjudicated Listening keys for the pilot on 2026-11-20 (D052).','sourceFiles':files,'audio':{'path':'source/listening.mp3','durationMs':timing['durationMs'],'sha256':timing['audioSha256']},'integrity':integrity})
    print('Materialized immutable 50/40/50 pilot package; not published')


if __name__=='__main__':main()
