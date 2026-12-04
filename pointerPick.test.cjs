const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const patch = require("./pointerPick.cjs");
const source = fs.readFileSync(require.resolve("@babylonjs/core/XR/features/WebXRControllerPointerSelection.pure.js"), "utf8");
const adapted = patch(source);

test("picking does not instantiate the default utility scene; explicit mesh creation still can", () => {
    assert.throws(() => patch(adapted), /Recheck/);
    assert.match(adapted, /this\._options\.customUtilityLayerScene \|\| UtilityLayerRenderer\.DefaultUtilityLayer\.utilityLayerScene/);
    const block = adapted.slice(adapted.indexOf("let utilityScenePick = null;"), adapted.indexOf("const originalScenePick"));
    const pick = Function("UtilityLayerRenderer", "controllerData", block + "return utilityScenePick;");
    const scene = {}, ray = {}, predicate = {};
    const host = { _scene: scene, _options: {}, raySelectionPredicate: predicate };
    const layers = { get DefaultUtilityLayer() { throw Error("Created a layer while picking"); } };
    assert.equal(pick.call(host, layers, { tmpRay:ray }), null);
    const hit = { pickWithRay(r, p) { assert.equal(r, ray); assert.equal(p, predicate); return this; } };
    layers._DefaultUtilityLayer = { originalScene: {}, utilityLayerScene: hit };
    assert.equal(pick.call(host, layers, { tmpRay:ray }), null);
    layers._DefaultUtilityLayer.originalScene = scene;
    assert.equal(pick.call(host, layers, { tmpRay:ray }), hit);
    host._options.customUtilityLayerScene = Object.create(hit);
    assert.equal(pick.call(host, layers, { tmpRay:ray }), host._options.customUtilityLayerScene);
});
