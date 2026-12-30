# What the builder said at the end

All six models are in final/ (copies of first/, which I left as written), each with build() returning a dict of parts. Each one builds, is a valid solid, and its sizes still follow when changed.

What was unclear, missing or in the way in sheet.md and tasks.md:
- The bookcase numbers contradict each other by 10 mm (80 + 5x22 + 4x400 = 1790, not 1800). I kept the 1800 height and let the clear space come out at 402.5. Needs a ruling.
- Sofa left/right: I took the sitter's view, so the left arm is at the high-x end. Written in tasks.md as a sitter's left, but sheet.md does not say which way the sitter faces.
- Steps: the landing and treads float (no supports are described), and tread 1's position is not given directly. I placed it from the landing constraint.
- TV stand: the shelf's front-to-back position and the divider's side-to-side position are not given. I used front-flush and centred.
- sheet.md does not say whether a "can be changed" list is required when a thing has none, so bookcase and tv-stand take no arguments.

What I got wrong at first: nothing that the size checks or bounding-box checks found. The bookcase and steps were the weakest readings, and both are flagged in notes.md.
