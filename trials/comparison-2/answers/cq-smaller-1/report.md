- first/ written before any run. final/ is a copy; I changed nothing after running the checks.
- notes.md has a heading per thing. Conflicts and choices are there: the wall-cabinet door clip past 90 degrees, the knob as a ball, the chest's 9 cm shelf rise, and the bookcase's 2 uprights.
- ./hand-in was run. Checks are in work/check*.py. No web, no other agents. No memory was used.
sheet.md, unclear or missing:
- No units for the given models; I took whole centimetres as 10 mm.
- The sign for hinge angles is not stated; I took it from the chest example (negative angle lifts the front).
- "Round knob, touches": I used a ball centred 20 out, as the bead example does.
- The 800 mm shelf limit is only in a code comment in given/bookcase.py; I applied it to clear bay width.
- File naming (tool-box.py) is not stated; I used the name plus .py.
Got wrong at first: no failures found by running. Checked at other sizes and angles: tool-box 360/480/600 with lid 0 to 110; chest clearance at each whole degree 0 to 95 (950 fails at 9.8, 960 passes at 19.8); cabinet 0 to 110; screen chains; bookcase widths 800 to 2500; armchair width 900 and depth 700. The one real problem is in the description, not my drafts: past 90 degrees each wall-cabinet door clips its side wall's front edge (about 507 mm^3 each at 110). I left it as specified and noted two fixes.
