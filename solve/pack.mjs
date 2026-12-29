// Checks every answer against the page's own rules, then packs each one as a hex number with a bit per cube.
// node pack.mjs fewest.json ../docs/fewest.json
import { block, wanted, shadow, pieces } from "../docs/block.js";
import fs from "fs";
const best = JSON.parse(fs.readFileSync(process.argv[2])), out = {};
for (const [w, r] of Object.entries(best)) {
  const n = shadow(r.cubes), all = new Set(block(w));
  if (!r.proved || r.cubes.length !== r.fewest || !r.cubes.every((c) => all.has(c)) || pieces(r.cubes).length !== 1 || !wanted(w).every((x, s) => x === n[s] > 0)) throw Error(w);
  out[w] = r.cubes.reduce((a, c) => a | 1n << BigInt(c), 0n).toString(16);
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
const v = Object.values(best);
console.log(v.length, "solved,", v.filter((r) => r.fewest === r.block).length, "with nothing to chip,", v.filter((r) => 2 * r.fewest - r.shadow <= 0 ).length, "at the floor");
