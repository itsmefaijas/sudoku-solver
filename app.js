(function () {
  'use strict';
  var S = window.Sudoku, $ = function (id) { return document.getElementById(id); };
  var given = [], cur = [], notes = [], sol = null, sel = -1, noteMode = false, custom = false, mistakes = 0, t0 = Date.now(), timer = null, done = false, KEY = 'sudoku-v1', SK = 'sudoku-stats', level = 'medium', undoStack = [], redoStack = [], paused = false, pausedAt = 0;
  for (var i = 0; i < 81; i++) { var d = document.createElement('div'); d.tabIndex = -1; d.dataset.i = i; d.setAttribute('role', 'gridcell'); $('board').appendChild(d); }
  for (var n = 1; n <= 9; n++) { var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.n = n; $('nums').appendChild(b); }
  var cells = $('board').children;
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ level: level, given: given, cur: cur, notes: notes.map(function (s) { return Array.from(s); }), sol: sol, custom: custom, mistakes: mistakes, elapsed: Date.now() - t0, done: done })); } catch (e) {} }
  function load(state) { level = state.level || level; given = state.given; cur = state.cur; notes = (state.notes || []).map(function (a) { return new Set(a); }); while (notes.length < 81) notes.push(new Set()); sol = state.sol; custom = !!state.custom; mistakes = state.mistakes || 0; t0 = Date.now() - (state.elapsed || 0); done = !!state.done; sel = -1; render(); tick(); }
  function newGame() { var g = S.generate($('level').value); level = $('level').value; undoStack = []; redoStack = []; load({ given: g.puzzle.slice(), cur: g.puzzle.slice(), sol: g.solution, notes: [], level: level }); msg(g.clues + ' clues. Good luck!'); save(); }
  function snapshot() { return { cur: cur.slice(), notes: notes.map(function (x) { return Array.from(x); }) }; }
  function remember() { undoStack.push(snapshot()); if (undoStack.length > 200) undoStack.shift(); redoStack = []; }
  function restore(st) { cur = st.cur; notes = st.notes.map(function (a) { return new Set(a); }); render(); save(); }
  function stats() { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) { return {}; } }
  function fmt(sec) { return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + sec % 60; }
  function paintStats() { var st = stats(), box = $('stats'); box.textContent = ''; ['easy', 'medium', 'hard', 'expert', 'daily'].forEach(function (k) { var x = st[k], d = document.createElement('div'), b = document.createElement('b'); b.textContent = x ? x.won + ' won' : '—'; d.appendChild(b); d.appendChild(document.createTextNode((k === 'daily' ? "Today's puzzles" : k[0].toUpperCase() + k.slice(1)) + (x ? ' · best ' + fmt(x.best) + ' · average ' + fmt(Math.round(x.total / x.won)) : ''))); box.appendChild(d); }); }
  function msg(t) { $('msg').textContent = t; }
  function render() {
    var bad = S.conflicts(cur), sv = sel >= 0 ? cur[sel] : 0;
    for (var i = 0; i < 81; i++) {
      var c = cells[i], cls = []; c.textContent = '';
      if (given[i]) cls.push('given');
      if (i === sel) cls.push('sel'); else if (sel >= 0 && S.PEERS[sel].indexOf(i) >= 0) cls.push('peer');
      if (sv && cur[i] === sv && i !== sel) cls.push('same');
      if (bad.indexOf(i) >= 0 && !given[i]) cls.push('bad');
      c.className = cls.join(' ');
      if (cur[i]) c.textContent = cur[i];
      else if (notes[i].size) { var nb = document.createElement('div'); nb.className = 'notes'; for (var k = 1; k <= 9; k++) { var sp = document.createElement('span'); sp.textContent = notes[i].has(k) ? k : ''; nb.appendChild(sp); } c.appendChild(nb); }
      c.setAttribute('aria-label', 'Row ' + (Math.floor(i / 9) + 1) + ' column ' + (i % 9 + 1) + (cur[i] ? ', ' + cur[i] : ', empty'));
    }
    $('mist').textContent = custom ? 'Your own puzzle' : 'Mistakes: ' + mistakes;
    $('notes').textContent = 'Notes: ' + (noteMode ? 'on' : 'off'); $('notes').classList.toggle('on', noteMode);
    Array.prototype.forEach.call($('nums').children, function (b) { var k = +b.dataset.n, used = cur.filter(function (v) { return v === k; }).length; b.disabled = used >= 9 && !custom; b.dataset.left = custom ? '' : Math.max(0, 9 - used); });
    $('undo').disabled = !undoStack.length; $('redo').disabled = !redoStack.length;
  }
  function tick() { clearInterval(timer); timer = setInterval(function () { if (done) return; var s = Math.floor((Date.now() - t0) / 1000); $('clock').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }, 1000); }
  function setVal(v) {
    if (sel < 0 || given[sel] || done || paused) return;
    remember();
    if (noteMode && v) { if (notes[sel].has(v)) notes[sel].delete(v); else notes[sel].add(v); render(); save(); return; }
    cur[sel] = v; notes[sel].clear();
    if (v) S.PEERS[sel].forEach(function (p) { notes[p].delete(v); });
    if (v && sol && !custom && sol[sel] !== v) { mistakes++; msg('That ' + v + ' does not fit here.'); }
    render(); save();
    if (cur.every(Boolean) && !S.conflicts(cur).length) { done = true; var s = Math.floor((Date.now() - t0) / 1000); msg('Solved in ' + Math.floor(s / 60) + ' min ' + s % 60 + ' s with ' + mistakes + (mistakes === 1 ? ' mistake' : ' mistakes') + '. Well done!'); if (!custom && sol) { try { localStorage.setItem(SK, JSON.stringify(S.record(stats(), level, s))); } catch (e) {} paintStats(); } save(); }
  }
  $('board').addEventListener('click', function (e) { var c = e.target.closest('[data-i]'); if (!c) return; sel = +c.dataset.i; c.focus(); render(); });
  $('nums').addEventListener('click', function (e) { if (e.target.dataset.n) setVal(+e.target.dataset.n); });
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (/^[1-9]$/.test(e.key)) { setVal(+e.key); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { setVal(0); e.preventDefault(); }
    else if (e.key === 'n' || e.key === 'N') { noteMode = !noteMode; render(); }
    else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click(); }
    else if (/^Arrow/.test(e.key) && sel >= 0) { e.preventDefault(); var r = Math.floor(sel / 9), c = sel % 9; if (e.key === 'ArrowUp') r = (r + 8) % 9; if (e.key === 'ArrowDown') r = (r + 1) % 9; if (e.key === 'ArrowLeft') c = (c + 8) % 9; if (e.key === 'ArrowRight') c = (c + 1) % 9; sel = r * 9 + c; render(); }
  });
  $('notes').onclick = function () { noteMode = !noteMode; render(); };
  $('undo').onclick = function () { var st = undoStack.pop(); if (!st) return; redoStack.push(snapshot()); restore(st); };
  $('redo').onclick = function () { var st = redoStack.pop(); if (!st) return; undoStack.push(snapshot()); restore(st); };
  $('auto').onclick = function () { if (done) return; remember(); var n = S.autoNotes(cur); notes = n.map(function (a) { return new Set(a); }); render(); save(); msg('Notes filled in for every empty cell.'); };
  $('rateBtn').onclick = function () { var r = S.rate(given); msg('Solving it by logic: ' + r.label + '. ' + r.note); };
  $('daily').onclick = function () { var d = new Date(), ymd = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), g = S.daily(ymd, 'medium'); level = 'daily'; undoStack = []; redoStack = []; load({ given: g.puzzle.slice(), cur: g.puzzle.slice(), sol: g.solution, notes: [], level: 'daily' }); msg("Today's puzzle for " + d.toDateString() + '. Everyone gets the same one.'); save(); };
  $('pause').onclick = function () { paused = !paused; $('board').classList.toggle('hide', paused); $('paused').hidden = !paused; $('pause').textContent = paused ? 'Resume' : 'Pause'; if (paused) pausedAt = Date.now(); else t0 += Date.now() - pausedAt; };
  $('print').onclick = function () { var s0 = sel; sel = -1; var c = cur; cur = given.slice(); var nn = notes; notes = cur.map(function () { return new Set(); }); render(); try { window.print(); } catch (e) {} cur = c; notes = nn; sel = s0; render(); };
  $('link').onclick = function () { var u = location.href.split('#')[0] + '#' + S.stringify(given); try { history.replaceState(null, '', u); } catch (e) {} if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { msg('Link copied. It opens this puzzle.'); }); };
  $('erase').onclick = function () { setVal(0); };
  $('new').onclick = newGame;
  $('restart').onclick = function () { remember(); cur = given.slice(); notes = cur.map(function () { return new Set(); }); mistakes = 0; done = false; t0 = Date.now(); render(); save(); msg(''); };
  $('hint').onclick = function () { if (done) return; var h = S.hint(cur, custom ? null : sol); if (!h) { msg(S.conflicts(cur).length ? 'Fix the red cells first.' : 'No hint available; check your entries.'); return; } sel = h.i; noteMode = false; setVal(h.v); if (!done) msg(h.why); };
  $('check').onclick = function () {
    var s = sol || S.solve(given); if (!s) { msg('This puzzle has no solution.'); return; }
    var wrong = cur.filter(function (v, i) { return v && !given[i] && v !== s[i]; }).length, left = cur.filter(function (v) { return !v; }).length;
    msg(wrong ? wrong + ' cell(s) are wrong.' : left ? 'All good so far. ' + left + ' cells to go.' : 'Everything is correct!');
  };
  $('solve').onclick = function () {
    var n = S.count(given, 2); if (!n) { msg('This puzzle has no solution. Check the numbers you typed.'); return; }
    var s = S.solve(given); cur = s.slice(); notes = cur.map(function () { return new Set(); }); done = true; render(); save();
    msg(n > 1 ? 'Solved. Note: this puzzle has more than one solution.' : 'Solved.');
  };
  function useTyped() { var g = cur.slice(); if (S.conflicts(g).length) { msg('Some numbers clash; fix the red cells.'); return; } var n = S.count(g, 2); if (!n) { msg('This puzzle has no solution.'); return; } load({ given: g, cur: g.slice(), sol: S.solve(g), custom: false }); msg(n > 1 ? 'Loaded, but it has more than one solution.' : 'Loaded. It has exactly one solution.'); $('enter').textContent = 'Enter my own puzzle'; resetEnter(); save(); }
  function resetEnter() { $('enter').onclick = function () { load({ given: new Array(81).fill(0), cur: new Array(81).fill(0), sol: null, custom: true }); msg('Type the numbers of your puzzle, then press "Use as puzzle".'); $('enter').textContent = 'Use as puzzle'; $('enter').onclick = useTyped; }; }
  resetEnter();
  $('load').onclick = function () { try { var g = S.parse($('paste').value); var n = S.count(g, 2); if (!n) { msg('That puzzle has no solution.'); return; } load({ given: g, cur: g.slice(), sol: S.solve(g) }); msg(n > 1 ? 'Loaded; it has more than one solution.' : 'Loaded.'); save(); } catch (e) { msg(e.message); } };
  $('share').onclick = function () { var s = S.stringify(given); $('paste').value = s; if (navigator.clipboard) navigator.clipboard.writeText(s); msg('Puzzle copied.'); };
  paintStats();
  if (location.hash.length > 80) { try { var hg = S.parse(location.hash.slice(1)); if (S.count(hg, 2) >= 1) { load({ given: hg, cur: hg.slice(), sol: S.solve(hg), notes: [], level: 'shared' }); msg('Puzzle from a link. ' + (S.count(hg, 2) > 1 ? 'It has more than one solution.' : 'It has one solution.')); save(); return; } } catch (e) {} }
  try { var st = JSON.parse(localStorage.getItem(KEY)); if (st && st.given && st.given.length === 81) { load(st); msg('Welcome back. Your game is where you left it.'); } else newGame(); } catch (e) { newGame(); }
})();
