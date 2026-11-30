import { Chess } from 'chess.js';
import { RoomConnection } from './network.js';
import { applyMove, createRoomCode, isValidRoom, loadSnapshot, moveIsLegal, normalizeRoom, scoreLabel, snapshot } from './protocol.js';
import './style.css';

const GLYPHS = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};
const NAMES = { k: 'Kapitän / König', q: 'Kommandantin / Dame', r: 'Schiff / Turm', b: 'Offizier / Läufer', n: 'Seepferd / Springer', p: 'Matrose / Bauer' };
const LABELS = { k: 'Kapitän', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const escapeText = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const app = document.querySelector('#app');
const state = {
  chess: new Chess(),
  view: 'menu',
  mode: '',
  role: '',
  room: '',
  joinCode: '',
  connection: null,
  connStatus: '',
  seq: 0,
  matchId: '',
  pending: false,
  selection: '',
  promotion: null,
  result: '',
  flipped: false,
  notice: '',
  incomingOffer: '',
  outboundOffer: '',
  opponentReaction: '',
  lastReaction: '',
  showRules: false
};

const STATS_KEY = 'grand-line-chess-stats-v1';

function newMatchId() {
  return crypto.randomUUID?.() || `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function getStats() {
  try {
    const obj = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
    return {
      wins: Number.isSafeInteger(obj.wins) && obj.wins >= 0 ? obj.wins : 0,
      losses: Number.isSafeInteger(obj.losses) && obj.losses >= 0 ? obj.losses : 0,
      draws: Number.isSafeInteger(obj.draws) && obj.draws >= 0 ? obj.draws : 0,
      streak: Number.isSafeInteger(obj.streak) && obj.streak >= 0 ? obj.streak : 0,
      bestStreak: Number.isSafeInteger(obj.bestStreak) && obj.bestStreak >= 0 ? obj.bestStreak : 0,
      completed: Array.isArray(obj.completed) ? obj.completed.filter(x => typeof x === 'string').slice(-200) : []
    };
  } catch { return { wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, completed: [] }; }
}

function saveResultToProfile() {
  if (state.mode !== 'online' || !state.matchId) return;
  const myColor = state.role === 'host' ? 'w' : 'b';
  let winner = null;
  if (state.chess.isCheckmate()) winner = state.chess.turn() === 'w' ? 'b' : 'w';
  else if (state.result.includes('Weiß gewinnt')) winner = 'w';
  else if (state.result.includes('Schwarz gewinnt')) winner = 'b';
  const isDraw = !winner && (state.chess.isDraw() || state.result.toLowerCase().includes('remis'));
  if (!winner && !isDraw) return;
  const stats = getStats();
  if (stats.completed.includes(state.matchId)) return;
  if (isDraw) { stats.draws++; stats.streak = 0; }
  else if (myColor === winner) {
    stats.wins++;
    stats.streak++;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  } else { stats.losses++; stats.streak = 0; }
  stats.completed.push(state.matchId);
  stats.completed = stats.completed.slice(-200);
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* privates Speicherprofil nicht verfügbar */ }
}

function showNotice(message) {
  state.notice = message;
  render();
  clearTimeout(showNotice.timer);
  showNotice.timer = setTimeout(() => {
    state.notice = '';
    render();
  }, 3600);
}

function newGame(mode, role = '', room = '') {
  state.connection?.close();
  state.connection = null;
  Object.assign(state, {
    chess: new Chess(), view: 'board', mode, role, room, connStatus: mode === 'local' ? 'connected' : 'connecting',
    seq: 0, matchId: role !== 'guest' ? newMatchId() : '', pending: false, selection: '', promotion: null, result: '',
    flipped: role === 'guest', incomingOffer: '', outboundOffer: '', opponentReaction: '', lastReaction: '', notice: '', showRules: false
  });
  render();
}

async function openRoom(role, code) {
  newGame('online', role, code);
  const link = new RoomConnection({
    onStatus(status) {
      state.connStatus = status;
      if (status === 'connected') {
        state.pending = false;
        if (state.role === 'host') link.send(snapshot(state.chess, state.seq, state.result, state.matchId));
      }
      render();
    },
    onMessage(message) { onNetworkMessage(message); },
    onError(message) {
      state.connStatus = 'error';
      showNotice(message);
    }
  });
  state.connection = link;
  try {
    if (role === 'host') await link.host(code);
    else await link.join(code);
  } catch (err) {
    showNotice('Konnte keine Verbindung starten: ' + (err?.message || 'Unbekannter Fehler'));
  }
}

function sendSync() {
  if (state.role === 'host') state.connection?.send(snapshot(state.chess, state.seq, state.result, state.matchId));
}

function resetMatch() {
  state.chess = new Chess();
  state.seq = 0;
  state.matchId = newMatchId();
  state.result = '';
  state.selection = '';
  state.pending = false;
  state.incomingOffer = '';
  state.outboundOffer = '';
  state.promotion = null;
  state.opponentReaction = '';
  sendSync();
  render();
}

function onNetworkMessage(data) {
  if (!state.connection || state.mode !== 'online') return;
  switch (data.type) {
    case 'SYNC':
      if (state.role !== 'guest' || (data.matchId === state.matchId && data.seq < state.seq)) return;
      try {
        state.chess = loadSnapshot(data);
        state.seq = data.seq;
        state.matchId = data.matchId;
        state.result = data.result;
        state.pending = false;
        state.selection = '';
        state.promotion = null;
        state.incomingOffer = '';
        if (state.chess.isGameOver() || state.result) state.outboundOffer = '';
        saveResultToProfile();
      } catch {
        showNotice('Fehler beim Synchronisieren des Spielstands.');
      }
      break;
    case 'MOVE':
      if (state.role !== 'host' || !Number.isSafeInteger(data.seq) || data.seq !== state.seq || state.result || state.chess.isGameOver()) return;
      if (applyMove(state.chess, data, 'b')) {
        state.seq++;
        state.outboundOffer = '';
        saveResultToProfile();
      }
      sendSync();
      break;
    case 'RESIGN':
      if (state.role === 'host' && !state.chess.isGameOver() && !state.result) {
        state.result = 'Schwarz gibt auf – Weiß gewinnt!';
        saveResultToProfile();
        sendSync();
      }
      break;
    case 'DRAW_OFFER':
      if (!state.result && !state.chess.isGameOver()) state.incomingOffer = 'draw';
      break;
    case 'DRAW_ACCEPT':
      if (state.role === 'host' && !state.result) {
        state.result = 'Remis durch Einigung 🤝';
        state.outboundOffer = '';
        saveResultToProfile();
        sendSync();
      }
      break;
    case 'DRAW_DECLINE':
      state.outboundOffer = '';
      showNotice('Dein Remisangebot wurde abgelehnt.');
      break;
    case 'REMATCH_OFFER':
      if (state.result || state.chess.isGameOver()) state.incomingOffer = 'rematch';
      break;
    case 'REMATCH_ACCEPT':
      if (state.role === 'host') resetMatch();
      else state.connection.send({ type: 'REMATCH_COMMIT' });
      break;
    case 'REMATCH_COMMIT':
      if (state.role === 'host') resetMatch();
      break;
    case 'REMATCH_DECLINE':
      state.outboundOffer = '';
      showNotice('Die Revanche wurde abgelehnt.');
      break;
    case 'REACTION':
      if (typeof data.emoji === 'string' && ['⚔️', '🏴‍☠️', '🔥', '👏', '❤️'].includes(data.emoji)) {
        state.opponentReaction = data.emoji;
        clearTimeout(onNetworkMessage.reactionTimer);
        onNetworkMessage.reactionTimer = setTimeout(() => { state.opponentReaction = ''; render(); }, 3200);
      }
      break;
    case 'BUSY':
      showNotice('In diesem Raum spielen bereits zwei Personen.');
      break;
    default: break;
  }
  render();
}

function canPlay() {
  if (state.result || state.chess.isGameOver() || state.pending || state.promotion) return false;
  if (state.mode === 'local') return true;
  return Boolean(state.connection?.conn?.open) && state.chess.turn() === (state.role === 'host' ? 'w' : 'b');
}

function performMove(from, to, promotion = 'q') {
  const move = { from, to, promotion };
  const color = state.chess.turn();
  if (!moveIsLegal(state.chess, move, color)) return showNotice('Dieser Zug ist nicht erlaubt.');
  state.selection = '';
  state.promotion = null;
  state.incomingOffer = '';
  if (state.mode === 'online' && state.role === 'guest') {
    state.pending = state.connection.send({ type: 'MOVE', seq: state.seq, ...move });
    if (!state.pending) showNotice('Der Mitspieler ist gerade nicht verbunden.');
  } else {
    if (applyMove(state.chess, move, color)) {
      state.seq++;
      state.outboundOffer = '';
      saveResultToProfile();
      sendSync();
    }
  }
  render();
}

function chooseSquare(square) {
  if (!canPlay()) return;
  const piece = state.chess.get(square);
  const turn = state.chess.turn();
  if (state.selection) {
    const from = state.selection;
    if (square === from) { state.selection = ''; return render(); }
    const moves = state.chess.moves({ square: from, verbose: true });
    if (moves.some((move) => move.to === square)) {
      if (moves.some((move) => move.to === square && move.promotion)) {
        state.promotion = { from, to: square };
        return render();
      }
      return performMove(from, square);
    }
  }
  state.selection = piece && piece.color === turn ? square : '';
  render();
}

function playerName(color) { return color === 'w' ? 'Strohhut-Crew' : 'Marine der Nacht'; }
function formatStatus() {
  const ending = scoreLabel(state.chess, state.result);
  if (ending) return ending;
  if (state.mode === 'online' && state.connStatus !== 'connected' && state.connStatus !== 'signaling-lost') {
    return state.connStatus === 'waiting' ? 'Warte auf den zweiten Piraten …' :
      state.connStatus === 'disconnected' ? 'Mitspieler getrennt – erneut mit dem Code beitreten.' :
      state.connStatus === 'error' ? 'Verbindungsfehler – Raum verlassen und erneut versuchen.' : 'Verbinde über das Internet …';
  }
  const toMove = state.chess.turn();
  const own = state.mode === 'local' || toMove === (state.role === 'host' ? 'w' : 'b');
  return state.chess.isCheck() ? `${own ? 'Du stehst' : 'Gegner steht'} im Schach!` :
    `${playerName(toMove)} ist am Zug${state.mode === 'online' ? own ? ' – du bist dran!' : ' – warte auf deinen Gegner.' : '.'}`;
}

function renderMenu() {
  const stats = getStats();
  const played = stats.wins + stats.losses + stats.draws;
  const points = stats.wins * 3 + stats.draws;
  const winRate = played ? Math.round(stats.wins / played * 100) : 0;
  return `<section class="welcome">
    <div class="hero-art" aria-hidden="true"><div class="hero-sun"></div><div class="hero-ship"><div class="sail left"></div><div class="sail right"></div><div class="mast"></div><div class="hull"></div></div><div class="hero-waves"></div></div>
    <div class="eyebrow">Das große Piraten-Schachduell</div>
    <h1>GRAND LINE <span>CHESS</span></h1>
    <p class="lead">Zwei Crews. Ein Brett. Nur ein König kann bestehen.</p>
    <div class="menu-actions">
      <button class="primary-button" data-action="create"><span class="button-ic">⚓</span><span><strong>Online-Raum erstellen</strong><small>Einladen · als Weiß spielen</small></span><b>›</b></button>
      <div class="join-panel"><label for="room-code">EINEM DUELL BEITRETEN</label><div class="join-line"><input id="room-code" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6-stelliger Code" value="${escapeText(state.joinCode)}" aria-label="Sechsstelliger Raumcode" /><button data-action="join">Beitreten</button></div></div>
      <button class="secondary-button" data-action="local"><span>♜</span> Zwei Spieler an einem Handy <b>›</b></button>
    </div>
    <div class="feature-list"><span>♞ Originale Schachregeln</span><span>◇ Online per Raumcode</span><span>✦ Keine Anmeldung</span></div>
    <div class="profile"><span>DEIN PIRATENPROFIL · ONLINE</span><div class="profile-points"><strong>${points}</strong><span>PUNKTE<small>3 pro Sieg · 1 pro Remis</small></span><i>★</i></div><div class="profile-numbers"><div><strong>${stats.wins}</strong><small>SIEGE</small></div><div><strong>${stats.losses}</strong><small>NIEDERLAGEN</small></div><div><strong>${stats.draws}</strong><small>REMIS</small></div></div><div class="profile-extra"><span>${played} Partien</span><span>${winRate}% Siegquote</span><span>Bestserie: ${stats.bestStreak}</span></div></div>
  </section>`;
}

function squareHtml(square, row, col, legal, last, checkSquare) {
  const piece = state.chess.get(square);
  const light = (row + col) % 2 === 0;
  const selected = state.selection === square;
  const hint = legal.includes(square);
  const lastSquare = last && (last.from === square || last.to === square);
  const inCheck = checkSquare === square;
  const colorName = piece?.color === 'w' ? 'weiß' : 'schwarz';
  const glyph = piece ? `<span class="piece ${piece.color === 'w' ? 'piece-ivory' : 'piece-shadow'} p-${piece.type}"><span class="piece-symbol">${GLYPHS[piece.color][piece.type]}</span></span>` : '';
  return `<button class="square ${light ? 'light' : 'dark'} ${selected ? 'selected' : ''} ${hint ? 'hint' : ''} ${lastSquare ? 'last' : ''} ${inCheck ? 'check' : ''}" data-square="${square}" aria-label="${square}: ${piece ? `${NAMES[piece.type]}, ${colorName}` : 'frei'}" ${!canPlay() ? 'tabindex="-1"' : ''}>${glyph}${hint && !piece ? '<span class="move-dot"></span>' : ''}${hint && piece ? '<span class="capture-ring"></span>' : ''}${col === 0 ? `<span class="rank-label">${square[1]}</span>` : ''}${row === 7 ? `<span class="file-label">${square[0]}</span>` : ''}</button>`;
}

function renderChessboard() {
  const ranks = state.flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = state.flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const legal = state.selection ? [...new Set(state.chess.moves({ square: state.selection, verbose: true }).map(x => x.to))] : [];
  const last = state.chess.history({ verbose: true }).at(-1);
  let checkSquare = '';
  if (state.chess.isCheck()) {
    for (const rank of ranks) for (const file of files) {
      const piece = state.chess.get(`${file}${rank}`);
      if (piece?.type === 'k' && piece.color === state.chess.turn()) checkSquare = `${file}${rank}`;
    }
  }
  return `<div class="board-frame"><div class="board" role="group" aria-label="Schachbrett mit 64 Feldern">${ranks.map((rank, row) => files.map((file, col) => squareHtml(`${file}${rank}`, row, col, legal, last, checkSquare)).join('')).join('')}</div></div>`;
}

function renderPlayer(color, bottom) {
  const you = state.mode === 'local' ? 'Am selben Gerät' : (color === 'w' && state.role === 'host') || (color === 'b' && state.role === 'guest') ? 'Du' : 'Mitspieler';
  const name = playerName(color);
  const current = state.chess.turn() === color && !state.chess.isGameOver() && !state.result;
  const wins = state.chess.history({ verbose: true }).filter(m => m.color === color && m.captured).map(m => GLYPHS[m.color === 'w' ? 'b' : 'w'][m.captured]).join(' ');
  return `<div class="player-band ${bottom ? 'player-bottom' : 'player-top'} ${current ? 'active' : ''}"><div class="avatar ${color === 'w' ? 'avatar-gold' : 'avatar-ink'}">${color === 'w' ? '☀' : '☾'}</div><div class="player-details"><div class="player-title">${name}<span>${you}</span></div><div class="captured">${wins || 'Noch keine Figuren geschlagen'}</div></div>${current ? '<span class="turn-marker">AM ZUG</span>' : '<span class="turn-marker quiet">BEREIT</span>'}</div>`;
}

function renderMoves() {
  const moves = state.chess.history();
  if (!moves.length) return '<div class="empty-moves">Das Meer ist noch ruhig. Der erste Zug wartet.</div>';
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) pairs.push(`<span class="move-pair"><i>${i / 2 + 1}.</i> ${escapeText(moves[i])} ${escapeText(moves[i + 1] || '…')}</span>`);
  return pairs.slice(-8).join('');
}

function renderBoardView() {
  const top = state.flipped ? 'w' : 'b';
  const bottom = state.flipped ? 'b' : 'w';
  const done = Boolean(state.result || state.chess.isGameOver());
  const connected = state.mode === 'local' || Boolean(state.connection?.conn?.open);
  const offers = state.incomingOffer === 'draw' ? `<div class="offer-card"><strong>🤝 Dein Gegner bietet Remis an.</strong><div><button data-action="accept-draw">Annehmen</button><button data-action="decline-draw">Ablehnen</button></div></div>` :
    state.incomingOffer === 'rematch' ? `<div class="offer-card"><strong>⚔️ Lust auf eine Revanche?</strong><div><button data-action="accept-rematch">Annehmen</button><button data-action="decline-rematch">Ablehnen</button></div></div>` : '';
  return `<section class="game-screen">
    <div class="game-topbar"><button class="back" data-action="leave" aria-label="Zurück ins Hauptmenü">‹ <span>Hafen</span></button><span class="room-label">${state.mode === 'online' ? `RAUM <strong>${state.room}</strong>` : 'LOKALES DUELL'}</span><button class="mini-icon" data-action="flip" title="Brett drehen" aria-label="Brett drehen">⟳</button></div>
    ${state.mode === 'online' ? `<div class="connection-line ${connected ? 'on' : 'off'}"><span class="signal-dot"></span>${connected ? 'LIVE · Internet-Duell verbunden' : state.connStatus === 'waiting' ? 'RAUM OFFEN · Warte auf Mitspieler' : 'VERBINDUNG AUSSTEHEND'}${state.role === 'host' ? '<span class="status-owner">DU BIST WEISS</span>' : '<span class="status-owner">DU BIST SCHWARZ</span>'}</div>` : ''}
    ${state.mode === 'online' && state.role === 'host' && !connected ? `<div class="invite-code"><span>Gib deinem Freund diesen Code:</span><strong>${state.room}</strong><button data-action="share">Teilen <span>↗</span></button></div>` : ''}
    ${renderPlayer(top, false)}
    <div class="board-container">${renderChessboard()}${state.opponentReaction ? `<div class="reaction-pop">${state.opponentReaction}</div>` : ''}</div>
    ${renderPlayer(bottom, true)}
    <div class="game-status ${done ? 'finished' : canPlay() ? 'your-turn' : ''}"><span class="status-anchor">${done ? '🏆' : canPlay() ? '⚔' : '⚓'}</span><span>${escapeText(formatStatus())}</span></div>
    ${offers}
    ${state.outboundOffer ? `<div class="offered-note">Anfrage gesendet: ${state.outboundOffer === 'draw' ? 'Remis' : 'Revanche'} – warte auf die Antwort …</div>` : ''}
    <div class="history-title"><span>LOGBUCH DER ZÜGE</span><button data-action="copy-pgn">PGN kopieren ⧉</button></div>
    <div class="move-history">${renderMoves()}</div>
    <div class="game-actions">
      ${done ? `<button data-action="rematch" class="action-highlight">⚔ Revanche</button>` : `<button data-action="draw" ${state.mode === 'online' && (!connected || state.outboundOffer) ? 'disabled' : ''}>🤝 Remis</button><button data-action="resign">⚑ Aufgeben</button>`}
      <button data-action="rules">? Regeln</button>
    </div>
    ${state.mode === 'online' && connected ? `<div class="reactions"><span>CREW-SIGNAL</span>${['⚔️', '🏴‍☠️', '🔥', '👏', '❤️'].map(emoji => `<button data-reaction="${emoji}" aria-label="${emoji} senden">${emoji}</button>`).join('')}</div>` : ''}
    ${state.promotion ? `<div class="modal-overlay"><div class="promotion-modal"><span>BAUERNUMWANDLUNG</span><h2>Wähle deine Beförderung</h2><div class="promote-choices">${['q', 'r', 'b', 'n'].map(type => `<button data-promote="${type}" aria-label="${LABELS[type]}"><span>${GLYPHS[state.chess.turn()][type]}</span><small>${LABELS[type]}</small></button>`).join('')}</div></div></div>` : ''}
    ${state.showRules ? `<div class="modal-overlay"><div class="rules-modal"><button data-action="close-rules" class="modal-close">✕</button><span>DER KODEX DER SEE</span><h2>Schachregeln</h2><p>Weiß beginnt. Du ziehst deine Figuren per Tippen: zuerst Figur, dann Zielfeld. Ziel ist das Schachmatt des gegnerischen Königs.</p><p>Das Spiel beherrscht <strong>Rochade, En passant, Bauernumwandlung, Patt, Wiederholung, Materialremis und die 50-Züge-Regel</strong>. Figurenwege und Schachgebote werden automatisch geprüft.</p><p>Online: Spieler 1 erstellt einen Raum und teilt den Code. Spieler 2 tritt bei. Beide Handys benötigen Internet und bleiben während der Partie geöffnet.</p><button class="primary-button rule-close" data-action="close-rules">Verstanden</button></div></div>` : ''}
  </section>`;
}

function render() {
  app.innerHTML = `<div class="app-shell"><div class="sea-grain"></div><header class="brand-bar"><div class="brand-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 44 Q30 58 54 44 L48 52 H16Z" fill="#d5a24a"/><path d="M31 9V48" stroke="#e9c780" stroke-width="3"/><path d="M28 12L9 39H28Z" fill="#fff1c7"/><path d="M35 15L52 40H35Z" fill="#c84039"/><path d="M14 54 Q31 47 50 54" fill="none" stroke="#6d9fc0" stroke-width="3"/></svg></div><div><strong>GRAND LINE</strong><small>CHESS • PIRATE EDITION</small></div><div class="brand-tag">2P ONLINE</div></header>${state.view === 'menu' ? renderMenu() : renderBoardView()}<footer class="app-footer">✦ DIE SEE GEHÖRT DEN MUTIGEN ✦</footer>${state.notice ? `<div class="toast" role="status">${escapeText(state.notice)}</div>` : ''}</div>`;
}

app.addEventListener('input', (event) => {
  if (event.target?.id === 'room-code') {
    state.joinCode = normalizeRoom(event.target.value);
    event.target.value = state.joinCode;
  }
});

app.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.square) return chooseSquare(button.dataset.square);
  if (button.dataset.promote && state.promotion) return performMove(state.promotion.from, state.promotion.to, button.dataset.promote);
  if (button.dataset.reaction && state.connection?.send({ type: 'REACTION', emoji: button.dataset.reaction })) return;
  const action = button.dataset.action;
  switch (action) {
    case 'create': return openRoom('host', createRoomCode());
    case 'join':
      if (!isValidRoom(state.joinCode)) return showNotice('Bitte einen sechsstelligen Raumcode eingeben.');
      return openRoom('guest', state.joinCode);
    case 'local': return newGame('local');
    case 'leave': state.connection?.close(); state.connection = null; state.view = 'menu'; return render();
    case 'flip': state.flipped = !state.flipped; return render();
    case 'draw':
      if (state.mode === 'local') { state.result = 'Remis durch Einigung 🤝'; return render(); }
      if (state.connection?.send({ type: 'DRAW_OFFER' })) { state.outboundOffer = 'draw'; render(); }
      return;
    case 'accept-draw':
      state.incomingOffer = '';
      if (state.role === 'host') { state.result = 'Remis durch Einigung 🤝'; saveResultToProfile(); sendSync(); }
      else state.connection?.send({ type: 'DRAW_ACCEPT' });
      return render();
    case 'decline-draw': state.incomingOffer = ''; state.connection?.send({ type: 'DRAW_DECLINE' }); return render();
    case 'resign':
      if (state.result || state.chess.isGameOver()) return;
      if (!window.confirm('Wirklich aufgeben? Dein Gegner gewinnt damit die Partie.')) return;
      if (state.mode === 'local') state.result = `${state.chess.turn() === 'w' ? 'Weiß' : 'Schwarz'} gibt auf.`;
      else if (state.role === 'host') { state.result = 'Weiß gibt auf – Schwarz gewinnt!'; saveResultToProfile(); sendSync(); }
      else { state.connection?.send({ type: 'RESIGN' }); state.pending = true; }
      return render();
    case 'rematch':
      if (state.mode === 'local') return resetMatch();
      if (state.connection?.send({ type: 'REMATCH_OFFER' })) { state.outboundOffer = 'rematch'; render(); }
      else showNotice('Mitspieler nicht verbunden.');
      return;
    case 'accept-rematch':
      state.incomingOffer = '';
      if (state.role === 'host') { resetMatch(); return; }
      state.connection?.send({ type: 'REMATCH_ACCEPT' });
      return render();
    case 'decline-rematch': state.incomingOffer = ''; state.connection?.send({ type: 'REMATCH_DECLINE' }); return render();
    case 'rules': state.showRules = true; return render();
    case 'close-rules': state.showRules = false; return render();
    case 'copy-pgn':
      if (window.AndroidBridge?.copyText) {
        window.AndroidBridge.copyText(state.chess.pgn() || 'Noch keine Züge.');
        return showNotice('PGN in die Zwischenablage kopiert.');
      }
      try { await navigator.clipboard.writeText(state.chess.pgn() || 'Noch keine Züge.'); showNotice('PGN in die Zwischenablage kopiert.'); }
      catch { showNotice('Kopieren auf diesem Gerät nicht möglich.'); }
      return;
    case 'share': {
      const message = `Komm zu meinem Piraten-Schachduell! 🏴‍☠️ Raumcode: ${state.room}. Öffne Grand Line Chess, tippe auf »Beitreten« und gib den Code ein.`;
      if (window.AndroidBridge?.shareText) { window.AndroidBridge.shareText(message); return; }
      if (navigator.share) {
        try { await navigator.share({ title: 'Grand Line Chess', text: message }); return; }
        catch { /* abgebrochen oder nicht verfügbar */ }
      }
      try { await navigator.clipboard.writeText(message); showNotice('Einladung kopiert – jetzt an deinen Freund senden!'); }
      catch { showNotice(`Dein Raumcode ist ${state.room}.`); }
    }
  }
});

render();
