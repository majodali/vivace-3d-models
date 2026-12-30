# Reader report: trial folder d

Files read: bar-magnet.3d, bookshelf.3d, keepsake-box.3d, taken-apart.3d, water-molecule.3d, questions.txt. Python was used for arithmetic only.

## 1. The .3d files

- **bar-magnet.3d**: a 20 x 10 x 60 mm bar magnet, red above its middle and blue below, with field lines to be loaded from a CSV file in mm (strength in mT), and two must-hold rules about the lines.
- **bookshelf.3d**: an 800 x 1800 x 280 mm pine bookshelf with two sides, five evenly spaced shelves, a thin back panel, and a derived "Low bookshelf" variant (900 mm high, 3 shelves).
- **keepsake-box.3d**: a hollow box with 9 mm walls, a lid hinged at the back top edge that opens from 0 to 100 degrees, and a 16 mm ball knob fixed to the front of the lid, with a must-hold that no parts overlap at any opening.
- **taken-apart.3d**: defines three transformations (Cut list, which makes a table from a model of boxes; Cut away, which cuts a model with a plane; Pull apart, which moves parts apart by a distance), and applies them to Bookshelf, Keepsake box and Box cut away / Box pulled apart.
- **water-molecule.3d**: a water molecule with the oxygen at the origin point O, two hydrogens H1 and H2 at 95.84 pm from O with a 104.45 degree angle between the bonds, ball "zones" for each atom (304 pm and 240 pm across), and a volume called "whole" joining the three.

## 2. Answers

**D1. About how far apart are the two hydrogen atoms?**
Answer: about 151.5 pm (2 x 95.84 x sin(104.45 / 2)).
How: the bond angle is the angle at O between bond 1 and bond 2, so the H-H distance is fixed by the two bond lengths and the angle. The result does not depend on how the molecule is oriented in space, which the text does not specify.

**D2. Is the whole's volume the sum of the three balls' volumes?**
Answer: No, under the reading that "joined" means the union of the three balls. The text does not define "joined" or give a formula for the whole's volume, so no number is given.
How: the balls overlap. O-H centres are 95.84 pm apart, against radii 152 + 120 = 272 pm. H-H centres are 151.5 pm apart, against radii 120 + 120 = 240 pm. A plain sum would count the overlapping parts twice.

**D3. A field line passes through the magnet. Is that against "no parts overlap"?**
Answer: The text does not settle this. "No parts overlap" appears only in keepsake-box.3d, not in bar-magnet.3d. The bar-magnet rules say each field line crosses the magnet's surface twice, which requires the line to pass through the magnet, and that no field line meets another outside the magnet. So by the rules in this file, nothing forbids the line passing through the magnet. Whether a line (which has no thickness) "overlaps" a solid is not defined.
How: read the bar-magnet must-hold block.

**D4. Give the table that Boards for the bookshelf would hold.**
Answer (all sizes in mm, material pine, long = largest first):

| count | long | wide | thick | made of |
|---|---|---|---|---|
| 2 | 1800 | 280 | 18 | pine |
| 5 | 764 | 280 | 18 | pine |
| 1 | 1800 | 800 | 6 | pine |

How: Cut list gives one row per distinct size and material. The two sides are 18 x 280 x 1800 (board wide, depth deep, height high, and the right side is level with the left in depth and height). Each shelf is 764 long (the interior between the sides: 800 - 2 x 18), 280 deep and 18 high. The back panel is 800 wide, 6 deep and 1800 high. Row order is not specified; I used the order of appearance in the file.

**D5. In Box, cut away: what is left of the knob? What share of the body is left?**
Answer: Nothing of the knob is left (0 mm3). About 50% of the body is left, by volume: 378,738 mm3 of 757,476 mm3.
How: the knife is halfway between the body's front and back, and the body is 138 mm deep, so the knife is 69 mm from the front. The knob sits at the front of the lid (about 8 to 16 mm in front of the body's front face), entirely in front of the knife, so it is removed. The body is derived as 218 x 138 x 89 mm (inside size plus 9 mm walls, with the top open and level with the lid seat). Its hollow (200 x 120 x 80 mm) is centred on the knife, so exactly half of the solid body lies behind the knife.

**D6. How wide, deep and high is Box, pulled apart?**
Answer: 218 mm wide, 214 mm deep, 161.5 mm high.
How: the body stays put (0 to 218 in x, 0 to 138 in y, 0 to 89 in z). The lid moves 60 mm up (z 149 to 158). The knob moves with the lid (centre z 153.5) and then 60 mm further out from the lid's front (centre y -68), so it spans y -76 to -60 and z 145.5 to 161.5. The overall extent is the bounding box of all parts. The text does not define a model's width, depth or height, so this is my reading.

**D7. Does making it change the Keepsake box?**
Answer: The text does not say this explicitly. Both transformations produce a new model ("to: a model") named "Box, cut away" or "Box, pulled apart", declared "from Keepsake box". Nothing says the source is altered, so I read it as unchanged.

