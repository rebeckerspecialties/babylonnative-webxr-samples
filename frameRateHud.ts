import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { CompatibilityOptions } from "@babylonjs/core/Compat/compatibilityOptions";
import { AdvancedDynamicTexture } from "@babylonjs/gui/2D/advancedDynamicTexture";
import { TextBlock } from "@babylonjs/gui/2D/controls/textBlock";
import { XRFrameRate } from "./frameRate.mjs";
import { Glyphs, Cell, frameRateGeometry } from "./frameRateGlyphs.mjs";

export function attachFrameRateHud(scene, xr) {
    const manager = xr.baseExperience.sessionManager;
    const plane = new Mesh("XR frame rate", scene);
    plane.parent = xr.baseExperience.camera;
    plane.position.set(-0.28,0.22,scene.useRightHandedSystem ? -0.85 : 0.85);
    plane.isPickable = false;
    const texture = AdvancedDynamicTexture.CreateForMesh(plane,Cell*Glyphs.length,80,false);
    texture.background = "#17232a";
    plane.material!.backFaceCulling = false;
    const ctx = texture.getContext();
    ctx.save();
    ctx.font = "37px Arial";
    const advances = Array.from(Glyphs, c => Math.min(Cell - 2, Math.max(1,Math.ceil(ctx.measureText(c).width))));
    ctx.restore();
    for (let i=1; i<Glyphs.length; i++) {
        const label = new TextBlock("rate glyph " + i,Glyphs[i]);
        label.color = "white"; label.fontFamily = "Arial"; label.fontSize = 37;
        label.widthInPixels = Cell;
        label.leftInPixels = (i + 0.5 - Glyphs.length/2)*Cell;
        texture.addControl(label);
    }
    const glyphs = frameRateGeometry(advances, CompatibilityOptions.UseOpenGLOrientationForUV);
    const vertices = new VertexData();
    vertices.positions = glyphs.positions; vertices.normals = glyphs.normals;
    vertices.indices = glyphs.indices; vertices.uvs = glyphs.uvs;
    vertices.applyToMesh(plane,true);
    const show = (text: string) => {
        if (!glyphs.setText(text)) return;
        plane.updateVerticesData("uv",glyphs.uvs);
        plane.updateVerticesData("position",glyphs.positions);
    };
    const rate = new XRFrameRate();
    const reset = () => { rate.reset(); show("-- FPS"); };
    const frame = manager.onXRFrameObservable.add(() => {
        if (manager.session.visibilityState === "hidden") { reset(); return; }
        const fps = rate.sample(manager.currentTimestamp);
        if (fps !== undefined) show(fps.toFixed(1) + " FPS");
    });
    const end = manager.onXRSessionEnded.add(reset);
    scene.onDisposeObservable.addOnce(() => {
        manager.onXRFrameObservable.remove(frame);
        manager.onXRSessionEnded.remove(end);
        texture.dispose();
    });
}
