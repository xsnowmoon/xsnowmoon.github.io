/*
 * 『デジャリック ホロチェス』自動テスト
 * 実行: node tests/run-tests.js
 */
'use strict';

const assert = require('assert');
const E = require('../js/engine.js');
const AI = require('../js/ai.js');

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok - ' + name);
  } catch (err) {
    failed++;
    failures.push({ name, err });
    console.log('NG - ' + name + ': ' + err.message);
  }
}

/* ---------------- ヘルパー ---------------- */

// 再現可能な疑似乱数
function seededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 固定出目の diceRoller（呼び出し順に配列を返す）
function fixedRoller(queue) {
  const q = queue.map((a) => a.slice());
  return function (n) {
    assert(q.length > 0, 'diceRoller のキューが空です');
    const rolls = q.shift();
    assert.strictEqual(rolls.length, n, 'ダイス数が想定と違います');
    return rolls;
  };
}

function piece(state, uid) {
  const p = E.pieceById(state, uid);
  assert(p, '駒が見つかりません: ' + uid);
  return p;
}

// 駒の配置・生死・prone・手番を上書きした局面を作る
function makeState(spec) {
  const state = E.createGame(spec && spec.createOptions);
  if (!spec) return state;
  if (spec.cells) {
    Object.keys(spec.cells).forEach((uid) => { piece(state, uid).cell = spec.cells[uid]; });
  }
  (spec.dead || []).forEach((uid) => { piece(state, uid).alive = false; });
  (spec.prone || []).forEach((uid) => { piece(state, uid).prone = true; });
  if (spec.current !== undefined) state.current = spec.current;
  if (spec.actionsLeft !== undefined) state.actionsLeft = spec.actionsLeft;
  if (spec.suddenDeath !== undefined) state.suddenDeath = spec.suddenDeath;
  if (spec.winner !== undefined) state.winner = spec.winner;
  return state;
}

/*
 * 戦闘局面: 攻撃者と防御者だけを指定位置に置き、他の駒は
 * 防御者に隣接しない外側マスへ退避させる（修正が付かないように）。
 */
function combatState(attackerId, attackerCell, targetId, targetCell, extra) {
  const state = E.createGame();
  // 防御者の隣接（修正防止）と攻撃者の隣接（押し出し先を塞がない）も避ける
  const avoid = new Set([...E.neighbors(targetCell), ...E.neighbors(attackerCell)]);
  const parking = E.allCells.filter((c) =>
    c.startsWith('2-') && c !== attackerCell && c !== targetCell && !avoid.has(c));
  let pi = 0;
  state.pieces.forEach((p) => {
    if (p.uid === attackerId) p.cell = attackerCell;
    else if (p.uid === targetId) p.cell = targetCell;
    else p.cell = parking[pi++];
  });
  if (extra) extra(state);
  return state;
}

function hasAction(actions, pred) {
  return actions.some(pred);
}
function isLegal(state, action) {
  return hasAction(E.legalActions(state, state.current), (a) =>
    a.type === action.type &&
    a.pieceId === action.pieceId &&
    a.to === action.to &&
    a.targetId === action.targetId);
}

/* ---------------- 盤面 ---------------- */

test('盤面は25マス（中央1・中間12・外側12）で重複なし', () => {
  assert.strictEqual(E.allCells.length, 25);
  assert.strictEqual(new Set(E.allCells).size, 25);
  assert.strictEqual(E.allCells[0], 'C');
  assert.strictEqual(E.allCells.filter((c) => c.startsWith('1-')).length, 12);
  assert.strictEqual(E.allCells.filter((c) => c.startsWith('2-')).length, 12);
  assert(E.isValidCell('1-11') && E.isValidCell('2-0') && !E.isValidCell('3-0') && !E.isValidCell('1-12'));
});

test('中央は中間12マス全てに隣接', () => {
  const ns = E.neighbors('C');
  assert.strictEqual(ns.length, 12);
  for (let r = 0; r < 12; r++) assert(ns.includes('1-' + r));
});

test('中間マスの隣接は4、外側マスの隣接は3', () => {
  for (let r = 0; r < 12; r++) {
    assert.strictEqual(E.neighbors('1-' + r).length, 4, '1-' + r);
    assert.strictEqual(E.neighbors('2-' + r).length, 3, '2-' + r);
  }
  assert.deepStrictEqual(E.neighbors('2-0').sort(), ['1-0', '2-1', '2-11'].sort());
  assert(E.neighbors('1-0').includes('C'));
  assert(E.neighbors('1-0').includes('1-11')); // ray の wrap
  assert(E.neighbors('1-0').includes('2-0'));
});

test('隣接関係は対称', () => {
  E.allCells.forEach((a) => {
    E.neighbors(a).forEach((b) => {
      assert(E.neighbors(b).includes(a), a + ' <-> ' + b);
      assert(E.areAdjacent(a, b));
    });
    assert(!E.areAdjacent(a, a));
  });
  assert.throws(() => E.neighbors('X'));
});

