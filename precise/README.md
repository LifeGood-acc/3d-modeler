# Precise edition (second plugin id), prepared, not published

`node dev/make-precise.mjs` makes a separate plugin folder `<repo folder>-precise-dist` (id `3d-modeler-precise`, name "3D Modeler Precise") from this repository (the small edition) plus the precise kernel of the full tree (OpenCascade through replicad, loaded on demand; fillet, chamfer, shell and STEP export for any shape). The small edition in this repository is not changed and has no LGPL part.

- Source of the kernel: a full tree (`--source` or `PRECISE_SOURCE`, required; no path is built in), every file read once, checked by SHA-256 against `precise/sources.json` and exactly those bytes written; no binary is committed here.
- `precise/overlay/` is put on top (edition flag, engines seam, `tools/precise.mjs`, `dev/e2e-precise.mjs`); `precise/test/` are the tests of the made folder (soap dish watertight with the exact volume, closed formulas, STEP, self-check).
- Test: `node --test test/precise-build.test.mjs` (makes the folder in a temporary place and runs those tests there). Browser: in the made folder `CHROME=<headless shell of Playwright Chromium> node dev/e2e-precise.mjs`.
- The mesh kernel stays the way for every recipe without fillet, chamfer or shell (`"engine": "auto"`).
- NOT PUBLISHED. Open before anyone gets the made folder: the source copy and the contact line of the LGPL source offer need the owner's release; the catalog takes no .gz file (the kernel's `editor/vendor/occt/replicad_single.wasm.gz` is one; `manifold.wasm` comes raw from the small edition); whether a second plugin is accepted by the catalog is unknown.