## 3. Lines I could read in two ways, or that left me guessing

### bar-magnet.3d

1. `lines field line {line}: from bar-magnet-field.csv, in mm`
   - The CSV is not in this folder, so the number of lines and their coordinates are unknown. Also unclear whether "in mm" applies to the coordinates in the CSV or only to the placement.
   - Readings: (a) the CSV coordinates are mm; (b) the CSV gives mm, with the placement line describing the frame. I took (a).

2. `places: right, back and up of the middle of the magnet`
   - Readings: (a) the origin of the CSV coordinates is the magnet's middle, with positive x = right, y = back and z = up; (b) the lines start at points right, back and up of the magnet's middle. I took (a).

3. `part magnet: a box, 20 mm wide, 10 mm deep, 60 mm high`
   - Which axis is width, depth and height is not stated for the lines; I assumed x, y and z in the order given.

4. `looks: red above its middle, blue below`
   - "above" taken as the upper half along the 60 mm height. No pole is named, so the colour carries no meaning in the rules.

5. `carries strength, in mT`
   - "strength" is not defined. I took it as magnetic flux density (mT).

6. `each field line crosses the magnet's surface twice`
   - Readings: (a) every line enters and exits the magnet; (b) "twice" means exactly twice, so a line that starts inside is not allowed. I took (a) and also took that every line must pass through the magnet.

7. `no field line meets another outside the magnet`
   - "meets" could mean crosses, touches, or shares a point. Nothing is said about meeting inside the magnet. I took "meets" as crosses or touches.

8. `about: ... as a simulation would give them back`
   - Does not say whether the lines are measured or computed, which affects nothing in the rules.

### bookshelf.3d

9. `gap: worked out`
   - No formula is given. I solved it from the relations: shelf 1's bottom is 60 mm (plinth) above the bottom, the last shelf's top is level with the top at 1800, and five shelves of 18 mm are stacked with four equal gaps. That gives gap = (1800 - 60 - 5 x 18) / 4 = 412.5 mm. The reading that the gaps are independent is not possible without contradicting the top relation.

10. `part left side: a box, board wide, depth deep, height high`
    - "board" is read as the size 18 mm. "depth" is the 280 mm named in sizes. The text does not say the left side's bottom is at height 0, but I assumed so.

11. `part right side: a box, board wide` with `its right is width right of the left side's left`
    - Readings: the right side's right face is 800 mm from the left side's left face (my reading), or 800 mm from the right side's own left face (which would put it at 818 mm). I took 800.
    - Depth and height of the right side are not stated; they follow from "front, back, top and bottom are level with the left side's". I took 280 and 1800.

12. `part shelf {n}... its left touches the left side's right` and `its right touches the right side's left`
    - Shelf length 764 mm is derived from these touches. "touches" taken as face-to-face contact, not as an overlap.

13. `part back panel: a box, 6 mm deep` with `its front touches the left side's back`
    - The front of the panel meets the back face of the side at depth 280, so the panel sits behind the sides and its back face is at 286 mm. That conflicts with "depth: 280 mm" if 280 is meant as overall depth. I took 280 as the side depth only, and the overall depth as 286 mm. The text does not say which front/back convention is used.

14. `shelf 1's bottom is plinth above the left side's bottom`
    - There is no "plinth" part in the file, only a 60 mm offset. I took the 60 mm as the clearance at the bottom of shelf 1 and did not add a plinth to the cut list.

15. `made of: pine, 500 kg/m3`
    - Density is attached to the material. For the cut list I took the material as pine; whether density is part of "material" for grouping does not change the table, since all parts share it.

16. `Low bookshelf ... with height: 900 mm` / `with shelves: 3`
    - Not asked. The text does not say whether "gap" is recalculated for the derived model. I did not use it.

### keepsake-box.3d

17. `part body: a box` (no size given)
    - The body's outer size is never stated. I derived 218 x 138 x 89 mm from the hollow (inside size) plus the 9 mm walls on the left, right, front, back and bottom, with the top open and level with the body's top.

18. `part lid: a box, wall high` with `its left, right, front and back are level with the body's`
    - Lid width and depth are derived (218 and 138 mm), not stated. Its height is 9 mm.

19. `hinged to the body: about the body's top back edge, its front moving up`
    - The axis is taken as the back top edge of the body along x. The text gives no default opening, so the state of the lid when the model is used is unspecified (see item 35).

20. `part knob: a ball, 16 mm across`
    - "across" read as diameter (radius 8 mm).

21. `it touches the middle of the lid's front`
    - Readings: (a) the ball is tangent to the front face at its middle, so its centre is 8 mm in front of the face and it projects 16 mm beyond it; (b) the ball's centre lies on the front face, so it projects 8 mm. I took (a) for all calculations. Under (b), D6 would change to a depth of 206 mm and the knob would not be fully in front of the knife in D5 (it would still be, since the knife is 69 mm from the front, so the D5 answer holds).

