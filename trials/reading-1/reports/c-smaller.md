# Reader report (smaller model), trial c

Frame I used for the room (an assumption, see Part 3 item 1): x runs left-right as seen from the doorway looking in (left = -x, right = +x); y runs front-back, 0 at the room's front face and 3000 at its back; z is height above the room's bottom (0). All figures in mm unless a unit is given. Arithmetic checked with python.

## Part 1: the files

- **bookshelf.3d**: a parametric bookshelf made of two side boards, five evenly spaced shelves and a 6 mm back panel, 800 wide, 1800 high and 280 deep by default; a "Low bookshelf" variant is 900 high with 3 shelves.
- **garden-fence.3d**: an 8-post, 7-rail fence (rails 40 mm across) along a two-segment boundary 14 m long in plan, on a sloping garden whose ground comes from an external file, garden-ground.obj.
- **reading-corner.3d**: a 3.6 x 3 x 2.4 m room with 120 mm walls, a floor, a 900 x 2050 doorway in the front wall, a 1200 x 1200 window in the back wall, a hinged door, a chair, a bookshelf against the right wall, a walkway zone, a light and a viewpoint at the doorway.

## Part 2: answers

**C1. 894 mm wide, 2040 mm high.** The door sits 3 mm inside each side of the 900 mm doorway (900 - 6) and 5 mm inside its top and bottom of the 2050 mm doorway (2050 - 10). The 40 mm is its depth. Not stated directly; derived from the insets.

**C2. Inside the room, on the left side of the doorway.** The hinge is at the doorway's left edge (x = -1497), and the free edge swings toward the room's back. At 90° the door lies inside the room, about 303 mm in from the room's left wall, running 894 mm back from the front wall. Derived from the hinge line and the swing direction.

**C3. On the right.** Its front faces left, toward the room's left side (the viewer's left, which is also toward the middle of the room). Derived from the shelf's position (x 1520 to 1800) and the "front faces left" line.

**C4. 2.0 m (2000 mm).** The shelf's left end is 100 mm inside the room's back (y = 2900) and it is 900 wide, so it spans y 2000 to 2900; the nearest end is at 2000 from the room's front.

**C5. 1.85 m (1850 mm).** The walkway runs from the room's front (y = 0) to the chair's front. The chair's back is 400 mm inside the room's back (y = 2600) and it is 750 deep, so its front is at y = 1850.

**C6. 8 posts, 7 rails.** Posts stand every 2 m of plan length from start to end: 0, 2, 4, ..., 14 m (the boundary is 8 m + 6 m = 14 m). Rails are one per pair of consecutive posts, per "for each post but the last".

**C7. 1.0 m.** The post is 1.5 m high and the middle of its bottom is 500 mm below the boundary, so its top is 1.0 m above the boundary.

**C8. Longer than 2 m.** The posts are 2 m apart measured level, and each rail runs between holds 900 mm above the boundary at its two posts. On a slope the two holds differ in height by some amount d, so the rail length is sqrt(2^2 + d^2) m, which is more than 2 m whenever d is not zero. The size of d depends on the ground in garden-ground.obj, which is not in this folder, so I cannot give a figure. The text does not settle it.

## Part 3: lines I could read two ways, or had to guess

**Room directions (reading-corner.3d; also questions C2, C3)**

1. The words "front", "back", "left" and "right" for the room are never defined. Lines affected include "its front faces left", "it is centred on the doorway, left to right", and "the room's front". Readings: (a) the front is the wall that holds the doorway and left/right are as seen from the doorway looking in; (b) left/right are as seen from the back looking toward the front, which mirrors every left/right answer; (c) the front is not defined at all. I took (a). This is the single biggest assumption: C2 "which side" and C3 "left or right" flip under (b).

**Room shell and floor (reading-corner.3d)**

2. `sizes: wall: 120 mm` with `it is wall outside the room's left, right, front and back`. "wall" could be the 120 mm thickness used as an offset, or a noun meaning "a wall". I took 120 mm as the offset on all four sides. This drives the walls and floor extent and the walls' front/back used by the doorway and window. No question answer depends on it.

3. `part floor: a box, 100 mm high` with the same "wall outside" line. I read the floor footprint as the room plus 120 mm on each side. The text does not state the footprint directly.

**Armchair stand-in (reading-corner.3d)**

4. `to be decided: which armchair: until then a box of its size stands in for it`. No armchair size is given, and no separate stand-in part is defined. I took `part chair` (750 x 750 x 900) as that stand-in. If it is not, the chair position used in C5 and in the walkway depth is undefined for a different object. The text does not say which.

**Door (reading-corner.3d; C1, C2)**

5. `part door: a box, 40 mm deep` gives no width or height. These come from `it is 3 mm inside the doorway's left and right` and `it is 5 mm inside the doorway's top and bottom`. I read the 3 mm as applying to each side (894 wide), not as a total gap of 3 mm (897).

6. `hinged to the walls: about its left back edge, its right moving to the back`. "the back" could mean the room's back (door swings into the room) or the door's own back face. I took the room's back, so the door opens inward. "left" is the room's left as the door sits closed.

**Shelf placement (reading-corner.3d; C3, C4)**

