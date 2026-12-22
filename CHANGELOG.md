# Changelog

## 0.16.0

[Release notes](docs/releases/0.16.0.md)

- Read an `assembly` in the recipe: where the parts sit when they are put together and which fit is wanted (contact, a gap, an overlap). The print layout and the exported files stay as they are.
- Check the fit on the command line: `check` names parts that overlap or have the wrong gap, with the line of the recipe, and ends with exit code 1.
- Show the parts put together in the editor: a switch between **Print** and **Assembly**, a slider that pulls the parts apart, and the fit of every near pair in the **Check** tab. A click on a pair shows the place. The check runs in its own worker and can be cancelled.
- Export the assembly as GLB from the dialog or with `build --assembled`, and list how often each part has to be printed.
- Add the template **Enclosure, put together**: a plug-in lid with a gap and four feet.

## 0.15.1

[Release notes](docs/releases/0.15.1.md)

- Refresh the catalog and README cover with a dimensioned pipe clamp and update the cover generator.

## 0.15.0

[Release notes](docs/releases/0.15.0.md)

- Prepare exports from the current revision, review mesh copy details and save with a revision identifier in the suggested filename. Recipe edits invalidate prepared copies. Once Orca's Save dialog opens, Orca holds the earlier bytes. Cancel the dialog and prepare a fresh copy if the recipe changes.
- Use visible rim picks in Circle measurement to compare a mesh diameter with the corresponding recipe bore. Points must belong to the same verified rim, including for patterned holes. New recipes demonstrate plate export, hole spacing and separate bores.
- English and German READMEs with a workflow diagram, keyboard navigation for horizontal tabs, and GitHub Actions for project tests, vendored build verification and privacy checks.
- Same permissions: `sandboxed-ui`, no capabilities, no network, no `eval`.

## Earlier releases

- [0.14.4](docs/releases/0.14.4.md) — corrected export size limits.
- [0.14.3](docs/releases/0.14.3.md) — labelled example parameters and shared interface updates.
- [0.14.2](docs/releases/0.14.2.md) — new catalog cover and distinct template names.
- [0.14.1](docs/releases/0.14.1.md) — links to the separate Precise edition.

<details>
<summary>Detailed history before 0.15.0</summary>

## 0.14.4

[Release notes](docs/releases/0.14.4.md)

- **Export size verdict corrected:** a copy is judged against one limit for opening in a tab, 50 MiB for every format (binary or text), and against 64 MiB for the Save dialog. This corrects the statement in 0.14.3 / 0.16.0 that binary copies open in a tab up to 64 MiB. Measured in the Orca window (1.4.305): a binary STL of 54.9 MB is refused with "File too large: 54.9MB exceeds 50MB limit", one of 45 MB opens.
- Same permissions: `sandboxed-ui`, no capabilities, no network, no `eval`.

## 0.14.3

[Release notes](docs/releases/0.14.3.md)

- **Labelled examples:** every parameter of the six examples has an English and a German label, so the parameter bar no longer shows raw names such as `bolt_circle` and `head_d`. A new test (`test/example-labels.test.mjs`) keeps it that way.
- **Shared code brought up to date:** the drop area of the shared page shell centres safely (it was cut off at the top when there was little room), and the parts list keeps its height. A copy made in this plugin of a binary format (GLB, STL, 3MF, PLY) is now judged against Orca's 64 MiB limit for opening a file in a tab (OBJ, a text format, stays at 50 MiB); the limit comes from Orca's source and was not measured in the window.
- A new test compares every file in `editor/shared` with the shared source (apart from its first line) and is skipped when that folder is not next to the repository.
- Developer tools only: the browser tests and the cover tool start the Playwright headless shell through one finder (`dev/browser.mjs`); they no longer start Google Chrome, and an app bundle is refused. A new test (`test/dev-browser.test.mjs`) checks it.
- Same permissions: `sandboxed-ui`, no capabilities, no network, no `eval`.

## 0.14.2

[Release notes](docs/releases/0.14.2.md)

