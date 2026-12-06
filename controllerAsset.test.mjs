import assert from "node:assert/strict";
import test from "node:test";
import { packagedGripAsset } from "./controllerAsset.mjs";

test("native Pico grip selection preserves the runtime profile and hand", () => {
    for (const handedness of ["left", "right"]) {
        for (const profile of ["pico-4u", "pico-4"]) {
            assert.deepEqual(
                packagedGripAsset({ handedness, profiles: [profile, "generic-trigger"] }, { native: true, batched: true }),
                { path: `xr-input-profiles/profiles/${profile}/${handedness}.glb` }
            );
        }
    }
});

test("reference grips keep their mesh filter; unhanded sources have no model", () => {
    assert.deepEqual(packagedGripAsset({ handedness: "right", profiles: ["oculus-touch-v2"] }, { native: true, batched: true }),
        { path: "controller/controller-batched.gltf", meshNames: "mesh340565441" });
    assert.equal(packagedGripAsset({ handedness: "none", profiles: ["pico-4u"] }, { native: true }), null);
});
