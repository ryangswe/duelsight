<!-- SPDX-License-Identifier: Apache-2.0 -->

- Cuts memory usage and cold-start time by switching Chrome to ONNX Runtime Web's native JSPI runtime (15 MiB) and Firefox to the plain WebAssembly runtime (13 MiB), eliminating memory growth across tab and page reloads.
- Shrinks the unpacked runtime by ~12–14 MiB (~3–4 MB smaller download) and binds the compute frame synchronously at page load for faster readiness on reloads and new tabs.
