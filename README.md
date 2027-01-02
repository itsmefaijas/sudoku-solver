# Sudoku

Play Sudoku with fresh puzzles at four levels, or type in a puzzle from the newspaper and solve it instantly. Every generated puzzle has exactly one solution.

**Live demo:** https://itsmefaijas.github.io/sudoku-solver/

## Features

- New puzzles: easy, medium, hard and expert, each checked to have one unique solution
- Pencil notes, highlighting of the row, column, box and matching numbers, mistake counter and timer
- Hints that explain the step (only one number fits here, or a number can only go in one place in a row, column or box)
- Undo and redo (Ctrl+Z), fill in all pencil notes at once, pause that hides the board, numbers show how many are left
- Today's puzzle: the same one for everyone each day
- "How hard is this?" solves the puzzle the way a person would (singles, pointing, pairs) and tells you which steps it needs
- Your record per level: games won, best and average time
- Print the puzzle, or copy a link that opens it
- Check, restart, solve; your game is saved if you close the page
- Enter your own puzzle on the board or paste 81 digits; the solver says if it has no solution or more than one

## Use the engine

```js
const Sudoku = require('./sudoku.js');
const g = Sudoku.parse('53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79');
Sudoku.solve(g);        // solved grid
Sudoku.count(g, 2);     // 1 = unique
Sudoku.generate('hard'); // { puzzle, solution, clues }
```

The solver uses backtracking that always fills the cell with the fewest candidates first, with bitmasks for speed.

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
