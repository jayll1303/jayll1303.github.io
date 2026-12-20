export const LEVELS = {
  easy: { rows: 9, cols: 9, mines: 10, label: 'Dễ' },
  medium: { rows: 12, cols: 12, mines: 24, label: 'Vừa' },
  hard: { rows: 16, cols: 16, mines: 40, label: 'Khó' },
};

function makeCell() {
  return { mine: false, revealed: false, flagged: false, near: 0 };
}

export function createGame(levelKey = 'easy') {
  const key = Object.hasOwn(LEVELS, levelKey) ? levelKey : 'easy';
  const config = LEVELS[key];
  return {
    level: key,
    rows: config.rows,
    cols: config.cols,
    mines: config.mines,
    cells: Array.from({ length: config.rows * config.cols }, makeCell),
    placed: false,
    status: 'playing',
    revealedCount: 0,
    flagCount: 0,
  };
}

export function neighbors(game, index) {
  const row = Math.floor(index / game.cols);
  const col = index % game.cols;
  const list = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < game.rows && c >= 0 && c < game.cols) list.push(r * game.cols + c);
    }
  }
  return list;
}

function placeMines(game, safeIndex, rng) {
  const safe = new Set([safeIndex, ...neighbors(game, safeIndex)]);
  let candidates = [];
  for (let i = 0; i < game.cells.length; i += 1) {
    if (!safe.has(i)) candidates.push(i);
  }
  if (candidates.length < game.mines) {
    candidates = [];
    for (let i = 0; i < game.cells.length; i += 1) {
      if (i !== safeIndex) candidates.push(i);
    }
  }
  for (let i = 0; i < game.mines; i += 1) {
    const pick = i + Math.min(candidates.length - i - 1, Math.floor(rng() * (candidates.length - i)));
    [candidates[i], candidates[pick]] = [candidates[pick], candidates[i]];
  }
  const mineSet = new Set(candidates.slice(0, game.mines));
  const cells = game.cells.map((cell, index) => ({ ...cell, mine: mineSet.has(index) }));
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i].mine) continue;
    cells[i].near = neighbors(game, i).filter(index => cells[index].mine).length;
  }
  return { ...game, cells, placed: true };
}

export function reveal(game, index, rng = Math.random) {
  if (game.status !== 'playing' || index < 0 || index >= game.cells.length) return game;
  const target = game.cells[index];
  if (target.revealed || target.flagged) return game;
  const current = game.placed ? game : placeMines(game, index, rng);
  if (current.cells[index].mine) {
    const cells = current.cells.map((cell, i) => (i === index ? { ...cell, revealed: true } : cell));
    return { ...current, cells, status: 'lost' };
  }
  const cells = current.cells.map(cell => ({ ...cell }));
  const queue = [index];
  let revealedCount = current.revealedCount;
  while (queue.length > 0) {
    const i = queue.pop();
    const cell = cells[i];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    revealedCount += 1;
    if (cell.near === 0) {
      for (const next of neighbors(current, i)) {
        if (!cells[next].revealed && !cells[next].flagged) queue.push(next);
      }
    }
  }
  const safeCells = current.rows * current.cols - current.mines;
  const status = revealedCount === safeCells ? 'won' : 'playing';
  return { ...current, cells, revealedCount, status };
}

export function toggleFlag(game, index) {
  if (game.status !== 'playing' || index < 0 || index >= game.cells.length) return game;
  const cell = game.cells[index];
  if (cell.revealed) return game;
  const cells = game.cells.map((item, i) => (i === index ? { ...item, flagged: !item.flagged } : item));
  return { ...game, cells, flagCount: game.flagCount + (cell.flagged ? -1 : 1) };
}