22. `no parts overlap, at every opening`
    - Readings: "at every opening" covers 0 to 100 degrees inclusive; and parts that touch (lid on body at 0 degrees, knob on body front) are not overlapping. I checked the hinge motion under reading (a) for item 21 and found no overlap in 0 to 100 degrees. Under reading (b) I did not check.

23. `hollow ... its top is level with the body's top`
    - The hollow is open at the top; the lid closes it. The lid's bottom touches the body's top, so the wall between them is not modelled. Taken as written.

### taken-apart.3d

24. `from: a model whose parts are all boxes`
    - The Keepsake box has a ball (the knob), so it is not an allowed input to Cut list. The text does not say what happens if it is used. I did not apply Cut list to the Keepsake box.

25. `one row for each size and material of part` and `count: how many parts are of that size and material`
    - Row order is not specified. I used first appearance in the model.

26. `long, wide, thick: its sizes, largest first`
    - "sizes" read as the three dimensions of a box. Fine for these parts.

27. `kept: the size, material and number of the parts`
    - The word "size" is used both for the sizes block in the models and for the table columns. I took the table columns as count, long, wide, thick and made of.

28. `given: surface knife: a plane`
    - The plane has a position (given by "with knife: halfway between the body's front and back") but no stated orientation or normal. I took it as perpendicular to the front-back axis.

29. `each part is cut by everything in front of the knife`
    - Readings: (a) parts are trimmed so that only what is behind the knife remains (matches "kept: what is behind the knife"); (b) the stuff in front of the knife is the cutting tool and cuts each part, so the cut is a separate operation. The result is the same for D5, but I took (a).

30. `in front of the knife`
    - "front" of the knife is not defined by the knife alone. I took the front side as the side containing the body's front face.

31. `each surface the knife makes is marked as a cut surface`
    - No output form for the mark is given; it does not affect D5.

32. `left out: what is in front of the knife because it hides the inside`
    - The text does not say whether an object lying exactly on the knife is kept or left out. Not relevant to D5 (the knob is far from the knife).

33. `model Box, cut away: Cut away, from Keepsake box` and D7 generally
    - The meaning of "from" (source unchanged or consumed) is not stated. See D7.

34. `the first part stays where it is`
    - "first" is not defined. I took the body, which is first in the file. Another reading would be the first part placed in a dependency order, which would also be the body here, but the text does not say so.

35. `Pull apart ... from Keepsake box` with `with distance: 60 mm`
    - The Keepsake box has an "opening" parameter with no value, so the source's opening is unspecified. I took the closed state (0 degrees), since the lid touches the body's top.

36. `each other part moves by distance away from the part it was placed against`
    - "placed against" is not defined. I took it as the relation "touches" used in the Keepsake file (lid touches body; knob touches lid).
    - "distance" is read as the amount each part moves (60 mm), not as the gap between faces. These coincide here.

37. `straight out from where they touch`
    - Direction read as the normal to the contact face, pointing away from the part it was placed against: up for the lid, forward for the knob.

38. `a part placed against one that moves goes with it, and then moves away from it`
    - Readings: (a) the knob moves with the lid (60 mm up), then 60 mm further out from the lid (net: 60 up and 60 forward); (b) the knob's net displacement is only 60 mm. I took (a).

39. `kept: the parts, their shapes, and which way each faces`
    - "which way each faces" is not used by anything in the file; no effect on the answers.

40. `how wide, deep and high` (D6 question)
    - The text does not define a model's extent. I took the bounding box of all parts after the move.

### water-molecule.3d

41. `point H1: bond length from O` and `point H2: bond length from O`
    - The positions of H1 and H2 are not fixed in direction, only in distance and by the angle relation. I took the geometry as determined up to rotation, so H-H distance is the only thing that matters.

42. `the angle between bond 1 and bond 2 is bond angle`
    - Read as the angle at O (bonds meet at O). The bond angle 104.45 degrees is taken as this angle.

43. `zone oxygen: a ball, 304 pm across` and `zone hydrogen {n}: a ball, 240 pm across`
    - "across" read as diameter (radii 152 pm and 120 pm). "zone" is not defined as a kind of volume; I treated each as a solid ball.

44. `about: ... the room each keeps from others`
    - Suggests the zones are exclusion zones, but no must-hold rule enforces it. Whether the zones may overlap is not stated, which bears on D2.

45. `volume whole: oxygen, hydrogen 1 and hydrogen 2 joined`
    - "joined" is not defined. Readings: (a) union, so overlaps count once; (b) sum of the three volumes. I took (a) for D2 and did not compute a number.

46. `point O` (no coordinates)
    - No origin or orientation is given. Not needed for the answers.

### Notation-level points that affected a reading

47. "level with" is read as the faces (or centres) being at the same coordinate, for example `its left, right, front and back are level with the body's`.
48. "touches" is read as face-to-face contact with no overlap, and as the "placed against" relation in taken-apart.3d.
49. "{n}" loops (`shelf {n}`, `bond {n}`, `zone hydrogen {n}`) are read as instances numbered from 1 to the stated count; the text does not say how instance names are referred to in other lines beyond the examples shown.
