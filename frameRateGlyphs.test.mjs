import assert from "node:assert/strict";
import test from "node:test";
import { Cell, Glyphs, frameRateGeometry } from "./frameRateGlyphs.mjs";

const widths = Array.from(Glyphs, c => c === "." || c === " " ? 10 : 22);
for (const invert of [false,true]) {
    test("fixed texture cells yield centered readable FPS, invertV="+invert, () => {
        const g = frameRateGeometry(widths, invert);
        const quad = slot => [g.positions[slot*12], g.positions[slot*12+3]];
        for (const text of ["-- FPS","0.0 FPS","71.8 FPS","120.0 FPS","9.1 FPS"]) {
            g.setText(text);
            assert.equal(g.setText(text),false);
            const end = quad(text.length+1);
            assert.ok(Math.abs(quad(0)[0]+end[1])<1e-6 && Math.abs(quad(0)[1]+end[0])<1e-6);
            for (let i=0;i<text.length;i++) {
                const j = (i+1)*8;
                assert.equal(quad(i)[1],quad(i+1)[0]);
                const center = (g.uvs[j] + g.uvs[j+2])*Glyphs.length/2;
                assert.ok(Math.abs(center - (Glyphs.indexOf(text[i])+.5)) < 1e-6);
                assert.ok(Math.abs(g.uvs[j+2]-g.uvs[j])*Cell*Glyphs.length <= Cell);
                assert.equal(g.uvs[j+1],Number(invert)); assert.equal(g.uvs[j+5],Number(!invert));
            }
            for(let i=text.length+2;i<g.indices.length/6;i++) assert.equal(quad(i)[0],quad(i)[1]);
        }
    });
}
