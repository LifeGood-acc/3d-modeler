# Third-party software in 3D Modeler (small edition)

3D Modeler's own code is MIT-licensed (see `LICENSE`). This small edition ships the following third-party files, all **unchanged**: no file is edited, minified or compressed by this project; each one is byte for byte the file of the npm package. `dev/vendor.json` records, for each file, the npm
package, its path inside the package and its SHA-256, plus the package tarball's integrity (sha512); `docs/VENDORED.md` lists every file with origin, version, size and SHA-256. `npm ci && npm run build` rebuilds the files from the locked npm packages (`package-lock.json`), `npm run verify-build` and `node dev/vendor.mjs --check` verify them (unit tests run both); `node dev/vendor.mjs --update` downloads each package with `npm pack`, verifies the integrity and rebuilds the files.

| Component | Package | License | Files |
| --- | --- | --- | --- |
| **manifold-3d** (geometry kernel: Boolean operations, extrusion, offsets; Emscripten build of the Manifold C++ library) | `manifold-3d@3.5.5` | Apache-2.0 | `editor/vendor/manifold.js`, `editor/vendor/manifold.wasm`, `editor/vendor/LICENSE.manifold-apache-2.0.txt` |
| three.js (preview) | `three@0.187.0` | MIT, Copyright © 2010-2026 three.js authors | `editor/vendor/three.module.js`, `editor/vendor/three.core.js`, `editor/vendor/addons/controls/OrbitControls.js`, `editor/vendor/LICENSE.three.txt` |
| Shared writers and helpers (STL, 3MF, GLB, OBJ, PLY, mesh check, confirm dialog) | copies of the shared helper code of the 3D Model Viewer and STEP Viewer 3D plugins (the checksums are recorded in `editor/shared/SHARED.sha256`; a test fails if a file is edited here) | MIT (this project's own code) | `editor/shared/*.js`, `editor/shared/shell.css` |

The WebAssembly module of manifold-3d also contains **Clipper2** (polygon clipping, used for the 2D profiles; the C++ symbols `Clipper2Lib` are visible in the binary; upstream licenses it under the Boost Software License 1.0, which asks for no notice when the code is shipped only as machine-executable object code; its version is not recorded in the binary and was not determined), the Manifold library and the Emscripten runtime (MIT/NCSA, musl libc MIT, libc++ Apache-2.0 with LLVM exception);
these parts are normally contained in such a build, they are not itemised in the binary and were not verified there.

## What is not in this package

OpenCascade (Open CASCADE Technology, LGPL-2.1 with the Open CASCADE exception 1.0) and replicad (MIT) belong to the precise kernel of the separate plugin 3D Modeler Precise and are **not** part of this package: no file of them, no license text for them, no source archive. The steps that need that kernel (fillet, chamfer, shell) and STEP export are marked in the interface as "needs the precise kernel (not included in this edition)". The precise kernel is in the separate plugin 3D Modeler Precise (https://github.com/LifeGood-acc/3d-modeler-precise), with its license texts, a replaceable library file and an offer of its source.

## three.js (MIT)

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## manifold-3d (Apache-2.0)

The full license text is in `editor/vendor/LICENSE.manifold-apache-2.0.txt`. Manifold is Copyright The Manifold Authors; the project is
https://github.com/elalish/manifold. No NOTICE file is distributed in the npm package.
