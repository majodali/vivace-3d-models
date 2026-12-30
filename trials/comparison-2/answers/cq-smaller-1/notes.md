# Notes

## tool-box

- Built as described. Checked at lengths 360, 480 and 600, 1 to 5 compartments, and lid angles 0, 45 and 110.
- At 110 the lid goes past vertical, so its front ends up and back over the open top. Nothing is above the box, so nothing is hit.
- The runners are 15 high and sit from z 120 to 135, touching the tray and the inside faces of the front and back walls. They do not touch the floor.
- "Upper face 5 below the top" is taken as the tray's top at z 195. "1 clear" is taken as 1 from the inside faces of the walls.
- Compartment width is (length - 38 - 6 x (compartments - 1)) / compartments, so it is not a whole number in general (106 at the default, 107.6 at 600 with 5).

## wall-cabinet

- Conflict in the description: each door hinges on a line 2 inside the outer side, which is inside the 16 thick side wall. Up to 90 the doors are clear. Past 90 each door clips the front edge of its side wall: about 24 mm^3 at 91 degrees and about 507 mm^3 at 110 degrees, measured as overlap volume.
- I kept the description as written, since moving a hinge is a design choice. Two ways out, for the maintainer to choose: limit the doors to 90, or put the hinge on the outer side itself (0 rather than 2), which stops the clip.
- Shelf spacing: the gaps above, between and below the shelves are all 212 at the default, and stay equal for other shelf counts.
- Door widths are (width - 7) / 2, so 396.5 at 800. This is not a whole number, but the description does not ask for one.

## screen

- "Round knob, 40 across, touches the middle of the right side": I made it a ball of diameter 40, centred 20 out from the side at mid-height and mid-thickness. This matches the bead example in sheet.md. If a disc was meant, change the knob.
- Each angle turns the panel it belongs to, relative to the panel it is hinged to. Panel 2 is hinged at the back-left edge of panel 2, which is the back-right corner of panel 1 at rest. Panel 3 is hinged at the front-left edge of panel 3, which is the front-right corner of panel 2 at rest.
- No collision check was made between panels or with the post at combinations of angles. The description gives no clearance for them.

## chest: change what somebody else made

- The chest is 490 deep now. Its back stays at y = 400, which is where it was, and its front moves forward to y = -90. The code measures the front back from the back, because the back is the fixed reference.
- The shelf goes up from 870 to 960 (9 cm). The units are taken as mm, so one "whole centimetre" is 10. At 950 the nearest approach of the handle to the shelf is 9.76, which fails the 10 clearance. At 960 it is 19.8, at about 88 degrees. Checked at every whole degree from 0 to 95.
- The lid is clear of the shelf by at least 49.6 across the range, so the handle is the limit.

## bookcase: change what somebody else made

- Uprights: 2. One upright would leave bays of 920, which is over the 800 limit. With 2 the bays are 606.67 each, which is not a whole number.
- A shelf is the width of its bay, from upright face to upright face. The uprights are 20 thick and 300 deep, and run from z 80 to 2000.
- The cable slot is 80 wide and 25 deep in bay 2 only, centred on the back edge, and goes right through each shelf in that bay.
- The code works out the number of uprights from the width, so a different width gives a different count (none at 800, 4 at 2500). The description allowed either.
- The number of shelves, their spacing and the back panel are unchanged.

## armchair: change what somebody else made

- The book pocket is on the outside of the right arm (the arm at the smaller x, which is the one that is not the sitter's left). It keeps the same front-to-back position (180 behind the front) and the same height (330 to 540), so it is "the same way round" in that sense.
- The left arm is now 200 wide, inside edge at x = 620, so the seat and backrest are 480 wide rather than 540. The chair stays 820 wide.
- The square hole is 90 by 90, 50 deep, from z 560 to the top, at x 675 to 765 and y 100 to 190.