test('cellCoords: 中央・半径・ray0は-Z・時計回り', () => {
  assert.deepStrictEqual(
    (({ x, z }) => ({ x, z }))(E.cellCoords('C')), { x: 0, z: 0 });
  const c10 = E.cellCoords('1-0');
  assert(Math.abs(c10.x) < 1e-9 && Math.abs(c10.z + 0.45) < 1e-9);
  const c20 = E.cellCoords('2-0');
  assert(Math.abs(Math.hypot(c20.x, c20.z) - 0.78) < 1e-9);
  const c13 = E.cellCoords('1-3'); // 90° 時計回りで +X
  assert(Math.abs(c13.x - 0.45) < 1e-9 && Math.abs(c13.z) < 1e-9);
  const c16 = E.cellCoords('1-6');
  assert(Math.abs(c16.z - 0.45) < 1e-9);
  E.allCells.forEach((cell) => {
    const c = E.cellCoords(cell);
    assert(Math.hypot(c.x, c.z) <= 1);
  });
});

/* ---------------- クリーチャー / 初期配置 ---------------- */

test('クリーチャー8種の能力値と分類', () => {
  const expected = {
    savrip: ['Mantellian Savrip', 2, 3, 2, 'Power'],
    monnok: ['Monnok', 3, 2, 2, 'Power'],
    ghhhk: ['Ghhhk', 3, 2, 1, 'Offense'],
    houjix: ['Houjix', 3, 1, 2, 'Offense'],
    kintan: ['Kintan Strider', 1, 3, 2, 'Defense'],
    ngok: ["Ng'ok", 2, 3, 1, 'Defense'],
    klor: ["K'lor'slug", 2, 1, 3, 'Mobile'],
    grimtaash: ['Grimtaash the Molator', 1, 2, 3, 'Mobile']
  };
  assert.strictEqual(E.CREATURES.length, 8);
  Object.keys(expected).forEach((id) => {
    const c = E.creatureById(id);
    assert(c, id);
    assert.deepStrictEqual([c.name, c.attack, c.defense, c.move, c.category], expected[id]);
  });
  ['Power', 'Offense', 'Defense', 'Mobile'].forEach((cat) => {
    assert.strictEqual(E.CREATURES.filter((c) => c.category === cat).length, 2);
  });
  assert.strictEqual(E.creatureById('unknown'), null);
});

test('createGame デフォルト編成と初期配置', () => {
  const s = E.createGame();
  assert.strictEqual(s.current, 0);
  assert.strictEqual(s.actionsLeft, 2);
  assert.strictEqual(s.turn, 1);
  assert.strictEqual(s.winner, null);
  assert.strictEqual(s.suddenDeath, false);
  assert.strictEqual(s.lastCombat, null);
  assert.deepStrictEqual(s.pieces.map((p) => p.uid),
    ['p0-0', 'p0-1', 'p0-2', 'p0-3', 'p1-0', 'p1-1', 'p1-2', 'p1-3']);
  assert.deepStrictEqual(s.pieces.slice(0, 4).map((p) => p.creatureId),
    ['savrip', 'ghhhk', 'kintan', 'klor']);
  assert.deepStrictEqual(s.pieces.slice(4).map((p) => p.creatureId),
    ['monnok', 'houjix', 'ngok', 'grimtaash']);
  assert.deepStrictEqual(s.pieces.slice(0, 4).map((p) => p.cell),
    ['2-10', '2-11', '2-0', '2-1']);
  assert.deepStrictEqual(s.pieces.slice(4).map((p) => p.cell),
    ['2-4', '2-5', '2-6', '2-7']);
  assert(s.pieces.every((p) => p.alive && !p.prone));
  // JSON シリアライズ可能
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
});

test('createGame selections 指定と不正選択の例外', () => {
  const s = E.createGame({
    mode: '2p', difficulty: 'HARD',
    selections: [['monnok', 'houjix', 'ngok', 'grimtaash'],
                 ['savrip', 'ghhhk', 'kintan', 'klor']]
  });
  assert.strictEqual(s.mode, '2p');
  assert.strictEqual(s.difficulty, 'hard');
  assert.strictEqual(piece(s, 'p0-0').creatureId, 'monnok');
  assert.strictEqual(piece(s, 'p0-0').cell, '2-10');
  assert.strictEqual(piece(s, 'p1-3').creatureId, 'klor');
  assert.throws(() => E.createGame({ selections: [['savrip', 'monnok', 'kintan', 'klor'],
    ['monnok', 'houjix', 'ngok', 'grimtaash']] })); // Power 重複・Offense 欠け
  assert.throws(() => E.createGame({ selections: [['savrip', 'ghhhk', 'kintan'],
    ['monnok', 'houjix', 'ngok', 'grimtaash']] })); // 3体
  assert.throws(() => E.createGame({ selections: [['savrip', 'ghhhk', 'kintan', 'unknown'],
    ['monnok', 'houjix', 'ngok', 'grimtaash']] }));
});

