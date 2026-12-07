const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

function launch(source, revision) {
    return spawnSync(process.execPath, ["buildLauncher.cjs", "--public", "node_modules", "build/launcher"], {
        cwd: __dirname,
        encoding: "utf8",
        env: { ...process.env, WEBXR_BABYLON_SOURCE: source, WEBXR_BABYLON_REVISION: revision },
    });
}

test("rejects a source override without its exact revision", () => {
    const result = launch(__dirname, "");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Set both WEBXR_BABYLON_SOURCE and WEBXR_BABYLON_REVISION/);
});

test("rejects a checkout whose revision does not match the requested pin", () => {
    const result = launch(path.resolve(__dirname, "third_party/BabylonNative"), "0".repeat(40));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /checkout must be clean and match WEBXR_BABYLON_REVISION/);
});
