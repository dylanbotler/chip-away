import { block, wanted, shadow, squares, pieces, NEXT } from "./block.js";

const LEVELS = ["ICE", "TIP", "CUB", "MOO", "BEE", "SPA", "WEB", "BAG", "GEB", "BOA", "BOW", "BOB", "BEG"];
const $ = (id) => document.getElementById(id);
const cv = $("room"), g = cv.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const store = { get: () => { try { return JSON.parse(localStorage["chip-away"]) || {}; } catch { return {}; } }, set: (v) => { try { localStorage["chip-away"] = JSON.stringify(v); } catch {} } };
const answers = await (await fetch("fewest.json")).json();
const answer = (w) => { const n = BigInt("0x" + answers[w]); return Array.from({ length: 125 }, (_, i) => i).filter((i) => n >> BigInt(i) & 1n); };

let word, want, all, cubes, fewest, past, adding = false, shown = false;
let free = new Set(), spots = new Set(), over = null, bad = { cubes: new Set(), sq: new Set(), t: 0 }, gone = [];
const best = store.get();

// What would go wrong if this cube went: squares that lose their shadow, or cubes that come loose.
function harm(i) {
  const rest = [...cubes].filter((c) => c !== i), n = shadow(rest);
  const sq = squares(i).filter((s) => !n[s]);
  return { sq, loose: pieces(rest).slice(1).flat() };
}
function work() {
  free = new Set([...cubes].filter((i) => { const h = harm(i); return !h.sq.length && !h.loose.length; }));
  spots = new Set(all.filter((i) => !cubes.has(i) && NEXT[i].some((j) => cubes.has(j))));
}
const say = (t) => { $("say").textContent = t; };

function tell() {
  const n = cubes.size, won = n === fewest;
  $("now").textContent = n;
  $("goal").textContent = n === fewest ? "cubes, and nobody\ncan do it in fewer" : `cubes. It can be\ndone with ${fewest}`;
  $("undo").disabled = !past.length; $("over").disabled = n === all.length; $("back").disabled = n === all.length && !adding;
  $("back").setAttribute("aria-pressed", adding);
  $("back").textContent = adding ? "Done putting back" : "Put cubes back";
  const stuck = !free.size && !won;
  $("show").hidden = !stuck;
  if (won && !shown && best[word] !== n) { best[word] = n; store.set(best); }
  const later = LEVELS.slice(LEVELS.indexOf(word) + 1), next = [...later, ...LEVELS].find((w) => best[w] === undefined && w !== word);
  $("next").hidden = !won || !next; $("next").textContent = `Next: ${next}`; $("next").value = next;
  for (const b of $("levels").children) {
    b.classList.toggle("done", best[b.value] !== undefined);
    b.toggleAttribute("aria-current", b.value === word);
    b.ariaLabel = b.value + (best[b.value] !== undefined ? ", done" : "");
  }
  if (won) say(all.length === fewest ? `Every cube in ${word} is holding something up. There’s nothing to chip.` : shown ? "That’s one way to do it. There may be others." : `Got it. ${fewest} is the fewest there is.`);
  else if (adding) say("Tap an outline to put that cube back.");
  else if (stuck) say(`Stuck. Nothing else can go, but ${n - fewest === 1 ? "one fewer is" : `${n - fewest} fewer is`} possible. Put a few back and go another way.`);
}
function start(w, quiet) {
  word = w; want = wanted(w); all = block(w); cubes = new Set(all); fewest = answer(w).length;
  past = []; adding = false; shown = false; over = null; gone = [];
  if (!quiet) history.replaceState(null, "", "#" + w);
  say("Orange cubes can go. Brown ones are holding something up. Drag to turn it round.");
  work(); tell(); swing(); draw();
}
function change(next) { past.push([...cubes]); cubes = new Set(next); shown = false; work(); }
function tap(i) {
  if (adding) { if (!spots.has(i)) return; change([...cubes, i]); say(""); tell(); return draw(); }
  if (free.has(i)) {
    change([...cubes].filter((c) => c !== i)); say("");
    if (!still.matches) gone.push({ i, t: performance.now() });
    over = null; tell(); return draw();
  }
  const h = harm(i);
  bad = { cubes: new Set(h.loose), sq: new Set(h.sq), t: performance.now() };
  say(h.sq.length ? `That one’s holding up a bit of the ${[...new Set(h.sq.map((s) => word[s / 25 | 0]))].join(" and the ")}.` : `Take that one and ${h.loose.length === 1 ? "a cube comes" : `${h.loose.length} cubes come`} loose.`);
  draw();
}