- **New cover image:** the catalog cover shows the plugin's name, icon and a one-line description above a screenshot of a pipe clamp built from five parameters, with dimensions in the view and the 3D-printing check.
- The README describes the new cover image.
- Developer tools only: `dev/make-cover.mjs` and `dev/cover-scene.mjs` make the cover again from the plugin's own files (`docs/COVER.md`); `dev/make-shots.mjs` runs them at its end and no longer writes the old unframed cover.
- **Install it together with 3D Modeler Precise:** the two editions no longer say "install only one". Both open `.3dparam` files; with both installed Orca opens such a file in 3D Modeler first (Orca orders two default editors by plugin id), and **3D Modeler Precise**, recommended for fillets, chamfers, shells and STEP, is one click away in the view toggle above the file. The README and the description say so.
- **No template listed twice:** the six templates in the + menu are now called "3D Modeler (small): …" (for example "3D Modeler (small): Plate with holes"), so they differ from the templates of 3D Modeler Precise.
- A new test (`test/names.test.mjs`) checks that no template, editor or panel title repeats one of 3D Modeler Precise, 3D Model Viewer or STEP Viewer 3D.
- Same permissions: `sandboxed-ui`, no capabilities, no network, no `eval`.

## 0.14.1

[Release notes](docs/releases/0.14.1.md)

