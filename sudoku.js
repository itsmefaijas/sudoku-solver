/* Sudoku: solve, check, count solutions, generate, hint. Browser: window.Sudoku. Node: require('./sudoku.js'). Grid = array of 81 numbers, 0 = empty. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Sudoku = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PEERS = [], UNITS = [];
  (function () {
    var i, r, c; for (r = 0; r < 9; r++) { var row = [], col = []; for (c = 0; c < 9; c++) { row.push(r * 9 + c); col.push(c * 9 + r); } UNITS.push(row, col); }
    for (var b = 0; b < 9; b++) { var box = [], br = Math.floor(b / 3) * 3, bc = (b % 3) * 3; for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) box.push((br + r) * 9 + bc + c); UNITS.push(box); }
    for (i = 0; i < 81; i++) { var s = {}; UNITS.forEach(function (u) { if (u.indexOf(i) >= 0) u.forEach(function (x) { if (x !== i) s[x] = 1; }); }); PEERS.push(Object.keys(s).map(Number)); }
  })();
  function parse(s) { var d = String(s || '').replace(/[^0-9.]/g, '').replace(/\./g, '0'); if (d.length !== 81) throw new Error('A puzzle needs 81 cells; found ' + d.length + '.'); return d.split('').map(Number); }
  function stringify(g) { return g.map(function (v) { return v || '.'; }).join(''); }
  function mask(g, i) { var m = 0; PEERS[i].forEach(function (p) { if (g[p]) m |= 1 << g[p]; }); return ~m & 0x3FE; }
  function bits(m) { var out = []; for (var d = 1; d <= 9; d++) if (m & (1 << d)) out.push(d); return out; }
  function candidates(g, i) { return g[i] ? [] : bits(mask(g, i)); }
  /** cells that clash with a peer */
  function conflicts(g) { var bad = {}; for (var i = 0; i < 81; i++) if (g[i]) PEERS[i].forEach(function (p) { if (g[p] === g[i]) { bad[i] = 1; bad[p] = 1; } }); return Object.keys(bad).map(Number); }
  /** count solutions up to limit; fills `out` with the first; r shuffles digit order (for generating) */
  function search(g, limit, out, r) {
    var best = -1, bm = 0, bc = 10;
    for (var i = 0; i < 81; i++) if (!g[i]) { var m = mask(g, i), c = bits(m).length; if (c < bc) { bc = c; best = i; bm = m; if (c <= 1) break; } }
    if (best < 0) { if (out && !out.length) Array.prototype.push.apply(out, g); return 1; }
    if (!bc) return 0;
    var ds = bits(bm); if (r) for (var k = ds.length - 1; k > 0; k--) { var j = Math.floor(r() * (k + 1)), t = ds[k]; ds[k] = ds[j]; ds[j] = t; }
    var n = 0; for (var q = 0; q < ds.length && n < limit; q++) { g[best] = ds[q]; n += search(g, limit - n, out, r); } g[best] = 0; return n;
  }
  function solve(g) { if (conflicts(g).length) return null; var out = []; return search(g.slice(), 1, out) ? out : null; }
  function count(g, limit) { return conflicts(g).length ? 0 : search(g.slice(), limit || 2, null); }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  var LEVELS = { easy: 40, medium: 32, hard: 27, expert: 23 };
  /** puzzle with a unique solution; removes clues until the target count or no more can go */
  function generate(level, r) {
    r = r || Math.random; var full = []; search(new Array(81).fill(0), 1, full, r);
    var g = full.slice(), order = []; for (var i = 0; i < 81; i++) order.push(i);
    for (var k = 80; k > 0; k--) { var j = Math.floor(r() * (k + 1)), t = order[k]; order[k] = order[j]; order[j] = t; }
    var target = LEVELS[level] || 32, clues = 81;
    for (var o = 0; o < order.length && clues > target; o++) { var c = order[o], keep = g[c]; g[c] = 0; if (count(g, 2) !== 1) g[c] = keep; else clues--; }
    return { puzzle: g, solution: full, clues: clues };
  }
  /** next helpful step: a naked single, a hidden single, or else the answer from the solution */
  function hint(g, solution) {
    for (var i = 0; i < 81; i++) if (!g[i]) { var c = candidates(g, i); if (c.length === 1) return { i: i, v: c[0], why: 'Only ' + c[0] + ' fits in this cell (row ' + (Math.floor(i / 9) + 1) + ', column ' + (i % 9 + 1) + ').' }; }
    for (var u = 0; u < UNITS.length; u++) for (var d = 1; d <= 9; d++) { var spots = UNITS[u].filter(function (x) { return !g[x] && candidates(g, x).indexOf(d) >= 0; }); if (spots.length === 1 && UNITS[u].every(function (x) { return g[x] !== d; })) return { i: spots[0], v: d, why: d + ' can only go in one place in this ' + (u % 3 === 2 && u >= 18 ? 'box' : u % 2 ? 'column' : 'row') + '.' }; }
    var s = solution || solve(g); if (!s) return null; for (var k = 0; k < 81; k++) if (!g[k]) return { i: k, v: s[k], why: 'No simple step found, so here is one answer.' };
    return null;
  }
  return { PEERS: PEERS, UNITS: UNITS, LEVELS: LEVELS, parse: parse, stringify: stringify, candidates: candidates, conflicts: conflicts, solve: solve, count: count, generate: generate, hint: hint, rng: rng };
});
