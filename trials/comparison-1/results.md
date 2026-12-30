# Comparison 1: results

2026-12-30. The task, written beforehand, is in [task.md](task.md). The builders' models, notes and
last words are in [answers/](answers/). Our side had [docs/reference.md](../../docs/reference.md) as of
commit `d00eca2`.

**In short.** Agents who had never seen the notation can write it. On things made of boxes they are
**no more accurate with it than with CadQuery**: all six ended with everything right. The smaller
model took longer with ours. So this gives no reason yet to choose it for accuracy.

## Marks

| | Before running anything | At the end | Faults in descriptions found |
|---|---|---|---|
| Ours, larger model | 12 of 12 | 12 of 12 | 3 of 3 |
| Ours, smaller model, 1 | 12 of 12 | 12 of 12 | 3 of 3 |
| Ours, smaller model, 2 | **3 of 12** | 12 of 12 | 3 of 3 |
| CadQuery, larger model | 12 of 12 | 12 of 12 | 3 of 3 |
| CadQuery, smaller model, 1 | 12 of 12 | 12 of 12 | 3 of 3 |
| CadQuery, smaller model, 2 | 12 of 12 | 12 of 12 | 3 of 3 |

The 3 of 12 is one line, in three files: `overall: length wide, depth deep, height high`. The
reference said that an amount can be a size by its name, and the tool refused it there. That was
our mistake and not the builder's. It is mended, and the same drafts now get 12 of 12.
That figure was made afterwards, and does not replace the one in the table.

## What it cost

| | Tokens | Time | Runs of the tool |
|---|---|---|---|
| Larger model: ours, CadQuery | 94,000; 84,000 | 88 s; 108 s | 27; 11 |
| Smaller model: ours (two) | 140,000; 139,000 | 285 s; 274 s | 22; 34 |
| Smaller model: CadQuery (two) | 97,000; 95,000 | 152 s; 153 s | 3 or more; 19 |

With the smaller model ours took about 1.45 times the tokens and 1.8 times the time. Part of it is
the sheet, of 1200 words against 280.

## How the faults were found

The bookcase cannot be built as described: the heights are out by 10 mm.

- **Ours.** Both smaller models wrote it as described, and the tool refused it with the amount and
  the lines. The larger model did the sum first.
- **CadQuery.** Nothing refuses it. Both smaller models worked the space out from the height, so their
  first drafts have spaces of 402.5 where 400 was asked for, with no word of it in the file. Both
  then said so in their notes. The larger model said so in its first draft.

So each side found it. In ours the tool did, and in CadQuery it was left to the builder's care.
These builders were careful. This is a difference in kind, and not one that showed in the marks.

## What builders said of ours

| | |
|---|---|
| Parts can hang in the air, and it is "sound". Two said so, and the third missed a floor to stand things on | Open. Proposed in [status.md](../../docs/status.md) |
| A check can compare amounts, and not places: "the treads stay over the floor" cannot be said | Open, [model.md, section 9](../../docs/model.md#9-open-questions) |
| `overall:` refuses sizes by name | Mended |
| `its own` is explained only in another document | Mended |
| What a pattern of none does is not said, and its message is unclear | Mended |
| A change without quotes gives a message that does not help | Mended |
| `expect:` looks as if it settled a size | Said in the reference |

Nobody put left and right the wrong way round, on either side.

## What went wrong with the trial

- **They were told to look for faults.** The task says that nobody was. But the builders also see
  this repository's own instructions, which ask for issues to be raised, and at least one
  had a standing note of the maintainer's that asks the same. Both sides had it alike. The 18 of 18 is
  likely too high for agents who have not.
- **Whether anyone looked at the answers is not known.** The means of telling was set off by
  something else, in the first seconds, and could not tell anything after that. Nothing in the
  answers suggests it. One builder said that it opened `show.py`, which has no answers in it.
- **It was too easy.** Everybody got everything, so it cannot show a difference in accuracy
  if there is one.
- The notes were marked by the author of the tasks, who knew which side each came from.
- One builder's own final version keeps the bookcase as an open contradiction, for the writer to
  settle. The task allows it.

First drafts were finished before the first recorded run in all six. One builder also ran Python in a
way that was not recorded.

## What follows

1. The next comparison has to be of things on which people and agents do fail: cuts, joints, more
   parts, and a change to somebody else's model. It needs the Keepsake box to be read first.
2. It should be run where this repository's instructions do not reach the builders.
3. The models written here in our notation, by others than its author, are kept as tests of the reader.
