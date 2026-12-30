# Reader report

## 1. What each file describes

- **belt-drive.3d**: Two parallel-axis pulleys (40 mm and 80 mm across, 12 mm long) side by side at the same height, with a 610 mm belt tight round them, the shaft spacing following from the belt length.
- **desk-lamp.3d**: A posable desk lamp with a heavy steel base, a short post, two hinged arms (320 and 280 mm) with aluminium tubes, and a hollow conical shade, plus one named pose and a balance requirement.
- **shelf-bracket.3d**: A one-piece steel L-shaped bracket (60 wide, 50 deep, 40 high, 5 thick) with an arched top, two vertical bolt holes in the foot, one horizontal fixing hole in the upright and a rounded inside corner.

## 2. Answers

**B1. 26.46 mm** above the underside of the foot (21.46 mm above the foot's top face).
How: the arch has radius 40 and its axis is at height 40 - 40 = 0, so at 30 mm off centre the height is sqrt(40² - 30²).

**B2. 36 mm.**
How: 60 - 12 - 12; both axes are 15 mm from the front.

**B3. 6.8 mm** across.
How: 6.6 + 0.2.

**B4. None of the four on its own.** Only the finished bracket can be picked up.
How: I read foot and upright as merged into one solid, the arch as a trimming volume and the bolt holes as removed material.

**B5. The belt length (610 mm), together with the two pulley diameters. The axes are about 209.8 mm apart.**
How: open (uncrossed) belt of zero thickness, solving 610 = 2·sqrt(C² - 20²) + 60π + 40·asin(20/C). The wrap on the small pulley is then about 169°, so the 120° requirement holds. A crossed belt would give about 201.8 mm.

**B6. 600 mm straight in front of the shoulder, level with it** (0 mm above, 0 mm sideways).
How: 320 + 280, taking bend as measured from the lower arm. The text does not state this. If bend were measured from vertical, the answer would be 320 mm in front and 280 mm above.

**B7. 190 mm.**
How: base 20 + shoulder 30 + head 250 = 300 mm to the head, less the shade's 110 mm height, with its axis vertical.

**B8. The pose would have two solutions, both within the hinge ranges.**
- Elbow high: lean about 5.1°, bend about +99.1°, tilt about +104.2°. The elbow is about 29 mm in front of the shoulder and 319 mm above it.
- Elbow low: lean about 95.3°, bend about -99.1°, tilt about -3.8°. The elbow is about 319 mm in front of the shoulder and 29 mm below it (about 21 mm above the base's bottom).

The head and shade would be in the same place in both, so B7 stays 190 mm.
How: two-link triangle with a head offset of 300 forward and 250 up. The tilt signs depend on the reading of the tilt direction noted below.

## 3. Lines that could be read two ways or left something to guess

### belt-drive.3d

1. `line belt: drawn tight round the small pulley and the large pulley, in the middle plane`
   - Readings: (a) open belt, outside both pulleys; (b) crossed (figure-of-eight) belt, which is also tight round both.
   - Taken: (a). This changes B5 (209.8 against 201.8 mm).
   - The belt is a "line", so I also gave it no thickness and measured its length on the pulley surfaces. A real belt's pitch line would give a different spacing.

2. `shaft distance: worked out`
   - It does not say from what. I inferred it from "its length is belt length", the only condition that can fix it. "Shaft" appears nowhere else, so I took shaft distance to mean the distance between the pulley axes.

3. `its axis is shaft distance right of the small pulley's axis`
   - Readings: (a) the horizontal offset only, with height set separately; (b) the whole distance between the axes, in a generally rightward direction.
   - Taken: (a). The next line makes them equal.
   - "Right" assumes a viewer looking from the front. This is nowhere stated.

4. `its axis is level with the small pulley's axis` and `its front is level with the small pulley's front`
   - "Level" could mean same height, or flush/coplanar in whatever direction applies.
   - Taken: same height for the axes, and same front-to-back position for the front faces. So one word covers two different directions.

5. `part small pulley: a cylinder, 40 mm across, 12 mm long, lying front to back`
   - "Lying front to back" could describe the axis direction (taken), or how the flat faces are arranged.
   - "Across" was taken as diameter. No grooves, flanges, bore or material are given.

6. `surface middle plane: a plane, halfway between the small pulley's front and back`
   - "Surface" appears to be the kind of element and "middle plane" its name. It could also be read as the name "surface middle plane".
   - The orientation is not stated. I took it as parallel to the pulley faces, 6 mm behind the front.

7. `the belt lies against at least 120° of the small pulley`
   - Taken as the angle of wrap (contact arc) about the axis.

### desk-lamp.3d

8. `hinged to lower: about the elbow, its end moving to the front` with `called bend, from -150° to 150°`
   - Readings: (a) bend is relative to the lower arm, 0° being in line with it, and the upper arm is carried along as lean changes; (b) bend is the upper arm's angle from vertical, independent of lean.
   - Taken: (a). This changes B6 and the bend and tilt values in B8.
   - The line "straight up from the elbow" sits equally well with either. The reason given for "bend is more than 0°" (elbow high or low) also works under both, so it does not settle it.

9. `line upper: upper arm long, straight up from the elbow` (and the same for `lower`)
   - Readings: (a) the position at zero angle, which the hinge then changes; (b) a permanent condition that the arm is vertical.
   - Taken: (a). Reading (b) would contradict the hinge.

10. `hinged to the base: about the shoulder, its end moving to the front`
    - No hinge axis direction is given. I inferred a horizontal left-right axis, so that all motion is in one front-to-back vertical plane with no swivel.
    - "Its end moving to the front" gives the positive sense. "Front" is never defined for the lamp.

11. `hinged to upper: about the head, its bottom moving to the front`
    - The shade's bottom hangs below the pivot, while an arm's end is above it. So "bottom to the front" turns the opposite way from "end to the front".
    - Readings: (a) literal, giving tilt = lean + bend for a level shade; (b) positive tilt turns the same way as lean and bend, giving tilt = -(lean + bend).
    - Taken: (a). It affects the sign of tilt only.
    - It is also implicit that the shade is carried with the upper arm's rotation, as in item 8.

12. `point shoulder: 30 mm above the middle of the base's top`
    - Clear enough. I assumed the shoulder is fixed to the base, though only the hinge line implies it.

13. `part post: a cylinder, 16 mm across, from the middle of the base's top to the shoulder`
    - No "fixed to" line, unlike the tubes. I assumed it is rigid with the base and does not lean with the lower arm.

14. `part lower tube: a cylinder, 12 mm across, along lower`
    - "Along" could mean coaxial and exactly the line's full length (taken), or merely parallel to it or on part of it. Solid, not hollow, despite "tube".

15. `part shade: a cone, 60 mm across at the top, 140 mm across at the bottom, 110 mm high, standing`
    - A "cone" with two diameters is taken as a truncated cone with flat ends.

16. `cut inside: a cone, 56 mm across at the top, 136 mm across at the bottom, 108 mm high, standing`
    - "Cut inside" was taken as "remove this volume from the shade", leaving an open bottom and a 2 mm closed top. "Inside" could also be read as the name of the cut or as a kind of operation.

17. `may overlap: post, lower tube, upper tube, shade`
    - Readings: (a) any pair among the four may overlap; (b) only the pairs at actual joints.
    - Taken: (a). The base is not listed, so I assumed it may only touch.

18. `the head is 300 mm in front of the shoulder` / `the head is 250 mm above the shoulder`
    - Readings: (a) horizontal and vertical components (taken); (b) each a straight-line distance, which the two lines could not both be.
    - No sideways offset is stated. I took it as zero, since the hinges cannot produce any.

19. `the shade's bottom faces down`
    - Readings: (a) exactly downward, axis vertical; (b) generally downward, which would leave tilt undetermined.
    - Taken: (a). B7 depends on it.

20. `bend is more than 0°`
    - Listed among the pose conditions. It works as a choice between solutions rather than a value. Its "because" says elbow "high or low" but not which one bend > 0 picks. I worked out that it picks high.

21. `the middle of mass is above the base, at every lean, bend and tilt`
    - "Middle of mass" was taken as the centre of mass of all the parts including the base.
    - "Above the base" was read as horizontally within the base's 80 mm radius, not merely higher than the base.
    - "Every" was taken as all combinations across the full ranges, including ones where the arm or shade would pass through the desk or the lamp itself. No desk or collision limit is stated.
    - On a rough estimate the requirement holds (at most about 56 mm off centre).

### shelf-bracket.3d

22. `thick: 5 mm`, used as `thick high` and `thick deep`
    - Read as the named size "thick" substituted for a number. On first reading it looks like adjectives.

23. `add upright: a box, thick deep, 40 mm high`
    - No width is given. I got 60 mm from "left, right ... level with the foot's".
    - Because the bottoms are level, 40 mm is the total height including the foot, not 40 mm above the foot.

24. `its left, right, back and bottom are level with the foot's`
    - "Level" here means flush, including the vertical faces (compare item 4).

25. `keep within arch: a cylinder, 80 mm across, lying front to back, endless`
    - "Keep within" was taken as intersect: discard everything outside the cylinder. "Arch" is the name of that volume.
    - Whether it also limits features added later (the 4 mm rounding) is open. I applied it only to what came before. It makes no practical difference here.
    - Only left-right position and top height are given. Front-back position does not matter because it is endless.

26. `its top is level with the upright's top`
    - Taken as the highest point of the curved surface at the untrimmed upright's top height of 40 mm. After trimming, only the centre of the upright reaches it.

27. `cut bolt hole {side}, for side in left, right`
    - Read as two holes, "bolt hole left" and "bolt hole right".

28. `its axis is 12 mm inside the foot's {side}` / `... 15 mm inside the foot's front`
    - "Inside" was taken as measured perpendicularly inward from that face to the axis, not to the hole's wall.

29. `allowance: 0 to +0.2 mm across`
    - Taken as a diameter tolerance on the bolt holes only, going by its indentation. No allowance is given for positions, the fixing hole or anything else.

30. `cut fixing hole: a cylinder, 8.4 mm across, lying front to back, endless`
    - "Endless" means it goes through everything in its path. At 25 mm up it meets only the upright.

31. `round the edge where the foot's top meets the upright's front: 4 mm`
    - "4 mm" could be a radius (taken), a diameter, or a setback for a chamfer-like treatment.
    - "Round" is a verb (make rounded), but could first be read as "around the edge".
    - This is an inside corner, so rounding it adds material. The text does not say so.

32. `each bolt hole's side is at least 8 mm inside the foot's left, right and front, at every allowance`
    - "Side" means the hole's wall here, while `{side}` above means left or right.
    - Readings: (a) every hole against all three faces; (b) each hole against its own side and the front.
    - Taken: (a). It holds either way (smallest margin 8.6 mm).

### questions.txt

33. `B1 . How high is the bracket at its left edge, at the back?` does not say from where. I measured from the foot's underside and gave the other figure as well.
