# Reader report

## 1. What each file describes

- **bar-magnet.3d**: A two-colour rectangular bar magnet, with field lines read from a data file, each carrying a strength, and two conditions those lines must satisfy.
- **bookshelf.3d**: A pine bookshelf with two sides, five evenly spaced shelves and a thin back panel, plus a lower three-shelf variant.
- **keepsake-box.3d**: A small open-topped box with a hinged lid and a ball knob on the front of the lid, which must not overlap at any lid angle.
- **taken-apart.3d**: Three reusable operations (a cut list table, a cutaway and an exploded view) and one use of each, on the bookshelf and the keepsake box.
- **water-molecule.3d**: The positions of a water molecule's three atoms, its two bonds, a spherical zone around each atom, and the three zones joined into one volume.

## 2. Answers

**D1. About how far apart are the two hydrogen atoms?**
About **151.5 pm**.
How: 2 x 95.84 pm x sin(104.45° / 2).

**D2. Is the whole's volume the sum of the three balls' volumes?**
**No.** The balls overlap heavily, and "joined" reads as a union that counts shared space once. The union is about 1.93 x 10^7 pm³, against a sum of 2.92 x 10^7 pm³ (about 66%).
How: radii 152, 120 and 120 pm, O-H 95.84 pm, H-H 151.5 pm; numerical integration of the union. If "joined" only meant "grouped", the text would not settle it.

**D3. A field line passes through the magnet. Is that against "no parts overlap"?**
**No.** The magnet file does not state "no parts overlap" (that rule is in the keepsake box). Its own rule expects each line to cross the magnet's surface twice. The lines are also declared as "lines", not "part".
How: read the "must hold" block. That a line never counts as a part for overlap is my inference; the text does not say it.

**D4. The table that Boards for the bookshelf would hold**

| count | long (mm) | wide (mm) | thick (mm) | made of |
|---|---|---|---|---|
| 2 | 1800 | 280 | 18 | pine |
| 5 | 764 | 280 | 18 | pine |
| 1 | 1800 | 800 | 6 | pine |

How: sides are height x depth x board; shelf length is 800 - 2 x 18; the back is 800 wide, 1800 high and 6 deep. Row order, units and whether the density appears under "made of" are not settled. The Low bookshelf is not included, because the table says "from Bookshelf".

**D5. In Box, cut away: what is left of the knob? What share of the body is left?**
Knob: **nothing (0%)**. Body: **50%**.
How: the knob is wholly in front of the lid's front face, which is level with the body's front, so it is all in front of a knife at mid-depth. The body with its hollow is symmetric front to back: 378,738 of 757,476 mm³ remain. This assumes the knife is a plane parallel to the front and back, and the lid is closed.

