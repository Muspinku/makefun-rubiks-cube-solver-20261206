# CubeSage — Multi-Axis Kociemba Rubik's Cube Solver

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Muspinku/makefun-rubiks-cube-solver-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Muspinku/makefun-rubiks-cube-solver-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A Rubik's Cube solver for the [make.fun bounty "Build the best Rubik's Cube solver, 6 December 2026"](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) ($150, scored by a deterministic metric on 10 scrambled cubes, par = scramble length − 2).

## How it works

The solver is Herbert Kociemba's two-phase algorithm (cubejs 1.3.2, MIT — see `NOTICE`), driven harder than the house baseline in three ways:

1. **Guaranteed fallback** — first it takes the first solution of at most 22 moves, exactly the house baseline's answer, so no cube is ever left unanswered. The fallback search is node-capped (8M nodes, with a 24-move / 30M-node retry) so one pathological cube can never eat the set's whole wall budget.
2. **Continued search** — instead of stopping at the first solution, it keeps searching under a fixed node budget for shorter solutions (adaptive `maxLength`: each attempt only accepts something shorter than the best so far).
3. **Multi-axis search** — the two-phase algorithm treats the U/D axis specially, so the same cube can have a much shorter solution when a different axis is vertical. Each cube is also solved with R/L and F/B as the vertical axis (`rot.mjs` reorients the cube through exact 3D facelet coordinates, then maps the solution back). Every candidate is verified by replaying it on the original cube before it is kept.

Everything is deterministic: search budgets are node counts, never the clock — no clock reads, no randomness — so two executions on the same set produce byte-identical outputs. The whole set of ten takes about 14 seconds, well inside the 60-second wall budget.

## Results (practice set)

| | Score | Avg. length |
|---|---|---|
| House baseline (two-phase 1.0.0, first ≤ 22) | 585,405 | 21.7 moves |
| **CubeSage (this entry)** | **692,470** | **19.2 moves** |

Solutions found on the practice set: 19, 20, 19, 20, 19, 19, 20, 18, 20, 18 moves (pars 16, 14, 15, 14, 16, 14, 16, 15, 15, 15). All ten verified to solve their cubes.

## Files

- `main.ts` — the entrypoint: reads `/input/<id>/cube.txt`, writes `/output/<id>/solution.txt`.
- `twophase.mjs` — the two-phase search (cubejs, MIT, from the kit's house baseline).
- `cube.mjs` — the cubie model shared by the kit's generator, checker and solvers.
- `rot.mjs` — whole-cube reorientation (my code): 3D facelet coordinates, three axis choices.
- `NOTICE` — upstream licences and copyright lines.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Grade locally with the kit (process driver, no Docker needed):

```sh
node cli/makefun.mjs grade-local --kit <kit-dir> --bot <this-repo> --driver process
```
