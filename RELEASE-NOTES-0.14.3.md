# 3D Modeler 0.14.3

A small release: labelled examples, the shared page code brought up to date, and developer tools that no longer start Google Chrome.

## What is new

- **Labelled examples:** every parameter of the six examples has an English and a German label, so the parameter bar no longer shows raw names such as `bolt_circle` and `head_d`. A new test (`test/example-labels.test.mjs`) keeps it that way.
- **Shared code brought up to date:** the drop area of the shared page shell centres safely (it was cut off at the top when there was little room), and the parts list keeps its height. A copy made in this plugin of a binary format (GLB, STL, 3MF, PLY) is now judged against Orca's 64 MiB limit for opening a file in a tab (OBJ, a text format, stays at 50 MiB); the limit comes from Orca's source and was not measured in the window.
- A new test compares every file in `editor/shared` with the shared source (apart from its first line) and is skipped when that folder is not next to the repository.
- Developer tools only: the browser tests and the cover tool start the Playwright headless shell through one finder (`dev/browser.mjs`); they no longer start Google Chrome, and an app bundle is refused. A new test (`test/dev-browser.test.mjs`) checks it.

## Permissions

`sandboxed-ui`, no capabilities, no network, no `eval`.

> Correction: the statement here that binary copies open in a tab up to 64 MiB is wrong; it was corrected in 0.14.4: a tab opens a copy only up to 50 MiB, whatever the format.
