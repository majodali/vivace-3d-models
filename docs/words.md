# Words

What the words of the language mean here, and where another Vivace project uses
the same word for something else (G13). Shapes, relations and places are defined in
[model.md](model.md).

## Words that mean something else elsewhere

| Word | Here | Elsewhere |
|---|---|---|
| `must hold:` | A test. It changes nothing | vivace-transformations: the same. vivace-visualization has `must:`, an arrangement the layout has to **meet**, so it moves things. That is a relation here |
| **relation** | A sentence that settles where things are or how big they are | Vivace's data model: how two kinds of thing are connected |
| **element** | A point, line, surface, volume or part in space | vivace-visualization: something visible, such as a mark or a text |
| **open** | Not settled by what is said. A fault to be reported | vivace-logic, L10: declared to be not wholly known, which is allowed |
| **outline** | Lines that go round something flat, from which a solid is pushed or spun | vivace-visualization: the line round a mark, which can be heavy or thin. Vivace's reader, and the code here: text that is ordered by how far it is indented |
| **model** | A space and the elements in it | vivace-transformations: a set of facts that conforms to a metamodel. A model here would be one of those, if this language is given a metamodel |
| **transformation** | Makes a model from a model, and accounts for all of it | vivace-visualization: from one visualization to another. The same idea |
| **viewpoint** | (1) Whose left and right are meant. (2) An element: where a picture is seen from | vivace-visualization has "view state", which is something a viewer can change |
| **scene** | Not a word of the language. In the charter, a model with lights and viewpoints | vivace-visualization: every mark with its values, before it has a position |
| `because:` | The reason, under a check, an excuse or a refusal | The same in Vivace and vivace-visualization |

`viewpoint` has two meanings within this project, which is worse than a clash with
another one. The second may become `camera`.

## Words of this language

| Word | Means |
|---|---|
| **part** | Material that takes up space |
| **zone** | A volume that takes up none: to be kept clear, measured, or placed against |
| **place** | A named point, line or surface of an element, such as its top |
| **space** | Where a model's elements are. It has its own directions |
| **side** | What bounds a solid, and is named: a box's top, or a line of an outline once it is pushed or spun |
| **pushed, spun, carried** | How a solid comes from an outline: straight one way, round an axis, along a line. CAD programs say extruded, revolved and swept |
| **round, bevel, blend** | What takes the place of an edge: an arc, a straight line, or a parabola. CAD programs say fillet and chamfer, and mean several things by blend |
| **size** | A named length, angle or count, given or worked out |
| **version** | A model with some of its sizes changed |
| **check** | A sentence that is tested |
| **pattern** | A rule that makes several elements |
| **sound** | Everything is settled, and every check holds |
| **undecided** | More than one answer fits |
| **allowance** | How far a made thing may differ from its size |
| **error** | How far a calculation may be out |
