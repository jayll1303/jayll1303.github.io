import React, { useEffect, useRef, useState } from 'react';
import { LEVELS, createGame, reveal, toggleFlag } from './minesweeper.js';

const BEST_KEY = 'jayll-mines-best';

function readBestTimes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(BEST_KEY) || '{}');
    const clean = {};
    for (const key of Object.keys(LEVELS)) {
      if (Number.isFinite(parsed?.[key]) && parsed[key] >= 0) clean[key] = Math.floor(parsed[key]);
    }
    return clean;
  } catch {
    return {};
  }
}

function writeBestTimes(times) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(times)); } catch { /* Storage is optional. */ }
}

export default function Minesweeper() {
  const [level, setLevel] = useState('easy');
  const [game, setGame] = useState(() => createGame('easy'));
  const [seconds, setSeconds] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const [bestTimes, setBestTimes] = useState(readBestTimes);
  const pressTimer = useRef(null);
  const longPressHandled = useRef(false);

  useEffect(() => {
    if (!game.placed || game.status !== 'playing') return undefined;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [game.placed, game.status]);

  useEffect(() => {
    if (game.status !== 'won') return;
    setBestTimes(previous => {
      const current = previous[game.level];
      if (current !== undefined && current <= seconds) return previous;
      const next = { ...previous, [game.level]: seconds };
      writeBestTimes(next);
      return next;
    });
  }, [game.status, game.level, seconds]);

  useEffect(() => () => clearTimeout(pressTimer.current), []);

  function startLevel(nextLevel) {
    clearTimeout(pressTimer.current);
    longPressHandled.current = false;
    setLevel(nextLevel);
    setGame(createGame(nextLevel));
    setSeconds(0);
    setFlagMode(false);
  }

  function flagCell(index) {
    setGame(previous => toggleFlag(previous, index));
  }

  function tapCell(index) {
    setGame(previous => {
      if (previous.status !== 'playing') return previous;
      if (flagMode) return toggleFlag(previous, index);
      return reveal(previous, index);
    });
  }

  function onPointerDown(event, index) {
    if (event.pointerType === 'mouse') {
      if (event.button === 2) {
        event.preventDefault();
        flagCell(index);
      }
      return;
    }
    if (game.status !== 'playing' || game.cells[index].revealed) return;
    longPressHandled.current = false;
    clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      longPressHandled.current = true;
      flagCell(index);
    }, 450);
  }

  function endPress() {
    clearTimeout(pressTimer.current);
    if (longPressHandled.current) {
      setTimeout(() => { longPressHandled.current = false; }, 0);
    }
  }

  function onClick(index) {
    if (longPressHandled.current) {
      longPressHandled.current = false;
      return;
    }
    tapCell(index);
  }

  const remaining = game.mines - game.flagCount;
  const best = bestTimes[level];
  const statusText = game.status === 'won'
    ? `Thắng! Bạn đã mở hết ô an toàn trong ${seconds} giây.`
    : game.status === 'lost'
      ? 'Bạn đã chạm mìn. Bấm “Ván mới” để thử lại.'
      : flagMode
        ? 'Chế độ cắm cờ: chạm một ô chưa mở để cắm hoặc gỡ cờ.'
        : 'Chạm để mở ô. Nhấn giữ hoặc bấm chuột phải để cắm cờ.';

  return <section className='minesweeper' aria-label='Minesweeper'>
    <div className='mines-toolbar'>
      <div className='mines-levels' role='group' aria-label='Độ khó'>
        {Object.entries(LEVELS).map(([key, config]) => <button
          key={key}
          type='button'
          className={key === level ? 'is-active' : ''}
          aria-pressed={key === level}
          onClick={() => startLevel(key)}
        >{config.label} <small>{config.rows}×{config.cols}</small></button>)}
      </div>
      <div className='mines-actions'>
        <button type='button' className={'game-button' + (flagMode ? ' is-active' : '')} aria-pressed={flagMode} onClick={() => setFlagMode(mode => !mode)}>⚑ Cắm cờ</button>
        <button type='button' className='game-button game-button-primary' onClick={() => startLevel(level)}>Ván mới</button>
      </div>
    </div>
    <div className='mines-stats'>
      <span>Mìn còn <strong>{remaining}</strong></span>
      <span>Thời gian <strong>{seconds}s</strong></span>
      <span>Kỷ lục <strong>{best === undefined ? '—' : `${best}s`}</strong></span>
    </div>
    <div className='mines-board-scroll'>
      <div className='mines-board' style={{ '--cols': game.cols }} role='group' aria-label='Bàn dò mìn' onContextMenu={event => event.preventDefault()}>
        {game.cells.map((cell, index) => {
          const showMine = cell.mine && (cell.revealed || game.status === 'lost');
          const wrongFlag = game.status === 'lost' && cell.flagged && !cell.mine;
          const row = Math.floor(index / game.cols) + 1;
          const col = (index % game.cols) + 1;
          const label = cell.revealed
            ? cell.mine ? `Hàng ${row}, cột ${col}: mìn` : cell.near ? `Hàng ${row}, cột ${col}: ${cell.near} ô kề có mìn` : `Hàng ${row}, cột ${col}: trống`
            : wrongFlag ? `Hàng ${row}, cột ${col}: cờ sai`
              : cell.flagged ? `Hàng ${row}, cột ${col}: đã cắm cờ`
                : showMine ? `Hàng ${row}, cột ${col}: mìn`
                  : `Hàng ${row}, cột ${col}: chưa mở`;
          let content = '';
          if (wrongFlag) content = '✕';
          else if (cell.flagged) content = '⚑';
          else if (showMine) content = '✹';
          else if (cell.revealed && cell.near > 0) content = cell.near;
          const className = 'mines-cell'
            + (cell.revealed ? ' is-revealed' : '')
            + (showMine ? ' is-mine' : '')
            + (cell.flagged ? ' is-flagged' : '')
            + (wrongFlag ? ' is-wrong' : '')
            + (cell.revealed && cell.near > 0 ? ` near-${cell.near}` : '');
          return <button
            key={index}
            type='button'
            className={className}
            aria-label={label}
            tabIndex={cell.revealed || game.status !== 'playing' ? -1 : 0}
            onClick={() => onClick(index)}
            onPointerDown={event => onPointerDown(event, index)}
            onPointerUp={endPress}
            onPointerCancel={endPress}
            onPointerLeave={endPress}
          >{content}</button>;
        })}
      </div>
    </div>
    <p className='mines-status' role='status'>{statusText}</p>
    <p className='game-help'>Ô số cho biết có bao nhiêu mìn ở các ô kề. Mở hết ô an toàn để thắng. Kỷ lục thời gian được lưu trên trình duyệt này.</p>
  </section>;
}