**D6. How wide, deep and high is Box, pulled apart?**
**218 mm wide, 214 mm deep, 161.5 mm high.**
How: width = 200 + 2 x 9. Depth = body 138 + 60 gap + 16 knob (the knob moves forward off the lid's front). Height = body 89 + 60 gap + lid 9 = 158, plus 3.5 by which the 16 mm knob, centred on the 9 mm lid front, stands above the lid. This assumes the lid is closed.

**D7. Does making it change the Keepsake box?**
I take "it" to be Box, pulled apart (or any of the derived models). **No**: it is a separate, newly named model made "from" the Keepsake box.
How: "to: a model" and "model Box, pulled apart: ... from Keepsake box". The text never says in words that the source is left unchanged, so this is an inference. "kept" and "left out" describe the result. If "making it" means physically building the box, the question is not settled by the text.

## 3. Lines that could be read two ways, or left something to guess

### bar-magnet.3d

1. `part magnet: a box, 20 mm wide, 10 mm deep, 60 mm high`. No position is given. Took: it sits at an origin, and only relative places matter.
2. `looks: red above its middle, blue below`. The colour exactly at the middle is not given, and nothing says which end is north, so field direction cannot be tied to colour. Took: colour is appearance only.
3. `lines field line {line}: from bar-magnet-field.csv, in mm`. The data file is not in the folder. The number of lines, the columns, what `{line}` ranges over, and whether points are joined straight or smoothly are all unknown. Took: `{line}` is a line identifier read from the file, one curve per value.
4. `places: right, back and up of the middle of the magnet`. (a) The three coordinate columns are measured rightward, backward and upward from the centre, negatives allowed. (b) All the points lie to the right, back and up. Took (a), with column order right, back, up.
5. `carries strength, in mT`. One value per point or one per line. Took: per point.
6. `each field line crosses the magnet's surface twice`. Exactly twice or at least twice. It is also unclear whether grazing a face or running along it counts, and how an open or truncated line is treated. Took: exactly two passes through the surface (once in, once out).
7. `no field line meets another outside the magnet`. "Meets" could be crossing, touching, sharing an end point, or coming within some tolerance. A line meeting itself is not covered, and meeting inside the magnet appears to be allowed. Took: no shared point outside the box.

### bookshelf.3d

8. `depth: 280 mm` with `part back panel: a box, 6 mm deep` and `its front touches the left side's back`. "depth" could be the overall depth or the depth of the sides and shelves. The panel is placed behind the sides, so the overall depth is 286 mm. Took: 280 is sides and shelves only.
9. `width: 800 mm`. Overall outer width or clear inside width. Line 18 settles it as outer (left face to right face), but only there.
10. `plinth: 60 mm`. There is no plinth part. Took: it is only the height of the empty space under shelf 1; the sides and back still reach the floor.
11. `gap: worked out`. Which statement solves it is not said. Took: the three relations, giving (1800 - 60 - 5 x 18) / 4 = 412.5 mm.
12. `made of: pine, 500 kg/m3`. Applies to every part including the thin back, or only where a part says nothing else. Took: every part.
13. `part right side: a box, board wide`. Depth and height are absent here and come only from the "level with" line. Took: same as the left side.
14. `its right is width right of the left side's left`. "right" is used both as a face name and as a direction. Took: right face of the right side is 800 mm rightward of the left face of the left side.
15. `its left touches the left side's right`. "touches" could mean any contact, or the two faces flush over the whole end. Took: the faces lie in the same plane; the other lines fix the rest.
16. `part shelf {n}, for n from 1 to shelves`. Which end shelf 1 is comes only from the relations. Took: shelf 1 is the lowest.
17. `the last shelf's top is level with the left side's top`. "last" could be the highest n, or the last one declared or placed. Took: shelf number `shelves`. The top shelf therefore serves as the top board.
18. `its top and bottom are level with the left side's` (back panel). The panel therefore also covers the 60 mm plinth space. This is clear, but easy to misread as a panel that starts at shelf 1.
19. `because: a longer shelf of this board sags`. The limit is on `width` (800), while the actual shelf length is 764. Took: the limit applies to overall width, as written.
20. `model Low bookshelf: a Bookshelf` / `with height: 900 mm`. Took: everything is inherited, including the rules and material, and the gap is re-solved (393 mm, which still passes).

### keepsake-box.3d

21. `part body: a box`. No size is given. Took: it is deduced from the hollow plus walls, giving 218 x 138 x 89 mm. The body's size is nowhere stated outright.
22. `cut hollow: a box, ...`. "hollow" is a name for material removed, not a part. Took: subtraction from the body.
23. `it is wall inside the body's left, right, front, back and bottom`. "wall" is the size name used as a distance, so the sentence reads oddly at first ("it is wall"). Took: each listed face of the hollow is 9 mm inward from the matching body face.
24. `part lid: a box, wall high`. Width and depth come only from the "level with" line. Took: 218 x 138 x 9.
25. `hinged to the body: about the body's top back edge, its front moving up`. The hinge is at the body's edge, which the lid's back bottom edge coincides with. Past 90° the lid's thickness swings slightly behind the body. Took: a zero-thickness hinge on that edge.
26. `called opening, from 0° to 100°`. 0° is presumably closed, and no default is given for drawing or for derived models. Took: 0° closed, and derived models use it.
27. `part knob: a ball, 16 mm across`. "across" is taken as diameter.
28. `it touches the middle of the lid's front`. (a) Outside the lid, touching at one point, centre 8 mm in front. (b) Centred on the face, half sunk in. Took (a). "middle" is taken as the centre of the 218 x 9 face, so the ball sticks out 3.5 mm above and below the lid.
29. `fixed to the lid`. A single point of contact held rigidly. Took: it moves with the lid; no joining hardware is implied.
30. `no parts overlap, at every opening`. Touching (including the knob's point contact) could count as overlap or not. Took: only shared volume counts.

### taken-apart.3d

31. Lines 10-12 and 24-25 run one definition into the next with no blank line (`because: a saw does not need it` / `table Boards ...` / `transformation Cut away`). Took: indentation and the opening keyword separate them.
32. `one row for each size and material of part`. Size could be the sorted set of three dimensions, or dimensions by direction. Took: sorted, so orientation and grain are ignored.
33. `long, wide, thick: its sizes, largest first`. "wide" here is not the left-to-right "wide" of the part files. Took: simply the middle dimension.
34. `made of: its material`. Name only, or name and density. Took: name only.
35. `count: how many parts are of that size and material`. Clear, but row order and units are not given anywhere for the table.
36. `table Boards for the bookshelf: Cut list, from Bookshelf`. Took: the base model, not Low bookshelf. The name is found in another file without any import line. The same applies to `from Keepsake box`.
37. `surface knife: a plane`. No orientation or facing is defined, so "in front of" has no meaning for a general plane. Took: a vertical plane facing front.
38. `each part is cut by everything in front of the knife`. (a) The whole half-space in front of the knife is removed from every part. (b) Each part is cut using whatever other objects lie in front. Took (a).
39. `each surface the knife makes is marked as a cut surface`. How it is marked or shown is not said. Took: a label only.
40. `kept: what is behind the knife, where it is, and what it is made of`. "where it is" means positions are unchanged. Hinge, fixing, ranges and "must hold" rules are in neither "kept" nor "left out". Took: unknown whether the cut model can still be opened.
41. `with knife: halfway between the body's front and back`. Fixes position but not tilt or which side is front. Took: parallel to the front and back, removing the front half.
42. `model Box, cut away: Cut away, from Keepsake box`. The commas and colon are part of both the name and the syntax. "Box" is also not the source's name ("Keepsake box"). Took: the model's name is "Box, cut away".
43. `the first part stays where it is`. First declared, first placed, or largest. Took: first declared (body).
44. `each other part moves by distance away from the part it was placed against`. "placed against" is not a phrase the part files use. Took: the part named in its "touches" line (lid to body, knob to lid). For a part with several touching faces, or placed only by "level with" lines, the reference would be unclear.
45. `... moves by distance ...`. 60 mm of movement, or a resulting 60 mm gap. These agree here because the parts start in contact. Took: movement of 60.
46. `straight out from where they touch`. For the knob the contact is a single point. Took: forward, along the normal of the lid's front face.
47. `a part placed against one that moves goes with it, and then moves away from it`. Took: the knob goes up 60 with the lid and then forward 60.
48. `kept: the parts, their shapes, and which way each faces`. The hinge, "fixed to" and rules are in neither list. Took: the result is a static arrangement.
49. `left out: what touches what` / `because: the gaps are there to show it`. "it" could be "what touched what" (the gaps reveal the joints) or something else being shown, which reads oddly as a reason for leaving that very thing out. Took: contact is deliberately broken, and the gaps let a viewer see how the parts fitted.

### water-molecule.3d

50. `point O` / `point H1: bond length from O`. No position or direction is given. Took: the shape is fixed but orientation in space is arbitrary.
51. `the angle between bond 1 and bond 2 is bond angle`. Took: the 104.45° angle at O, not the 255.55° reflex angle. The plane of the molecule is left free.
52. `zone oxygen: a ball, 304 pm across`. A "zone" may or may not be a part (for overlap, materials or volume). Took: a region of space, not a solid part. 304 and 240 are diameters.
53. `about: ... the room each keeps from others`. "others" could mean other molecules or the other atoms here. Since these zones overlap each other, I took: other molecules' atoms.
54. `volume whole: oxygen, hydrogen 1 and hydrogen 2 joined`. (a) "volume" as a solid region formed by union. (b) A grouping that keeps the three separate. It could also be misread as a numeric volume. Took (a). `oxygen` and `hydrogen 1` drop the word "zone" used when declaring them.
