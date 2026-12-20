# 3D Modeler 0.15.0

Changes since 0.14.4.

## Export the current model

- **Prepare and save in two steps.** Export waits for the current model. Preparing a mesh copy shows its filename, size, dimensions, units and axes before you save. Mesh, image and video copies include a revision identifier and a timestamp in the suggested filename.
- **If the recipe changes before saving**, the plugin discards the prepared copy and asks you to reopen Export. When Orca's native Save dialog opens, Orca already has the bytes for that revision. Later recipe edits cannot replace those bytes. Cancel the native dialog if the recipe changes, then reopen Export and prepare a fresh copy. If you already saved, the file contains the earlier revision.

## Check distances and hole diameters

- **Recipe references for bore diameters.** In Measure → Circle, enable rim picking and wait for a visible marker before pressing. Pick points on the same visible bore rim to compare the measured diameter with its recipe value. The comparison requires points on one verified rim and keeps individual holes in a pattern separate.
- **New example recipes** cover plate export, hole spacing and separate bores.

## Documentation and keyboard access

- The README now has an English and a German version, with a workflow diagram and updated test instructions.
- Horizontal tab lists support arrow keys, Home and End. The public repository now runs Node tests, vendored build verification and privacy checks in GitHub Actions.

## Permissions

Unchanged. The plugin uses `sandboxed-ui`, with no capabilities, no network access and no `eval`.
