#!/usr/bin/env python3
"""Assemble a private ConTEFL track with decoded-sample timing, never publish.
Consumes an archive digest manifest and its reviewed assembly-plan manifest.
Requires ffmpeg/ffprobe. Original source files are never changed.
"""
import argparse
import hashlib
import json
import os
import subprocess
import wave
from pathlib import Path

RATE = 44100


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for data in iter(lambda: stream.read(1024*1024), b''):
            h.update(data)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, required=True)
    parser.add_argument('--plan', type=Path, required=True)
    parser.add_argument('--output-directory', type=Path, required=True)
    args = parser.parse_args()
    root = args.archive.resolve()
    output = args.output_directory.resolve()
    if output.exists() or 'private' not in output.parts:
        raise SystemExit('Use a new output directory beneath private/')
    manifest = json.loads((root/'manifest.json').read_text())
    plan = json.loads(args.plan.read_text())
    source_files = {row['localPath']:row for row in manifest['files']}
    assert manifest['packageCode'] == '1161' and plan['layout'] == '1161'
    assert plan['questionPauseCount'] == 50
    assert plan['pauseSeconds'] == 12
    for row in source_files.values():
        path = (root/row['localPath']).resolve()
        assert path.is_relative_to(root), 'source path outside archive'
        assert path.stat().st_size == row['bytes'] and digest(path) == row['sha256'], 'source digest/size mismatch'
    os.umask(0o077)
    output.mkdir(parents=True, mode=0o700)
    wav = output/'listening.wav'
    timeline = []
    total = 0
    with wave.open(str(wav), 'wb') as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(RATE)
        for segment in plan['segments']:
            if segment['kind'] == 'answer-pause':
                samples = RATE*12
                data = b'\0'*(samples*2)
                source_hash = None
            else:
                relative = segment['source']
                assert relative in source_files, 'unmanifested source'
                path = root/relative
                data = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-vn','-ac','1','-ar',str(RATE),'-f','s16le','pipe:1'])
                assert len(data) % 2 == 0 and data, 'invalid decoded PCM'
                samples = len(data)//2
                source_hash = source_files[relative]['sha256']
            stream.writeframesraw(data)
            timeline.append({'kind':segment['kind'],'question':segment['question'],'source':segment['source'],'sourceSha256':source_hash,'startSample':total,'endSample':total+samples,'startMs':round(total/RATE*1000),'endMs':round((total+samples)/RATE*1000)})
            total += samples
    audio = output/'listening.mp3'
    subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(wav),'-c:a','libmp3lame','-b:a','128k',str(audio)],check=True)
    groups = [(31,34,'conversation'),(35,37,'conversation'),(38,41,'talk'),(42,45,'talk'),(46,50,'talk')]
    items=[]
    for q in range(1,51):
        number=next(row for row in timeline if row['kind']=='number-cue' and row['question']==q)
        prompt=next(row for row in timeline if row['kind']=='question-prompt' and row['question']==q)
        pause=next(row for row in timeline if row['kind']=='answer-pause' and row['question']==q)
        assert prompt['endSample']==pause['startSample']
        group=next((g for g in groups if g[0]<=q<=g[1]),None)
        context=number['startMs']
        if group:
            shared=next(row for row in timeline if row['kind']=='shared-passage' and row['source'].split('/')[-1].startswith(f'{group[0]}_{group[1]}_'))
            context=shared['startMs']
        items.append({'question':q,'groupId':f'group-{group[0]}-{group[1]}' if group else f'part-a-{q}','groupType':group[2] if group else 'question','contextStartMs':context,'questionAudioStartMs':context if group and q==group[0] else number['startMs'],'spokenQuestionClipStartMs':prompt['startMs'],'questionAudioEndMs':prompt['endMs'],'answerWindowStartMs':pause['startMs'],'answerWindowEndMs':pause['endMs']})
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(audio)]))
    duration=float(probe['format']['duration'])
    assert abs(duration-total/RATE)<0.1, 'encoded duration differs from PCM clock'
    # Full decoding verifies the final file, not only its header.
    subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(audio),'-f','null','-'],check=True)
    receipt={'schemaVersion':'contefl-sample-alignment.v1','status':'machine-aligned-audible-acceptance-pending','sampleRate':RATE,'sampleCount':total,'durationMs':round(total/RATE*1000),'sourceManifestSha256':digest(root/'manifest.json'),'planSha256':digest(args.plan),'audioSha256':digest(audio),'pcmSha256':digest(wav),'encodedDurationSeconds':duration,'segments':timeline,'questions':items}
    (output/'sample-alignment.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(f'Assembled 50 items, five shared groups, sample-clock duration {total/RATE:.6f}s; full decode passed; audible acceptance pending')


if __name__=='__main__':
    main()
