# Comparison 1: the task

Written, with its answers and its marking, before anyone was asked. Asks two things:

1. Can agents who have never seen the notation **write** it? Reading trial 1 asked only
   whether they can read it.
2. Do they build more accurately with it than with [CadQuery](https://github.com/CadQuery/cadquery),
   and are they told more of what is wrong with a description?

**Builders.** Six agents, three to each side: one larger model and two of a smaller one. Each
works alone in a folder with [instructions.md](instructions.md), [tasks.md](tasks.md), a sheet
and a way to run what it wrote. The sheet is
[sheet-cadquery.md](sheet-cadquery.md), or [sheet-3d.head.md](sheet-3d.head.md) followed by
[docs/reference.md](../../docs/reference.md) as it stands. Both show the same rack as an example.

**The things.** Six, all of plain boxes, described in the same words for both.

| | What it asks |
|---|---|
| table, chest, steps | Many parts, amounts to be worked out, sizes that change |
| sofa | The same, with left and right those of whoever sits on it |
| bookcase | The heights do not add up, by 10 mm in 1800 |
| tv stand | Two places are not stated: one plain, one easy to miss |

**Marking.** By [mark.ts](mark.ts) against [key/](key/), which was worked out by arithmetic, and
again from models written separately. The first four are marked as described and with two
changes of size each: 12 marks. A mark needs every part there, by name, with every
side in place to 0.01 mm. First drafts, written before anything was run, are marked apart from
final versions.

The other two are marked by what the notes say: 3 marks, for the heights that do not add
up, where the divider is, and where the shelf is. Something said to be wrong with a thing
that has nothing wrong with it is counted too. Nobody is told that there is anything to find.

What each builder ran is looked at afterwards, to see that first drafts were written before
anything was run and that nobody read outside their folder.

**What it cannot show.**

- Six agents are too few for small differences to mean anything.
- The things are chosen by the author of one side, and only boxes were possible for that side. A
  plain box is where CadQuery needs its skill least, and where relations have most to do.
- CadQuery is known to the builders from their training. The notation is new to them.
- They are agents. It says nothing of people.