- **Points to 3D Modeler Precise:** the description, the README (sections at the top and "Small edition"), `LICENSES.md`, `THIRD_PARTY_NOTICES.md` and `docs/AGENT-GUIDE.md` link the separate plugin 3D Modeler Precise (https://github.com/LifeGood-acc/3d-modeler-precise), which has fillet, chamfer, shell and STEP export. The sentences saying that a later version may bring the precise kernel are gone.
- **Install only one of the two:** both plugins open `.3dparam` files; the description and the README say so.
- **Shorter description** in the catalog (246 characters instead of 552).
- The interface is unchanged: Fillet, Chamfer, Shell and STEP stay marked "needs the precise kernel (not included in this edition)". Nothing in this package is LGPL.
- Public texts are English only: the German introduction of the README (*Bauteile aus Zahlen erstellen*) is removed, and the German source note in `editor/src/clearance.js` and `docs/FORMAT.md` is in English now. `dev/english-check.mjs` (run by `dev/privacy-check.sh` and `test/english-text.test.mjs`) finds German sentences in the README, the changelog, the docs, the manifest and the comments of the shipped code; the German interface itself is unchanged.
- Developer tools only: the privacy check (`dev/privacy-check.sh`) lets branch names under the publisher's name through only in Git metadata (real ref names, and the merge lines of real merge commits with more than one parent), no longer in file contents, diffs, other lines of a commit message or a "Merge …" line of a commit that is not a merge; `test/privacy-rule.test.mjs` has counter-probes for this. No change for users.

## 0.14.0

Release notes (short):

- **Clearance hole for screw:** in the Features form of a hole, pick a metric screw size (M1.6, M2, M3, M4, M5, M6, M8, M10, M12) and a series (fine, medium or coarse, default medium); the picker writes only the matching diameter into `d`. The recipe format is unchanged, `d` can still be any number or expression and is never replaced unasked (the picker then shows "free"). The values come from one table in `editor/src/clearance.js`; they were not checked against the text of ISO 273, and the plugin claims no standard (`docs/FORMAT.md`).
- **README:** a short German introduction; a new screenshot of the clearance-hole picker and a refreshed Features screenshot.
- **Still the small edition:** the fast mesh kernel only, nothing in this package is LGPL. Fillet, Chamfer, Shell and STEP export stay marked "needs the precise kernel (not included in this edition)".
- **Precise edition (separate, not in this package, not published):** a Precise edition with the OpenCascade kernel is prepared as a separate plugin (`3d-modeler-precise`, built by `dev/make-precise.mjs` on a separate work branch). It is not part of 0.14.0 and is not published; whether and when it is released is decided separately (licence questions of the LGPL kernel are open).
- Permissions unchanged: `sandboxed-ui`, no capabilities, no network, no `eval`.

## 0.13.2

- Use emerald accents for controls, keyboard focus, and the selected part in both themes.
- Keep selection highlights out of exported meshes and images.
- Refresh the English gallery from the small edition, including the selected enclosure.

## 0.13.1

- Create a bolt-circle flange from the New menu, then set the bolt count, hole size and counterbore dimensions.
- The new extrusion icon appears in the catalog and start screen. Selected steps and tabs have green edges in both themes.
- Escape closes the export dialog after saving a copy.
- The English gallery shows how to edit dimensions, inspect printability and export a mesh.

## 0.13.0 (first public release, small edition)

- **First public release.** The earlier version numbers (0.1.0 to 0.12.0, summarised below) were development steps and were never released.
- **Small edition: the fast mesh kernel only** (manifold-3d, 0.5 MB). The precise kernel (OpenCascade through replicad, the LGPL-2.1 part) is **not included**, so nothing in this package is LGPL (`LICENSES.md`, `THIRD_PARTY_NOTICES.md`). A later version may bring it along; nothing is promised.
- **What the interface does without it:** the steps **Fillet**, **Chamfer** and **Shell** stay in the "+ Feature" list and **STEP** stays in the Export dialog, each marked "needs the precise kernel (not included in this edition)" (also in the name that keyboard and screen-reader users hear); choosing one says why it is not available. A recipe that uses such a step, or says `"engine": "precise"`, opens with a notice instead of an error: its steps are listed, its numbers can be edited, no shape is calculated and nothing can be exported from it. On the command line the same recipe is an error with exit code 1 (step number and code `noprecise`).
- **No compressed files:** `manifold.wasm` is shipped as it is (the catalog accepts no `.gz`), loaded with a plain `fetch`.
- **Reproducible vendoring:** `npm ci && npm run build` rebuilds `editor/vendor` from the locked npm packages (`package-lock.json`), `npm run verify-build` compares, `dev/gen-vendored.mjs` writes `docs/VENDORED.md`; the notice names Clipper2 inside the manifold module.
- **Store pictures** (`docs/images`, made by `dev/make-shots.mjs` from this edition) and the manifest's cover and screenshots; the copyright line of `LICENSE` is "LifeGood-acc and contributors"; `dev/privacy-check.sh` (files, history, identities, images).
- **Fixed:** the step list showed the raw keys `type_fillet`, `type_chamfer` and `type_shell` for the modifier steps; they have names now (test: every step type has a name).
- **The Modeler wears the viewers' clothes:** a bar with symbols in front of the words (the words go first when the window narrows, the symbol stays and every button keeps its spoken name), the view as a card, cards instead of tabs from 1200 px (three columns), a status bar with the triangles, the kernel, the time of the last build and the version, the start page in the view card with the plugin's mark, the shared tokens of the viewers for light and dark.
- Permissions: `sandboxed-ui`, no capabilities, no network, no `eval`.

## Development history before the first release (never released)

- **0.12.0:** the weight in the Check tab is marked as an estimate (mark "Estimate", "≈", tooltip with material and density).
- **0.11.x:** own app icon (a solid cube with a dimension line on a green tile); measuring with the shared tool (distance, angle, circle, edge, chain; checked against known sizes by a browser test); parts selectable in the view and in the Check tab; "triangle mesh over the surface" in the Appearance menu; the source offer no longer claims more than exists.
- **0.10.0:** export as a 3D file, a picture (PNG of the view, size, transparent) or a film (WebM, one turn).
- **0.9.0:** the toolbar and the keys of the viewers (View, Surface | Appearance, Measure, Export, More); single-character keys can be turned off (WCAG 2.1.4).
- **0.7.x:** the same operating logic as the viewers (Surface ⇄ Mesh, Appearance, More, keys M, W, G).
- **0.6.0:** `LICENSES.md` (every license on one page), the licenses dialog in the plugin.
- **0.5.0:** more tests (fuzz, memory); the precise kernel was proven inside Orca's real panel frame (no `eval`, no new permissions); that kernel is not part of this edition.
- **0.4.0:** the Features form (add, move, copy, delete steps; a form per step), patterns (in a row, in a circle), mirror, counterbore and countersink, several parts in one recipe, the overhang hint, the wall scan over a grid, light and dark theme, 420 px and 320 px layouts, ARIA.
- **0.3.0:** the agent bridge: the open editor takes a changed file at once (three-way merge by parameter name), errors carry their line and column, the command line `tools/3dparam.mjs` (`check`, `build`, `schema`), the JSON Schema, `docs/AGENT-GUIDE.md`, `docs/FORMAT.md`, six examples.
- **0.2.0:** the recipe steps fillet, chamfer (edge rules instead of clicks) and shell (hollow) and STEP export, made by a precise kernel that is loaded only when needed; the recipe field `engine`. This edition does not include that kernel (see 0.13.0).
- **0.1.0:** the first version: recipe format `.3dparam` (parameters with expressions; box, cylinder, sphere, extrude, revolve, hole; patterns, mirror), the mesh kernel manifold-3d in a worker, live preview, checks for 3D printing, export as a copy (3MF, STL, GLB, OBJ, PLY), undo and redo, five templates, `sandboxed-ui` with no capabilities.

</details>
