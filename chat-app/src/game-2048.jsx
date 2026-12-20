import React, { useEffect, useRef, useState } from 'react';
import { createBoard, moveBoard, spawnTile, canMove, hasWon } from './game-2048.js';

const BEST_KEY = 'jayll-2048-best';
const DIRECTIONS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down',
};

function readBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* Storage is optional. */ }
}

function newGame() {
  const board = createBoard();
  return { board, score: 0, won: hasWon(board), over: false, keepPlaying: false };
}

function applyMove(state, direction) {
  if (state.over || (state.won && !state.keepPlaying)) return state;
  const result = moveBoard(state.board, direction);
  if (!result.moved) return state;
  const board = spawnTile(result.board);
  return {
    board,
    score: state.score + result.gained,
    won: state.won || hasWon(board),
    over: !canMove(board),
    keepPlaying: state.keepPlaying,
  };
}

export default function Game2048() {
  const [state, setState] = useState(newGame);
  const [best, setBest] = useState(readBest);
  const touchStart = useRef(null);

  useEffect(() => {
    if (state.score > best) {
      setBest(state.score);
      writeBest(state.score);
    }
  }, [state.score, best]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const direction = DIRECTIONS[key];
      if (!direction) return;
      event.preventDefault();
      setState(previous => applyMove(previous, direction));
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function move(direction) {
    setState(previous => applyMove(previous, direction));
  }

  function reset() {
    setState(newGame());
  }

  function onTouchStart(event) {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchEnd(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  }

  const showWin = state.won && !state.keepPlaying && !state.over;
  const showOver = state.over;

  return <section className='game2048' aria-label='2048'>
    <div className='game-bar'>
      <div className='game-stats'>
        <div><span>Điểm</span><strong aria-live='polite'>{state.score}</strong></div>
        <div><span>Kỷ lục</span><strong>{best}</strong></div>
      </div>
      <button type='button' className='game-button' onClick={reset}>Ván mới</button>
    </div>
    <div className='game2048-board-wrap'>
      <div
        className='game2048-board'
        role='group'
        aria-label='Bàn chơi 2048. Dùng phím mũi tên, W A S D hoặc vuốt để di chuyển.'
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {state.board.map((value, index) => <div
          key={index}
          className={'game2048-tile' + (value ? ' has-value' : '')}
          data-value={value || undefined}
        >{value || ''}</div>)}
        {showWin && <div className='game2048-overlay' role='status'>
          <strong>Đạt 2048!</strong>
          <p>Bạn có thể chơi tiếp để lên số cao hơn.</p>
          <div className='game-overlay-actions'>
            <button type='button' className='game-button game-button-primary' onClick={() => setState(previous => ({ ...previous, keepPlaying: true }))}>Chơi tiếp</button>
            <button type='button' className='game-button' onClick={reset}>Ván mới</button>
          </div>
        </div>}
        {showOver && <div className='game2048-overlay' role='status'>
          <strong>Hết nước đi</strong>
          <p>Điểm lần này: {state.score}</p>
          <button type='button' className='game-button game-button-primary' onClick={reset}>Thử lại</button>
        </div>}
      </div>
    </div>
    <div className='game2048-pad' role='group' aria-label='Nút di chuyển'>
      <button type='button' className='game-button' onClick={() => move('up')} aria-label='Lên'>↑</button>
      <button type='button' className='game-button' onClick={() => move('left')} aria-label='Trái'>←</button>
      <button type='button' className='game-button' onClick={() => move('down')} aria-label='Xuống'>↓</button>
      <button type='button' className='game-button' onClick={() => move('right')} aria-label='Phải'>→</button>
    </div>
    <p className='game-help'>Dùng phím mũi tên hoặc W/A/S/D, vuốt trên bàn chơi, hoặc bấm nút hướng. Điểm cao nhất được lưu trên trình duyệt này.</p>
  </section>;
}
