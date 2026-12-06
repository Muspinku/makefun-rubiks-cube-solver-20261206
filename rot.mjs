// Whole-cube reorientation for a multi-axis two-phase search.
//
// Kociemba's two-phase algorithm treats the U/D axis specially (phase 2 only turns U, D
// and half-turns of the other faces), so the same cube can have a much shorter two-phase
// solution when a different pair of opposite faces plays the U/D role. This module
// reorients a cube so that another axis becomes U/D, and maps a solution found in the
// reoriented frame back to the original frame.
//
// A reorientation is a physical rotation of the cube (facelets move to new positions)
// composed with the matching relabelling of the colours, so the resulting facelet string
// stays in the kit's convention (every centre still names its own face, which
// Cube.fromFacelets requires). The rotation is applied through exact 3D coordinates of
// the 54 facelets, derived from the net in the kit's cube.mjs header and validated
// against its CORNER_FACELET / EDGE_FACELET tables (e.g. URF is U9, R1, F3).
//
// Pure and deterministic: fixed tables only, no clock, no randomness.

export const FACES = 'URFDLB';

// Outward normals of the six faces, in FACES order.
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

// Each facelet's 3D position and outward normal, in facelet-string order (U, R, F, D, L, B;
// nine facelets each, read row by row as the face is seen from outside with U up for
// R, F, L and B, F at the bottom of U's picture and F at the top of D's).
function faceletCoords() {
  const out = [];
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [c - 2, 1, r - 2], nrm: [0, 1, 0] }); // U
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [1, 2 - r, 2 - c], nrm: [1, 0, 0] }); // R
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [c - 2, 2 - r, 1], nrm: [0, 0, 1] }); // F
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [c - 2, -1, 2 - r], nrm: [0, -1, 0] }); // D
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [-1, 2 - r, c - 2], nrm: [-1, 0, 0] }); // L
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) out.push({ pos: [2 - c, 2 - r, -1], nrm: [0, 0, -1] }); // B
  return out;
}

const COORDS = faceletCoords();
const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX = new Map(COORDS.map((c, i) => [keyOf(c.pos, c.nrm), i]));
const FACE_OF_NORMAL = new Map(NORMALS.map((n, f) => [n.join(','), f]));
const applyMat = (m, v) => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

/**
 * A rotation matrix (3x3, entries -1/0/1, determinant +1) as a reorientation:
 * perm[i] is the destination facelet of facelet i, invPerm its inverse, sigma[oldFace]
 * is the face the old face's colour moves to, sigmaInv its inverse.
 */
export function rotation(m) {
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    perm[i] = INDEX.get(keyOf(applyMat(m, COORDS[i].pos), applyMat(m, COORDS[i].nrm)));
  }
  const invPerm = new Array(54);
  for (let i = 0; i < 54; i++) invPerm[perm[i]] = i;
  const sigma = new Array(6);
  for (let f = 0; f < 6; f++) sigma[f] = FACE_OF_NORMAL.get(applyMat(m, NORMALS[f]).join(','));
  const sigmaInv = new Array(6);
  for (let f = 0; f < 6; f++) sigmaInv[sigma[f]] = f;
  return { perm, invPerm, sigma, sigmaInv };
}

/** The reoriented facelet string: out[i] = sigma(s[invPerm[i]]). */
export function reorientFacelets(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = FACES[rot.sigma[FACES.indexOf(s[rot.invPerm[i]])]];
  return out.join('');
}

/** Moves (move numbers) solved in the reoriented frame, mapped back to the original frame. */
export function unreorientMoves(moves, rot) {
  return moves.map((m) => rot.sigmaInv[(m / 3) | 0] * 3 + (m % 3));
}

// The three axis choices: identity (U/D stays the vertical axis), R/L becomes vertical,
// F/B becomes vertical.
export const ROT_ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const ROT_RL = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
export const ROT_FB = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
