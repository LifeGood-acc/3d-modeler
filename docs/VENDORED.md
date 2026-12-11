# Vendored third-party files

Every file below `editor/vendor/` is a third-party file that this project does **not** write. Each one is a copy of a file in a pinned npm package, except where a note says otherwise. This page lists, for every such file, where it comes from, its version, its license, its size and its SHA-256, and how to verify and rebuild it. Sizes and SHA-256 values were measured on the files of this folder (version 0.14.3) and agree with `dev/vendor.json`; `node dev/gen-vendored.mjs --check` (run by a unit test) fails when this page and the files drift apart.

## Verify and rebuild

```sh
npm ci                         # installs the exact packages locked in package-lock.json (integrity hashes)
npm run build                  # copies the files out of node_modules into editor/vendor
npm run verify-build           # compares what the locked packages give with the files in the folder (exit 1 on any difference)
node dev/vendor.mjs --check    # offline: the SHA-256 of every vendored file against dev/vendor.json
node dev/vendor.mjs --update   # fetches each package with `npm pack`, checks its integrity and rewrites the files
```

`dev/vendor.json` is the machine-readable source of this page (package, version, tarball integrity, file path inside the package, SHA-256). `THIRD_PARTY_NOTICES.md` has the license notices and `LICENSES.md` the one-page list. Anything that is not listed here is the project's own code (MIT, see `LICENSE`), including `editor/shared/`. No file listed here is minified, compressed or edited by this project: each one is byte for byte the file of the npm package (the small edition has no patched file and no file that is not from an npm package).

`npm ci` also installs the packages that `manifold-3d` needs for its own tools (for example `sharp` and `@gltf-transform/*`); they are only used when somebody runs those tools and **none of their files is part of this plugin** (see `package-lock.json`).

## three 0.187.0 (MIT)

- npm: https://www.npmjs.com/package/three/v/0.187.0
- source: https://github.com/mrdoob/three.js/tree/r187
- tarball integrity: `sha512-Qiu7R+Cmh8CstZsY1uJOSWnVlfo7ZtNLV7mF8Jltk3LB3AtDu9cRZlcnRKkAk8Y4z6KKw35z7Y7Urd7jWY8etA==` (equals the entry in `package-lock.json`)

| File in this repository | Path in the package | Size | License | SHA-256 |
| --- | --- | ---: | --- | --- |
| `editor/vendor/three.module.js` | `build/three.module.js` | 658,900 B | MIT (three 0.187.0) | `104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341` |
| `editor/vendor/three.core.js` | `build/three.core.js` | 1,474,799 B | MIT (three 0.187.0) | `613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578` |
| `editor/vendor/LICENSE.three.txt` | `LICENSE` | 1,081 B | license text | `8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc` |
| `editor/vendor/addons/controls/OrbitControls.js` | `examples/jsm/controls/OrbitControls.js` | 40,918 B | MIT (three 0.187.0) | `e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c` |

Subtotal of this package: 2,175,698 B.

## manifold-3d 3.5.5 (Apache-2.0)

- npm: https://www.npmjs.com/package/manifold-3d/v/3.5.5
- source: https://github.com/elalish/manifold
- tarball integrity: `sha512-IinnMlac/DNvde+nJTqxmqeyAA9fmFVZ9Vupqgl5juXLbh0lw5KNaPIh8BEwWIORu240D5YvH0FGw9f10uW7Yg==` (equals the entry in `package-lock.json`)

| File in this repository | Path in the package | Size | License | SHA-256 |
| --- | --- | ---: | --- | --- |
| `editor/vendor/manifold.js` | `manifold.js` | 82,371 B | Apache-2.0 (manifold-3d 3.5.5) | `ca3c8a88df63bb3083013d1eb7f700bf23216594f6e98a2566e34f55d7341ce8` |
| `editor/vendor/manifold.wasm` | `manifold.wasm` | 542,744 B | Apache-2.0 (manifold-3d 3.5.5) | `b172438703ef72dea983481a9a0328d43a9f09e224f6ab093e7bbc99f4372314` |
| `editor/vendor/LICENSE.manifold-apache-2.0.txt` | `LICENSE` | 11,357 B | license text | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |

Subtotal of this package: 636,472 B.

Total of all files listed on this page: 2,812,170 B.
