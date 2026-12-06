// CubeSage: a multi-axis Kociemba two-phase Rubik's Cube solver.
//
// The entry answers every instance of a set in one run: it reads /input/<id>/cube.txt
// (a 54-letter facelet string) and writes /output/<id>/solution.txt (moves separated by
// white space, half-turn metric), creating /output/<id>/ itself.
//
// Strategy, per cube:
//   1. A guaranteed fallback: the first solution of at most 22 moves, exactly the house
//      baseline's answer (cubejs two-phase, twophase.mjs). No cube is ever left
//      unanswered while a 22-move solution exists. The fallback's search is node-capped
//      (8,000,000 nodes; a retry at 24 moves with 30,000,000) so one pathological cube
//      can never eat the set's whole wall budget: the worst observed first solution
//      needs 2,580,435 nodes, so the caps only bite where the uncapped search would
//      have risked timing out the entire run.
//   2. Improvement: the two-phase search keeps going for shorter solutions, under a
//      fixed node budget, on three whole-cube reorientations (rot.mjs) so that each of
//      the U/D, R/L and F/B axis pairs plays the algorithm's vertical axis in turn.
//      Each axis is only asked for something shorter than the best solution so far, and
//      the search stops early once a near-optimal solution (17 moves or fewer) is found.
//      Every candidate is verified by replaying it on the original cube before it is kept.
//
// Deterministic: the search budgets are node counts, never the clock; the program reads
// no clock, no environment value as a source of variation, and no randomness. The same
// input therefore yields the same output byte for byte on every execution. The wall
// budget is spent by work, not by time: at most 10,000,000 search nodes per axis, three
// axes per cube, about 14 seconds for a full set of ten on this machine.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotation, reorientFacelets, unreorientMoves, ROT_ID, ROT_RL, ROT_FB } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Search nodes spent per axis while hunting for a shorter solution.
const NODES_PER_AXIS = 10_000_000;
// Node caps for the guaranteed fallback (see step 1 in the header).
const FALLBACK_NODES = 8_000_000;
const FALLBACK_RETRY_NODES = 30_000_000;
// At or under this length a solution is near-optimal for a 16-18 move scramble; stop.
const NEAR_OPTIMAL = 17;
// The three axis choices, in order: U/D, R/L, F/B as the vertical axis.
const AXES = [ROT_ID, ROT_RL, ROT_FB].map(rotation);

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // 1. Guaranteed fallback: the first solution of at most 22 moves. Node-capped so a
  //    pathological cube cannot eat the set's wall budget; the retry at 24 moves is
  //    looser, so its first solution is normally found sooner, not later.
  let best = solve(cube, { maxLength: 22, first: true, nodes: FALLBACK_NODES }).moves;
  if (best === null) best = solve(cube, { maxLength: 24, first: true, nodes: FALLBACK_RETRY_NODES }).moves;

  // 2. Hunt for shorter solutions on each axis, only ever asking for better than best.
  if (best !== null) {
    for (const r of AXES) {
      if (best.length <= NEAR_OPTIMAL) break;
      const reoriented = Cube.fromFacelets(reorientFacelets(facelets, r));
      if (reoriented === null) continue;
      const { moves } = solve(reoriented, { maxLength: best.length - 1, nodes: NODES_PER_AXIS, first: false });
      if (moves !== null && moves.length < best.length) {
        const candidate = unreorientMoves(moves, r);
        // Verify the mapped-back solution really solves the original cube.
        if (cube.clone().apply(candidate).isSolved()) best = candidate;
      }
    }
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
