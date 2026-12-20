export const SIZE = 4;
export const TARGET = 2048;

export function emptyBoard() {
  return Array(SIZE * SIZE).fill(0);
}

export function slideLine(line) {
  const tiles = line.filter(value => value !== 0);
  const merged = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i += 1) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      const value = tiles[i] * 2;
      merged.push(value);
      gained += value;
      i += 1;
    } else {
      merged.push(tiles[i]);
    }
  }
  while (merged.length < line.length) merged.push(0);
  const moved = merged.some((value, index) => value !== line[index]);
  return { line: merged, gained, moved };
}

function cellIndex(direction, line, position) {
  if (direction === 'left') return line * SIZE + position;
  if (direction === 'right') return line * SIZE + (SIZE - 1 - position);
  if (direction === 'up') return position * SIZE + line;
  return (SIZE - 1 - position) * SIZE + line;
}

export function moveBoard(board, direction) {
  if (!['left', 'right', 'up', 'down'].includes(direction)) {
    throw new Error(`Unknown direction: ${direction}`);
  }
  const next = board.slice();
  let moved = false;
  let gained = 0;
  for (let line = 0; line < SIZE; line += 1) {
    const source = [];
    for (let position = 0; position < SIZE; position += 1) {
      source.push(board[cellIndex(direction, line, position)]);
    }
    const result = slideLine(source);
    moved = moved || result.moved;
    gained += result.gained;
    for (let position = 0; position < SIZE; position += 1) {
      next[cellIndex(direction, line, position)] = result.line[position];
    }
  }
  return { board: next, moved, gained };
}

export function spawnTile(board, rng = Math.random) {
  const empty = [];
  board.forEach((value, index) => {
    if (value === 0) empty.push(index);
  });
  if (empty.length === 0) return board;
  const value = rng() < 0.9 ? 2 : 4;
  const pick = Math.min(empty.length - 1, Math.floor(rng() * empty.length));
  const next = board.slice();
  next[empty[pick]] = value;
  return next;
}

export function createBoard(rng = Math.random) {
  return spawnTile(spawnTile(emptyBoard(), rng), rng);
}

export function canMove(board) {
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === 0) return true;
    const col = index % SIZE;
    if (col < SIZE - 1 && board[index] === board[index + 1]) return true;
    if (index + SIZE < board.length && board[index] === board[index + SIZE]) return true;
  }
  return false;
}

export function hasWon(board) {
  return board.some(value => value >= TARGET);
}
