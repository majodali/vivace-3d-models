# Examples

Fourteen models in a sketched notation ([docs/model.md](../docs/model.md)), chosen to
pull the core in different directions. The prototype reads the Bookshelf, the
Armchair, the Keepsake box, the Shelf bracket, the Tumbler and the Wall hook ([docs/reference.md](../docs/reference.md)). Every number under
`expect:` and `refused:` is checked by building the model by hand
([by-hand/](../by-hand/)).

| Example | From | Tests |
|---|---|---|
| [keepsake-box.3d](keepsake-box.3d) | Made object | Parts, named places, a hinge, a check over a range |
| [bookshelf.3d](bookshelf.3d) | Made object | Sizes that can be changed, a size worked out, a pattern, a version made from another, a version refused |
| [armchair.3d](armchair.3d) | Made object | Whose left: the chair's own |
| [shelf-bracket.3d](shelf-bracket.3d) | Made object, CAD/CAM | Construction: add, keep within, cut, round. Allowance, volume, surface, mass |
| [tumbler.3d](tumbler.3d) | Made object | An outline of lines and arcs, spun |
| [wall-hook.3d](wall-hook.3d) | Made object, CAD/CAM | An outline pushed, a line that slopes, holes through it |
| [mug.3d](mug.3d) | Made object | A body hollowed out, a handle carried along a line, and blended into it |
| [belt-drive.3d](belt-drive.3d) | Made object | Tangent lines, a closed line, a distance worked out from a length |
| [desk-lamp.3d](desk-lamp.3d) | Mechanism | A chain of joints on points and lines, a pose that is solved, two answers |
| [reading-corner.3d](reading-corner.3d) | Building, scene | Zones to keep clear, a model in a model, a light and a viewpoint |
| [garden-fence.3d](garden-fence.3d) | Outdoor | Ground from a file, stated positions, a pattern along a line |
| [water-molecule.3d](water-molecule.3d) | Very small | Points and angles, nothing that takes up space |
| [bar-magnet.3d](bar-magnet.3d) | Physics | Lines worked out elsewhere, which carry a value |
| [taken-apart.3d](taken-apart.3d) | Transformations | A cut list, a cutaway, an exploded view |

`garden-ground.obj` is invented. `bar-magnet-field.csv` is made by
[by-hand/field-lines.ts](../by-hand/field-lines.ts), as a stand-in for a simulation.
The molecule's length and angle are the usual ones for water as a gas.
