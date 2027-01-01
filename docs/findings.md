# Findings

What the work has taught, with the evidence. Newest last.

## F1. An engine of flat facets is not enough on its own

[Manifold](https://github.com/elalish/manifold) makes round things out of flat faces. A
plate with a 10 mm hole, and the gap between two 20 mm balls:

| | By hand | OpenCascade | Manifold, 32 sides | 128 sides |
|---|---|---|---|---|
| Volume, mm³ | 31214.60 | 31214.60 | 31219.64 | 31214.92 |
| Gap, mm | 3.2164 | 3.2164 | 3.4464 | 3.2285 |

A pin that exactly fits a hole overlaps it by 0.47 mm³ when the facets of the two are
half a step apart. OpenCascade is right here, and writes a hole to a STEP file as a
cylinder. Manifold is the faster, and is kept for quick checks (G4). Pinned in
[engines.test.ts](../by-hand/engines.test.ts).

## F2. Far from the origin, an engine can be wrong and say nothing

Two 1 mm cubes that overlap by half: Manifold gives the right answer 4 km from the
origin. At 10 km it gives no overlap, and no error. So each model has its own space and
is measured there (G11), and an important check uses a second engine.

## F3. Numbers written from the text alone are not to be trusted

The first sketch of the keepsake box said it was 98 mm high: body and lid. Built by hand
it is **101.5 mm**. The knob is taller than the lid is thick, and stands 3.5 mm above it.
This is why every number in an example is checked by building it.

## F4. Relations often have more than one answer

Four bars in a loop (90, 40, 100 and 80 mm) with the crank at 60° close in two ways. The
lamp reaches its reading place with its elbow high or low, both within its joints' limits.
A belt goes tightly round two pulleys crossed or uncrossed. None is a special case. So "is
there another answer?" has to be asked every time, and a solver that returns the first
one it finds is not enough.

## F5. The first examples need less solver than expected

With the way each part faces settled, the relations of seven of the ten examples are linear
in position and size, in three separate directions, at least until a joint turns. That can
be solved exactly, in fractions, with nothing lost to rounding. The lamp's pose, the belt's
length and the molecule's angle need more.

## F6. A new reader can read the notation, and finds what its author cannot

[Reading trial 1](../trials/reading-1/results.md): 61 of 62 answers right. The gain was in
the lines with two readings, of which one gave a different size (the belt) and one showed a
transformation that had no meaning for most models (`Pull apart`).

## F7. A joint's limits can let parts collide, and nobody asked

Folded up, the lamp's shade goes into its base, inside the limits stated for its joints. The
example does not claim otherwise, and it was found only by trying. So the tool says where it
looked for overlaps, and where it did not ([model.md, section 6](model.md#6-joints-and-poses)).

## F8. A mirror image satisfies every relation

Read the armchair with left and right the other way about, and every relation and every
check still holds: it is the same chair in a mirror, with the book pocket on the wrong arm.
So no check can find this mistake. That is why whose left it is has to be said or told
([model.md, 4.1](model.md#41-whose-left-viewpoints)), and why the view writes left and right
on the floor. Pinned in [examples.test.ts](../test/examples.test.ts).

## F9. The tool found the author's mistake at its first reading

The first text of the armchair said `its left is width left of the left arm's right`, which
is the wrong way round. It was read once by its author and looked right. The prototype said
that the seat was −750 mm wide. A sign that comes out wrong is told first, and alone,
since most of what follows from it is not worth reading.

## F10. What is wrong has many consequences, and one cause is worth telling

One missing relation left a size and four shelves open, and the first version told all five.
One unit left out was told three times. Now a relation that is missing is taken as given once
it has been told, so that what only follows from it is not told as well, and a line that
fails only because an earlier one did says nothing. Each of the 28 broken texts in
[broken.test.ts](../test/broken.test.ts) is told at its cause.

## F11. Agents can write it, and on boxes are no more accurate with it than with CadQuery

[Comparison 1](../trials/comparison-1/results.md): six agents, six things. All six ended with
every part in its place at every size, on both sides. The smaller model took about 1.8 times as
long with this notation. The things were too easy to tell the two apart, and nothing here
is a reason to choose this for accuracy. That is still to be shown, on harder things.

What did differ is who finds a description that contradicts itself. Here the tool refuses it, with
the lines and the amount. In CadQuery the first drafts of two of three builders hid it in a sum,
and it came out because the builders took care to say so.

## F12. "Sound" says less than it sounds like

Steps with nothing under them, and a table resting on its rails with its legs in the air, are
sound: everything is settled, and nothing overlaps. Two of three builders pointed at this. A
model can now ask for it, `no parts float` (G17), and it is for the author to ask (G18).

## F13. Most of a hinge needs no engine

A quarter turn of a box is a box, so the Keepsake box at 90° is worked out exactly, as everything at 0° is.
For the angles between, two boxes are apart if one of 15 directions shows them apart, and
a box with a box cut from it is a few boxes. So the tool's own geometry answers for every shape it
reads so far, in a page of 670 KB with no engine in it. This ends with the first cylinder that is cut or
turned. The interface is there for that ([engine.ts](../src/engines/engine.ts)): solids go in as they
are described, and only numbers come back.

## F14. A second engine costs little, and was put to use at once

Manifold looks at the same 200 pairs of turned parts in under a tenth of a second. It can only
say that two parts share space, not how deep, and its balls have flat faces, so what it is asked has
to allow for that. OpenCascade was already the judge in the tests, so three engines now agree on 60
pairs of solids turned at random.

## F15. The author's sums were wrong again, and the tool's were right

Three numbers written for tests of this slice were out: how far a door reaches, how deep a tin is
with its lid up, how high the lid of the box goes. It is highest at 88° and not at 90°, since
the knob is then right above the hinge line. All three came out at the first run.

## F16. A tool that keeps silent lets a file say less than its author knows

[Comparison 2](../trials/comparison-2/results.md): all five builders on our side found that the cabinet's doors go into its
walls past 90°, and wrote it in their notes. Four of their five files say "sound". Three had looked from outside, with `--at`,
which leaves nothing in the file. One had the check in it, saw it fail, and took it out. A check that is asked for tells
the one who asks, and not the next one to open the file. The range of the hinge is in the file either way.

`--at` itself had the overlap in a line far down, under a headline that said "sound". The headline tells it now.

## F17. With the smaller model, a check that is one line gets written

Of the faults that show only when something turns, the smaller model found six of six with ours and one of six with
CadQuery. With ours it is a sentence, `no parts overlap, at every left angle`, and both had it in their first drafts. In
CadQuery it is a loop to be written, and one of two wrote it, for one thing of two. The larger model wrote the loop, and did
as well with either. The sheet for ours shows the sentence and the other sheet has nothing like it, so part of
this is the sheet's.

## F18. First drafts fail on few sentences, and the same ones

33 of the 39 marks that the four builders' first drafts lost are drafts that could not be read, for six small things. None
was a sentence with two readings: each had one, and was not the way it is said here. All were put right from what the
tool said, which now gives the sentence to write.

## F19. Movement can be looked at without steps, and with all hinges at once

Up to comparison 2 each hinge was turned by itself, a degree at a time, with the others at 0°. So a collision that needs two hinges
turned was not seen, nor one between two steps. Two ways to see them were tried, and the second is now in the tool (G22).

**The space swept.** Everything that a part passes through, as one solid. For the cabinet's door it is right: 507 mm³ in the
body, the same as the door itself at its worst, in under 0.1 s. Two parts that both move need care. Seen from the
room, the sweeps of the screen's panels 1 and 3 share 23 million mm³, and yet the panels never
meet, since both ride on the same first hinge. Seen from panel 1, they share nothing. So a sweep has to be made for each pair, as seen
from one of the two. Then it is right for hinges that turn independently. It would be wrong if one drove another.
It says that two parts can meet, and not at which angles.

**A search by halving.** Take all the angles between two parts at once, at the middle of their ranges. If the parts are
further apart there than any point can move to the ends of the ranges, the whole of it is clear. If not, halve it and
look at each half. What is left at the end is either a collision, with its angles and depth, or a proof that nothing goes
deeper than a depth chosen beforehand. It needs that depth, since a door touches its cabinet all the time.

As tried, it took how far a corner can move, whichever way. In the tool it takes how far a corner can move *towards the other part*. A
door that turns on its cabinet's edge moves far, and not towards it, so on the screen it is 60 times faster and 50 times finer:

| Every pair of parts | Hinges | As tried, to 0.1 mm | In the tool, to a millionth of the size | |
|---|---|---|---|---|
| Tool-box, chest, Keepsake box | 1 | 0.1 to 0.3 s | 0.01 to 0.02 s | Nothing |
| Wall cabinet | 2 | 0.01 s | 0.02 s | Both doors into the body, 0.68 mm at 110° |
| Screen | 3 | 6 s | 0.1 s | Panel 3 into the post, 30 mm; the knob into panel 1, 5 mm; **no other pair, at any combination** |

Against 150 angles picked at random, on each of 3,044 pairs in random chains of up to three hinges, it missed nothing, and in 169 pairs only the
search found the collision. In 17 it could not say how deep at the worst, and said "at least". The search is the better check: it gives the
angles, needs no second engine and so works in the page. The swept space is the better thing to see and to keep clear, such as the room that a door
needs.

## F20. Two ways to the same number find what one does not

The search and the tool's own engine each work out how deep two parts are in each other. Where they differed, on chains made at random, the
engine was wrong, in two ways, and had been since slice 2. After a quarter turn it told how thick the shared space is, and not how far it is to
get out. And it cut a hollow part into other boxes once that part had been turned, so its depth jumped at 90°. Neither changed whether
something overlaps, only how deep it was said to be.

## F21. A full engine can be wrong and say nothing, and a second one shows it

OpenCascade makes the Shelf bracket to about one part in ten million, and what is only drilled and arched to 15 digits. Then
it was given some 1,200 parts made at random, of a box and one to four boxes, balls and cylinders. Six came out wrong with no error, some by half of their
volume and more, and two with a volume below nothing on the way. Counting random points showed which engine was right. The causes:

- A cylinder or a ball that only just touches a flat side, or whose edge lies along one, in four of them. Its own test, which has to be asked for, finds these.
- Joining the faces of a ball up again, to tidy them, in two. Without the tidying they are right.

Asked to round an edge, it also rounds whatever goes on from it without a corner, and does not say so. At an edge that ended at a round
hole it once added where it should have taken away, and its own test found nothing wrong. So now its test is put to every step, a second try
is made without the tidying, what a rounding adds or takes is held against what it should be, and an edge that does not end squarely is refused. After that, on some 330 more parts with roundings, the two
engines agreed on every one that was made ([test/engines.test.ts](../test/engines.test.ts)). About one part in 200 is refused that could be made.

Manifold was the second opinion, and it was wrong once too, or rather what was written for it here: it filled a rounding straight through a slot. Our own surface of a part made of boxes was
wrong as well, by a factor in one term, on every part tried. No test had asked for it. Three ways to the same number found all of this.

## F22. What a full engine costs in a page

| The page of the Shelf bracket | |
|---|---|
| Size | 11.1 MB, and 0.7 MB for a model of boxes, which needs no engine |
| Ready after | 1.9 s, in Chromium |
| After a change of a size | 0.2 to 0.3 s, of which the second opinion is 0.1 s |

So the engines are put in only where the model needs them. OpenCascade comes under the LGPL 2.1 and Manifold under the Apache License 2.0, and both
go into such a page with their engine.

An engine says how far apart two solids are, and 0 when they touch, along an edge or at a point too. It does not say whether a face lies against a face, which is
what `touches` and `no parts float` need. Moving one of them a thousandth of a millimetre each way and asking what they then share does. A peg in its hole
and a roller on a plank link, and a box edge to edge with another does not, as with boxes alone.

## F23. Roundings that meet at a corner

Tried on a box of 40 x 30 x 20 mm by two ways: OpenCascade rounding all the edges at once, and what is outside each arc taken away by itself.

| | At once | Each by itself |
|---|---|---|
| Two edges at a corner, 8 mm | 23,087.669 mm3 | the same |
| Two, by 8 mm and 4 mm | 23,363.83 mm3 | the same |
| All round the top, 5 mm | 23,296.829 mm3 | the same |
| Three at a corner, 8 mm | 22,849.604 mm3 | 22,881.445 mm3 |

So the question that was open, a crease or a blend, is one for three edges only. With two there is a crease either way. With three of one radius,
rounding at once leaves an eighth of a ball, to all the digits of the sum by hand.

Asked for the top front edge and then for the top left one, OpenCascade gives 22,849.604: it goes on along the first arc and rounds the upright edge as well, and does not say so.
So the prototype asks it for all the edges of a step at once only where no earlier rounding is in the way, and otherwise takes away what is outside each arc by itself.
What it gives back is held against the volume that it should have.

Manifold makes the same from quarter prisms, rings and balls. On some 290 random boxes, hollows and posts with one to four
roundings each, the two engines agreed on every one that was made. The trials found two faults in our own rules, a rim and a floor in one step, and a foot that already went round the corners. Both
were refusals of what can be made, and both are mended.

## F24. What the engine makes of other primitives

Tried once each, and held against a sum by hand where there is one.

| Right, to at least six digits | |
|---|---|
| Pushed | an outline of lines and an arc; tapering to half; twisted by 90° |
| Spun | a cone, a ring, a quarter turn |
| Carried along a path | a pipe with a bend, a coil of five turns |
| Drawn over | a square to a smaller square, straight between |
| Done to a box | hollowed out, bevelled, mirrored |
| A surface given by 16 points | its height in the middle, and the volume under it |

Three came out sound, and not as one would work them out, because what was asked for has more than one answer:

- **An edge rounded by 2 mm at one end and 8 mm at the other.** With the radius growing evenly, and an arc at every cut across, 240.4 mm3 goes. The engine takes 246.7.
- **Three circles, "smooth between".** Its volume is 4,350.9 mm3. With a parabola through the three it would be 4,356.3.
- **A corner between three roundings of 5, 3 and 8 mm, each stopped 12 mm short of it**, filled by a surface tangent to all six neighbours. With four settings, all taken from the ones it offers:

| Setting | Area | Nearest to the sharp corner | Out of tangent by |
|---|---|---|---|
| Degree 3, 15 points | 231.82 mm2 | 4.72 mm | 0.021° |
| Degree 3, 30 points | 231.74 mm2 | 4.72 mm | 0.012° |
| Degree 4, 15 points | 209.63 mm2 | 6.94 mm | 0.008° |
| Degree 2, 10 points | 235.91 mm2 | 4.50 mm | 12.1° |

The first three are tangent for any use, and two of them differ by more than 2 mm. So a blend has to be defined by the language, and not left to an engine.

## F25. Outlines: what is exact, and what an engine gets wrong in silence

- **An arc needs no root.** It is settled by its two ends and the way it goes at one. If those are fractions, its middle is one too. So the solver for distances is
  enough, and lines can be related to sides of other parts like any place. Only one thing is not a fraction: how far an arc bulges past a slanting line between its
  ends. It is taken to 12 digits, and the report says so.
- **OpenCascade measured worse than it was said to.** Volumes were told as right to one part in a million. Where two round things cross, its usual way of
  measuring was out by up to 27 in a million: a round hole of 38 mm through a post of 40. The shape was right, and it was looked at in too few places. This was so since the Shelf bracket, whose own
  numbers it did not reach. Asked for one part in a million, it was out by 66, on spun arcs, which the usual way has right. Asked for one in a million million, it is out by less than
  one in a thousand million on both. The formulas are in [test/engines.test.ts](../test/engines.test.ts).
- **The second engine found what the first did not say.** Two arcs that touch at a corner with no angle between them: OpenCascade made something, without a word, and Manifold something else. Such a
  corner is refused now.
- About 3,500 outlines drawn at random agree with formulas to one part in a thousand million, and the two engines with each other as far as flat faces allow. That an outline crosses itself was held against a
  slow and simple count, which found one fault of ours: two arcs that make a whole circle were refused.
- **Flat faces are a poor second opinion on what is spun.** For the Tumbler they allow 0.2 %, and for the Shelf bracket 0.03 %. A fault smaller than that is not found by it. The formulas are
  what holds here.
