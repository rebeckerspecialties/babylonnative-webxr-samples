// The HUD occupies the same 256 x 80 logical pixels as the original text block.
export const Glyphs = " 0123456789.-FPS";
export const Cell = 32;
export const PanelWidth = 256;
const Slots = 14;

export function frameRateGeometry(advance, invertV = false) {
    const positions = new Float32Array(Slots * 12), uvs = new Float32Array(Slots * 8);
    const normals = new Float32Array(positions.length), indices = [];
    for (let i = 0; i < Slots; ++i) {
        const n = 4 * i;
        indices.push(n, n+1, n+2, n, n+2, n+3);
        for (let j = 0; j < 4; ++j) {
            positions[3*(n+j)+1] = j < 2 ? -0.03 : 0.03;
            normals[3*(n+j)+2] = -1;
            uvs[2*(n+j)+1] = Number((j >= 2) !== invertV);
        }
    }
    let last;
    function setText(text) {
        if (text === last) return false;
        if (text.length + 2 > Slots || [...text].some(c => !Glyphs.includes(c))) throw Error("Unexpected FPS label: "+text);
        let width = 0;
        for (const c of text) width += advance[Glyphs.indexOf(c)];
        const scale = Math.min(1, PanelWidth / width);
        let x = 0;
        function quad(slot, end, glyph = 0) {
            const center = (glyph + 0.5) * Cell;
            const half = glyph === 0 ? 0 : advance[glyph] / 2;
            for (let j = 0; j < 4; ++j) {
                const right = j === 1 || j === 2;
                positions[slot*12+j*3] = ((right ? end : x) / PanelWidth - 0.5) * 0.19;
                uvs[slot*8+j*2] = (center + (right ? half : -half)) / (Cell * Glyphs.length);
            }
            x = end;
        }
        quad(0, (PanelWidth - width*scale)/2);
        let slot = 1;
        for (const c of text) {
            const glyph = Glyphs.indexOf(c);
            quad(slot++, x + advance[glyph]*scale, glyph);
        }
        while (slot < Slots) quad(slot++, PanelWidth);
        last = text;
        return true;
    }
    setText("-- FPS");
    return { positions, uvs, normals, indices, setText };
}
