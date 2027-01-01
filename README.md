# vivace-3d-models

A formal, rule-based language for objects in space, at any scale. A spinoff of
[Vivace](https://github.com/majodali/vivace).

A model is made of parts with named places on them, and relations between those
places. Sizes and positions that are not stated are worked out. Coordinates are
possible and never needed.

```
part lid: a box, wall thickness high
  its bottom touches the body's top
  its left, right, front and back are level with the body's
  hinged to the body: about the body's top back edge, its front moving up
    called lid angle, from 0° to 100°
```

| | |
|---|---|
| [docs/status.md](docs/status.md) | Where the work stands and what is next. Read first |
| [docs/charter.md](docs/charter.md) | Purpose, scope, requirements, approach |
| [docs/model.md](docs/model.md) | The core model |
| [docs/construction.md](docs/construction.md) | Construction primitives: what there is, and a proposal for the rest |
| [docs/decisions.md](docs/decisions.md) | The maintainer's rulings, G1 onward |
| [docs/findings.md](docs/findings.md) | What the work has taught |
| [docs/reference.md](docs/reference.md) | What the prototype reads and answers today |
| [docs/words.md](docs/words.md) | Words shared with the other Vivace projects, and where they pull apart |
| [examples/](examples/README.md) | Fourteen models in the notation |
| [by-hand/](by-hand/) | The same models built by hand, to check every number in them |
| [trials/](trials/) | Trials with readers |

The prototype reads six of the examples so far: the bookshelf, the armchair, the shelf bracket, the tumbler, the wall hook and
the keepsake box, which the part above is from.

## Build

Requires Node 22.18 or later. There is no build step.

```bash
npm install
npm test
npm run types
```

## Try it

```bash
node src/cli.ts check examples/bookshelf.3d
```
```bash
node src/cli.ts view examples/keepsake-box.3d -o keepsake-box.html
```

The second writes a page to open in a browser. Change a size or the text, or open the lid, and
the model is worked out again.

## Licence

[CC0 1.0](LICENSE). The packages it uses have their own. Two of them go into a page that `view` writes of something round, along
with their licences: OpenCascade (LGPL 2.1) and Manifold (Apache 2.0).
