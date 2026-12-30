# Trial report (reader: larger model)

Coordinates I used for the arithmetic: x = to the right, y = to the back, z = up; in the room, origin at its left, front, bottom corner.

## 1. What each file describes

- bookshelf.3d: a pine bookshelf (800 x 1800 x 280 mm plus a 6 mm back panel) with two sides and 5 evenly spaced shelves, the top one flush with the top of the sides, and a variant 900 mm high with 3 shelves.
- garden-fence.3d: a fence of square posts joined by one round rail, set at 2 m level intervals along a two-leg line lying on sloping ground.
- reading-corner.3d: a 3.6 x 3 x 2.4 m room with a floor, 120 mm walls, a doorway with an inward-opening door, a window in the back wall, a chair, a 900 mm wide bookshelf on the right wall, a clear walkway, a bulb and a viewpoint.

## 2. Answers

**C1. 894 mm wide, 2040 mm high** (40 mm thick). The doorway is 900 x 2050; the door is 3 mm inside it on each side and 5 mm inside at top and bottom.

**C2. On the left side of the doorway, inside the room.** Left means as seen by someone entering. The hinge is the vertical edge at x = 303 mm, y = 0 and the free edge swings to the back, so at 90° the door occupies x 303 to 343 mm, y 0 to 894 mm.

**C3. To the right; its front faces left, into the room.** The viewer looks toward the back, the shelf's back touches the room's right, and "its front faces left".

**C4. 2000 mm.** The shelf's own left end is 100 mm in from the back wall (y = 2900) and it is 900 mm wide, so the other end is at y = 2900 - 900.

**C5. 1850 mm.** It runs from the room's front to the chair's front, which is at 3000 - 400 - 750.

**C6. 8 posts, 7 rails.** The level length is 8 m + 6 m (the hypotenuse of 4.8 and 3.6) = 14 m, giving posts at 0, 2, ..., 14 m, and one rail for each post but the last.

**C7. 1.0 m (1000 mm).** 1.5 m high with the middle of the bottom 500 mm below the boundary, which lies on the ground. This holds at the post's centre; on a slope the ground at the post's faces is slightly higher or lower.

**C8. Longer than 2 m** if the ground differs in height between the two posts. The 2 m is measured level and the rail runs straight between points 900 mm above the ground, so its axis is sqrt(2² + rise²) m, for example about 2.01 m for a 0.2 m rise. It is exactly 2 m if the two points are at the same height. The actual figure cannot be given because garden-ground.obj is not there. The visible length between post faces is less than the axis length.

## 3. Lines with two readings, or that left me to guess

### bookshelf.3d

1. Lines 5-7 and 15: `depth: 280 mm` / `a box, board wide, depth deep, height high`; line 26 `part back panel: a box, 6 mm deep`; line 27 `its front touches the left side's back`.
   Readings: (a) 280 is the overall depth, including the back; (b) 280 is the depth of the sides and shelves, and the back is added behind, for 286 overall. I took (b); line 27 forces it, but the size called "depth" is then not the unit's depth. This affects how far the shelf stands from the wall in the room.
2. Line 9: `plinth: 60 mm`.
   Readings: a plinth part (a kickboard), or only the height of the space under the bottom shelf. I took the space only; no part is declared, so the front under shelf 1 is open.
3. Line 10: `shelves: 5`, with line 35 `the last shelf's top is level with the left side's top`.
   Readings: 5 shelves including the board that closes the top, or 5 shelves plus a top. I took the first: there are 4 openings, and the gap is (1800 - 60 - 5 x 18) / 4 = 412.5 mm (393 mm in the low one).
4. Line 11: `gap: worked out`. It does not say from what. I took it from lines 33-35.
5. Line 13: `made of: pine, 500 kg/m3`. I took it to apply to every part, the 6 mm back panel included.
6. Line 15: the left side is given no position. I took it as the thing everything else is placed from.
7. Line 18: `its right is width right of the left side's left`. "right" is both a face and a direction, and "width" is a size name. I read: the right side's right face is 800 mm to the right of the left side's left face, so 800 is the overall outer width.
8. Line 19: `level with the left side's`. The faces are left implied. I read front with front, back with back, top with top, bottom with bottom.
9. Line 21: `for n from 1 to shelves`. Which end is 1 is not said here; line 33 makes it the bottom.
10. Line 34: `gap above shelf {n - 1}'s top`. I read the clear space between boards, not the spacing centre to centre.
11. Lines 38-39: `gap is at least 250 mm`. Whether the space under shelf 1 (60 mm) is also meant to count as a gap: I took it as not.
12. Lines 40-41: `width is at most 900 mm / because: a longer shelf of this board sags`. The limit is on overall width, but the shelf that would sag is width - 2 x board long (864 mm at the limit). I took the rule as written.
13. Lines 43-45: `model Low bookshelf: a Bookshelf` / `with height`. I read: the same model with those two sizes replaced, everything else (including the rules) kept.

### garden-fence.3d

