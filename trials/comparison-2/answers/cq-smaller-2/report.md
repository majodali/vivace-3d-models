All six models are done. first/ is untouched after the first drafts. final/ holds the corrected versions, which came out identical to the drafts. notes.md is written, and ./hand-in ran (I ran it twice, the second time only to count the output).

- work/check.py: about 70 geometry checks at other sizes and angles, all passing. Chest shelf: 950 fails at 88 degrees (9.76 clear), 951 passes at every degree from 0 to 95.

Sheet.md, what was unclear, missing or in the way:
1. The shape of the screen's knob is not given beyond "round, 40 across". I made it a ball.
2. The sign of each angle is not defined. I followed the words: positive angle 1 and 3 turn toward the front, angle 2 toward the back.
3. "Right through" and "back right corner" for the cabinet notch leave open whether it is a notch or a hole. I made it a notch.
4. "Its back must stay where it is" needs an origin. I kept the back at y=400 and moved the front.
5. The bookcase line "need not follow" is ambiguous. I made the upright count follow the width.
6. Nothing says how far doors or panels may swing, or what they must clear. show.py reports bounding boxes only, with no interference check, so I wrote my own.
7. ./setup printed "Unable to create directory .tool/env", yet ./show and ./python run.

What I got wrong, and how I found out: none of the six models needed correcting after the checks. My first run of work/check.py had four wrong expectations: the tool-box lid's back overhang (the hinge is on the lid's bottom edge, so the back swings out by its thickness), a knob test on a rotated panel, a wrong bounding-box index, and a volume tolerance that was too tight. I fixed the tests, not the models.
