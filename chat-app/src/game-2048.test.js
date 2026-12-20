import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZE, emptyBoard, slideLine, moveBoard, spawnTile, createBoard, canMove, hasWon } from './game-2048.js';

test('slideLine merges equal neighbors once and scores the merged value', () => {
  assert.deepEqual(slideLine([2, 2, 2, 2]), { line: [4, 4, 0, 0], gained: 8, moved: true });
  assert.deepEqual(slideLine([4, 4, 8, 0]), { line: [8, 8, 0, 0], gained: 8, moved: true });
  assert.deepEqual(slideLine([2, 0, 2, 4]), { line: [4, 4, 0, 0], gained: 4, moved: true });
  assert.deepEqual(slideLine([2, 4, 2, 4]), { line: [2, 4, 2, 4], gained: 0, moved: false });
  assert.deepEqual(slideLine([0, 0, 0, 2]), { line: [2, 0, 0, 0], gained: 0, moved: true });
  assert.deepEqual(slideLine([0, 0, 0, 0]), { line: [0, 0, 0, 0], gained: 0, moved: false });
});

test('moveBoard slides and merges in all four directions', () => {
  const board = [
    2, 0, 2, 0,
    4, 4, 0, 0,
    0, 0, 0, 0,
    8, 8, 8, 8,
  ];
  const left = moveBoard(board, 'left');
  assert.equal(left.moved, true);
  assert.equal(left.gained, 4 + 8 + 32);
  assert.deepEqual(left.board, [
    4, 0, 0, 0,
    8, 0, 0, 0,
    0, 0, 0, 0,
    16, 16, 0, 0,
  ]);

  const right = moveBoard(board, 'right');
  assert.deepEqual(right.board, [
    0, 0, 0, 4,
    0, 0, 0, 8,
    0, 0, 0, 0,
    0, 0, 16, 16,
  ]);

  const vertical = [
    2, 0, 0, 0,
    2, 4, 0, 0,
    4, 4, 0, 0,
    0, 4, 0, 0,
  ];
  const up = moveBoard(vertical, 'up');
  assert.deepEqual(up.board, [
    4, 8, 0, 0,
    4, 4, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ]);
  assert.equal(up.gained, 12);

  const down = moveBoard(vertical, 'down');
  assert.deepEqual(down.board, [
    0, 0, 0, 0,
    0, 0, 0, 0,
    4, 4, 0, 0,
    4, 8, 0, 0,
  ]);
  assert.equal(down.gained, 12);
});

test('moveBoard reports when nothing can move', () => {
  const board = [
    2, 4, 2, 4,
    4, 2, 4, 2,
    2, 4, 2, 4,
    4, 2, 4, 2,
  ];
  for (const direction of ['left', 'right', 'up', 'down']) {
    const result = moveBoard(board, direction);
    assert.equal(result.moved, false);
    assert.equal(result.gained, 0);
    assert.deepEqual(result.board, board);
  }
  assert.throws(() => moveBoard(board, 'diagonal'), /Unknown direction/);
});

test('spawnTile adds a two or four on an empty cell only', () => {
  const board = emptyBoard();
  const values = [0.5, 0, 0.95, 0.999];
  let call = 0;
  const rng = () => values[call++];
  const first = spawnTile(board, rng);
  assert.equal(first.filter(Boolean).length, 1);
  assert.equal(first[0], 2);
  const second = spawnTile(first, rng);
  assert.equal(second.filter(Boolean).length, 2);
  assert.equal(second[second.length - 1], 4);
  assert.deepEqual(board, emptyBoard());

  const full = Array(SIZE * SIZE).fill(2);
  assert.equal(spawnTile(full, () => 0.5), full);
});

test('createBoard starts with two tiles on a four by four grid', () => {
  const sequence = [0.1, 0, 0.1, 0.999];
  let call = 0;
  const board = createBoard(() => sequence[call++]);
  assert.equal(board.length, 16);
  assert.equal(board.filter(Boolean).length, 2);
  assert.equal(board[0], 2);
  assert.equal(board[15], 2);
});

test('canMove and hasWon detect moves and the 2048 target', () => {
  assert.equal(canMove(emptyBoard()), true);
  const blocked = [
    2, 4, 2, 4,
    4, 2, 4, 2,
    2, 4, 2, 4,
    4, 2, 4, 2,
  ];
  assert.equal(canMove(blocked), false);
  const mergeable = blocked.slice();
  mergeable[15] = 4;
  assert.equal(canMove(mergeable), true);
  assert.equal(hasWon(mergeable), false);
  const won = emptyBoard();
  won[5] = 2048;
  assert.equal(hasWon(won), true);
  const beyond = emptyBoard();
  beyond[0] = 4096;
  assert.equal(hasWon(beyond), true);
});
