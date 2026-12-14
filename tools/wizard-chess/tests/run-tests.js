'use strict';
const Engine = require('../js/engine.js');
const AI = require('../js/ai.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok - ' + name); }
  catch (e) { failed++; console.log('NG - ' + name + ': ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function sq(name) { return (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]); }
function play(state, from, to, promotion) {
  return Engine.applyMove(state, { from: sq(from), to: sq(to), promotion }).state;
}
function emptyState(turn) {
  const s = Engine.createGame();
  s.board = new Array(64).fill(null);
  s.castling = { wK: false, wQ: false, bK: false, bQ: false };
  s.turn = turn || 'w';
  return s;
}
function put(s, name, type, color) { s.board[sq(name)] = { type, color }; }

test('初期合法手は20', () => {
  assert(Engine.legalMoves(Engine.createGame()).length === 20);
});

test('元のstateは不変', () => {
  const s = Engine.createGame();
  const before = JSON.stringify(s.board);
  Engine.applyMove(s, { from: sq('e2'), to: sq('e4') });
  assert(JSON.stringify(s.board) === before && s.turn === 'w');
});

test('不正手はError', () => {
  let threw = false;
  try { Engine.applyMove(Engine.createGame(), { from: sq('e2'), to: sq('e5') }); }
  catch (e) { threw = true; }
  assert(threw);
});

test('フールズメイト', () => {
  let s = Engine.createGame();
  s = play(s, 'f2', 'f3'); s = play(s, 'e7', 'e5');
  s = play(s, 'g2', 'g4');
  const r = Engine.applyMove(s, { from: sq('d8'), to: sq('h4') });
  assert(r.state.winner === 'b' && r.state.check);
  assert(r.events.some(e => e.type === 'checkmate'));
  assert(r.state.history[r.state.history.length - 1].san === 'Qh4#');
});

test('キャスリング（キングサイド）', () => {
  let s = Engine.createGame();
  s = play(s, 'e2', 'e4'); s = play(s, 'e7', 'e5');
  s = play(s, 'g1', 'f3'); s = play(s, 'b8', 'c6');
  s = play(s, 'f1', 'c4'); s = play(s, 'f8', 'c5');
  const r = Engine.applyMove(s, { from: sq('e1'), to: sq('g1') });
  assert(r.state.board[sq('g1')].type === 'k');
  assert(r.state.board[sq('f1')].type === 'r');
  assert(r.events.some(e => e.type === 'castle'));
});

test('攻撃されているマスを通過するキャスリングは不可', () => {
  const s = emptyState('w');
  put(s, 'e1', 'k', 'w'); put(s, 'h1', 'r', 'w');
  put(s, 'e8', 'k', 'b'); put(s, 'f8', 'r', 'b');
  s.castling.wK = true;
  assert(!Engine.legalMoves(s).some(m => m.castle === 'K'));
});

test('アンパッサン', () => {
  let s = Engine.createGame();
  s = play(s, 'e2', 'e4'); s = play(s, 'a7', 'a6');
  s = play(s, 'e4', 'e5'); s = play(s, 'd7', 'd5');
  const r = Engine.applyMove(s, { from: sq('e5'), to: sq('d6') });
  assert(r.state.board[sq('d6')].type === 'p');
  assert(!r.state.board[sq('d5')]);
  assert(r.events.some(e => e.type === 'enPassant'));
});

test('昇格（省略時はクイーン、指定も可）', () => {
  const s = emptyState('w');
  put(s, 'a7', 'p', 'w'); put(s, 'e1', 'k', 'w'); put(s, 'e8', 'k', 'b');
  const r1 = Engine.applyMove(s, { from: sq('a7'), to: sq('a8') });
  assert(r1.state.board[sq('a8')].type === 'q');
  const r2 = Engine.applyMove(s, { from: sq('a7'), to: sq('a8'), promotion: 'n' });
  assert(r2.state.board[sq('a8')].type === 'n');
});

test('ステイルメイトはドロー', () => {
  const s = emptyState('b');
  put(s, 'a8', 'k', 'b'); put(s, 'b6', 'q', 'w'); put(s, 'c7', 'k', 'w');
  assert(Engine.legalMoves(s, 'b').length === 0);
  const s2 = emptyState('w');
  put(s2, 'a8', 'k', 'b'); put(s2, 'b5', 'q', 'w'); put(s2, 'c7', 'k', 'w');
  const r = Engine.applyMove(s2, { from: sq('b5'), to: sq('b6') });
  assert(r.state.winner === 'draw');
  assert(r.events.some(e => e.type === 'stalemate'));
});

test('駒不足ドロー', () => {
  const s = emptyState('w');
  put(s, 'e1', 'k', 'w'); put(s, 'e8', 'k', 'b'); put(s, 'a2', 'n', 'w');
  const r = Engine.applyMove(s, { from: sq('a2'), to: sq('b4') });
  assert(r.state.winner === 'draw');
});

test('SAN表記', () => {
  const s = Engine.createGame();
  assert(Engine.moveToSan(s, { from: sq('e2'), to: sq('e4') }) === 'e4');
  assert(Engine.moveToSan(s, { from: sq('g1'), to: sq('f3') }) === 'Nf3');
  assert(Engine.squareName(0) === 'a8' && Engine.squareName(63) === 'h1');
});

test('AIが合法手を返す（全レベル）', () => {
  const s = Engine.createGame();
  const legal = Engine.legalMoves(s);
  ['easy', 'normal', 'hard'].forEach(level => {
    const m = AI.chooseMove(s, level);
    assert(m && legal.some(x => x.from === m.from && x.to === m.to), level);
  });
});

test('AIはただで取れるクイーンを取る', () => {
  const s = emptyState('w');
  put(s, 'e1', 'k', 'w'); put(s, 'e8', 'k', 'b');
  put(s, 'd1', 'q', 'w'); put(s, 'd5', 'q', 'b');
  const m = AI.chooseMove(s, 'hard');
  assert(m.from === sq('d1') && m.to === sq('d5'));
});

test('AI同士の対局が進む', () => {
  let s = Engine.createGame();
  let plies = 0;
  while (!s.winner && plies < 80) {
    const m = AI.chooseMove(s, plies % 2 ? 'easy' : 'normal');
    assert(m, 'no move at ply ' + plies);
    s = Engine.applyMove(s, m).state;
    plies++;
  }
  assert(plies >= 20, 'plies=' + plies);
  console.log('  (AI対局: ' + plies + '手, winner=' + s.winner + ')');
});

console.log(passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' total');
if (failed) process.exit(1);
console.log('PASS');
