// The letters, and the block of cubes that casts them.
// Cube (x, y, z) is number x + 5y + 25z: x goes right, y goes back, z goes up.
export const N = 5;
const FONT = {
  A: "#####|#...#|#####|#...#|#...#", B: "####.|#..#.|#####|#...#|#####", C: "#####|#....|#....|#....|#####",
  D: "####.|#...#|#...#|#...#|####.", E: "#####|#....|####.|#....|#####", F: "#####|#....|####.|#....|#....",
  G: "#####|#....|#.###|#...#|#####", H: "#...#|#...#|#####|#...#|#...#", I: "#####|..#..|..#..|..#..|#####",
  J: "#####|...#.|...#.|#..#.|####.", K: "#...#|#..#.|###..|#..#.|#...#", L: "#....|#....|#....|#....|#####",
  M: "#####|#.#.#|#.#.#|#.#.#|#...#", N: "#...#|##..#|#.#.#|#..##|#...#", O: "#####|#...#|#...#|#...#|#####",
  P: "#####|#...#|#####|#....|#....", Q: "#####|#...#|#.#.#|#..##|#####", R: "#####|#...#|#####|#..#.|#...#",
  S: "#####|#....|#####|....#|#####", T: "#####|..#..|..#..|..#..|..#..", U: "#...#|#...#|#...#|#...#|#####",
  V: "#...#|#...#|#...#|.#.#.|..#..", W: "#...#|#.#.#|#.#.#|#.#.#|#####", X: "#...#|.#.#.|..#..|.#.#.|#...#",
  Y: "#...#|#...#|#####|..#..|..#..", Z: "#####|...#.|..#..|.#...|#####",
};
export const lit = (c, row, col) => FONT[c].split("|")[row][col] === "#";

// Walls: 0 is the left wall, 1 the back wall, 2 the floor. A square is wall * 25 + row * 5 + column.
export const squares = (i) => {
  const x = i % 5, y = (i / 5 | 0) % 5, z = i / 25 | 0;
  return [(4 - z) * 5 + y, 25 + (4 - z) * 5 + x, 50 + (4 - y) * 5 + x];
};
const SQ = Array.from({ length: 125 }, (_, i) => squares(i));
export const NEXT = Array.from({ length: 125 }, (_, i) => {
  const x = i % 5, y = (i / 5 | 0) % 5, z = i / 25 | 0, n = [];
  if (x) n.push(i - 1); if (x < 4) n.push(i + 1);
  if (y) n.push(i - 5); if (y < 4) n.push(i + 5);
  if (z) n.push(i - 25); if (z < 4) n.push(i + 25);
  return n;
});
export const wanted = (word) => Array.from({ length: 75 }, (_, s) => lit(word[s / 25 | 0], (s % 25) / 5 | 0, s % 5));
export const shadow = (cubes) => { const n = new Uint8Array(75); for (const i of cubes) for (const s of SQ[i]) n[s]++; return n; };
export const pieces = (cubes) => {
  const left = new Set(cubes), out = [];
  for (const a of cubes) {
    if (!left.delete(a)) continue;
    const p = [a];
    for (const i of p) for (const j of NEXT[i]) if (left.delete(j)) p.push(j);
    out.push(p);
  }
  return out.sort((a, b) => b.length - a.length);
};
// The biggest single piece that casts all three letters, or null if there isn't one.
export const block = (word) => {
  const want = wanted(word), all = [];
  for (let i = 0; i < 125; i++) if (SQ[i].every((s) => want[s])) all.push(i);
  const whole = (p) => { const n = shadow(p); return want.every((w, s) => !w || n[s]); };
  if (!whole(all)) return null;
  return pieces(all).find(whole) ?? null;
};
