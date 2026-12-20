import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, createGame, neighbors, reveal, toggleFlag } from './minesweeper.js';

function customGame(rows, cols, mines, mineIndexes, near) {
  return {
    level: 'easy',
    rows,
    cols,
    mines,
    cells: Array.from({ length: rows * cols }, (_, index) => ({
      mine: mineIndexes.includes(index),
      revealed: false,
      flagged: false,
      near: near?.[index] ?? 0,
    })),
    placed: true,
    status: 'playing',
    revealedCount: 0,
    flagCount: 0,
  };
}

test('createGame builds an empty board for each level and falls back on unknown levels', () => {
  for (const [key, config] of Object.entries(LEVELS)) {
    const game = createGame(key);
    assert.equal(game.level, key);
    assert.equal(game.cells.length, config.rows * config.cols);
    assert.equal(game.cells.every(cell => !cell.mine && !cell.revealed && !cell.flagged && cell.near === 0), true);
    assert.equal(game.status, 'playing');
    assert.equal(game.placed, false);
  }
  assert.equal(createGame('nope').level, 'easy');
});

test('neighbors stays inside the grid', () => {
  const game = createGame('easy');
  assert.deepEqual(neighbors(game, 0), [1, 9, 10]);
  assert.deepEqual(neighbors(game, 80), [70, 71, 79]);
  const medium = createGame('medium');
  assert.equal(neighbors(medium, 0).length, 3);
  assert.equal(neighbors(medium, 1 * 12 + 5).length, 8);
});

test('the first reveal is safe and places the exact mine count outside its neighborhood', () => {
  const game = createGame('easy');
  const opened = reveal(game, 40, () => 0.42);
  assert.equal(opened.placed, true);
  assert.equal(opened.status, 'playing');
  assert.equal(opened.cells[40].mine, false);
  assert.equal(opened.cells[40].near, 0);
  for (const index of neighbors(opened, 40)) {
    assert.equal(opened.cells[index].mine, false);
  }
  assert.equal(opened.cells.filter(cell => cell.mine).length, 10);
  assert.ok(opened.revealedCount > 1);
  assert.equal(opened.cells[40].revealed, true);
  for (const index of neighbors(opened, 40)) {
    assert.equal(opened.cells[index].revealed, true);
  }
  assert.equal(game.placed, false);
  assert.equal(game.cells.some(cell => cell.revealed), false);
});

test('revealing a mine ends the game and later actions are ignored', () => {
  const game = customGame(2, 2, 1, [3], [1, 1, 1, 0]);
  const lost = reveal(game, 3);
  assert.equal(lost.status, 'lost');
  assert.equal(lost.cells[3].revealed, true);
  assert.equal(reveal(lost, 0), lost);
  assert.equal(toggleFlag(lost, 1), lost);
});

test('zero cells flood fill through neighbors and stop at numbered cells', () => {
  const game = customGame(3, 3, 1, [8], [0, 0, 0, 0, 1, 1, 0, 1, 0]);
  const opened = reveal(game, 0);
  assert.equal(opened.status, 'won');
  const revealed = opened.cells.map((cell, index) => (cell.revealed ? index : null)).filter(index => index !== null);
  assert.deepEqual(revealed, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(opened.revealedCount, 8);
  assert.equal(opened.cells[8].mine, true);
});

test('flags block reveals, cannot be placed on open cells, and can be removed', () => {
  const game = customGame(2, 2, 1, [3], [1, 1, 1, 0]);
  const flagged = toggleFlag(game, 3);
  assert.equal(flagged.cells[3].flagged, true);
  assert.equal(flagged.flagCount, 1);
  assert.equal(reveal(flagged, 3), flagged);
  const unflagged = toggleFlag(flagged, 3);
  assert.equal(unflagged.cells[3].flagged, false);
  assert.equal(unflagged.flagCount, 0);
  const opened = reveal(game, 0);
  assert.equal(toggleFlag(opened, 0), opened);
  const outOfRange = toggleFlag(game, 99);
  assert.equal(outOfRange, game);
  assert.equal(reveal(game, -1), game);
});

test('opening every safe cell wins the game', () => {
  const game = customGame(2, 2, 1, [3], [1, 1, 1, 0]);
  const first = reveal(game, 0);
  assert.equal(first.status, 'playing');
  const second = reveal(first, 1);
  assert.equal(second.status, 'playing');
  const won = reveal(second, 2);
  assert.equal(won.status, 'won');
  assert.equal(won.revealedCount, 3);
  assert.equal(reveal(won, 3), won);
});

test('a flagged safe cell stays hidden and prevents a win until unflagged', () => {
  const game = customGame(2, 2, 1, [3], [1, 1, 1, 0]);
  const flagged = toggleFlag(game, 2);
  const first = reveal(flagged, 0);
  const second = reveal(first, 1);
  assert.equal(second.status, 'playing');
  const unflagged = toggleFlag(second, 2);
  const won = reveal(unflagged, 2);
  assert.equal(won.status, 'won');
});
