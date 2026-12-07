// Consume the shared UI at build time, never package the visualization app or its archives.
const path = require("node:path");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const publicMenu = process.argv[2] === "--public";
const workspace = publicMenu ? __dirname : path.resolve(process.argv[2]);
const engineSource = process.env.WEBXR_BABYLON_SOURCE;
const engineRevision = process.env.WEBXR_BABYLON_REVISION;
if (Boolean(engineSource) !== Boolean(engineRevision)) throw Error("Set both WEBXR_BABYLON_SOURCE and WEBXR_BABYLON_REVISION");
const modules = engineSource ? path.join(fs.realpathSync(engineSource), "packages/public") : path.resolve(process.argv[3]);
if (engineSource) {
    const git = (...args) => execFileSync("git", ["-C", engineSource, ...args], { encoding: "utf8" }).trim();
    if (!/^[0-9a-f]{40}$/.test(engineRevision) || git("rev-parse", "HEAD") !== engineRevision || git("status", "--porcelain", "--untracked-files=no")) {
        throw Error("The Babylon.js checkout must be clean and match WEBXR_BABYLON_REVISION");
    }
    for (const pkg of ["core", "gui", "loaders"]) {
        if (!fs.existsSync(path.join(modules, "@babylonjs", pkg, "index.js"))) throw Error(`Build @babylonjs/${pkg} in the pinned checkout first`);
    }
    const scene = fs.readFileSync(path.join(modules, "@babylonjs/core/scene.pure.js"), "utf8");
    if (!scene.includes("_canSkipParentClear")) throw Error("The pinned source must include the spectator-safe projection-only clear policy");
}
const output = path.resolve(process.argv[4]);
if (!output) throw Error("Usage: node buildLauncher.cjs FACTOTUM_WORKSPACE BABYLON_NODE_MODULES OUTPUT_DIRECTORY");
const esbuild = require(require.resolve("esbuild", { paths: [workspace] }));
const ui = path.join(workspace, "apps/visualization/src/app/components/babylonUi");
fs.mkdirSync(output, { recursive: true });
esbuild.build({
    entryPoints: [path.join(__dirname, "launcher.ts")], outfile: path.join(output, "launcher.js"),
    bundle: true, format: "iife", platform: "browser", target: "chrome112", minify: true,
    plugins: [require("./benchmarkPlugin.cjs")(), ...(engineSource ? [] : [{ name: "pinned-babylon-adaptations", setup(build) {
        build.onLoad({ filter: /\/XR\/features\/WebXRControllerPointerSelection\.pure\.js$/ }, args => ({
            contents: require("./pointerPick.cjs")(fs.readFileSync(args.path, "utf8")), resolveDir: path.dirname(args.path)
        }));
        build.onLoad({ filter: /\/scene\.pure\.js$/ }, args => {
            if (!args.path.endsWith("/@babylonjs/core/scene.pure.js")) return;
            return { contents: require("./noMirrorScene.cjs")(fs.readFileSync(args.path, "utf8")), resolveDir: path.dirname(args.path) };
        });
        build.onLoad({ filter: /\/Engines\/WebGPU\/webgpuTextureManager\.js$/ }, args => {
            const src = fs.readFileSync(args.path, "utf8");
            const eager = /^(\s*)this\._getVideoPipeline\("rgba8unorm"[^\n]*\);$/gm;
            if (Array.from(src.matchAll(eager)).length !== 1) throw Error("Check the external texture prewarm against the pinned Babylon release");
            return { contents: src.replace(eager, line => 'if (typeof this._device.importExternalTexture === "function") {' + line + '}'), resolveDir: path.dirname(args.path) };
        });
    } }])],
    ...(publicMenu ? {} : { tsconfig: path.join(workspace, "tsconfig.base.json") }), nodePaths: [path.join(workspace, "node_modules")],
    alias: { "sample-menu": path.join(__dirname, publicMenu ? "publicMenu.ts" : "factotumMenu.ts"), "factotum-ui": ui, "@babylonjs/core": path.join(modules, "@babylonjs/core"), "@babylonjs/gui": path.join(modules, "@babylonjs/gui"), "@babylonjs/loaders": path.join(modules, "@babylonjs/loaders") },
}).then(() => {
    fs.copyFileSync(path.join(__dirname, "launcher.html"), path.join(output, "launcher.html"));
    fs.writeFileSync(path.join(output, "babylonjs-source.json"), JSON.stringify({ revision: engineRevision ?? null }) + "\n");
}).catch(() => process.exitCode = 1);