/* ---------------- 合法手 / 移動 ---------------- */

test('legalActions: 手番でないプレイヤーは空、force で取得可、end を含む', () => {
  const s = E.createGame();
  assert(E.legalActions(s, 0).length > 0);
  assert.deepStrictEqual(E.legalActions(s, 1), []);
  assert(E.legalActions(s, 1, { force: true }).length > 0);
  assert(E.legalActions(s, 1, true).length > 0);
  assert(hasAction(E.legalActions(s, 0), (a) => a.type === 'end'));
  const won = makeState({ winner: 0 });
  assert.deepStrictEqual(E.legalActions(won, 0), []);
});

test('移動は移動能力マスまで（BFS）', () => {
  // savrip（move2）2-0 から C は2マスで可、1-2 は3マスで不可
  const s = makeState({ cells: { 'p0-0': '2-0', 'p0-1': '2-8', 'p0-2': '2-9', 'p0-3': '2-3' } });
  assert(isLegal(s, { type: 'move', pieceId: 'p0-0', to: 'C' }));
  assert(isLegal(s, { type: 'move', pieceId: 'p0-0', to: '1-1' }));
  assert(!isLegal(s, { type: 'move', pieceId: 'p0-0', to: '1-2' }));
  assert(!isLegal(s, { type: 'move', pieceId: 'p0-0', to: '2-0' })); // その場
  // klor（move3）は3マス先まで可
  const s2 = makeState({ cells: { 'p0-3': '2-0', 'p0-0': '2-8', 'p0-1': '2-9', 'p0-2': '2-3' } });
  assert(isLegal(s2, { type: 'move', pieceId: 'p0-3', to: '1-2' }));
  assert(isLegal(s2, { type: 'move', pieceId: 'p0-3', to: '1-6' })); // 中央経由で3マス
  assert(!isLegal(s2, { type: 'move', pieceId: 'p0-3', to: '2-6' })); // 4マス先
});

