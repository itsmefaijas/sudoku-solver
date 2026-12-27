const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../sudoku.js');
const P = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const A = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
test('parse, solve, check', () => {
  const g = S.parse(P); assert.equal(g.length, 81); assert.throws(() => S.parse('123'), /81 cells/);
  assert.equal(S.stringify(S.solve(g)), A);
  assert.equal(S.count(g, 2), 1);
  const bad = g.slice(); bad[2] = 5; assert.deepEqual(S.conflicts(bad).sort((a, b) => a - b), [0, 2]); assert.equal(S.solve(bad), null);
  assert.deepEqual(S.candidates(g, 2), [1, 2, 4]);
  assert.equal(S.count(new Array(81).fill(0), 2), 2);
});
test('hard puzzle', () => {
  const hard = S.parse('8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..');
  const s = S.solve(hard); assert.ok(s && !S.conflicts(s).length && s.every(Boolean));
});
test('generator gives unique puzzles', () => {
  for (const lvl of ['easy', 'medium', 'hard']) {
    const r = S.rng(lvl.length * 7), g = S.generate(lvl, r);
    assert.equal(S.count(g.puzzle, 2), 1, lvl); assert.equal(g.puzzle.filter(Boolean).length, g.clues);
    assert.ok(g.clues <= S.LEVELS[lvl] + 4, lvl + ' clues ' + g.clues);
    assert.deepEqual(S.solve(g.puzzle), g.solution);
  }
});
test('hints', () => {
  const g = S.parse(P), h = S.hint(g); assert.ok(h && A[h.i] == h.v, JSON.stringify(h));
  const full = S.parse(A); assert.equal(S.hint(full), null);
});
test('logic solver and rating', () => {
  const easy = S.logic(S.parse(P)); assert.ok(easy.solved); assert.equal(S.stringify(easy.grid), A); assert.ok(easy.techniques.includes('naked'));
  assert.ok(['Easy', 'Medium'].includes(S.rate(S.parse(P)).label));
  const hard = S.parse('8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..');
  assert.equal(S.rate(hard).label, 'Expert'); assert.equal(S.logic(hard).solved, false);
  const r = S.logic(S.generate('hard', S.rng(5)).puzzle); r.grid.forEach((v, i) => { if (v) assert.ok(!S.conflicts(r.grid).includes(i)); });
});
test('notes, daily, record', () => {
  const g = S.parse(P), n = S.autoNotes(g); assert.deepEqual(n[2], [1, 2, 4]); assert.deepEqual(n[0], []);
  const a = S.daily('2026-12-27'), b = S.daily('2026-12-27'); assert.deepEqual(a.puzzle, b.puzzle); assert.notDeepEqual(S.daily('2026-12-28').puzzle, a.puzzle); assert.equal(S.count(a.puzzle, 2), 1);
  let st = S.record({}, 'easy', 300); st = S.record(st, 'easy', 200); assert.deepEqual(st.easy, { won: 2, best: 200, total: 500 });
});
