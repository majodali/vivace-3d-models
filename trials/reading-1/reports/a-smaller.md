# Trial report (reader: smaller model)

Files read: bookshelf.3d, keepsake-box.3d, questions.txt (all in trial folder a). Nothing else was opened. Python was used only for arithmetic.

## 1. What each file describes

- bookshelf.3d: a 800 mm wide, 1800 mm high, 280 mm deep pine bookshelf with two sides, five evenly spaced shelves between them, and a 6 mm back panel; a second model, "Low bookshelf", is a variant of it at 900 mm high with 3 shelves.
- keepsake-box.3d: a small box with an open-top hollow body (200 x 120 x 80 mm inside, 9 mm walls), a 9 mm lid hinged at the back top edge that opens from 0 to 100 degrees, and a 16 mm ball knob fixed to the front of the lid.

## 2. Answers to questions.txt

A1. 218 mm wide x 154 mm deep x 101.5 mm high (lid shut, knob included).
Got it: body outside = inside + 2 x wall in width and depth (200+18, 120+18), body height = inside height + one wall (80+9 = 89, because the hollow is open at the top); lid is 218 x 138 x 9 on top; knob centre is at the middle of the lid front (height 89 + 4.5 = 93.5), radius 8, and it touches the lid so it sticks out 16 mm in front (138 + 16 = 154); its top is 93.5 + 8 = 101.5, above the lid top at 98. See item 3.5 for the alternative reading.

A2. 243 mm.
Got it: at 90 degrees the lid's front edge is at 89 + 138 = 227 mm above the body bottom; the knob, rotated with the lid, has its centre 146 mm along the lid from the hinge (138 + 8), so its centre is at 89 + 146 = 235 mm and its top at 243 mm. The knob, not the lid edge, is the highest point. Under the alternative reading in item 3.5 the answer is 235 mm.

A3. Backward: the lid's former top face now faces toward the back of the box, away from the front. (Its former underside faces forward.)
Got it: the lid turns about the back hinge with its front rising, so the face that pointed up at 0 degrees points rearward at 90 degrees.

A4. Body outside width 224 mm; hollow width 200 mm.
Got it: the hollow's width is the given "inside width" (200), and the outside is 200 + 2 x 12 = 224.

A5. gap = 412.5 mm.
Got it: from shelf 1's bottom (60 mm above the left side's bottom) to shelf 5's top (level with the left side's top, 1800 mm): 1800 - 60 = 1740 = 5 x 18 (shelf boards) + 4 x gap, so gap = (1740 - 90) / 4 = 412.5. The must-hold "gap is at least 250 mm" is met.

A6. 939 mm.
Got it: shelf 3's bottom is 60 + 2 x (18 + 412.5) = 921 mm; its top is 921 + 18 = 939 mm above the left side's bottom.

A7. gap = 393 mm.
Got it: 900 - 60 = 840 = 3 x 18 + 2 x gap, so gap = (840 - 54) / 2 = 393. Assumes "with height" and "with shelves" replace the Bookshelf values (see item 2.7).

A8. The shelves would be spaced at a gap of 228 mm, which breaks the must-hold "gap is at least 250 mm". The text does not say what happens then: it does not say whether the model is rejected, flagged, or built anyway. I did not guess a behaviour. (Under the stated rules the other must-hold, width at most 900 mm, is unaffected.)
Got it: (1800 - 60 - 8 x 18) / 7 = 228.

## 3. Lines that can be read two ways, or that left something to guess

Bookshelf.3d

2.1 `about: two sides, shelves evenly spaced between them, and a thin back panel`
"Evenly spaced" could mean all gaps are equal, including the 60 mm plinth at the bottom, or only the gaps between shelves. The relations make the shelf-to-shelf gaps equal (412.5 mm) while the plinth (60 mm) is separate. I took it as the shelf-to-shelf gaps only.

2.2 `    gap: worked out`
The text does not say how the gap is worked out. I solved the chain of relations under "relations:" plus the 1800 mm height. I assumed that is the intended method.

2.3 `part left side: a box, board wide, depth deep, height high`
"board" is never defined as a size except through `board: 18 mm`. I read "board wide" as width = 18, "board high" as shelf thickness = 18, and "board" as the same thickness for the sides, right side and shelves. Not an ambiguity in the numbers, but the reader must infer that "wide/deep/high" map to the named sizes width, depth, height.

2.4 `part right side: a box, board wide` with `its right is width right of the left side's left`
I read this as the right side's outer face at x = 800 (its right face is 800 from the left side's left face), so the right side occupies 782 to 800. The alternative would be to read "width right of" as the distance from the left side's left to the right side's left, which gives a different position. I took the first.

2.5 `part shelf {n}, for n from 1 to shelves: a box, board high`
Only the thickness (18) and the touches/level-with relations are given. The shelves' width (764 mm, from 18 to 782) and depth (280) are not stated and I derived them from the touching rules.

