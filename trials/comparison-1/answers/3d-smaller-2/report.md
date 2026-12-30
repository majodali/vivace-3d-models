# What the builder said at the end

All six done. I used a .3d extension to match sheet.md.

Results on final/: table, chest, steps, sofa, tv-stand are sound, and stay sound at changed sizes. bookcase is a contradiction (80 + 5x22 + 4x400 = 1790, not the 1800 given). It is kept as written; notes.md lists three fixes, one tested.

What was unclear or in the way in sheet.md:
- expect "overall:" rejects size names ("needs three lengths"); only literal numbers work, so expect ties to the default sizes.
- No way to say equal heights (drawer fronts); I used a worked-out size.
- Position of the whole model is only the origin rule; the sofa overall was measured from that origin, which the notation does not explain.
- Nothing flags floating parts (steps treads and landing have no support).
- --with needs each "NAME: AMOUNT" as one quoted argument; "width:1200 mm" gives the usage text.

What I got wrong first, found by running:
- Sofa expect said 2600 wide; the side table projects 400 beyond the right arm, so the overall is 3000. Fixed.
- TV stand shelf was a fixed 360 deep, which overhangs when depth is changed to 350; the tool still said sound. Changed the shelf to depth minus 40 (my decision, flagged in notes).
