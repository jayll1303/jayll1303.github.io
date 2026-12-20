import React, { useRef, useState } from 'react';
import enBacPreview from './games-assets/en-bac.webp';
import trapPreview from './games-assets/trap.webp';
import pes6Preview from './games-assets/pes-6.webp';
import racingPreview from './games-assets/most-wanted.webp';
import pes14Preview from './games-assets/pes-2014.webp';
import csPreview from './games-assets/cs-16.webp';
import dosZonePreview from './games-assets/dos-zone.webp';
import pokemonAutoChessPreview from './games-assets/pokemon-auto-chess.webp';
import game2048Preview from './games-assets/2048.webp';
import minesweeperPreview from './games-assets/minesweeper.webp';
import Game2048 from './game-2048.jsx';
import Minesweeper from './minesweeper.jsx';
import './games-page.css';

const onlineGames = [
  {
    title: 'Pro Evolution Soccer 6', preview: pes6Preview,
    description: 'Chọn đội bóng và đá giao hữu online trong bản PES 2006.',
    href: 'https://pes6.optijuegos.net/',
  },
  {
    title: 'Need for Speed: Most Wanted (2005)', preview: racingPreview,
    description: 'Đua xe cùng bạn bè trên đường phố Rockport trong bản Most Wanted Online.',
    href: 'https://web.nfsmwo.com/',
  },
  {
    title: 'Pro Evolution Soccer 2014', preview: pes14Preview,
    description: 'Vào phòng chờ online để tìm đối thủ trong bản PES 2014 dành cho PSP.',
    href: 'https://pes14.gamingretro.online/',
  },
  {
    title: 'Counter-Strike 1.6', preview: csPreview,
    description: 'Tập bắn với bot, tạo phòng chơi cùng bạn bè hoặc tìm phòng online.',
    href: 'https://cs.nayumi.dev/',
  },
  {
    title: 'Pokémon Auto Chess', preview: pokemonAutoChessPreview,
    description: 'Auto-battler Pokémon fan-made: xếp đội hình, nâng cấp tướng và đấu trực tuyến với người chơi khác.',
    href: 'https://pokemon-auto-chess.com/game',
  },
];

