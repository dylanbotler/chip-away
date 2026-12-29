// Checks each answer, then chips at random over and over to see how often luck gets there.
// node rank.mjs fewest.json [tries] [words...]
import { block, wanted, shadow, pieces } from "../docs/block.js";
import fs from "fs";
const best = JSON.parse(fs.readFileSync(process.argv[2])), rows = [], T = +process.argv[3] || 2000, only = process.argv.slice(4);
let seed = 1; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const good = (want, c) => { const n = shadow(c); return pieces(c).length === 1 && want.every((w, s) => w === n[s] > 0); };
for (const [w, r] of Object.entries(best)) {
  if (only.length && !only.includes(w)) continue;
  const want = wanted(w), all = block(w);
  if (!good(want, r.cubes) || r.cubes.length !== r.fewest || r.cubes.some((c) => !all.includes(c))) throw Error(w);
  if (all.length === r.fewest) { rows.push([w, all.length, r.fewest, 1, all.length]); continue; }
  let hit = 0, sum = 0;
  for (let t = 0; t < T; t++) {
    let c = [...all];
    for (let moved = true; moved;) {
      moved = false;
      for (const i of [...c].sort(() => rnd() - 0.5)) { const d = c.filter((j) => j !== i); if (good(want, d)) { c = d; moved = true; } }
    }
    sum += c.length; hit += c.length === r.fewest;
  }
  rows.push([w, all.length, r.fewest, hit / T, sum / T]);
}
rows.sort((a, b) => b[3] - a[3]);
for (const r of rows) console.log(r[0], r[1], r[2], (r[3] * 100).toFixed(2) + "%", r[4].toFixed(1));
