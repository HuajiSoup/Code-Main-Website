import pixeler from "../../../../lib/pixeler.js";

var grid = [
    [1, 1, 1, 0, 1],
    [0, 1, 0, 0, 1],
    [1, 0, 1, 0, 1],
    [1, 0, 1, 1, 1],
    [0, 1, 0, 1, 0],
    [1, 0, 0, 0, 1],
]
console.log(pixeler.stringed(grid));
var parts = pixeler.isolate(grid);
for (const part of parts) {
    console.log(pixeler.stringed(part));
}
