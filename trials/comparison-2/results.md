# Comparison 2: results

2026-12-30. The task, its answers and its marking were written beforehand: [task.md](task.md). The builders' models,
notes and last words are in [answers/](answers/). Our side had the reference as of commit `6b24d23`.

**In short.** The larger model does as well with either. With the smaller one there is a difference: on our side both builders
found all three faults that show only when something turns, and on the CadQuery side they found one and none. But our first
drafts were often refused, for a few small things, and **most of our finished files say "sound" about a thing that collides
with itself**. The last is a fault of ours, and needs a ruling.

## Marks

| | Before running anything, of 18 | At the end, of 18 | Faults told of, of 3 |
|---|---|---|---|
| Ours, larger model, 1 | 9 | 18 | 3 |
| Ours, larger model, 2 | 15 | 18 | 3 |
| Ours, smaller model, 1 | 3 | 18 | 3 |
| Ours, smaller model, 2 | 6 | 18 | 3 |
| CadQuery, larger model, 1 | 18 | 18 | 3 |
| CadQuery, larger model, 2 | 18 | 18 | 3 |
| CadQuery, smaller model, 1 | 18 | 18 | 1 |
| CadQuery, smaller model, 2 | 15 | 15 | 0 |
| *Apart:* ours, larger model, on a separate machine | 12 | 18 | 3 |

Nobody reported a collision that is not there.

The three marks lost at the end are the chest's shelf, put at 951 mm where whole centimetres were asked for. The nearest right one is 960.

## What it cost

| Means of two | Tokens | Time | Runs of the tool |
|---|---|---|---|
| Larger model: ours; CadQuery | 112,000; 97,000 | 163 s; 185 s | 279 and 100; 11 and 7 |
| Smaller model: ours; CadQuery | 181,000; 146,000 | 455 s; 344 s | 92 and 59; 14 and 9 |

The sheet is 2100 words against 430, and our models are about 1.7 times as many words.

## What was expected, and what came

| Expected, in [task.md](task.md) | |
|---|---|
| Our side tells of more of the three faults | **Yes**, 12 of 12 against 7 of 12. All of the difference is with the smaller model: 6 of 6 against 1 of 6 |
| The marks at the end are nearly the same | **Yes**, 72 of 72 against 69 of 72 |
| Ours costs more to write | **With the smaller model**, 1.2 times the tokens and 1.3 times the time. With the larger one, more tokens and less time |

## How the faults were found

- **Ours, smaller model.** Both wrote `no parts overlap, at every left angle` and its like in their first drafts, and
  the tool answered with the angles and the depth. The reference shows that sentence, and so does the given chest.
- **Ours, larger model.** All three turned the hinges by hand with `--at`, in up to 1,200 runs, to try them together.
- **CadQuery.** Each of the larger two wrote its own check for overlap, over many angles. One of the smaller two did so for the
  cabinet, and wrote that it had not for the screen. The other looked at the screen with its angles at 30°, 40° and 50°,
  and wrote nothing of the cabinet's doors.

CadQuery's sheet says nothing of overlap, and ours does. So this compares two sheets as well as two notations. That is part
of what a notation is, but a line on it in the other sheet might close much of the gap.

## Our files do not say what their builders know

The wall cabinet and the screen cannot turn as far as they are asked to. All five builders on our side say so in their notes. Of
their ten finished files, **eight are "sound"**:

- Three builders never put the check into the file. They had seen it with `--at`, which leaves nothing behind.
- One had the check, saw it fail, and took it out.
- One left the check in, failing, "on purpose". Those are the two that are not sound.

Whoever opens one of the eight sees "sound" and no word of it. The tool keeps silent as it was
ruled to (G18), and at rest nothing is wrong. But the file itself says that the door goes to 110°, and there it is inside
the wall. If overlap were looked at through every hinge's own range unasked, all ten would tell. On these models that takes 0.15 s at most.
Since then the tool lists what it was not asked to look at (G20), and all eight say `sound, but N things were not looked at`.

