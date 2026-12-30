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
| [docs/decisions.md](docs/decisions.md) | The maintainer's rulings, G1 onward |
| [docs/findings.md](docs/findings.md) | What the work has taught |
| [examples/](examples/README.md) | Ten models in the sketched notation |
| [by-hand/](by-hand/) | The same models built by hand, to check every number in them |
| [trials/](trials/) | Trials with readers |

Nothing reads the notation yet.

## Build

Requires Node 22.18 or later. There is no build step.

```bash
npm install
npm test
npm run types
```
