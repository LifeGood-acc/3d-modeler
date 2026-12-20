# 3D Modeler 0.14.2

A small release: a new cover image for the plugin catalog, and clear names so that it can be installed together with 3D Modeler Precise, 3D Model Viewer and STEP Viewer 3D.

## What is new

- **New cover image:** the catalog cover shows the plugin's name, icon and a one-line description above a screenshot of a pipe clamp built from five parameters, with dimensions in the view and the 3D-printing check.
- The README describes the new cover image.
- Developer tools only: `dev/make-cover.mjs` and `dev/cover-scene.mjs` make the cover again from the plugin's own files (`docs/COVER.md`); `dev/make-shots.mjs` runs them at its end and no longer writes the old unframed cover.
- **Install it together with 3D Modeler Precise:** the two editions no longer say "install only one". Both open `.3dparam` files; with both installed Orca opens such a file in 3D Modeler first (Orca orders two default editors by plugin id), and **3D Modeler Precise**, recommended for fillets, chamfers, shells and STEP, is one click away in the view toggle above the file. The README and the description say so.
- **No template listed twice:** the six templates in the + menu are now called "3D Modeler (small): …" (for example "3D Modeler (small): Plate with holes"), so they differ from the templates of 3D Modeler Precise.
- A new test (`test/names.test.mjs`) checks that no template, editor or panel title repeats one of 3D Modeler Precise, 3D Model Viewer or STEP Viewer 3D.

## Permissions

`sandboxed-ui`, no capabilities, no network, no `eval`.