## What first drafts were refused for

Every mark that the larger model lost was a sentence refused, and none was a part in the wrong place. Both builders of the
smaller model also left the chest's shelf where it was, and the tool then said that the lid meets it. One of them had two more
slips, a width written the wrong way round and a side that nothing held, which the tool told once the rest could be read.

| What was written | Drafts | |
|---|---|---|
| `its right moving front`, for `moving to the front` | 4 | The message now says it. The reference had it in one line that could be misread, and is clearer |
| `cut pipe hole:` in `part shelf {n}`, for `cut pipe hole {n}:` | 6 | In the reference now. The message said it already |
| `the shelf's back` in there, for `shelf {n}'s back` | 4 | In the reference, and in the message |
| `its front and back are 6 mm inside the tray's front and back`, for `it is 6 mm inside ...` | 4 | **Read since** (G21), as it has one meaning. Two of the three larger builders wrote it, and so did the author of this trial |
| `its front, bottom are`, with no `and` | 1 | In the message |
| `relations:` over what stands beneath a part | 1 | In the reference, and in the message |

*Drafts* counts files of the 30 in which it stands. The marks stand as they were given. With the reader as it is now, the first drafts of the
two that wrote the fourth sentence get 12 and 18, in place of 9 and 12.

## What else builders said

| Of ours | |
|---|---|
| With `--at`, an overlap is a line far down and the headline says "sound". Two missed it at first or said that one could | Mended: the headline says so, and how deep |
| "Sound" at the top, and the exit code of a failure, when what the file `expect`s is not so | Mended: "sound, but not as the file says" |
| Whether a cut can be in a pattern, or be named from elsewhere, is not said (both work) | Mended in the reference |
| A check turns one hinge at a time, and combinations are tried by hand. Three said so | Open |
| No pattern over two counts, as bays and shelves | Open. Said in the reference |
| `the last shelf` makes a model with no shelves unreadable | Open. Said in the reference |
| There is no wall and no floor. Two said so | Open. A wall can be a part, and nothing tells a reader to make one |
| **Of CadQuery's sheet** | |
| Nothing on overlap or clearance. The sign of an angle is not said. Nor is what to do when a description clashes with itself | Ours to mend, if it is used again |

## What went wrong with the trial

- **The author missed a fault.** The chest was to be made deeper, and then its lid reaches 62.6 mm behind it at 95°. The
  wall is 60 behind it. So the lid meets the wall at about 94.7°. Two builders found it, one of each side, both of the larger model. No
  model has the wall in it, so no check could.
- **The separate machines did not come about.** Seven of eight sessions were refused by their own safety check, as task.md
  tells. So the builders again saw this repository's instructions, which ask for issues to be raised, and at least one
  followed a standing note of the maintainer's that asks the same. Both sides saw them alike. The one that did work
  apart had neither, and also found all three faults, and the wall.
- **Two of ours ran the tool on the given models before their first drafts**, which the instructions forbid. One said so. It
  told them that those models are sound, and their drafts were the worst.
- **The larger model again got everything**, so it can show no difference in accuracy.
- Whether anybody looked outside their own folder is not known. Nothing in the answers suggests it.
- The notes were marked by the author of the tasks, who knew which side each came from.
- Eight builders are few. With the smaller model it is two against two.

The packs the builders were given are not kept here. They are in commit `6b24d23`, and [pack.sh](pack.sh) makes them.

## What follows

1. A ruling on overlap when something turns. *Given:* G20.
2. A ruling on the sentence that builders keep writing. *Given:* G21.
3. No third comparison until there is something new to compare: cylinders, rounding, drawings for a workshop. If the
   smaller model is what differs, that is where to put more builders.
4. The five builders' finished models are kept as tests of the reader ([key.test.ts](key/key.test.ts)).