7. `model shelf: a Bookshelf` with `its front faces left` and `its left is 100 mm inside the room's back`. The Bookshelf's own "left" is ambiguous once it is turned 90 degrees. I took the model's own left, as seen standing in front of its front face, which puts its left end at the room's back side. The alternative, the room's left, cannot satisfy "100 mm inside the room's back", since that needs an end face perpendicular to the back wall. The nearest-end answer (C4) is the same under either reading because the span is 2000 to 2900 either way.

8. `its back touches the room's right`. I took "the room's right" as the room's inner right face (x = 1800). If it means the outer face of the right wall (x = 1920), C3 and C4 do not change, but the shelf would shift 120 mm.

9. Shelf height and depth are not stated for this instance. I took the Bookshelf defaults (1800 high, 280 deep).

**Walkway and chair (reading-corner.3d; C5)**

10. `zone walkway` and `zone room`. The keyword "zone" is never defined. It could be a region with no material (not counted as a part in "no parts overlap") or a solid. C5 needs only its position and depth, so no answer changes.

11. `its back is level with the chair's front`. This needs the chair's "front" to be the face toward the room's front, which the chair's own text never states. I took it as the face nearer the room's front, which follows from the chair's back being 400 mm inside the room's back and its depth of 750.

**Viewpoint and the doorway viewer (reading-corner.3d; C3)**

12. `viewpoint from the door: 65° wide`. It is not clear whether 65° is a horizontal or vertical field of view, or something else. Not used in any answer.

13. The question says "Someone stands in the doorway looking in." I took this to be the viewpoint, looking into the room. The viewpoint "looks at the middle of the chair", which gives a direction slightly left of straight in. That does not change the C3 answer.

14. `must hold: no parts overlap, at every opening` and `at opening 90°, no part is in the walkway`. "opening" could mean each wall opening (doorway, window) or each angle of the door. For "at every opening" I could not tell which. The 90° line I read as the door's angle. Not used in any answer.

**Bookshelf (bookshelf.3d; reading-corner shelf)**

15. `gap: worked out`. No formula is given. I took the gap as one value between all shelves that fits from the plinth to the top: (1800 - 60 - 5 x 18) / 4 = 412.5 mm. `about: ... shelves evenly spaced` supports this reading. Not asked directly. (For the Low bookshelf, with the plinth kept, the gap would be 393 mm.)

16. `shelf 1's bottom is plinth above the left side's bottom`. "plinth" could be a part or a 60 mm offset. No plinth part is defined, so I took it as a 60 mm offset above the side's bottom, which I took to be z = 0.

17. `width: 800 mm`. I read this as the outer width including both side boards, because the right side is placed by "its right is width right of the left side's left".

18. `depth: 280 mm` and `part back panel: a box, 6 mm deep` / `its front touches the left side's back`. I took the panel to sit behind the 280 mm depth, so the overall depth is 286 mm. Could also be read as inside the 280 mm.

19. `part right side: a box, board wide` and `part shelf {n}...: a box, board high`. Neither states the other dimensions. I inferred them from the "level with" and "touches" lines. Shelf width came out at 764 mm.

**Garden fence (garden-fence.3d; C6, C7, C8)**

20. `surface ground: from garden-ground.obj, in m`. The .obj file is not in this folder, so the ground's height and slope are unknown to me. This only limits C8.

21. `places: corner: its point at 0 m right, 0 m back` and the table headers "right of the corner" and "back from the corner". "right" and "back" are never tied to a viewer or compass. I took them as the same axes in both places. Lengths in plan are unaffected.

22. `line boundary: straight from point to point when seen from above, lying on the ground`. I read this as start, to bend, to end: two straight segments of 8 m and 6 m. The other reading is one straight line from start to end, 13.3 m, with the bend ignored. I took the two segments, since the table lists the bend as a point.

23. `part post {n}, for every 2 m along the boundary, measured level, from start to end`. Two readings. (a) "measured level" means horizontal plan distance (I took this) or distance along the slope (not taken). (b) Whether the posts at both ends are included: I took start (0 m) and end (14 m) both in, giving 8 posts. The alternative excludes the end post, giving 7 posts and 6 rails. The rail line's "for each post but the last" supports a last post, so I took 8 posts.

24. `the middle of its bottom is 500 mm below the boundary there`. Only the middle of the bottom is fixed. On a sloping ground the box's other bottom corners sit at other heights, so the visible height varies across its 90 mm footprint. For C7 I took the height at the boundary point, 1.0 m.

25. `point hold {n}, for each post: 900 mm above the boundary there`. "there" could mean directly above the boundary point or above the ground at the post's centre. I took the boundary point.

26. `part rail {n}, for each post but the last: a cylinder, 40 mm across, from hold {n} to hold {n + 1}`. "across" I read as diameter. "from ... to" I read as centre to centre of the two hold points. C8's length uses this reading.

**Questions file**

27. C2 "which side of the doorway": I answered the hinge side (left). "side" could also mean the free-edge side, which would be the right. It also depends on item 1.

28. C6 "How many posts": whether the end posts count is item 23.

29. C8 "on a slope": the question gives no slope figure. My answer ("longer") assumes a non-zero rise between the two posts.