test('駒のいるマスは着地不可（味方・敵とも）', () => {
  // p0-0 savrip 2-0、味方 p0-1 が 1-0、敵 p1-0 が 2-1
  const s = makeState({ cells: { 'p0-0': '2-0', 'p0-1': '1-0', 'p1-0': '2-1' } });
  assert(!isLegal(s, { type: 'move', pieceId: 'p0-0', to: '1-0' }));
  assert(!isLegal(s, { type: 'move', pieceId: 'p0-0', to: '2-1' }));
  // 敵マスへは攻撃として合法
  assert(isLegal(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-0' }));
  assert.throws(() => E.applyAction(s, { type: 'move', pieceId: 'p0-0', to: '1-0' }));
});

test('駒のいるマスは通過も不可（囲まれた駒は移動できない）', () => {
  // klor 2-0 の隣接 1-0 / 2-11 / 2-1 を全て塞ぐ
  const s = makeState({
    cells: { 'p0-3': '2-0', 'p0-0': '1-0', 'p0-1': '2-11', 'p1-0': '2-1' }
  });
  const moves = E.legalActions(s, 0).filter((a) => a.type === 'move' && a.pieceId === 'p0-3');
  assert.deepStrictEqual(moves, []);
  // 迂回路があれば到達できる: 1-0 だけ塞いでも 2-0->2-1->1-1->C は3マス
  const s2 = makeState({
    cells: { 'p0-3': '2-0', 'p0-0': '1-0', 'p0-1': '2-8', 'p0-2': '2-9' }
  });
  assert(isLegal(s2, { type: 'move', pieceId: 'p0-3', to: 'C' }));
});

test('攻撃は隣接する敵のみ', () => {
  const s = E.createGame(); // 初期配置では誰も隣接していない
  assert(!hasAction(E.legalActions(s, 0), (a) => a.type === 'attack'));
  const s2 = makeState({ cells: { 'p0-0': '1-0', 'p1-0': '1-2', 'p0-1': '2-8' } });
  assert(!isLegal(s2, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-0' })); // 2マス先
  assert(!isLegal(s2, { type: 'attack', pieceId: 'p0-0', targetId: 'p0-1' })); // 味方
  assert.throws(() => E.applyAction(s2, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-0' }));
});

test('applyAction は元の state を変更しない', () => {
  const s = E.createGame();
  const snapshot = JSON.stringify(s);
  const action = E.legalActions(s, 0).find((a) => a.type === 'move');
  const result = E.applyAction(s, action);
  assert.strictEqual(JSON.stringify(s), snapshot);
  assert.notStrictEqual(JSON.stringify(result.state), snapshot);
  assert.strictEqual(result.events[0].type, 'move');
  assert.strictEqual(result.events[0].pieceId, action.pieceId);
  assert.strictEqual(result.events[0].to, action.to);
  assert.strictEqual(result.state.actionsLeft, 1);
});

test('不正アクションは例外', () => {
  const s = E.createGame();
  assert.throws(() => E.applyAction(s, { type: 'move', pieceId: 'p1-0', to: '1-4' })); // 相手の駒
  assert.throws(() => E.applyAction(s, { type: 'move', pieceId: 'p0-0', to: '2-6' })); // 遠すぎ
  assert.throws(() => E.applyAction(s, { type: 'stand', pieceId: 'p0-0' })); // prone でない
  assert.throws(() => E.applyAction(s, { type: 'warp', pieceId: 'p0-0' }));
  assert.throws(() => E.applyAction(s, null));
  assert.throws(() => E.applyAction(makeState({ winner: 1 }), { type: 'end' }));
});

/* ---------------- ターン ---------------- */

test('1ターン2アクションで自動交代、end は即交代', () => {
  let s = E.createGame();
  let r = E.applyAction(s, { type: 'move', pieceId: 'p0-3', to: '1-1' });
  s = r.state;
  assert.strictEqual(s.current, 0);
  assert.strictEqual(s.actionsLeft, 1);
  assert.strictEqual(s.turn, 1);
  r = E.applyAction(s, { type: 'move', pieceId: 'p0-3', to: 'C' });
  s = r.state;
  assert.strictEqual(s.current, 1);
  assert.strictEqual(s.actionsLeft, 2);
  assert.strictEqual(s.turn, 2);
  assert(hasAction(r.events, (e) => e.type === 'turn' && e.toPlayer === 1 && e.turn === 2));
  // end は残りアクションがあっても即交代
  r = E.applyAction(s, { type: 'end' });
  s = r.state;
  assert.strictEqual(s.current, 0);
  assert.strictEqual(s.actionsLeft, 2);
  assert.strictEqual(s.turn, 3);
  assert(hasAction(r.events, (e) => e.type === 'end'));
});

/* ---------------- ダイス分布 / 結果カテゴリ ---------------- */

test('diceDistribution: 合計確率1・期待値・既知の確率', () => {
  [1, 2, 3, 4].forEach((n) => {
    const dist = E.diceDistribution(n);
    const total = Object.values(dist).reduce((a, b) => a + b, 0);
    assert(Math.abs(total - 1) < 1e-12, 'n=' + n);
    const mean = Object.entries(dist).reduce((a, [sum, p]) => a + Number(sum) * p, 0);
    assert(Math.abs(mean - 3.5 * n) < 1e-12, 'mean n=' + n);
    assert.strictEqual(Math.min(...Object.keys(dist).map(Number)), n);
    assert.strictEqual(Math.max(...Object.keys(dist).map(Number)), 6 * n);
  });
  assert(Math.abs(E.diceDistribution(2)[7] - 6 / 36) < 1e-12);
  assert(Math.abs(E.diceDistribution(1)[6] - 1 / 6) < 1e-12);
  assert.throws(() => E.diceDistribution(-1));
});

test('combatOutcome の境界値', () => {
  assert.strictEqual(E.combatOutcome(5), 'defender-death');
  assert.strictEqual(E.combatOutcome(12), 'defender-death');
  assert.strictEqual(E.combatOutcome(4), 'defender-push');
  assert.strictEqual(E.combatOutcome(1), 'defender-push');
  assert.strictEqual(E.combatOutcome(0), 'attacker-push');
  assert.strictEqual(E.combatOutcome(-4), 'attacker-push');
  assert.strictEqual(E.combatOutcome(-5), 'attacker-death');
  assert.strictEqual(E.combatOutcome(-12), 'attacker-death');
});

/* ---------------- 戦闘修正 ---------------- */

test('Flanking / Reinforced / prone 修正', () => {
  // 対象 p1-0 monnok（def2）1-0、攻撃者 p0-0 savrip（atk2）2-0、
  // 攻撃側の味方 p0-1 が 1-1（対象に隣接）、防御側の味方 p1-1 が 1-11（対象に隣接）
  const s = makeState({
    cells: { 'p0-0': '2-0', 'p1-0': '1-0', 'p0-1': '1-1', 'p1-1': '1-11',
             'p0-2': '2-8', 'p0-3': '2-9' },
    prone: ['p1-0']
  });
  const mods = E.combatModifiers(s, 'p0-0', 'p1-0');
  assert.strictEqual(mods.flanking, true);
  assert.strictEqual(mods.flankingCount, 2);
  assert.strictEqual(mods.attackDice, 3); // 2+1
  assert.strictEqual(mods.reinforced, true);
  assert.strictEqual(mods.pronePenalty, 1);
  assert.strictEqual(mods.defenseDice, 2); // 2+1-1
  // 駒オブジェクトでも指定できる
  assert.strictEqual(E.combatModifiers(s, piece(s, 'p0-0'), piece(s, 'p1-0')).attackDice, 3);

  // 味方を離すと修正なし
  const s2 = makeState({ cells: { 'p0-0': '2-0', 'p1-0': '1-0', 'p0-1': '2-8', 'p0-2': '2-9',
                                   'p0-3': '2-3', 'p1-1': '2-5' } });
  const mods2 = E.combatModifiers(s2, 'p0-0', 'p1-0');
  assert.strictEqual(mods2.flanking, false);
  assert.strictEqual(mods2.reinforced, false);
  assert.strictEqual(mods2.attackDice, 2);
  assert.strictEqual(mods2.defenseDice, 2);

  // 防御ダイスは最小1（houjix def1・prone・援軍なし）
  const s3 = makeState({
    cells: { 'p0-0': '2-0', 'p1-1': '1-0', 'p1-0': '2-5', 'p1-2': '2-6', 'p1-3': '2-7' },
    prone: ['p1-1']
  });
  assert.strictEqual(E.combatModifiers(s3, 'p0-0', 'p1-1').defenseDice, 1);
});

/* ---------------- 戦闘結果（固定ダイス） ---------------- */

test('戦闘 diff=5: 防御側死亡', () => {
  // savrip atk2 vs houjix def1
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0');
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[6, 5], [6]]) });
  assert.strictEqual(piece(r.state, 'p1-1').alive, false);
  assert.strictEqual(r.state.lastCombat.diff, 5);
  assert.strictEqual(r.state.lastCombat.outcome, 'defender-death');
  assert.deepStrictEqual(r.state.lastCombat.attackRolls, [6, 5]);
  assert.deepStrictEqual(r.state.lastCombat.defenseRolls, [6]);
  assert(hasAction(r.events, (e) => e.type === 'attack' && e.diff === 5));
  assert(hasAction(r.events, (e) => e.type === 'death' && e.pieceId === 'p1-1'));
  assert.strictEqual(r.state.actionsLeft, 1);
  assert.strictEqual(r.state.winner, null);
});

test('戦闘 diff=4: 防御側押し出し（相手から離れる方向）', () => {
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0');
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[5, 5], [6]]) });
  assert.strictEqual(r.state.lastCombat.diff, 4);
  // 2-0 の攻撃者から離れる方向は内側、1-0 の空き隣接で内積最大は C
  assert.strictEqual(piece(r.state, 'p1-1').cell, 'C');
  assert.strictEqual(piece(r.state, 'p1-1').prone, false);
  const push = r.events.find((e) => e.type === 'push');
  assert(push && push.from === '1-0' && push.to === 'C' && push.pieceId === 'p1-1');
});

