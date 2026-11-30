import { Chess } from 'chess.js';

export const ROOM_PREFIX = 'glchess-v1-';

export function normalizeRoom(code) {
  return String(code ?? '').replace(/\D/g, '').slice(0, 6);
}

export function isValidRoom(code) {
  return /^\d{6}$/.test(code);
}

export function createRoomCode(random = Math.random) {
  return String(Math.floor(random() * 1_000_000)).padStart(6, '0');
}

export function peerRoomId(code) {
  if (!isValidRoom(code)) throw new Error('Der Raumcode muss sechs Ziffern haben.');
  return `${ROOM_PREFIX}${code}`;
}

export function moveIsLegal(chess, move, color) {
  if (!move || typeof move !== 'object' || chess.turn() !== color) return false;
  const { from, to, promotion } = move;
  if (!/^[a-h][1-8]$/.test(from ?? '') || !/^[a-h][1-8]$/.test(to ?? '')) return false;
  if (promotion && !/^[qrbn]$/.test(promotion)) return false;
  return chess.moves({ square: from, verbose: true }).some((candidate) =>
    candidate.to === to && (!candidate.promotion || candidate.promotion === (promotion || 'q'))
  );
}

export function applyMove(chess, move, color) {
  if (!moveIsLegal(chess, move, color)) return null;
  try {
    return chess.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
  } catch {
    return null;
  }
}

export function snapshot(chess, seq, result = '', matchId = '') {
  return {
    type: 'SYNC',
    seq,
    fen: chess.fen(),
    pgn: chess.pgn(),
    result: String(result).slice(0, 100),
    matchId: String(matchId).slice(0, 60)
  };
}

export function loadSnapshot(payload) {
  if (!payload || payload.type !== 'SYNC' || !Number.isSafeInteger(payload.seq) || payload.seq < 0 ||
      typeof payload.fen !== 'string' || payload.fen.length > 200 ||
      typeof payload.pgn !== 'string' || payload.pgn.length > 15000 ||
      typeof payload.result !== 'string' || payload.result.length > 100 ||
      typeof payload.matchId !== 'string' || !/^[a-zA-Z0-9-]{0,60}$/.test(payload.matchId)) throw new Error('Ungültiger Spielstand');
  const game = new Chess();
  if (payload.pgn.trim()) game.loadPgn(payload.pgn);
  if (game.fen() !== payload.fen) throw new Error('Spielstand stimmt nicht überein');
  return game;
}

export function scoreLabel(game, result) {
  if (result) return result;
  if (game.isCheckmate()) return `Schachmatt! ${game.turn() === 'w' ? 'Schwarz' : 'Weiß'} gewinnt.`;
  if (game.isStalemate()) return 'Patt – die Partie endet remis.';
  if (game.isThreefoldRepetition()) return 'Dreifache Stellungswiederholung – remis.';
  if (game.isInsufficientMaterial()) return 'Nicht genügend Material – remis.';
  if (game.isDraw()) return 'Remis.';
  if (game.isCheck()) return 'Schach!';
  return '';
}
