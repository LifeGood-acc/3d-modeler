# 3D Modeler 0.14.1

A small release of the small edition (`3d-modeler`): it now points to its sibling plugin.

## What is new

- **3D Modeler Precise:** fillet, chamfer, shell and STEP export are in the separate plugin 3D Modeler Precise (https://github.com/LifeGood-acc/3d-modeler-precise). The description, the README and the license pages link it; the old sentence that the precise kernel may come in a later version is gone.
- **Install only one of the two plugins:** both open `.3dparam` files. With both installed, Orca offers two editors for the same file.
- **Shorter catalog description.**
- **English public texts** with an English check, and a stricter privacy check for developers (already listed under "Unreleased" before).

The editor itself is unchanged. This package still has the fast mesh kernel only and no LGPL part.

## Permissions

`sandboxed-ui`, no capabilities, no network, no `eval`.