// The view. v points from the block to you, r is right on the screen and u is up.
const HOME = [-Math.PI / 4, 0.56], GAP = 4, LO = -GAP, HI = 5 + GAP;
let yaw = HOME[0], pitch = HOME[1], v, r, u, W, H, K, ox, oy, frame = 0, turn = null;
function aim() {
  const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  v = [cp * ca, cp * sa, sp]; r = [-sa, ca, 0]; u = [-sp * ca, -sp * sa, cp];
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const MID = [(LO + 6) / 2, (HI - 1) / 2, (LO + 6) / 2];
const at = (p) => { const q = [p[0] - MID[0], p[1] - MID[1], p[2] - MID[2]]; return [ox + K * dot(q, r), oy - K * dot(q, u)]; };
function swing() {
  if (still.matches) { [yaw, pitch] = HOME; return; }
  yaw = HOME[0] + Math.atan2(Math.sin(yaw - HOME[0]), Math.cos(yaw - HOME[0]));
  turn = { from: [yaw === HOME[0] ? HOME[0] - 0.7 : yaw, yaw === HOME[0] ? 0.4 : pitch], to: HOME, t: performance.now(), d: 900 };
}
const poly = (ps, fill, line, w = 1) => {
  g.beginPath(); for (const p of ps) g.lineTo(...at(p)); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = "round"; g.stroke(); }
};
// Corners of a flat square: on wall w, square from (a, b) to (c, d) in the wall's own two directions.
const flat = (w, a, b, c, d) => {
  const f = [(p, q) => [LO, p, q], (p, q) => [p, HI, q], (p, q) => [p, q, LO]][w];
  return [f(a, b), f(c, b), f(c, d), f(a, d)];
};
const pane = (s) => { const w = s / 25 | 0, row = (s % 25) / 5 | 0, col = s % 5; return flat(w, col, 4 - row, col + 1, 5 - row); };
const WALLS = [["#ffd23f", flat(0, -1, LO, HI, 6)], ["#ffc21f", flat(1, LO, LO, 6, 6)], ["#ffe27a", flat(2, LO, -1, 6, HI)]];
const seen = (w) => [v[0] > 0, v[1] < 0, v[2] > 0][w];
const FACES = [[0, 1], [0, 0], [1, 1], [1, 0], [2, 1], [2, 0]].map(([ax, hi]) => {
  const n = [0, 0, 0]; n[ax] = hi ? 1 : -1;
  const [p, q] = [0, 1, 2].filter((k) => k !== ax);
  return { ax, hi, n, step: (hi ? 1 : -1) * [1, 5, 25][ax], c: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const o = [0, 0, 0]; o[ax] = hi; o[p] = a; o[q] = b; return o; }) };
});
const PAINT = { free: ["#ff6a3d", "#e04a22", "#ff9a6b"], held: ["#8d3f3a", "#6e2c30", "#a9574b"], won: ["#fff3e2", "#f3d9bd", "#ffffff"], hot: ["#ffffff", "#ffe9d6", "#ffffff"], bad: ["#ff2e7e", "#d41462", "#ff6fa5"] };
const xyz = (i) => [i % 5, (i / 5 | 0) % 5, i / 25 | 0];
const byDepth = (a, b) => dot(xyz(a), v) - dot(xyz(b), v);
const faces = (i, size = 1) => { const o = xyz(i); return FACES.filter((f) => dot(f.n, v) > 1e-6).map((f) => [f, f.c.map((c) => c.map((k, j) => o[j] + 0.5 + (k - 0.5) * size))]); };
const hidden = (i, f, set) => { const c = xyz(i)[f.ax]; return (f.hi ? c < 4 : c > 0) && set.has(i + f.step); };

