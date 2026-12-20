# Cover image

`docs/images/cover.png` is the 1600 × 1000 catalog cover.

    node dev/make-cover.mjs [out-dir]
    node dev/make-cover.mjs --check [out-dir]

The generator builds the shipped `examples/pipe-clamp.3dparam` with the same
mesh kernel as the plugin. The orthographic render shows both mounting holes.
The two dimension labels read the clamp width and inner diameter from the
resolved recipe parameters, and their extension lines start at the model edges.

The dark frame in `dev/cover-scene.mjs` uses Arial Bold at 96 px for the title,
starting at x=128 and y=363. The green STANDARD label uses 48 px. Playwright
Chromium renders the frame and model. The generator writes the resulting
256-color PNG directly. The `--check` command detects differences between a
fresh render and the stored cover. Use the same Chromium build and Arial
font version when checking the file byte for byte.

Use Playwright's headless shell (`npx playwright install chromium-headless-shell`),
or set `CHROME` to its binary. Set `COVER_KEEP=<dir>` to retain the frame before
palette conversion. `node dev/make-shots.mjs` also calls the cover generator.
