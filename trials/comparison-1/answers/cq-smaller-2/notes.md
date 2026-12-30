# Notes for the writer of tasks.md

## table

Nothing. The rails are taken as sitting between the legs, with their outer faces 10 in from the legs' outer faces, as written.

## chest

- Drawer fronts are taken to sit in front of the sides: the sides start 18 behind the front of the chest, so the sides are `depth - 18` deep. The top and bottom boards and the back panel follow the same depth.
- With the default values the drawer fronts are 228.5 high, not a whole number. Say if they should be rounded.

## steps

- Nothing holds the treads or the landing up. The landing's underside is 1400 above the ground while the floor's top is at 150, and each tread is 135 above the one below. The description has no stringers or supports, so I built the boxes only. If the steps need supports, they are not in the parts list.
- The description does not place tread 1 directly. I placed it so that the back of the last tread is level with the front of the landing, which puts the front of tread 1 at 940 from the front of the floor. The front 940 of the floor is bare. Confirm this is wanted.
- The landing is built as a slab 150 thick, its underside `climb` above the ground, over the back end of the floor. Read "over" as horizontal only.

## sofa

- "Left" and "right" are taken as the sitter's, facing the front. So the left arm is at the high-x end and the right arm at x = 0, and the footrest is at the high-x end too. The side table is outside the right arm, at negative x. Its width over the arms is 2600 and the whole sofa with the side table is wider.
- The seat and backrest sizes depend on the arm widths, as written.

## bookcase

- The description contradicts itself by 10 mm. With the underside at 80, five shelves of 22, four clear spaces of 400 and the top shelf's upper face at 1800, the sums give 1790, not 1800. I kept 80, 1800 and five shelves, and so the clear space comes out at 402.5. If the clear space of 400 is the rule, the height is 1790. Please rule which.
- No sizes are listed as changeable, so `build()` takes no arguments.

## tv stand

- Two positions are not given. The shelf's front-to-back position: I put it flush with the front, from y = 0 to 360, leaving 40 open at the back. The divider's side-to-side position: I centred it, from x = 741 to 759. Please confirm both.
- No sizes are listed as changeable, so `build()` takes no arguments.
