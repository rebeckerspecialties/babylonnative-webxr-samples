# Flat Input Selection control

This developer-only workload isolates the selection grid on Metal, not the Quest compositor. It imports the pinned page's geometry and ripple shader, draws one 2032x2245 view with 4x MSAA, and omits the room, controller and XR HUD. The scored browser benchmark and launcher are unchanged.

Run `npm ci`, populate `third_party/webxr-samples` (or set `WEBXR_SAMPLES_DIR` to that pinned checkout), and run `node qualification/buildFlatSelection.cjs /path/to/flatSelection.js`. Package that file and `gridTimestampFeature.js` in the Playground Scripts directory before signing. Launch the normal native WebGPU Playground with those two script URLs in that order. The grid reports active shape counts and raster/compute GPU timestamps in 3x3, 2x2, 3x2, 2x3, 2x2, 3x3 order, excluding warmup. Reject missing timestamps or a missing grid-result.

The timed pass is offscreen: a clear-colored phone display is **not** evidence that the grid rendered correctly. For separate visual verification, include `presentFlatSelection.js` before `flatSelection.js`. This extra pass targets the iPhone Playground sRGB surface; do not use that run for timing. Require a display capture of the shapes. Results are neither stereo timings nor evidence of CPU cache behavior.