test('戦闘 diff=0 と diff=-4: 攻撃側押し出し', () => {
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0');
  const r0 = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[3, 3], [6]]) });
  assert.strictEqual(r0.state.lastCombat.diff, 0);
  // 攻撃者 2-0 は対象 1-0 から離れる方向へ。同点の 2-11 / 2-1 は ray 小さい方
  assert.strictEqual(piece(r0.state, 'p0-0').cell, '2-1');
  assert.strictEqual(piece(r0.state, 'p1-1').cell, '1-0');

  const r4 = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[1, 1], [6]]) });
  assert.strictEqual(r4.state.lastCombat.diff, -4);
  assert.strictEqual(r4.state.lastCombat.outcome, 'attacker-push');
  assert.strictEqual(piece(r4.state, 'p0-0').cell, '2-1');
  assert.strictEqual(piece(r4.state, 'p0-0').alive, true);
});

test('戦闘 diff=-5: 攻撃側死亡', () => {
  // kintan atk1 vs ngok def3
  const s = combatState('p0-2', '2-0', 'p1-2', '1-0');
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-2', targetId: 'p1-2' },
    { diceRoller: fixedRoller([[1], [2, 2, 2]]) });
  assert.strictEqual(r.state.lastCombat.diff, -5);
  assert.strictEqual(piece(r.state, 'p0-2').alive, false);
  assert.strictEqual(piece(r.state, 'p1-2').alive, true);
  assert(hasAction(r.events, (e) => e.type === 'death' && e.pieceId === 'p0-2'));
});

test('押し出し先なし → prone 化', () => {
  // 防御者 houjix 2-0、攻撃者 savrip 1-0。2-0 の隣接 2-11/2-1 を防御側味方で塞ぐ
  // （援軍で防御ダイスは 1+1=2）
  const s = makeState({
    cells: { 'p0-0': '1-0', 'p1-1': '2-0', 'p1-0': '2-11', 'p1-2': '2-1',
             'p0-1': '2-8', 'p0-2': '2-9', 'p0-3': '2-3', 'p1-3': '2-6' }
  });
  assert.strictEqual(E.combatModifiers(s, 'p0-0', 'p1-1').defenseDice, 2);
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[4, 4], [3, 3]]) }); // diff=2 押し出し
  const target = piece(r.state, 'p1-1');
  assert.strictEqual(target.cell, '2-0');
  assert.strictEqual(target.prone, true);
  assert(hasAction(r.events, (e) => e.type === 'prone' && e.reason === 'push-blocked'));
});

test('prone の駒が押し出されても prone 状態は維持', () => {
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0', (st) => {
    piece(st, 'p1-1').prone = true;
  });
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[3, 3], [4]]) }); // diff=2
  const target = piece(r.state, 'p1-1');
  assert.strictEqual(target.cell, 'C');
  assert.strictEqual(target.prone, true);
});