export default function GamesPage() {
  const [panel, setPanel] = useState(null);
  const trapOpen = panel === 'trap';
  const game2048Open = panel === '2048';
  const minesOpen = panel === 'mines';
  const [playerStatus, setPlayerStatus] = useState('');
  const trapPlayer = useRef(null);
  async function openFullscreen() {
    try {
      await trapPlayer.current.requestFullscreen();
      setPlayerStatus('');
    } catch {
      setPlayerStatus('Không mở được toàn màn hình. Bạn vẫn có thể chơi trong khung bên dưới.');
    }
  }
  return <div className='catalog-page games-catalog'>
    <div className='catalog-intro'>
      <h1>Games</h1>
      <p>Games to play in your browser.</p>
    </div>
    <section className='catalog-section games-section' aria-labelledby='games-available'>
      <h2 id='games-available'>Available games <span aria-hidden='true'>›</span></h2>
      <div className='catalog-grid games-grid'>
        <button className='catalog-row games-row games-launch' type='button' aria-expanded={game2048Open} aria-controls='game-2048-panel' onClick={() => setPanel(open => open === '2048' ? null : '2048')}>
          <span className='games-row-art' aria-hidden='true'>
            <img src={game2048Preview} alt='' />
          </span>
          <span className='catalog-row-copy games-row-copy'>
            <strong>2048</strong>
            <span>Trượt các ô cùng số để gộp lại. Mục tiêu: tạo ô 2048.</span>
            <small>Game tự làm · Phím mũi tên, W/A/S/D hoặc vuốt</small>
          </span>
          <span className='catalog-row-arrow' aria-hidden='true'>{game2048Open ? '−' : '▷'}</span>
        </button>
        <section id='game-2048-panel' className='games-embed games-play' aria-label='Chơi 2048' hidden={!game2048Open}>
          {game2048Open && <Game2048 />}
        </section>
        <button className='catalog-row games-row games-launch' type='button' aria-expanded={minesOpen} aria-controls='mines-panel' onClick={() => setPanel(open => open === 'mines' ? null : 'mines')}>
          <span className='games-row-art' aria-hidden='true'>
            <img src={minesweeperPreview} alt='' />
          </span>
          <span className='catalog-row-copy games-row-copy'>
            <strong>Minesweeper</strong>
            <span>Dò mìn trên lưới, đặt cờ và mở hết các ô an toàn.</span>
            <small>Game tự làm · 3 độ khó · Chuột hoặc cảm ứng</small>
          </span>
          <span className='catalog-row-arrow' aria-hidden='true'>{minesOpen ? '−' : '▷'}</span>
        </button>
        <section id='mines-panel' className='games-embed games-play' aria-label='Chơi Minesweeper' hidden={!minesOpen}>
          {minesOpen && <Minesweeper />}
        </section>
        <a className='catalog-row games-row' href='/games/ace7/'>
          <span className='games-row-art' aria-hidden='true'>
            <img src={enBacPreview} alt='' />
          </span>
          <div className='catalog-row-copy games-row-copy'>
            <strong>Én Bạc: Bầu trời quê hương</strong>
            <span>Game không chiến 3D. Bay MiG-21 qua bảy nhiệm vụ chiến dịch.</span>
            <small>Three.js · Web game · Chuột, bàn phím và cảm ứng</small>
          </div>
          <span className='catalog-row-arrow' aria-hidden='true'>↗</span>
        </a>
        <button className='catalog-row games-row games-launch' type='button' aria-expanded={trapOpen} aria-controls='trap-player-section' onClick={() => setPanel(open => open === 'trap' ? null : 'trap')}>
          <span className='games-row-art' aria-hidden='true'>
            <img src={trapPreview} alt='' />
          </span>
          <span className='catalog-row-copy games-row-copy'>
            <strong>Tom’s Trap-o-Matic</strong>
            <span>Mèo Tom đặt bẫy. Xếp đồ vật thành chuỗi phản ứng để bắt Jerry.</span>
            <small>Flash cổ điển · Internet Archive · Chơi bằng chuột</small>
          </span>
          <span className='catalog-row-arrow' aria-hidden='true'>{trapOpen ? '−' : '▷'}</span>
        </button>
        <section id='trap-player-section' className='games-embed' aria-label='Chơi Tom’s Trap-o-Matic' hidden={!trapOpen}>
          {trapOpen && <>
            <div className='games-embed-toolbar'>
              <p>Chọn phòng → kéo thả đồ vật → xoay và nối các mũi tên → thử bẫy.</p>
              {document.fullscreenEnabled && <button type='button' onClick={openFullscreen}>Toàn màn hình</button>}
            </div>
            <div className='games-embed-player' ref={trapPlayer}>
              <iframe src='https://archive.org/embed/toms_trap-o-matic' title='Chơi Tom’s Trap-o-Matic trên Internet Archive' width='600' height='400' allow='autoplay; fullscreen' allowFullScreen />
            </div>
            {playerStatus && <p role='status'>{playerStatus}</p>}
            <p>Chờ khung tải xong rồi bấm nút bắt đầu. Nếu chưa có phản hồi, chờ một chút rồi thử lại. Nên chơi bằng chuột; cảm ứng chưa được xác minh.</p>
            <p>Khung không tải được? <a href='https://archive.org/details/toms_trap-o-matic' target='_blank' rel='noopener noreferrer'>Mở trên Internet Archive ↗</a></p>
            <p className='games-embed-credit'>Game: Ham in the Fridge / Cartoon Network, theo bản lưu Internet Archive. Game và nhân vật thuộc chủ sở hữu tương ứng.</p>
          </>}
        </section>
        <a className='catalog-row games-row' href='https://dos.zone/' target='_blank' rel='noopener noreferrer'>
          <span className='games-row-art' aria-hidden='true'>
            <img src={dosZonePreview} alt='' />
          </span>
          <div className='catalog-row-copy games-row-copy'>
            <strong>DOS Zone</strong>
            <span>Thư viện game DOS cổ điển chơi trực tiếp trên trình duyệt: Doom, Wolfenstein 3D, Prince of Persia, Commander Keen và nhiều tựa khác.</span>
            <small>dos.zone · Mở trong tab mới</small>
          </div>
          <span className='catalog-row-arrow' aria-hidden='true'>↗</span>
        </a>
      </div>
    </section>
    <section className='catalog-section games-section' aria-labelledby='games-online'>
      <h2 id='games-online'>Online multiplayer <span aria-hidden='true'>›</span></h2>
      <div className='catalog-grid games-grid'>
        {onlineGames.map(({ title, preview, description, href }) => (
          <a key={href} className='catalog-row games-row' href={href} target='_blank' rel='noopener noreferrer'>
            <span className='games-row-art' aria-hidden='true'><img src={preview} alt='' /></span>
            <span className='catalog-row-copy games-row-copy'>
              <strong>{title}</strong>
              <span>{description}</span>
              <small>{new URL(href).hostname} · Mở trong tab mới</small>
            </span>
            <span className='catalog-row-arrow' aria-hidden='true'>↗</span>
          </a>
        ))}
      </div>
    </section>
  </div>;
}
