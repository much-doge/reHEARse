# LFL-206 · Guided feedback

On /dashboard/learning-station, the assigned learner and staff projection
both use StudioLesson. Guided practice stays local and unscored. Only the
submitted words receive match or extra marks. A subset or mixed match is
partial. Missing words stay unmarked. Retrying clears the trial. Keep
Explore, access checks, run history and the separate Sentence practice slot
unchanged. No new writes or provider calls.

The shared Feedback and Mark components use text and icons as well as color.
Sentence practice can import them and put the same data-mark on its buttons.
Guided dispatches station-cue once per learner Check with detail correct,
incorrect, partial or complete. Listen dispatches station-read with the
prompt, sentence and visible guidance. The host owns audio. No automatic
speech or teacher cues. Keep the response visible until the next action.

Check both roles at desktop and narrow widths, all three prompts, mixed and
missing selections, retry focus, teacher concealment and explicit reveal,
keyboard, reduced motion, event counts, stage changes and reload.

Authenticated Chromium with synthetic assigned learner and teacher accounts
on PostgreSQL 17 (71 migrations) passed all three steps, keyboard retry,
same-visit retention, fresh reload, Explore navigation, explicit reveal and
concealment, mixed and subset marking, six checks with exactly six cues,
one requested read and no teacher cues. Inspected 1366 and 390 px captures.
Reduced motion excludes component animations. The global stylesheet can
still report 0.01 ms transitions in Chromium. No live speech, screen reader,
physical device, independent practice integration or classroom acceptance
claimed. Revert the UI commit to restore the previous guided component.