function draw() { if (!frame) frame = requestAnimationFrame(paint); }
function paint(now) {
  frame = 0;
  let more = false;
  if (turn) {
    const k = Math.min(1, (now - turn.t) / turn.d), e = 1 - (1 - Math.max(0, k)) ** 3;
    yaw = turn.from[0] + (turn.to[0] - turn.from[0]) * e; pitch = turn.from[1] + (turn.to[1] - turn.from[1]) * e;
    if (k < 1) more = true; else turn = null;
  }
  aim();
  const d = Math.min(devicePixelRatio || 1, 2.5);
  W = cv.clientWidth; H = cv.clientHeight;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  K = Math.min(W / 14.8, H / 17); ox = W / 2; oy = H / 2;
  const lit = shadow(cubes), badNow = now - bad.t < 1100;
  if (badNow) more = true;
  const mark = new Set(over === null ? [] : squares(over));
  WALLS.forEach(([c, ps], w) => {
    if (!seen(w)) return poly(ps, null, "#ffffff40", 1.5);
    poly(ps, c, c, 1);
    for (let s = w * 25; s < w * 25 + 25; s++) {
      if (!lit[s]) continue;
      const col = badNow && bad.sq.has(s) ? "#ff2e7e" : mark.has(s) ? "#5b3fd6" : "#22104f";
      poly(pane(s), col, col, 0.8);
    }
  });
  if (over !== null) {
    g.setLineDash([4, 5]);
    const o = xyz(over).map((c) => c + 0.5);
    [[LO, o[1], o[2]], [o[0], HI, o[2]], [o[0], o[1], LO]].forEach((e, w) => {
      if (!seen(w)) return;
      g.beginPath(); g.moveTo(...at(o)); g.lineTo(...at(e)); g.strokeStyle = "#5b3fd6"; g.lineWidth = 2; g.stroke();
    });
    g.setLineDash([]);
  }
  gone = gone.filter((c) => now - c.t < 260);
  if (gone.length) more = true;
  const list = [...cubes, ...gone.map((c) => c.i).filter((i) => !cubes.has(i)), ...(adding ? spots : [])];
  for (const i of [...new Set(list)].sort(byDepth)) {
    const there = cubes.has(i), out = gone.find((c) => c.i === i);
    if (!there && !out) {
      for (const [, ps] of faces(i, 0.9)) poly(ps, i === over ? "#ffffffcc" : "#ffffff2e", "#fff", 1.5);
      continue;
    }
    const size = there ? 1 : 1 - Math.max(0, (now - out.t) / 260);
    const kind = !there ? "hot" : badNow && bad.cubes.has(i) ? "bad" : i === over && !adding ? (free.has(i) ? "hot" : "bad") : free.has(i) ? "free" : cubes.size === fewest ? "won" : "held";
    for (const [f, ps] of faces(i, size)) if (!there || !hidden(i, f, cubes)) poly(ps, PAINT[kind][f.ax], "#3a1230", 1.2);
  }
  if (more) draw();
}