test('rng 注入でダイスが決まる / 不正な diceRoller は例外', () => {
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0');
  const values = [0, 0.999, 0.5]; // 出目 1, 6, 4
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { rng: () => values.shift() });
  assert.deepStrictEqual(r.state.lastCombat.attackRolls, [1, 6]);
  assert.deepStrictEqual(r.state.lastCombat.defenseRolls, [4]);
  assert.throws(() => E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: () => [7, 7] }));
  assert.throws(() => E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: () => [3] }));
});

/* ---------------- prone / Stand Up ---------------- */

test('prone 駒は move/attack 不可、stand のみ。Stand Up で回復', () => {
  const s = makeState({
    cells: { 'p0-0': '1-0', 'p1-0': '1-1' },
    prone: ['p0-0']
  });
  const actions = E.legalActions(s, 0);
  assert(!hasAction(actions, (a) => a.pieceId === 'p0-0' && a.type === 'move'));
  assert(!hasAction(actions, (a) => a.pieceId === 'p0-0' && a.type === 'attack'));
  assert(hasAction(actions, (a) => a.pieceId === 'p0-0' && a.type === 'stand'));
  assert.throws(() => E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-0' }));

  const r = E.applyAction(s, { type: 'stand', pieceId: 'p0-0' });
  assert.strictEqual(piece(r.state, 'p0-0').prone, false);
  assert.strictEqual(r.state.actionsLeft, 1);
  assert(hasAction(r.events, (e) => e.type === 'stand' && e.pieceId === 'p0-0'));
  // 起き上がった後は攻撃できる
  assert(isLegal(r.state, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-0' }));
});

/* ---------------- 勝利 / Sudden Death ---------------- */

test('勝利判定: 相手の生存駒0で winner 確定、以降は行動不可', () => {
  const s = combatState('p0-0', '2-0', 'p1-1', '1-0', (st) => {
    ['p1-0', 'p1-2', 'p1-3'].forEach((uid) => { piece(st, uid).alive = false; });
  });
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-1' },
    { diceRoller: fixedRoller([[6, 6], [1]]) });
  assert.strictEqual(r.state.winner, 0);
  assert.strictEqual(r.state.suddenDeath, false);
  assert(hasAction(r.events, (e) => e.type === 'win' && e.winner === 0));
  assert.deepStrictEqual(E.legalActions(r.state, 0), []);
  assert.throws(() => E.applyAction(r.state, { type: 'end' }));
});

test('Sudden Death 発動: 双方1体で中央に共存、move 不可', () => {
  // p0 は savrip + kintan の2体、p1 は ngok の1体。
  // kintan が攻撃して反撃死 → 双方1体で発動。
  const s = combatState('p0-2', '2-0', 'p1-2', '1-0', (st) => {
    ['p0-1', 'p0-3', 'p1-0', 'p1-1', 'p1-3'].forEach((uid) => { piece(st, uid).alive = false; });
    piece(st, 'p0-0').cell = '2-6';
  });
  const r = E.applyAction(s, { type: 'attack', pieceId: 'p0-2', targetId: 'p1-2' },
    { diceRoller: fixedRoller([[1], [6, 6, 6]]) });
  const st = r.state;
  assert.strictEqual(st.suddenDeath, true);
  assert.strictEqual(st.winner, null);
  assert.strictEqual(piece(st, 'p0-0').cell, 'C');
  assert.strictEqual(piece(st, 'p1-2').cell, 'C');
  assert(hasAction(r.events, (e) => e.type === 'suddenDeath' && e.to === 'C'));
  assert.strictEqual(E.piecesAt(st, 'C').length, 2);
  // 残り1アクション、move はなく attack はある
  const actions = E.legalActions(st, 0);
  assert(!hasAction(actions, (a) => a.type === 'move'));
  assert(isLegal(st, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-2' }));
  // 中央共存のままセーブ/ロードできる
  assert.deepStrictEqual(E.deserializeState(E.serializeState(st)), st);
});

test('Sudden Death 決着: 押し出し→prone、prone への押し出し→死亡→勝利', () => {
  // savrip（atk2）vs ngok（def3）、双方中央・先手のターン
  let s = makeState({
    cells: { 'p0-0': 'C', 'p1-2': 'C' },
    dead: ['p0-1', 'p0-2', 'p0-3', 'p1-0', 'p1-1', 'p1-3'],
    suddenDeath: true
  });
  // 1手目: diff=2 押し出し → prone 化（移動しない）
  let r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-2' },
    { diceRoller: fixedRoller([[6, 5], [3, 3, 3]]) });
  s = r.state;
  assert.strictEqual(piece(s, 'p1-2').cell, 'C');
  assert.strictEqual(piece(s, 'p1-2').prone, true);
  assert(hasAction(r.events, (e) => e.type === 'prone' && e.reason === 'sudden-death-push'));
  // 2手目: prone の相手に再び押し出し結果 → 死亡して勝利
  // 防御ダイスは prone で 3-1=2
  r = E.applyAction(s, { type: 'attack', pieceId: 'p0-0', targetId: 'p1-2' },
    { diceRoller: fixedRoller([[6, 5], [4, 4]]) });
  s = r.state;
  assert.strictEqual(piece(s, 'p1-2').alive, false);
  assert.strictEqual(s.winner, 0);
  assert(hasAction(r.events, (e) => e.type === 'death' && e.cause === 'sudden-death-push'));
  assert(hasAction(r.events, (e) => e.type === 'win' && e.winner === 0));
});

test('Sudden Death 中は stand / end も可能', () => {
  const s = makeState({
    cells: { 'p0-0': 'C', 'p1-2': 'C' },
    dead: ['p0-1', 'p0-2', 'p0-3', 'p1-0', 'p1-1', 'p1-3'],
    suddenDeath: true,
    prone: ['p0-0']
  });
  const actions = E.legalActions(s, 0);
  assert.deepStrictEqual(actions.map((a) => a.type).sort(), ['end', 'stand']);
  const r = E.applyAction(s, { type: 'stand', pieceId: 'p0-0' });
  assert.strictEqual(piece(r.state, 'p0-0').prone, false);
});

/* ---------------- セーブ / ロード / ログ ---------------- */

test('serialize / deserialize 往復', () => {
  let s = E.createGame({ mode: 'cpu', difficulty: 'expert' });
  s = E.applyAction(s, { type: 'move', pieceId: 'p0-3', to: '1-1' }).state;
  const json = E.serializeState(s);
  assert.strictEqual(typeof json, 'string');
  assert.deepStrictEqual(E.deserializeState(json), s);
  // オブジェクト入力でも可、入力は変更されない
  const obj = JSON.parse(json);
  const snapshot = JSON.stringify(obj);
  assert.deepStrictEqual(E.deserializeState(obj), s);
  assert.strictEqual(JSON.stringify(obj), snapshot);
  // cloneState は深いコピー
  const clone = E.cloneState(s);
  clone.pieces[0].cell = 'C';
  assert.notStrictEqual(s.pieces[0].cell, 'C');
});

test('deserialize の検証（不正データは例外）', () => {
  const s = E.createGame();
  assert.throws(() => E.deserializeState('{broken json'));
  assert.throws(() => E.deserializeState('null'));
  const badVersion = E.cloneState(s); badVersion.version = 99;
  assert.throws(() => E.deserializeState(badVersion));
  const dupCell = E.cloneState(s); dupCell.pieces[1].cell = dupCell.pieces[0].cell;
  assert.throws(() => E.deserializeState(dupCell));
  const badCreature = E.cloneState(s); badCreature.pieces[0].creatureId = 'rancor';
  assert.throws(() => E.deserializeState(badCreature));
  const badWinner = E.cloneState(s); badWinner.winner = 0; // 相手が生存している
  assert.throws(() => E.deserializeState(badWinner));
  const badCell = E.cloneState(s); badCell.pieces[0].cell = '9-9';
  assert.throws(() => E.deserializeState(badCell));
  const missing = E.cloneState(s); missing.pieces.pop();
  assert.throws(() => E.deserializeState(missing));
});

test('log は日本語で最大100件', () => {
  let s = E.createGame();
  for (let k = 0; k < 120; k++) {
    s = E.applyAction(s, { type: 'end' }).state;
  }
  assert(s.log.length <= 100);
  assert(s.log.every((line) => typeof line === 'string' && line.length > 0));
  assert(s.log.some((line) => /ターン/.test(line)));
});

/* ---------------- AI ---------------- */

function aiPositions() {
  const initial = E.createGame();
  // 中盤: 隣接・prone あり
  const mid = makeState({
    cells: { 'p0-0': '1-0', 'p0-1': '1-1', 'p0-2': '2-10', 'p0-3': 'C',
             'p1-0': '1-2', 'p1-1': '2-5', 'p1-2': '1-6', 'p1-3': '2-7' },
    prone: ['p0-1'],
    current: 1
  });
  // 終盤: 双方2体
  const late = makeState({
    cells: { 'p0-0': '1-3', 'p0-3': '2-2', 'p1-0': '1-4', 'p1-3': '1-9' },
    dead: ['p0-1', 'p0-2', 'p1-1', 'p1-2'],
    current: 0
  });
  // Sudden Death
  const sd = makeState({
    cells: { 'p0-0': 'C', 'p1-2': 'C' },
    dead: ['p0-1', 'p0-2', 'p0-3', 'p1-0', 'p1-1', 'p1-3'],
    suddenDeath: true,
    current: 1
  });
  return [initial, mid, late, sd];
}

test('AI 全難易度が複数局面で合法手を返す（end は避ける）', () => {
  ['easy', 'normal', 'hard', 'expert'].forEach((difficulty) => {
    aiPositions().forEach((state, idx) => {
      const player = state.current;
      const action = AI.chooseAction(state, player, difficulty, seededRng(42 + idx));
      assert(action, difficulty + ' 局面' + idx);
      assert(isLegal(state, action),
        difficulty + ' 局面' + idx + ' が合法手でない: ' + JSON.stringify(action));
      assert.notStrictEqual(action.type, 'end',
        difficulty + ' 局面' + idx + ' で end を選んだ');
    });
  });
});

test('AI は元の state を変更しない / 終了局面では null', () => {
  const s = E.createGame();
  const snapshot = JSON.stringify(s);
  AI.chooseAction(s, 0, 'expert', seededRng(7));
  assert.strictEqual(JSON.stringify(s), snapshot);
  assert.strictEqual(AI.chooseAction(makeState({ winner: 0 }), 0, 'normal', seededRng(1)), null);
});

test('AI evaluate: 勝敗・駒得・prone ペナルティ', () => {
  const won = makeState({ winner: 0 });
  assert(AI.evaluate(won, 0) > 90000);
  assert(AI.evaluate(won, 1) < -90000);
  const even = E.createGame();
  const up = makeState({ dead: ['p1-0'] });
  assert(AI.evaluate(up, 0) > AI.evaluate(even, 0));
  const proned = makeState({ prone: ['p0-0'] });
  assert(AI.evaluate(proned, 0) < AI.evaluate(even, 0));
  // 中央進出はプラス
  const center = makeState({ cells: { 'p0-3': 'C' } });
  assert(AI.evaluate(center, 0) > AI.evaluate(even, 0));
});

test('AI 戦闘結果カテゴリ確率の合計は1', () => {
  [[1, 1], [2, 3], [4, 1], [3, 4]].forEach(([a, d]) => {
    const probs = AI._outcomeProbabilities(a, d);
    const total = Object.values(probs).reduce((x, y) => x + y, 0);
    assert(Math.abs(total - 1) < 1e-12, a + ' vs ' + d);
  });
  // 攻撃ダイスが多いほど防御側死亡率が高い
  assert(AI._outcomeProbabilities(4, 1)['defender-death'] >
         AI._outcomeProbabilities(1, 4)['defender-death']);
});

test('AI NORMAL は倒せる相手への攻撃を選ぶ', () => {
  // ghhhk（atk3）が prone の houjix（def1→最小1）に隣接、他は遠方
  const s = combatState('p0-1', '1-0', 'p1-1', '1-1', (st) => {
    piece(st, 'p1-1').prone = true;
  });
  const action = AI.chooseAction(s, 0, 'normal', seededRng(3));
  assert.strictEqual(action.type, 'attack');
  assert.strictEqual(action.targetId, 'p1-1');
});

test('AI EXPERT の思考時間は実用範囲（初期局面）', () => {
  const s = E.createGame();
  const start = Date.now();
  const action = AI.chooseAction(s, 0, 'expert', seededRng(11));
  const elapsed = Date.now() - start;
  assert(isLegal(s, action));
  console.log('    (expert 初期局面: ' + elapsed + 'ms, 手: ' + JSON.stringify(action) + ')');
  assert(elapsed < 3000, 'expert が遅すぎます: ' + elapsed + 'ms');
});

test('AI HARD/EXPERT は密集局面でも実用速度（攻撃分岐が多い局面）', () => {
  const s = makeState({
    cells: { 'p0-0': '1-0', 'p0-1': '1-1', 'p0-2': '1-11', 'p0-3': 'C',
             'p1-0': '1-2', 'p1-1': '2-1', 'p1-2': '1-6', 'p1-3': '2-7' }
  });
  ['hard', 'expert'].forEach((difficulty) => {
    const start = Date.now();
    const action = AI.chooseAction(s, 0, difficulty, seededRng(5));
    const elapsed = Date.now() - start;
    console.log('    (' + difficulty + ' 密集局面: ' + elapsed + 'ms)');
    assert(isLegal(s, action));
    assert(elapsed < 2500, difficulty + ' が遅すぎます: ' + elapsed + 'ms');
  });
});

test('AI 同士の対局が決着まで進む（normal vs easy、最大400手）', () => {
  let s = E.createGame();
  const rng = seededRng(20261212);
  let steps = 0;
  while (s.winner === null && steps < 400) {
    const difficulty = s.current === 0 ? 'normal' : 'easy';
    const action = AI.chooseAction(s, s.current, difficulty, rng);
    assert(action && isLegal(s, action), '手' + steps + ': ' + JSON.stringify(action));
    s = E.applyAction(s, action, { rng }).state;
    steps++;
  }
  console.log('    (対局: ' + steps + '手, winner=' + s.winner +
    ', suddenDeath=' + s.suddenDeath + ', turn=' + s.turn + ')');
  assert(s.winner !== null, '400手以内に決着しませんでした');
});

/* ---------------- 結果 ---------------- */

console.log('');
console.log(passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' total');
if (failed > 0) {
  failures.forEach(({ name, err }) => {
    console.log('FAIL: ' + name);
    console.log(err.stack);
  });
  process.exit(1);
}
console.log('PASS');
