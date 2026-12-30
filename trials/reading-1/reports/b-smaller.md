# Reader report (trial b, reader: smaller model)

Files read: shelf-bracket.3d, belt-drive.3d, desk-lamp.3d, questions.txt. Nothing else was opened. Python was used for arithmetic only.

## 1. What each file describes

- **shelf-bracket.3d**: a steel angle-shaped shelf bracket with a 60 mm foot, a 40 mm upright at the back, an 80 mm arch trimming the top, two 6.6 mm (with allowance) bolt holes and one 8.4 mm fixing hole, and a 4 mm rounded inner corner.
- **belt-drive.3d**: two parallel pulleys (40 mm and 80 mm across, 12 mm long) with a 610 mm belt drawn tight round both in a middle plane; the shaft distance is not given and is to be worked out from the belt length.
- **desk-lamp.3d**: a desk lamp on a 160 mm steel base, with a 320 mm lower arm and a 280 mm upper arm hinged at a shoulder and an elbow (lean and bend), a cone shade hinged at the head (tilt), tubes along the arms, and a pose reading that places the head 300 mm in front of and 250 mm above the shoulder.

## 2. Answers

**B1. Height of the bracket at its left edge, at the back: about 26.5 mm.**
Line used: `keep within arch: a cylinder, 80 mm across ... its top is level with the upright's top` together with `add upright: a box, thick deep, 40 mm high`. The arch is a circle of radius 40 mm centred at x = 30 mm, z = 0 (the axis is at height 0 because 40 mm axis-to-top equals the upright top at 40 mm). At x = 0 the circle is at z = sqrt(40² − 30²) = 26.46 mm. Python confirmed 26.457.
Assumptions: the upright is 40 mm tall from the floor (see gap G2), and "keep within" trims everything (see gap G4).

**B2. Distance between the axes of the two bolt holes: 36 mm.**
Line used: `its axis is 12 mm inside the foot's {side}`, with foot 60 mm wide. Left axis at x = 12, right axis at x = 48, so 36 mm. Both holes are 15 mm inside the front, so the separation is along the left-right direction only.

**B3. Widest finished bolt hole: 6.8 mm across (diameter).**
Line used: `cut bolt hole ...: a cylinder, 6.6 mm across ...` and `allowance: 0 to +0.2 mm across`. 6.6 + 0.2 = 6.8 mm. Read as diameter because the text says "across" throughout (see gap G6).

**B4. Things you could pick up when it is made: none of the four on its own; the only part the text defines is `bracket`.**
Line used: `part bracket:` followed by `start with foot`, `add upright`, `keep within arch`, `cut bolt hole {side}`, `cut fixing hole`, `round the edge ...`. The foot and the upright are the material that is added to the bracket. The arch is a region that restricts material (keep within). The bolt hole is a removal. So the only thing that could be picked up is the bracket. If the question means "which of these add material", the answer is foot and upright. The text does not use the phrase "pick up", so I read it as "separate physical part" (see gap G7).

**B5. What decides the spacing: the belt length (610 mm) together with the two pulley diameters. The shaft distance is about 210 mm (209.8 mm, centre to centre).**
Lines used: `belt length: 610 mm`, `shaft distance: worked out`, `line belt: ... its length is belt length`. I took the belt as an open (uncrossed) belt tangent to both pulleys, on their outside surfaces (radii 20 and 40 mm). Solving 2·sqrt(d² − 20²) + 40·(π + 2φ) + 20·(π − 2φ) = 610 with φ = asin(20/d) gives d = 209.8 mm. The belt then wraps 169.1° of the small pulley, so the `must hold` line (at least 120°) is met. If the belt were crossed, the same arithmetic gives 201.8 mm. The text says "tight" but does not say crossed or open (see gap G8).

