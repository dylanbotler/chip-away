# Finds the fewest cubes that keep all three shadows and stay in one piece, and proves it.
# python fewest.py blocks.json out.json
import json, sys
from collections import Counter
from multiprocessing import Pool
from ortools.sat.python import cp_model

def squares(i):
    x, y, z = i % 5, i // 5 % 5, i // 25
    return ((0, 4 - z, y), (1, 4 - z, x), (2, 4 - y, x))

def beside(i, j):
    return sum(abs(a - b) for a, b in zip((i % 5, i // 5 % 5, i // 25), (j % 5, j // 5 % 5, j // 25))) == 1

def fewest(job):
    word, cubes = job
    m = cp_model.CpModel()
    on = {i: m.new_bool_var(f"c{i}") for i in cubes}
    cast = {}
    for i in cubes:
        for s in squares(i): cast.setdefault(s, []).append(on[i])
    for c in cast.values(): m.add_bool_or(c)
    # One piece: every cube but the root hangs off a neighbour that is nearer the root.
    root = {i: m.new_bool_var("") for i in cubes}
    far = {i: m.new_int_var(0, len(cubes), "") for i in cubes}
    m.add_exactly_one(root.values())
    hangs = {i: [root[i]] for i in cubes}
    for i in cubes:
        m.add_implication(root[i], on[i])
        m.add(far[i] == 0).only_enforce_if(root[i])
        for j in cubes:
            if beside(i, j):
                a = m.new_bool_var("")
                m.add_implication(a, on[j])
                m.add(far[i] >= far[j] + 1).only_enforce_if(a)
                hangs[i].append(a)
    for i in cubes: m.add(sum(hangs[i]) == on[i])
    m.add(2 * sum(on.values()) >= len(cast) - 1)
    m.minimize(sum(on.values()))
    s = cp_model.CpSolver()
    s.parameters.num_workers = 4
    s.parameters.max_time_in_seconds = 600
    r = s.solve(m)
    return word, dict(block=len(cubes), shadow=len(cast), fewest=int(s.objective_value), proved=r == cp_model.OPTIMAL,
                      bound=s.best_objective_bound, cubes=[i for i in cubes if s.value(on[i])], time=round(s.wall_time, 1))

if __name__ == "__main__":
    jobs = sorted(json.load(open(sys.argv[1])).items(), key=lambda j: len(j[1]))
    out = {}
    with Pool(3) as p:
        for w, r in p.imap(fewest, jobs):
            out[w] = r
            print(w, r["block"], r["fewest"], (r["shadow"]) // 2, "" if r["proved"] else f"NOT PROVED {r['bound']}", r["time"], flush=True)
    json.dump(out, open(sys.argv[2], "w"))
    print(Counter(r["proved"] for r in out.values()))
