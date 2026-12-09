# Licenses (3D Modeler, small edition)

One page. The full texts, the origin and the checksums are in `THIRD_PARTY_NOTICES.md`, `docs/VENDORED.md`, `dev/vendor.json` and `editor/vendor/`.

This package does **not** contain OpenCascade, replicad or any other LGPL part: the precise kernel (fillet, chamfer, shell, STEP export) is not included in this edition. The files below are everything from other authors that is in the package.

| Component | Version | License | Where in the plugin | Replaceable? |
| --- | --- | --- | --- | --- |
| 3D Modeler (own code) | 0.13.2 | MIT (`LICENSE`) | `editor/`, `tools/`, `docs/`, `test/` | – |
| **manifold-3d** (mesh kernel: Boolean operations, extrusion) | 3.5.5 | **Apache-2.0** | `editor/vendor/manifold.js`, `manifold.wasm` | yes, two files |
| three.js (the view) | 0.187.0 | MIT | `editor/vendor/three.*.js`, `editor/vendor/addons/` | yes |
| Shared helper code of the 3D Model Viewer and STEP Viewer 3D plugins (copies) | see `editor/shared/SHARED.sha256` | MIT (this project's own code) | `editor/shared/` | – |
| Clipper2 (compiled into `manifold.wasm`; C++ symbols `Clipper2Lib` are visible in the binary, the version is not recorded) | not determined | Boost Software License 1.0 (as upstream states; the text is not shipped, the license asks for no notice in machine-executable object code) | inside the WebAssembly module of manifold-3d | with the module |
| Emscripten runtime and C/C++ libraries (inside `manifold.wasm`) | not recorded | MIT / NCSA (runtime, musl libc MIT), Apache-2.0 with LLVM exception (libc++), as such builds normally contain; not itemised in the binary | inside the WebAssembly module | with the module |

`LICENSE` is the MIT text of the plugin's own code. The Apache-2.0 text of manifold-3d is `editor/vendor/LICENSE.manifold-apache-2.0.txt`, the MIT text of three.js is `editor/vendor/LICENSE.three.txt`. No NOTICE file is distributed in the npm package of manifold-3d.

## What is not in this package

The precise kernel of the full edition is OpenCascade (Open CASCADE Technology 8.0.1, LGPL-2.1 with the Open CASCADE exception 1.0) through replicad (MIT). Neither is in this package: no file of them, no license text for them, no source archive, no written offer of source (an offer is only needed when an LGPL library is passed on). The interface marks the steps that need it (fillet, chamfer, shell) and STEP export as "needs the precise kernel (not included in this edition)".

The folder `precise/` and the script `dev/make-precise.mjs` are build material for a separate edition with its own plugin id. They hold no file and no code of OpenCascade or replicad (only file names, SHA-256 checksums and a small loader for a tree that has them); this plugin never loads or runs them, and they are not a part of its function. A release of this small edition should leave them out; until a way to leave files out of a package is known, they are named here.

`package-lock.json` lists the tooling that manifold-3d's npm package brings for its own tools (among it optional, platform-specific image libraries, some of them LGPL); none of it is installed into, copied into or shipped with the plugin (`docs/VENDORED.md` names the seven files that are).

A later version may ship the precise kernel again; it would then carry its own license texts, a replaceable library file and an offer of its source. Nothing is promised here.

## Duties when the plugin is passed on (checklist)

1. The MIT text (`LICENSE`) and the Apache-2.0 and MIT texts of the two bundled libraries (`editor/vendor/LICENSE.*`) go with every copy; `THIRD_PARTY_NOTICES.md` lists them. The interface shows the list under More → Licenses and sources.
2. Every bundled file is byte for byte the npm package's file (`dev/vendor.json` records package, path, SHA-256 and tarball integrity; `npm ci && npm run verify-build` and `node dev/vendor.mjs --check` verify it). Nothing of the third-party files is modified.
3. No e-mail address and no personal name in public files (a test checks that).

## Open, not proven

- What else the Emscripten run linked into the WebAssembly (runtime, libc, libc++): usually MIT/NCSA and Apache-2.0 with LLVM exception, not itemised in the binary and not checked there. The version of the compiled-in Clipper2 is not recorded.
- Whether the Boost Software License text must be added for Clipper2: upstream's license asks for no notice when the code is shipped only as machine-executable object code, which this package does; this was read, not legally checked.
- This is not legal advice; the duties come from the license text.