**B6. Lamp with lean 90° and bend 0°: head is 600 mm in front of the shoulder and 0 mm above it.**
Lines used: `hinged to upper: ... called bend` (bend is measured relative to the lower arm, see gap G9), `line lower: lower arm long, straight up from the shoulder`, `line upper: upper arm long, straight up from the elbow`. With lean 90° the lower arm lies horizontal toward the front (320 mm). With bend 0° the upper arm continues in the same line (280 mm). 320 + 280 = 600 mm. Consistency check: at lean 0 and bend 0 the arms form one straight 600 mm line upward, which matches the "straight up" wording.

**B7. Shade bottom height above the base's bottom: 190 mm.**
Lines used: `point shoulder: 30 mm above the middle of the base's top` (base 20 mm high, so shoulder at 50 mm), `pose reading: the head is 250 mm above the shoulder` (head at 300 mm), `the shade's bottom faces down` (taken as tilt = 0, shade vertical), `110 mm high` (bottom at 300 − 110 = 190 mm). If "faces down" does not fix the tilt, the height is not determined by the text (see gap G10).

**B8. Removing `bend is more than 0°` leaves two valid poses for the same head position, so the pose reading no longer selects one.**
Line used: `bend is more than 0°` with its `because:` clause, `without it there are two answers, with the elbow high or low`. I solved the two-link geometry for the head at (300, 250) from the shoulder. The two solutions are: (a) lean 5.1°, bend +99.1° (elbow high, elbow at 318.7 mm above shoulder); (b) lean 95.3°, bend −99.1° (elbow low, elbow at 29.4 mm below shoulder). Both fall inside the lean range 0 to 100° and the bend range −150° to 150°. The line keeps (a) and removes (b). The text does not name which solution is "high" or "low" in the lean and bend values; I identified them from the elbow positions (see gap G11).

## 3. Lines I could read two ways, or that left me something to guess

**G1. `start with foot: a box, 60 mm wide, 50 mm deep, thick high`**
- Which axis is "wide", "deep" and "high" (left-right, front-back, vertical) is not stated in this line.
- Where the foot sits in space (origin, floor) is not stated. I assumed its bottom is at height 0 and that wide = left-right, deep = front-back, high = vertical.

**G2. `add upright: a box, thick deep, 40 mm high`**
- "thick deep" gives depth only. The width is not given. I took it from `its left, right, back and bottom are level with the foot's`, so width = 60 mm.
- "40 mm high" could mean 40 mm tall from the floor (top at 40 mm, my reading) or 40 mm above the foot's top (top at 45 mm). I took 40 mm from the floor, because "high" is the box's own height. The 45 mm reading would change B1 to about 31.5 mm (5 + 26.5).

**G3. `its left, right, back and bottom are level with the foot's`**
- "level with" is read as "coincident with". The bottom face is taken at height 0.
- The word "level" is also used for axes (`its axis is level with the small pulley's axis`, belt-drive) where it means "same height". I did not find a case where the two uses conflict, but they are not the same word in meaning.

**G4. `keep within arch: a cylinder, 80 mm across, lying front to back, endless`**
- "keep within" is read as intersection (material is kept only inside the cylinder). The line does not say whether it applies to the upright only or to everything built so far. The foot lies entirely inside the circle, so the foot is unaffected either way.
- "its top is level with the upright's top" fixes the axis height at 0 (40 − 40). This is read from the cylinder's top, not from its axis.

**G5. `cut bolt hole {side}, for side in left, right`**
- `{side}` is a template. I read it as two holes, one at the left and one at the right, each with the same form. The line gives no other way to vary them.
- "standing" is read as vertical axis; "endless" as unbounded length through the foot.

**G6. `allowance: 0 to +0.2 mm across`**
- "across" is read as diameter (the same word as "6.6 mm across"). If the allowance were a radius change, B3 would be 7.0 mm.

**G7. Question B4, "things you could pick up when it is made"**
- The question is not defined in the notation. I read it as "separate physical parts". The notation defines one part (`part bracket`), with features added or removed. The answer could also be read as "foot and upright", which add material. I gave both readings.

