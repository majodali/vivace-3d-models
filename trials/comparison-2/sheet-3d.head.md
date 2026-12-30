# Writing the models in this notation

Each thing is one file, such as `final/rack.3d`, with one model in it. The sizes that can be
changed are under `sizes:`, by the names given, with the values given. The angles are what the hinges are
`called`.

Here the tool is run as `./check final/rack.3d --parts`, with a size changed as
`./check final/rack.3d --with "shelves: 6" --parts`, and with something turned as
`./check final/tin.3d --at "opening 45°"`. There is no `view`. What follows is the
notation's own reference.

---

