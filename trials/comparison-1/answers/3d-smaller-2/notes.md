# Notes for the author of each description

## table
Nothing. Legs stand on the floor at 0, rails are 100 high under the top, and the rails fill the gaps between the legs (1380 wide at the default length). Sound at default and at changed sizes.

## chest
- The sides, boards and back panel are 18 mm shorter in depth than `depth`, because the drawer fronts (18 mm) stand in front of the sides and count towards the overall depth. At the default that makes the sides 432 mm deep, not 450. The description says "the chest is `depth` deep in all, drawer fronts included", so this is intended, but check that it is what you meant.
- Drawer fronts are all the same height, worked out from the 4 mm gaps: 228.5 mm at the default, 222 mm with 5 drawers.
- The back panel is taken to sit at the back, 8 mm thick in depth, between the sides and boards. The description gives no depth position for it, so this is my reading.

## steps
- The description does not say what holds the treads or the landing up. As written they float: each tread is 135 mm clear above the one below, and the landing is 1250 mm above the floor with nothing under it. The check does not flag this, because it only looks for overlaps. Decide what supports them (stringers, posts, a wall) before this is built.
- Tread 1's front is not given. It is set by the last tread's back meeting the landing's front, so tread 1 sits 940 mm in from the front of the floor, leaving 940 mm of bare floor in front of it. Confirm that is wanted.
- Sound at default and at changed `climb`, `going` and `treads`.

## sofa
- The overall width is 3000 mm, not `width` (2600), because the side table stands outside the right arm and adds 400 mm. The description says the sofa is `width` wide "over its arms", so this is consistent. It is the reason the expect line says 3000.
- I took "left and right" as `its own`, so the sitter's left is the model's left.
- Footrest depth 700 makes the overall depth 1650 (950 + 700).

## bookcase
Contradiction. Lowest shelf underside at 80, five shelves of 22, four clear spaces of 400 gives a top shelf upper face at 1790, not 1800, so the shelf tops are 10 mm short of the sides. The check names the lines. `final/bookcase.3d` is kept as written so the contradiction stays visible. Options, each tested in `work/`:
- Keep 1800 and 400, and make the clear space 402.5 mm (sound).
- Keep the 1800 height and the 400 spaces, and raise the lowest shelf's underside to 90 mm (80 + 10); this gives 90 + 110 + 1600 = 1800, which I did not run.
- Lower the height to 1790 mm, which contradicts "exactly 1800".
Which one is right is the maintainer's to decide.

## tv stand
- The shelf's front-to-back position is not given. I put it 20 mm inside the top board at front and back, which is the centred reading at the default.
- The shelf is given as 360 mm deep. That is fixed in the description, but depth can be changed, and at depth 350 a fixed 360 shelf overhangs the top board. I made the shelf depth follow the top board (depth minus 40, which is 360 at the default). Confirm this is wanted.
- The divider's left-to-right position is not given. I centred it on the shelf (741 mm from the left at the default).
- "18 thick" on the divider and the shelf is read as its width or height, as the part's thinnest dimension.