**G8. `line belt: drawn tight round the small pulley and the large pulley, in the middle plane`**
- "tight" does not say whether the belt is open (both pulleys turn the same way) or crossed. I took open. Crossed gives 201.8 mm for B5.
- The belt is taken on the outer surface of each pulley (radii 20 and 40 mm), not at a belt-thickness centreline. The text does not say.
- `shaft distance: worked out`: "worked out" does not name the method. I took it to be the solution of `line belt ... its length is belt length`.

**G9. `line upper: upper arm long, straight up from the elbow` and `hinged to lower: about the elbow ... called bend, from -150° to 150°`**
- Reading A (used): bend is relative to the lower arm, so bend 0° continues the lower arm's direction. Under this reading B6 is 600 mm in front, 0 mm above.
- Reading B: bend 0° means the upper arm is vertical in absolute terms (ignoring lean). Under this reading B6 would be 320 mm in front and 280 mm above.
- The `pose reading` and its `because:` clause (two answers with the elbow high or low) fit reading A: under reading A, the head position gives two elbow solutions as the text says.
- The sign convention for bend is taken from `its end moving to the front`: positive bend moves the upper arm's end toward the front.

**G10. `the shade's bottom faces down`**
- Read as tilt = 0 (shade axis vertical, bottom disc facing straight down). Under this reading B7 = 190 mm.
- Alternative: the line only says the bottom is the lower end, and does not fix tilt. Then the bottom height depends on tilt (300 − 110·cos(tilt)) and B7 is not settled by the text.
- "pose reading" is read as a specific pose to be used, not as a measurement or description of an observed lamp.

**G11. `bend is more than 0°` and its `because:` clause**
- The clause says "two answers, with the elbow high or low". The text does not say which of the two solutions is "high". I took the solution with elbow above the shoulder (bend +99.1°) as the one the line keeps, which is consistent with the line's own condition (bend > 0).

**G12. `cut inside: a cone, 56 mm across at the top, 136 mm across at the bottom, 108 mm high, standing` with `its bottom is level with the shade's bottom`**
- The cut cone is 108 mm high while the shade is 110 mm high, with bottoms coincident. So the cut stops 2 mm below the shade's top. I read this as leaving a 2 mm closed top; the text does not say so directly.
- "cut inside" is read as subtraction from the shade's solid.

**G13. `may overlap: post, lower tube, upper tube, shade` with `because: the joints between them are left out`**
- The reason given is about joints. I read the list as permission for these four parts to intersect each other (for example the tubes and the post at the shoulder, and the upper tube and shade at the head). The text does not say whether this permission covers the base or the arm lines.
- "lower" and "upper" are lines (arms), not parts. `fixed to lower` and `fixed to upper` are taken to mean the tubes move with the arm lines. The length of each tube (`along lower`, `along upper`) is taken to be the full arm length. The text does not state this length.

**G14. `must hold: the middle of mass is above the base, at every lean, bend and tilt`** (not asked, but read ambiguously)
- "above the base" could mean vertically above the base's top, or within the base's footprint. The text does not choose.
- The mass calculation needs the material of each part; all five parts have a `made of` line, so the calculation is possible, but the text does not give a method for combining the parts.

**G15. `round the edge where the foot's top meets the upright's front: 4 mm`**
- The line does not say whether this is a fillet that adds material in the inner corner or a rounding that removes material. I read it as an added fillet with a 4 mm radius, because the edge is the inside corner (foot top meets upright front).

**G16. `its axis is 15 mm inside the foot's front` and `front`**
- "front" is not defined by the text. I took it as the face opposite the back, with the back being the face the upright sits on. The lamp uses "front" as the direction toward which the lean and bend move, and I assumed the same direction.

**G17. `must hold: each bolt hole's side is at least 8 mm inside the foot's left, right and front, at every allowance`**
- "side" here means the wall of the hole, which is a different sense from `cut bolt hole {side}`, where "side" means left or right. I did not use this line for the answers.

**G18. General**
- No line gives the origin or orientation of any file's coordinate frame. The answers are relative to the feature each line names.
- Units: all lengths are read as mm, angles in degrees, and density as kg/m3, as written.