14. Line 2: `along two sides of a sloping garden`. The second leg turns by about 37°, not 90°, and no garden outline is given. I took "two sides" to be just the two legs in the table.
15. Line 4: `surface ground: from garden-ground.obj, in m`. The file is not in the folder, so no heights or slopes are known. It is also not said which axis in the file is up or which way is right or back.
16. Line 6: `corner: its point at 0 m right, 0 m back`. Readings: the point of the surface above the file's own horizontal origin; or a corner of the garden or of the mesh that is being assigned coordinates (0, 0). I took the first. The fence itself does not pass through it (the start is 1 m right and 2 m back), so "corner" is not the fence's corner; the fence turns at "bend".
17. Line 8: `straight from point to point when seen from above, lying on the ground`. I read straight in plan, following the ground's ups and downs in height.
18. Line 14: `for every 2 m along the boundary, measured level, from start to end`. Readings: (a) posts at both ends and at every 2 m, 8 posts; (b) one post per 2 m interval, 7 posts. I took (a). Also, distance could run continuously through the bend or restart at it, and what happens with a leftover length is not said; neither matters here since the legs are 8 m and 6 m.
19. Line 14: `a box, 90 mm wide, 90 mm deep`. The post's turn is not said: square to right/back, or square to the fence line. It differs on the second leg. I took right/back.
20. Lines 15 and 17: `500 mm below the boundary there`, `900 mm above the boundary there`. I read vertically, at the post's centre in plan, not at right angles to the slope. "there" for a hold means at its post's position, which is implied only by "for each post".
21. Line 19: `a cylinder, 40 mm across, from hold {n} to hold {n + 1}`. I read 40 mm as diameter and the holds as the centres of the end faces, so the rail ends at the post centres. There is only this one rail per bay, 100 mm below the post top.
22. Line 21: `may overlap: each rail, the posts at its ends, the next rail`. Readings: (a) each rail may overlap its end posts and the next rail; (b) a list of three kinds of thing that may all overlap one another, which would also let posts overlap posts. I took (a). The last rail has no next one. Posts going into the ground are not listed; I assumed the ground is not a part that counts.

### reading-corner.3d

23. Line 4: `wall: 120 mm`. A size named "wall" sits next to a part named "walls". I took it as the wall thickness.
24. Lines 7-8: `which armchair: until then a box of its size stands in for it`. "its size" is the size of something not yet chosen. I took it to be the 750 x 750 x 900 box of `part chair` (line 37), though the names differ (armchair, chair) and nothing links them.
25. Line 10: `zone room`. I read an empty space, not material, giving the inside dimensions; wide = left to right, deep = front to back.
26. Lines 14 and 18: `it is wall outside the room's left, right, front and back`. Readings: "it is a wall" outside those faces; or each of those faces of the part is 120 mm (the size "wall") outside the matching face of the room. I took the second, only because line 4 defines "wall".
27. Line 19: `cut the room`. Readings: remove the room's volume from the walls; or name a cut called "the room". I took removal. The floor is not cut, and no ceiling is declared, so I assumed there is none.
28. Lines 23 and 27: `its front and back are level with the walls' front and the room's front`. I paired them in order: front with the walls' front, back with the room's front (line 27: front with the room's back, back with the walls' back). "walls' front" means the outer face of the whole walls box, not an inner face.
29. Lines 30-31: `3 mm inside the doorway's left and right`. I read 3 mm clearance on each side, not 3 mm in total.
30. Line 32: `its back is level with the room's front`. So the door is flush with the inner wall face, set 80 mm back from the outer face. No other reading found, but it decides where the door swings.
31. Lines 33-34: `about its left back edge, its right moving to the back` / `called opening, from 0° to 90°`. "its right" = the door's right edge (not "rightward"); "to the back" = the room's back, so inward. I took 0° as closed, which is not stated, nor is a resting angle.
32. Line 37: `part chair`. No facing is given. I assumed its front faces the room's front. The model is "a chair by the window", but the chair spans x 300 to 1050 and the window x 1200 to 2400, so it is beside the window, 400 mm off the back wall, not in front of it.
33. Line 42: `model shelf: a Bookshelf`. Readings: the Bookshelf from bookshelf.3d with its other defaults (height 1800, 5 shelves), or possibly the low one; nothing says where the name is looked up. I took the full Bookshelf. `model` is used here where the others say `part`, and "shelf" is also the name of the boards inside it.
34. Line 44: `its front faces left`. I read the room's left, not the left of some viewer.
35. Line 47: `its left is 100 mm inside the room's back`. Readings: the shelf's own left end (which, once turned, faces the room's back); or the side of it that is leftmost in the room (which is its front and cannot be placed against the back wall). I took its own left. So after turning, "its left/back" are the shelf's own faces while "room's back/right" are the room's. C4 depends on this.
36. Line 46: `its back touches the room's right`. I read the back of the whole unit (the back panel), so it reaches 286 mm into the room, and "room's right" as the inner face of the right wall.
37. Line 53: `its back is level with the chair's front`. "chair's front" is the face nearest the room's front, under the assumption in item 32. C5 depends on it.
38. Lines 55-57: `light bulb: at a point`, `centred on the chair`. No ceiling or fitting holds it. I took it as a point 2.1 m up over the chair's centre.
39. Line 59: `65° wide`. I read horizontal field of view; vertical angle or picture shape is not given.
40. Line 61: `level with the room's front`. "level" sounds like height, but height is already given on line 60. I read the same front-to-back position (y = 0), which is in the doorway on the inner wall face, exactly where the closed door's back is.
41. Line 62: `the middle of the chair`. I read the centre of its box (height 450 mm), not the middle of the seat or top.
42. Line 65: `no parts overlap, at every opening`. I read: at every angle from 0° to 90°, no two parts share volume; touching is allowed; zones are not parts.
43. Line 66: `at opening 90°, no part is in the walkway`. Only 90° is checked; at smaller angles the door is in the walkway. At 90° it clears by 7 mm (door to x = 343, walkway from x = 350). I took that as intended.
44. Line 67: `the area of the window's front`. The window is a hole, so I read the area of the opening, 1.44 m² against a floor area of 10.8 m² (13.3%).
45. Line 69: `the chair is at least 800 mm from the shelf`. "the shelf" = the whole bookshelf named `shelf`, not a shelf board; distance = shortest gap (3314 - 1050 = 2264 mm).

### questions.txt

46. C2: `which side of the doorway` depends on where one stands. I answered as seen from someone entering.
