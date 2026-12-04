// The upstream page is hash-pinned by benchmarkPlugin. Keep its original
// topology and its scored traversal; only the tracked demonstration uses strips.
exports.adaptSelectionGeometry = function (source) {
    const original = `for (let row = 0; row < rows; ++row) {
          for (let column = 0; column < columns; ++column) {
            const index = row * rowStride + column;
            stream.pushTriangle(index, index + rowStride, index + 1);
            stream.pushTriangle(index + 1, index + rowStride, index + rowStride + 1);
          }
        }`;
    if (source.split(original).length !== 2) throw new Error("Review the input-selection surface topology");
    const strip = original.replace("column = 0; column < columns", "column = first; column < end");
    return source.replace(original, `const width = interactive ? 32 : columns;
        for (let first = 0; first < columns; first += width) {
          const end = Math.min(first + width, columns);
          ${strip}
        }`);
};
