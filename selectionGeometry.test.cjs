const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { adaptSelectionGeometry } = require("./selectionGeometry.cjs");

const upstream = process.env.WEBXR_SAMPLES_DIR || path.join(__dirname, "third_party/webxr-samples");
const html = fs.readFileSync(path.join(upstream, "webgpu/input-selection-benchmark.html"), "utf8");
const src = html.slice(html.indexOf("function pushParametricSurface("), html.indexOf("function createRuffledSpherePrimitive("));
function emit(source, tracked, columns, rows) {
    const vertices = [], triangles = [], events = [];
    const stream = {
        startGeometry: () => events.push("start"), endGeometry: () => events.push("end"),
        pushVertex: (...v) => vertices.push(v), pushTriangle: (...t) => triangles.push(t.join(",")),
    };
    new Function("interactive", source + ";return pushParametricSurface;")(tracked)(
        stream, columns, rows, (u, v) => [u, v, 1, 0, 0, 1]);
    assert.deepEqual(events, ["start", "end"]);
    return { vertices, triangles };
}
for (const [columns, rows] of [[0, 1], [1, 0], [1, 1], [31, 3], [32, 3], [33, 3], [320, 4], [512, 5]]) {
    test(`tracked and scored topology: ${columns}x${rows}`, () => {
        const adapted = adaptSelectionGeometry(src);
        const reference = emit(src, false, columns, rows);
        assert.deepEqual(emit(adapted, false, columns, rows), reference);
        const tracked = emit(adapted, true, columns, rows);
        assert.deepEqual(tracked.vertices, reference.vertices);
        assert.equal(tracked.triangles.length, 2 * columns * rows);
        if (columns > 32 && rows > 1) assert.notDeepEqual(tracked.triangles, reference.triangles);
        assert.deepEqual(tracked.triangles.sort(), reference.triangles.sort());
    });
}