// Which cube is under the pointer, nearest first.
function pick(x, y) {
  const set = adding ? spots : cubes;
  for (const i of [...new Set([...cubes, ...(adding ? spots : [])])].sort(byDepth).reverse())
    for (const [, ps] of faces(i, set.has(i) && adding ? 0.9 : 1)) {
      const q = ps.map(at); let s = 0;
      for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; s += Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); }
      if (Math.abs(s) === 4) return set.has(i) ? i : null;
    }
  return null;
}
const hover = (i) => { if (i !== over) { over = i; draw(); } cv.classList.toggle("cube", i !== null); };
const spot = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
let down = null;
cv.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  turn = null; aim(); down = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false, id: e.pointerId }; hover(pick(...spot(e)));
});
cv.addEventListener("pointermove", (e) => {
  if (!down) return e.pointerType === "mouse" && !turn ? hover(pick(...spot(e))) : undefined;
  if (e.pointerId !== down.id) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (!down.moved && Math.hypot(dx, dy) < 6) return;
  if (!down.moved) { down.moved = true; cv.setPointerCapture(e.pointerId); hover(null); cv.classList.add("drag"); }
  yaw = down.yaw - dx * 0.009; pitch = Math.max(0.04, Math.min(1.5, down.pitch + dy * 0.007)); draw();
});
const lift = (e) => {
  if (!down || e.pointerId !== down.id) return;
  const was = down; down = null; cv.classList.remove("drag");
  if (e.type === "pointerup" && !was.moved) { const i = pick(...spot(e)); if (i !== null) tap(i); }
  hover(e.pointerType === "mouse" && e.type === "pointerup" ? pick(...spot(e)) : null);
};
cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
cv.addEventListener("pointerleave", () => { if (!down) hover(null); });

const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
cv.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "q" || k === "e") { turn = null; yaw += k === "q" ? -0.2 : 0.2; draw(); return; }
  if ((k === "enter" || k === " ") && over !== null) { e.preventDefault(); const i = over; tap(i); if (over === null) step(i, [0, 0]); return; }
  if (ARROW[e.key]) { e.preventDefault(); step(over, ARROW[e.key]); }
});
// Moves to the nearest cube you can see in that direction.
function step(from, [dx, dy]) {
  const mid = (i) => at(xyz(i).map((c) => c + 0.5));
  const o = from === null ? [ox, oy] : mid(from);
  let near = null, dist = Infinity;
  for (const i of adding ? spots : cubes) {
    if (i === from) continue;
    const m = mid(i), a = m[0] - o[0], b = m[1] - o[1], f = a * dx + b * dy, side = Math.abs(a * dy) + Math.abs(b * dx);
    if ((dx || dy) && from !== null && f < K * 0.3) continue;
    if (!faces(i).some(([, ps]) => { const q = ps.map(at); return pick((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2) === i; })) continue;
    const s = dx || dy ? f + side * 2 : Math.hypot(a, b);
    if (s < dist) { dist = s; near = i; }
  }
  if (near !== null) hover(near);
}

$("undo").onclick = () => { cubes = new Set(past.pop()); shown = false; say(""); work(); tell(); draw(); };
$("over").onclick = () => start(word);
$("back").onclick = () => { adding = !adding; over = null; say(""); work(); tell(); draw(); };
$("show").onclick = () => { change(answer(word)); shown = true; adding = false; tell(); draw(); };
$("next").onclick = (e) => { start(e.currentTarget.value); cv.focus({ preventScroll: true }); };
for (const w of LEVELS) { const b = document.createElement("button"); b.value = b.textContent = w; b.onclick = () => start(w); $("levels").append(b); }

const possible = (w) => Object.hasOwn(answers, w);
function own(w) {
  if (!/^[A-Z]{3}$/.test(w)) return say("Give me three letters, A to Z.");
  if (possible(w)) return start(w);
  const [a, b, c] = w, others = [...new Set([a + c + b, b + a + c, b + c + a, c + a + b, c + b + a])].filter(possible);
  say(`No block can cast ${w} with my letters.` + (others.length ? ` ${others.join(", ").replace(/, (?!.*, )/, " and ")} would work, though.` : ""));
}
$("own").onsubmit = (e) => { e.preventDefault(); own($("word").value.trim().toUpperCase()); };
const hash = () => decodeURIComponent(location.hash.slice(1)).toUpperCase();
addEventListener("hashchange", () => { if (possible(hash())) start(hash()); });
new ResizeObserver(draw).observe(cv);
aim();
start(possible(hash()) ? hash() : LEVELS.find((w) => best[w] === undefined) ?? LEVELS[0], true);
