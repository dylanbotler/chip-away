// Prints every three letters that make a block, with the cubes in it.
import { block } from "../docs/block.js";
const abc = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"], out = {};
for (const a of abc) for (const b of abc) for (const c of abc) { const p = block(a + b + c); if (p) out[a + b + c] = p; }
console.log(JSON.stringify(out));
