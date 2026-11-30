import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { applyMove, createRoomCode, isValidRoom, loadSnapshot, moveIsLegal, normalizeRoom, scoreLabel, snapshot } from './protocol.js';

test('Raumcodes sind sechsstellige Zahlen', () => {
  assert.equal(createRoomCode(() => 0), '000000');
  assert.equal(createRoomCode(() => 0.999999), '999999');
  assert.equal(normalizeRoom('ab 12-3456 xyz'), '123456');
  assert.ok(isValidRoom('042815'));
  assert.equal(isValidRoom('123'), false);
});

test('Illegale Züge werden blockiert, Schachmatt wird erkannt', () => {
  const game = new Chess();
  assert.equal(applyMove(game, { from: 'e7', to: 'e5' }, 'b'), null);
  assert.equal(applyMove(game, { from: 'e2', to: 'e5' }, 'w'), null);
  assert.ok(applyMove(game, { from: 'f2', to: 'f3' }, 'w'));
  assert.ok(applyMove(game, { from: 'e7', to: 'e5' }, 'b'));
  assert.ok(applyMove(game, { from: 'g2', to: 'g4' }, 'w'));
  assert.ok(applyMove(game, { from: 'd8', to: 'h4' }, 'b'));
  assert.ok(game.isCheckmate());
  assert.match(scoreLabel(game, ''), /Schachmatt/);
});

test('Rochade und En passant sind legal', () => {
  const game = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.ok(moveIsLegal(game, { from: 'e1', to: 'g1' }, 'w'));
  assert.ok(applyMove(game, { from: 'e1', to: 'g1' }, 'w'));
  const enPassant = new Chess('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.ok(moveIsLegal(enPassant, { from: 'e5', to: 'd6' }, 'w'));
});

test('Bauernumwandlung erfordert eine gültige Figur', () => {
  const game = new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(moveIsLegal(game, { from: 'a7', to: 'a8', promotion: 'x' }, 'w'), false);
  assert.ok(applyMove(game, { from: 'a7', to: 'a8', promotion: 'n' }, 'w'));
  assert.equal(game.get('a8').type, 'n');
});

test('Spielstand wird zwischen Geräten konsistent übertragen', () => {
  const game = new Chess();
  game.move('e4'); game.move('c5'); game.move('Nf3');
  const msg = snapshot(game, 3, '', 'test-match-01');
  const restored = loadSnapshot(msg);
  assert.equal(restored.fen(), game.fen());
  assert.deepEqual(restored.history(), game.history());
  assert.throws(() => loadSnapshot({ ...msg, fen: new Chess().fen() }));
});
