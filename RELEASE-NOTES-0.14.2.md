# 3D Modeler 0.14.2

A small release with a new cover image for the plugin catalog.

## What is new

- **New cover image:** the catalog cover shows the plugin's name, icon and a one-line description above a screenshot of a pipe clamp built from five parameters, with dimensions in the view and the 3D-printing check.
- The README describes the new cover image.
- Developer tools only: `dev/make-cover.mjs` and `dev/cover-scene.mjs` make the cover again from the plugin's own files (`docs/COVER.md`); `dev/make-shots.mjs` runs them at its end and no longer writes the old unframed cover.

## Permissions

`sandboxed-ui`, no capabilities, no network, no `eval`.
