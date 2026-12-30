# Trial report

## 1. What each file describes

- **bookshelf.3d**: A pine bookshelf made of two sides, evenly spaced shelves (the top one flush with the tops of the sides, the bottom one raised by a plinth height) and a 6 mm back panel, plus a lower three-shelf variant of it.
- **keepsake-box.3d**: A small open-topped box with a lid hinged along its back edge (0° to 100°) and a 16 mm ball knob on the front of the lid.

## 2. Answers

Assumptions: the hinge is on the outer back edge; the knob's surface touches the centre of the lid's front face from outside; "ball, 16 mm across" means diameter 16. Body outside = 218 wide x 138 deep x 89 high. Lid = 218 x 138 x 9.

- **A1.** 218 mm wide, 154 mm deep, 101.5 mm high. Width = 200 + 2x9; depth = 138 + 16; the knob is centred at 89 + 4.5 = 93.5, so its top (101.5) is above the lid's top (98).
- **A2.** 243 mm. Turning the lid 90° about the back edge puts the knob centre 138 + 8 = 146 above the hinge: 89 + 146 + 8.
- **A3.** Backward (horizontal, away from the box's front). The front moves up and over the back hinge, so the up-facing face turns to face back.
- **A4.** Body outside width 224 mm; hollow width 200 mm. The inside width is the given size, so the walls grow outward.
- **A5.** 412.5 mm. (1800 - 60 - 5x18) / 4.
- **A6.** 939 mm. 60 + 3x18 + 2x412.5.
- **A7.** 393 mm. (900 - 60 - 3x18) / 2.
- **A8.** The gap would be (1800 - 60 - 8x18) / 7 = 228 mm, which breaks "gap is at least 250 mm", so the request fails, with the reason "a tall book needs it". The text does not say whether failing means refusal, an error or only a warning.

## 3. Lines that can be read two ways or left something to guess

### keepsake-box.3d

1. `part body: a box` (line 10)
   No size is given. Either (a) the outer size follows from the hollow plus walls, or (b) something is missing or there is a default size. Took (a). It only works by reading lines 11-13 backwards, from the inner part to the outer one.

2. `cut hollow: a box, inside width wide, inside depth deep, inside height high` (line 11)
   (a) Subtract from the body a box-shaped piece named "hollow". (b) "cut hollow" means "hollow out", with no named piece. Took (a). The outcome is the same here.

3. `it is wall inside the body's left, right, front, back and bottom` (line 12)
   - "it": the hollow (taken) or the body.
   - Meaning: each listed face of the hollow lies a distance `wall` inward from the matching body face (taken). At first read, "it is wall" looks like "it is a wall".
   - "inside" is also part of the size names ("inside width"), so the word does two jobs.

4. `its top is level with the body's top` (line 13)
   I took this to make the box open at the top, with the hollow breaking through. It is never said outright that the top is open.

5. `its bottom touches the body's top` (line 16)
   After the cut, the body's top is a rim. I took "top" as the plane of that rim. "Touches" fixes the height only; the sideways position comes from line 17.

6. Lines 16-17 together with line 18
   These placement relations can only be true when the lid is shut. Either they describe the 0° position (taken), or they must always hold, which would contradict the hinge. Nothing says the written placement is the 0° state.

7. `hinged to the body: about the body's top back edge, its front moving up` (line 18)
   - "top back edge": the outer edge (taken), or the inner edge of the back wall, 9 mm further forward. The inner edge would change A2 (234 mm instead of 243) and the lid would cut into the rim.
   - "its front": the lid's (taken) or the body's (the last noun named).
   - The direction of rotation is given only by "front moving up".

8. `called opening, from 0° to 100°` (line 19)
   "opening" is the name of the angle (taken), though it could be mistaken for the hole in the box. 0° = shut is assumed, not stated.

9. `part knob: a ball, 16 mm across` (line 21)
   "across" = diameter (taken). It is unlikely to mean radius.

10. `it touches the middle of the lid's front` (line 22)
    - (a) The ball sits outside, its surface touching one point of the front face (taken): depth 154, open height 243.
    - (b) The ball's centre is on the face, half sunk in: depth 146, open height 235. The no-overlap rule argues against this.
    - "middle": the centre of the front face, both across and up (taken), or only across.
    - Since the lid is 9 mm high and the ball 16 mm, the knob sticks out above the lid (by 3.5 mm) and below it, past the body's top. This looks possibly unintended, but it follows from the text.

11. `fixed to the lid` (line 23)
    I took it to mean the knob moves rigidly with the lid. It does not say whether the knob then counts as a separate part for the overlap rule. I took it that it does.

12. `no parts overlap, at every opening` (line 26)
    "every opening" = every angle from 0° to 100° (taken), not every aperture. I took face or point contact as not overlapping, and the hollow (a cut) as not being a part.

13. The file as a whole
    No "made of" is given, so material and mass are unknown. Nothing states which direction is front, or whether "left" is the viewer's left. I assumed a viewer facing the front.

### bookshelf.3d

14. `shelves: 5` with `shelf 1's bottom is plinth above...` and `the last shelf's top is level with the left side's top` (lines 10, 33, 35)
    The count includes the top board, so there are 5 boards and 4 gaps (taken). The `about:` line ("shelves evenly spaced between them") could suggest the shelves have open space above and below, giving 6 gaps. Lines 33 and 35 settle it, but the top "shelf" is effectively the top of the case.

15. `gap: worked out` (line 11)
    I took gap to be one unknown, solved from lines 33-35. Which lines determine it is not said; you have to find them. With `shelves: 1` there is no gap, and lines 33 and 35 would put the one shelf in two places. The text does not say what happens then.

16. `part left side: a box, board wide, depth deep, height high` (line 15)
    It has no position. I took it as the reference that everything else is placed against. "depth deep, height high" uses the model's overall sizes for this one part.

17. `part right side: a box, board wide` (line 17)
    Depth and height are not given. I took them from line 19.

18. `its right is width right of the left side's left` (line 18)
    I read this as: right face of the right side = left face of the left side + 800, so 800 is the outside width. "width right" reads awkwardly and could be misread as "the right-hand width".

19. `part shelf {n}, for n from 1 to shelves: a box, board high` (line 21)
    Width and depth come from lines 22-24 (width 764). I read `{n}` as giving parts named shelf 1 to shelf 5.

20. `its left touches the left side's right` / `its right touches the right side's left` (lines 22-23, also 27)
    (a) The faces lie in the same plane and are in contact (taken). (b) Only the plane position is fixed. No difference here. Nothing says how the boards are joined.

21. `part back panel: a box, 6 mm deep` with `its front touches the left side's back` (lines 26-27)
    The panel is behind the sides, so the whole bookshelf is 286 mm deep although `depth: 280 mm` (taken). A reader could expect `depth` to be the overall depth, with the panel inset. The 6 mm is not a named size.

22. `its top and bottom are level with the left side's` (line 30)
    The panel runs the full 1800 mm, covering the plinth space too. I took that literally.

23. `shelf 1's bottom is plinth above the left side's bottom` (line 33)
    "plinth" is only a height (taken). No plinth board is modelled, so there is an open space under shelf 1.

24. `shelf {n}'s bottom is gap above shelf {n - 1}'s top, for n from 2 to shelves` (line 34)
    `{n - 1}` means the previous shelf (taken). "gap above" is the clear distance between faces, not the pitch between shelves.

25. `the last shelf's top is level with the left side's top` (line 35)
    "last" = shelf number `shelves`, the highest one (taken).

26. `must hold:` / `gap is at least 250 mm` / `because: a tall book needs it` (lines 37-39; also 40-41)
    It is a check, not something the solver can use to change `shelves` or `height` (taken). The consequence of breaking it is not stated (see A8). "because" reads as an explanation to show the user.

27. `made of: pine, 500 kg/m3` (line 13)
    I took it to apply to all parts, including the back panel, and 500 kg/m3 to be pine's density.

28. `model Low bookshelf: a Bookshelf` / `with height: 900 mm` (lines 43-44)
    I took it that the variant inherits all sizes, parts, relations and must-hold rules, replaces only height and shelves, and recomputes gap. Inheritance of the rules is not stated.