2.6 `part back panel: a box, 6 mm deep` with `its front touches the left side's back`
"Its front touches the left side's back" is taken as the back panel sitting behind the back face of the sides and shelves, so the panel is at depth 280 to 286. The text does not give the overall depth, so I did not state one.

2.7 `model Low bookshelf: a Bookshelf` with `with height: 900 mm` and `with shelves: 3`
The text does not define "with". I read it as replacing the named size (so height 900 is the side height and shelves 3 is the count), and as keeping all other parts, relations and must-holds from Bookshelf (including the gap >= 250 and width <= 900 checks). The inherited must-holds are not stated outright. The effect on A7 is that the gap is 393 mm.

2.8 `relations: shelf 1's bottom is plinth above the left side's bottom`
"plinth" is both a size name (60 mm) and a word that would normally mean a physical base. The text does not say whether the plinth is a part or open space; it has no "part plinth" line. I read it as a 60 mm distance from the left side's bottom to shelf 1's bottom, and as no part.

2.9 `the last shelf's top is level with the left side's top`
"The last shelf" is not defined. I took it as shelf {shelves}, i.e. shelf 5 (or 3 in the Low bookshelf). Same as the highest shelf in both cases.

2.10 `must hold: gap is at least 250 mm`, `because: a tall book needs it`; `width is at most 900 mm`, `because: a longer shelf of this board sags`
The text does not say what a violated must-hold does (error, warning, or built anyway). This matters for A8. The "because" lines are commentary; I did not treat them as checks.

2.11 `shelf {n - 1}'s top` and the "gap" chain
The chain runs from shelf 2 to shelves, and it is not stated whether shelf 1 has a gap above the plinth. The plinth relation covers that. No problem for the answers.

2.12 `made of: pine, 500 kg/m3`
Density is given but no question uses it; mass is not asked for. Not used.

Keepsake-box.3d

3.1 `part body: a box` (no size line)
The body has no outside size. I derived it from the cut hollow: body width/depth = inside + 2 x wall, body height = inside height + one wall (bottom only), because the hollow's top is level with the body's top. The text does not say this explicitly; it is the only reading that fits "wall inside the body's left, right, front, back and bottom" with "its top is level with the body's top".

3.2 `cut hollow: a box, inside width wide, inside depth deep, inside height high`
I read "cut hollow" as a subtraction from the body (not a separate part). The text uses the indented "cut" and nothing else; a separate-part reading would give different geometry for the body, but I took subtraction.

3.3 `it is wall inside the body's left, right, front, back and bottom`
"wall inside" is read as an inset distance of 9 mm. The word "wall" is also a size name; I used the same value for the lid height.

3.4 `hinged to the body: about the body's top back edge, its front moving up`
"Its front" refers to the lid. The hinge axis is taken as the line at the body's top level on the back face (where the lid's bottom back edge sits when shut). The rotation direction is fixed by "front moving up". The text does not say which edge of the lid is the "back" of the lid; I took the back as the edge touching the body's back face.

3.5 `it touches the middle of the lid's front`
This is the most consequential ambiguity. I read "touches" as surface contact (as for "its bottom touches the body's top"), so the ball's centre is 8 mm out from the lid front and the ball protrudes 16 mm beyond it. The other reading, that the ball's centre sits on the lid's front face (protruding 8 mm), gives A1 depth 146 mm (not 154) and A2 highest point 235 mm (not 243). Height in A1 (101.5 mm) is the same under both readings. Also "middle of the lid's front" is read as the centre of the front face, not the middle of its top edge.

3.6 `fixed to the lid`
Read as: the knob moves with the lid when it opens (needed for A2). Stated, not ambiguous, but it is the only rule saying the knob rotates.

3.7 `must hold: no parts overlap, at every opening`
"At every opening" is read as every angle from 0 to 100 degrees, not only the two ends. I checked 0, 90 and 100 degrees and found no overlap of lid or knob with the body. I did not check every intermediate angle exhaustively. "Parts" is read as body, lid and knob. Touching is not counted as overlapping.

3.8 `called opening, from 0° to 100°`
Read as the full range of the hinge angle. The text does not say which direction (0 = shut) means for the knob position; I took 0 as shut, which the question wording also implies.

Questions.txt

Q.1 "A3 ... which way does the lid's top face?"
"Which way" could mean a direction (I answered: backward, toward the back of the box) or a world direction (down/up). At 90 degrees the top face is vertical, so only the direction reading gives a single answer. I took the direction reading.

Q.2 "A4 `wall` becomes 12 mm. How wide is the body outside, and what is the hollow's width?"
I read "inside width" as a fixed given (200), so the hollow width stays 200 and only the outside changes (224). If one reads "inside width" as derived from the outside, the hollow width would change; the text gives it as a size, so I kept it.

Q.3 "A8 ... What happens?"
The text does not say what happens when a must-hold fails. I answered with the gap value and the broken constraint only.

Q.4 "A2 ... the highest point above the body's bottom"
"Highest point" includes the knob. I took it as the knob's top (243 mm) under surface-contact reading (see 3.5).

No part of this report comes from any memory or note outside the trial files.
