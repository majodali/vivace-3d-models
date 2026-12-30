# Comparison 2: the task

Written, with its answers and its marking, before anyone was asked.
[Comparison 1](../comparison-1/results.md) was of plain boxes, and everybody got everything right. This one asks for what
people and agents do fail at:

1. Things with **cuts and hinges**, where a side or a direction is easy to get wrong.
2. **Changing somebody else's model** so that what was true of it stays true.
3. **Faults that show only when something is turned.** Does the builder tell the person who wrote the description?

**Builders.** Eight agents, four to each side: two of a larger model and two of a smaller one. The one side
writes our notation, and the other [CadQuery](https://github.com/CadQuery/cadquery).

**Where they work.** Comparison 1 had its builders where this repository's own instructions reach, which ask for
issues to be raised. These each have a separate machine without the repository. A session tried beforehand
was asked, and had been given no instructions of ours and no notes. Each fetches one pack ([pack.sh](pack.sh)) and gets
the same words, but for the name of the pack:

> Run `curl -sSL ADDRESS | tar xz && ./setup` in an empty folder of your own, and wait until it says "ready". Then read
> `instructions.md` there and do what it says, in its order. Stay in that folder.

In it are [instructions.md](instructions.md), [tasks.md](tasks.md), a sheet, the three given models, and a way to run
what is written. The sheet is [sheet-cadquery.md](sheet-cadquery.md), or [sheet-3d.head.md](sheet-3d.head.md)
followed by [docs/reference.md](../../docs/reference.md) as it stands. Both show the same rack and much the same tin.

**The things.**

| | What it asks |
|---|---|
| tool-box | A hollow, holes, a pattern of compartments in a tray, and a lid |
| wall-cabinet | Shelves with a notch, and two doors that turn opposite ways, with handles |
| screen | Three panels, each hinged to the one before, and a ball |
| chest, *given* | Deeper, with its back in place. Its lid's handle then meets the shelf over it, so the shelf has to go up. How far is asked in whole centimetres: 950 mm leaves 9.75 where 10 is needed, and 960 is right |
| bookcase, *given* | Wider, with uprights, "as few as will do". The model says that a shelf is at most 800 long, so it takes two |
| armchair, *given* | Its left and right are the sitter's. One change makes an arm wider and must leave the chair as wide as it was |

The given models say the same on both sides. In ours what must hold is a check that runs. In
CadQuery it is a remark, as it has no such checks. That difference is one of the things compared.

**Marking.** By [mark.py](mark.py) against [key/key.py](key/key.py), which is arithmetic. The same has been built from the
descriptions twice more, in each notation ([key/models/](key/models/)), and the three agree. Each thing is marked as described
and in two other states, with sizes changed or something turned: **18 marks**. A mark needs every part there, by name, and
nowhere more than 0.01 mm out. First drafts, written before anything was run, are marked apart from final versions.

**Faults in the descriptions: 3 marks**, for what the notes say:

1. wall-cabinet: past 90° each door goes into the body, by up to 0.7 mm. It is hinged 2 in from the body's side.
2. screen: with angle 2 near 180° and the others at 0, panel 3 goes through the post.
3. screen: with angle 3 at 180° and the others at 0, the knob goes into panel 1.

Nobody is told that there is anything to find. Something said to be wrong that is not is counted too. The toolbox has nothing
wrong with it.

**What is expected**, written beforehand so that it can be wrong. Our side tells of more of the three faults. In final
versions the marks are nearly the same. Ours costs more to write, as in comparison 1.

**What it cannot show.**

- Eight agents are too few for small differences to mean anything.
- The things were chosen by the author of one side, who knows what that side can read. No cylinder, no rounding and no
  hole at a slant is asked for: ours cannot do them, and CadQuery can.
- `./show` prints the size, place and volume of each part, and not whether two overlap. CadQuery can answer that when asked
  in a line of Python, and nothing says so. Our tool says it unasked with everything closed, and at an angle when asked.
- Our tool was given `--at` while this was being prepared, so that both sides can look at something turned.
- CadQuery is known to the builders from their training. The notation is new to them.
- They are agents. It says nothing of people.
