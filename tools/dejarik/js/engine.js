/*
 * 『デジャリック ホロチェス』ルールエンジン
 *
 * クラシックスクリプト（file:// 対応、ES モジュール不使用）。
 * ブラウザ: window.DejarikEngine / Node: module.exports（UMD 風）。
 *
 * 盤面: 中央 "C"（orbit 0）、中間 "1-0"〜"1-11"（orbit 1）、
 *       外側 "2-0"〜"2-11"（orbit 2）の計 25 マス。
 * 隣接は直交のみ（同 orbit で ray±1、同 ray で orbit±1、中央は中間全マス）。
 *
 * 主な API:
 *   createGame(options)            -> state
 *   legalActions(state, player, options?) -> action[]
 *   applyAction(state, action, options?)  -> { state, events }（元 state は不変）
 *   CREATURES / creatureById(id) / allCells / neighbors(cell) / cellCoords(cell)
 *   pieceAt(state, cell) / piecesAt(state, cell)
 *   combatOutcome(diff) / diceDistribution(n) / combatModifiers(state, attacker, target)
 *   serializeState(state) / deserializeState(json) / cloneState(state)
 *
 * action: {type:'move', pieceId, to} / {type:'attack', pieceId, targetId}
 *         {type:'stand', pieceId} / {type:'end'}
 * options（applyAction）: diceRoller(n) => 出目の配列、rng() => [0,1) の乱数。
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DejarikEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STATE_VERSION = 1;
  var ACTIONS_PER_TURN = 2;
  var MAX_LOG = 100;

  /* ---------------- クリーチャー定義 ---------------- */

  var CREATURE_LIST = [
    { id: 'savrip',     name: 'Mantellian Savrip',     attack: 2, defense: 3, move: 2, category: 'Power' },
    { id: 'monnok',     name: 'Monnok',                attack: 3, defense: 2, move: 2, category: 'Power' },
    { id: 'ghhhk',      name: 'Ghhhk',                 attack: 3, defense: 2, move: 1, category: 'Offense' },
    { id: 'houjix',     name: 'Houjix',                attack: 3, defense: 1, move: 2, category: 'Offense' },
    { id: 'kintan',     name: 'Kintan Strider',        attack: 1, defense: 3, move: 2, category: 'Defense' },
    { id: 'ngok',       name: "Ng'ok",                 attack: 2, defense: 3, move: 1, category: 'Defense' },
    { id: 'klor',       name: "K'lor'slug",            attack: 2, defense: 1, move: 3, category: 'Mobile' },
    { id: 'grimtaash',  name: 'Grimtaash the Molator', attack: 1, defense: 2, move: 3, category: 'Mobile' }
  ];
  var CATEGORIES = ['Power', 'Offense', 'Defense', 'Mobile'];

  // CREATURES は配列として使え、CREATURES.savrip のような id 参照もできる。
  var CREATURES = CREATURE_LIST.slice();
  var creatureMap = {};
  CREATURE_LIST.forEach(function (c) {
    Object.freeze(c);
    creatureMap[c.id] = c;
    CREATURES[c.id] = c;
  });
  Object.freeze(CREATURES);

  function creatureById(id) {
    return Object.prototype.hasOwnProperty.call(creatureMap, id) ? creatureMap[id] : null;
  }

  var DEFAULT_SELECTIONS = [
    ['savrip', 'ghhhk', 'kintan', 'klor'],
    ['monnok', 'houjix', 'ngok', 'grimtaash']
  ];
  // 初期配置（外側 orbit、selections 順）
  var START_RAYS = [
    [10, 11, 0, 1],
    [4, 5, 6, 7]
  ];

  /* ---------------- 盤面 ---------------- */

  var allCells = ['C'];
  var r;
  for (r = 0; r < 12; r++) allCells.push('1-' + r);
  for (r = 0; r < 12; r++) allCells.push('2-' + r);
  Object.freeze(allCells);
  var cellSet = {};
  allCells.forEach(function (c) { cellSet[c] = true; });

  function isValidCell(cell) {
    return typeof cell === 'string' && Object.prototype.hasOwnProperty.call(cellSet, cell);
  }

  // "C" -> {orbit:0, ray:null} / "1-3" -> {orbit:1, ray:3}
  function parseCell(cell) {
    if (!isValidCell(cell)) throw new Error('不正なマスです: ' + cell);
    if (cell === 'C') return { orbit: 0, ray: null };
    var parts = cell.split('-');
    return { orbit: Number(parts[0]), ray: Number(parts[1]) };
  }

  function cellId(orbit, ray) {
    if (orbit === 0) return 'C';
    return orbit + '-' + (((ray % 12) + 12) % 12);
  }

  /*
   * 隣接マス一覧（決定的な順序）。
   * 中央: 中間 12 マス（ray 昇順）。
   * 中間/外側: 内側のマス、同 orbit ray-1、同 orbit ray+1、外側のマス（あれば）。
   */
  function neighbors(cell) {
    var p = parseCell(cell);
    if (p.orbit === 0) {
      var list = [];
      for (var k = 0; k < 12; k++) list.push('1-' + k);
      return list;
    }
    var result = [cellId(p.orbit - 1, p.ray), cellId(p.orbit, p.ray - 1), cellId(p.orbit, p.ray + 1)];
    if (p.orbit < 2) result.push(cellId(p.orbit + 1, p.ray));
    return result;
  }

  /*
   * 盤面半径 1 に正規化した座標 {x, z, orbit, ray}。
   * 中央 (0,0)、中間半径 0.45、外側半径 0.78。
   * ray 0 は -Z 方向、ray が増える向きは上から見て時計回り
   * （x = r*sinθ, z = -r*cosθ、θ = ray * 30°）。
   */
  function cellCoords(cell) {
    var p = parseCell(cell);
    if (p.orbit === 0) return { x: 0, z: 0, orbit: 0, ray: null };
    var radius = p.orbit === 1 ? 0.45 : 0.78;
    var theta = p.ray * Math.PI / 6;
    return {
      x: radius * Math.sin(theta),
      z: -radius * Math.cos(theta),
      orbit: p.orbit,
      ray: p.ray
    };
  }

  function areAdjacent(cellA, cellB) {
    if (!isValidCell(cellA) || !isValidCell(cellB)) return false;
    if (cellA === cellB) return false;
    return neighbors(cellA).indexOf(cellB) !== -1;
  }

  // 駒同士の隣接。Sudden Death で中央に共存している場合も隣接（攻撃可能）とみなす。
  function piecesAdjacent(pieceA, pieceB) {
    if (pieceA.cell === pieceB.cell) return true;
    return areAdjacent(pieceA.cell, pieceB.cell);
  }

  /* ---------------- state ユーティリティ ---------------- */

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function pieceById(state, pieceId) {
    for (var k = 0; k < state.pieces.length; k++) {
      if (state.pieces[k].uid === pieceId) return state.pieces[k];
    }
    return null;
  }

  function alivePieces(state, owner) {
    return state.pieces.filter(function (p) {
      return p.alive && (owner === undefined || owner === null || p.owner === owner);
    });
  }

  // そのマスにいる生存駒（Sudden Death の中央共存時は先頭の 1 体）。いなければ null。
  function pieceAt(state, cell) {
    parseCell(cell);
    for (var k = 0; k < state.pieces.length; k++) {
      var p = state.pieces[k];
      if (p.alive && p.cell === cell) return p;
    }
    return null;
  }

  // そのマスにいる生存駒すべて（Sudden Death の中央では 2 体）。
  function piecesAt(state, cell) {
    parseCell(cell);
    return state.pieces.filter(function (p) { return p.alive && p.cell === cell; });
  }

  function playerLabel(player) {
    return player === 0 ? '先手' : '後手';
  }

  function pieceName(piece) {
    var c = creatureById(piece.creatureId);
    return c ? c.name : piece.creatureId;
  }

  function addLog(state, text) {
    state.log.push(text);
    if (state.log.length > MAX_LOG) {
      state.log = state.log.slice(state.log.length - MAX_LOG);
    }
  }

  /* ---------------- ゲーム生成 ---------------- */

  function normalizeSelections(raw) {
    if (raw === undefined || raw === null) {
      return [DEFAULT_SELECTIONS[0].slice(), DEFAULT_SELECTIONS[1].slice()];
    }
    var pair = null;
    if (Array.isArray(raw)) {
      pair = raw;
    } else if (typeof raw === 'object') {
      pair = [
        raw[0] || raw.player0 || raw.p0 || raw.first,
        raw[1] || raw.player1 || raw.p1 || raw.second
      ];
    }
    if (!pair || !Array.isArray(pair[0]) || !Array.isArray(pair[1])) {
      throw new Error('selections はプレイヤーごとのクリーチャー id 配列 2 つで指定してください');
    }
    return pair.map(function (sel, player) {
      if (sel.length !== 4) {
        throw new Error(playerLabel(player) + 'の選択は 4 体必要です（現在 ' + sel.length + ' 体）');
      }
      var seenCategory = {};
      var seenId = {};
      sel.forEach(function (id) {
        var c = creatureById(id);
        if (!c) throw new Error('未知のクリーチャー id です: ' + id);
        if (seenId[id]) throw new Error('同じクリーチャーを重複選択できません: ' + id);
        if (seenCategory[c.category]) {
          throw new Error('分類 ' + c.category + ' からは 1 体だけ選択できます');
        }
        seenId[id] = true;
        seenCategory[c.category] = true;
      });
      CATEGORIES.forEach(function (cat) {
        if (!seenCategory[cat]) throw new Error('分類 ' + cat + ' のクリーチャーが選択されていません');
      });
      return sel.slice();
    });
  }

  /*
   * createGame(options?)
   * options: { mode, difficulty, selections }
   *   selections: [[P0 の 4 体], [P1 の 4 体]]（各分類から 1 体ずつ）
   *               省略時はデフォルト編成。{0:[...],1:[...]} 形式も可。
   */
  function createGame(options) {
    var opts = options || {};
    if (Array.isArray(opts)) opts = { selections: opts };
    var selections = normalizeSelections(opts.selections);
    var pieces = [];
    for (var player = 0; player < 2; player++) {
      for (var idx = 0; idx < 4; idx++) {
        pieces.push({
          uid: 'p' + player + '-' + idx,
          creatureId: selections[player][idx],
          owner: player,
          cell: cellId(2, START_RAYS[player][idx]),
          prone: false,
          alive: true
        });
      }
    }
    var state = {
      version: STATE_VERSION,
      mode: typeof opts.mode === 'string' && opts.mode ? opts.mode : 'cpu',
      difficulty: typeof opts.difficulty === 'string' && opts.difficulty
        ? opts.difficulty.toLowerCase() : 'normal',
      current: 0,
      actionsLeft: ACTIONS_PER_TURN,
      turn: 1,
      winner: null,
      suddenDeath: false,
      pieces: pieces,
      log: [],
      lastCombat: null
    };
    addLog(state, 'ゲーム開始。先手のターンです。');
    return state;
  }

  /* ---------------- 合法手 ---------------- */

  // BFS で到達可能なマス（駒のいるマスは通過も着地も不可）。{cell: 距離}
  function reachableCells(state, piece) {
    var creature = creatureById(piece.creatureId);
    var occupied = {};
    state.pieces.forEach(function (p) {
      if (p.alive && p.uid !== piece.uid) occupied[p.cell] = true;
    });
    var dist = {};
    dist[piece.cell] = 0;
    var queue = [piece.cell];
    while (queue.length > 0) {
      var cur = queue.shift();
      if (dist[cur] >= creature.move) continue;
      var ns = neighbors(cur);
      for (var k = 0; k < ns.length; k++) {
        var next = ns[k];
        if (dist[next] !== undefined || occupied[next]) continue;
        dist[next] = dist[cur] + 1;
        queue.push(next);
      }
    }
    delete dist[piece.cell];
    return dist;
  }

  /*
   * legalActions(state, player, options?)
   * 現在手番でない player には空配列（options.force / true で強制取得可、テスト用）。
   * 勝者確定後は常に空配列。
   */
  function legalActions(state, player, options) {
    var force = options === true || !!(options && options.force);
    if (!state || (state.winner !== null && state.winner !== undefined)) return [];
    if (player !== 0 && player !== 1) return [];
    if (!force && player !== state.current) return [];
    if (!force && state.actionsLeft <= 0) return [];

    var actions = [];
    state.pieces.forEach(function (piece) {
      if (!piece.alive || piece.owner !== player) return;
      if (piece.prone) {
        actions.push({ type: 'stand', pieceId: piece.uid });
        return;
      }
      // 攻撃（隣接する敵のみ。Sudden Death の中央共存も隣接扱い）
      state.pieces.forEach(function (target) {
        if (!target.alive || target.owner === player) return;
        if (piecesAdjacent(piece, target)) {
          actions.push({ type: 'attack', pieceId: piece.uid, targetId: target.uid });
        }
      });
      // 移動（Sudden Death 中は不可）
      if (!state.suddenDeath) {
        var reach = reachableCells(state, piece);
        allCells.forEach(function (cell) {
          if (reach[cell] !== undefined) {
            actions.push({ type: 'move', pieceId: piece.uid, to: cell });
          }
        });
      }
    });
    actions.push({ type: 'end' });
    return actions;
  }

  function isLegalAction(state, action) {
    if (!action || typeof action.type !== 'string') return false;
    var legal = legalActions(state, state.current);
    return legal.some(function (a) {
      if (a.type !== action.type) return false;
      if (a.type === 'end') return true;
      if (a.pieceId !== action.pieceId) return false;
      if (a.type === 'move') return a.to === action.to;
      if (a.type === 'attack') return a.targetId === action.targetId;
      return true; // stand
    });
  }

  /* ---------------- 戦闘 ---------------- */

  /*
   * diff（攻撃合計 - 防御合計）から結果カテゴリを返す。
   *   diff >= 5    : 'defender-death'
   *   1 <= diff<=4 : 'defender-push'
   *   -4 <= diff<=0: 'attacker-push'
   *   diff <= -5   : 'attacker-death'
   */
  function combatOutcome(diff) {
    if (typeof diff !== 'number' || !isFinite(diff)) throw new Error('diff は数値で指定してください');
    if (diff >= 5) return 'defender-death';
    if (diff >= 1) return 'defender-push';
    if (diff <= -5) return 'attacker-death';
    return 'attacker-push';
  }

  // n 個の 6 面ダイスの合計 -> 確率 のオブジェクト（合計は文字列キー）。
  function diceDistribution(n) {
    if (!Number.isInteger(n) || n < 0) throw new Error('ダイス数は 0 以上の整数で指定してください');
    var dist = { 0: 1 };
    for (var d = 0; d < n; d++) {
      var next = {};
      Object.keys(dist).forEach(function (sumKey) {
        var sum = Number(sumKey);
        for (var face = 1; face <= 6; face++) {
          var s = sum + face;
          next[s] = (next[s] || 0) + dist[sumKey] / 6;
        }
      });
      dist = next;
    }
    return dist;
  }

  function resolvePiece(state, ref, label) {
    if (typeof ref === 'string') {
      var found = pieceById(state, ref);
      if (!found) throw new Error(label + 'が見つかりません: ' + ref);
      return found;
    }
    if (ref && typeof ref === 'object') {
      if (ref.uid) {
        var inState = pieceById(state, ref.uid);
        if (inState) return inState;
      }
      if (ref.creatureId && ref.cell && (ref.owner === 0 || ref.owner === 1)) return ref;
    }
    throw new Error(label + 'の指定が不正です');
  }

  /*
   * 戦闘修正の内訳。attacker / target は uid 文字列でも駒オブジェクトでも可。
   * Flanking:   対象に隣接する攻撃側の駒が攻撃者含め 2 体以上なら攻撃 +1 ダイス。
   * Reinforced: 防御側に隣接する味方（本人除く）がいれば防御 +1 ダイス。
   * prone:      防御側が prone なら防御 -1 ダイス（最小 1）。
   */
  function combatModifiers(state, attackerRef, targetRef) {
    var attacker = resolvePiece(state, attackerRef, '攻撃者');
    var target = resolvePiece(state, targetRef, '防御者');
    var atkCreature = creatureById(attacker.creatureId);
    var defCreature = creatureById(target.creatureId);
    if (!atkCreature || !defCreature) throw new Error('未知のクリーチャーです');

    var flankingCount = 0;
    var reinforcedCount = 0;
    state.pieces.forEach(function (p) {
      if (!p.alive) return;
      if (p.owner === attacker.owner && piecesAdjacent(p, target)) flankingCount++;
      if (p.owner === target.owner && p.uid !== target.uid && piecesAdjacent(p, target)) reinforcedCount++;
    });
    var flanking = flankingCount >= 2;
    var reinforced = reinforcedCount >= 1;
    var pronePenalty = target.prone ? 1 : 0;
    return {
      attackerId: attacker.uid,
      targetId: target.uid,
      baseAttack: atkCreature.attack,
      baseDefense: defCreature.defense,
      flanking: flanking,
      flankingCount: flankingCount,
      flankingBonus: flanking ? 1 : 0,
      reinforced: reinforced,
      reinforcedCount: reinforcedCount,
      reinforcedBonus: reinforced ? 1 : 0,
      pronePenalty: pronePenalty,
      attackDice: atkCreature.attack + (flanking ? 1 : 0),
      defenseDice: Math.max(1, defCreature.defense + (reinforced ? 1 : 0) - pronePenalty)
    };
  }

  /*
   * 押し出し先の決定（決定的）。
   * 押し出される駒の隣接マスのうち空きマスで、
   * 「相手マス中心 -> 自マス中心」ベクトルとの内積
   * （候補マス中心 - 自マス中心）・（自マス中心 - 相手マス中心）が最大のもの。
   * 同点（誤差 1e-9 以内）は orbit が大きい方、次に ray が小さい方（時計回り優先）。
   * 空きマスがなければ null。
   */
  function pushDestination(state, pushedPiece, opponentPiece) {
    var own = cellCoords(pushedPiece.cell);
    var opp = cellCoords(opponentPiece.cell);
    var vx = own.x - opp.x;
    var vz = own.z - opp.z;
    // Sudden Death の中央共存ではベクトルが 0 になるが、押し出しは prone 化に
    // 置き換わるため通常ここには来ない。念のため任意の方向で処理する。
    if (vx === 0 && vz === 0) { vx = 0; vz = -1; }
    var occupied = {};
    state.pieces.forEach(function (p) {
      if (p.alive && p.uid !== pushedPiece.uid) occupied[p.cell] = true;
    });
    var best = null;
    var bestDot = -Infinity;
    neighbors(pushedPiece.cell).forEach(function (cell) {
      if (occupied[cell]) return;
      var c = cellCoords(cell);
      var dot = (c.x - own.x) * vx + (c.z - own.z) * vz;
      if (best === null || dot > bestDot + 1e-9) {
        best = cell;
        bestDot = dot;
        return;
      }
      if (Math.abs(dot - bestDot) <= 1e-9) {
        var cand = parseCell(cell);
        var cur = parseCell(best);
        if (cand.orbit > cur.orbit ||
            (cand.orbit === cur.orbit && cand.ray !== null && cur.ray !== null && cand.ray < cur.ray)) {
          best = cell;
          bestDot = dot;
        }
      }
    });
    return best;
  }

  function rollDice(count, options) {
    var rolls;
    if (options && typeof options.diceRoller === 'function') {
      rolls = options.diceRoller(count);
      if (!Array.isArray(rolls) || rolls.length !== count ||
          rolls.some(function (v) { return !Number.isInteger(v) || v < 1 || v > 6; })) {
        throw new Error('diceRoller は ' + count + ' 個の 1〜6 の整数配列を返してください');
      }
      return rolls.slice();
    }
    var rng = options && typeof options.rng === 'function' ? options.rng : Math.random;
    rolls = [];
    for (var k = 0; k < count; k++) {
      var v = rng();
      if (typeof v !== 'number' || !(v >= 0 && v < 1)) {
        throw new Error('rng は [0,1) の数値を返してください');
      }
      rolls.push(Math.floor(v * 6) + 1);
    }
    return rolls;
  }

  function sum(arr) {
    return arr.reduce(function (a, b) { return a + b; }, 0);
  }

  /* ---------------- アクション適用 ---------------- */

  function switchTurn(state, events) {
    var from = state.current;
    state.current = 1 - state.current;
    state.actionsLeft = ACTIONS_PER_TURN;
    state.turn += 1;
    events.push({
      type: 'turn',
      fromPlayer: from,
      toPlayer: state.current,
      player: state.current,
      turn: state.turn
    });
    addLog(state, playerLabel(state.current) + 'のターンです。');
  }

  // 死亡処理後の勝敗 / Sudden Death 判定。events に通知を追加する。
  function afterDeath(state, events) {
    var alive0 = alivePieces(state, 0).length;
    var alive1 = alivePieces(state, 1).length;
    if (alive0 === 0 || alive1 === 0) {
      state.winner = alive0 === 0 ? 1 : 0;
      events.push({ type: 'win', winner: state.winner, player: state.winner });
      addLog(state, playerLabel(state.winner) + 'の勝利です。');
      return;
    }
    if (!state.suddenDeath && alive0 === 1 && alive1 === 1) {
      state.suddenDeath = true;
      var survivors = alivePieces(state);
      var fromCells = {};
      survivors.forEach(function (p) {
        fromCells[p.uid] = p.cell;
        p.cell = 'C';
      });
      events.push({
        type: 'suddenDeath',
        pieceIds: survivors.map(function (p) { return p.uid; }),
        from: fromCells,
        to: 'C'
      });
      addLog(state, 'サドンデス発動。両駒が中央に集結しました。');
    }
  }

  function killPiece(state, events, piece, cause) {
    piece.alive = false;
    // cell は死亡地点として残す（占有判定・pieceAt では生存駒のみを見る）。
    events.push({
      type: 'death',
      pieceId: piece.uid,
      owner: piece.owner,
      creatureId: piece.creatureId,
      cell: piece.cell,
      cause: cause
    });
    addLog(state, playerLabel(piece.owner) + 'の ' + pieceName(piece) + ' が倒れました。');
    afterDeath(state, events);
  }

  // 押し出し結果の適用（通常: 移動 or prone 化 / Sudden Death: prone 化、既 prone なら死亡）
  function applyPush(state, events, pushed, opponent) {
    if (state.suddenDeath) {
      if (pushed.prone) {
        killPiece(state, events, pushed, 'sudden-death-push');
      } else {
        pushed.prone = true;
        events.push({
          type: 'prone',
          pieceId: pushed.uid,
          owner: pushed.owner,
          cell: pushed.cell,
          reason: 'sudden-death-push',
          alreadyProne: false
        });
        addLog(state, playerLabel(pushed.owner) + 'の ' + pieceName(pushed) + ' が転倒しました。');
      }
      return;
    }
    var dest = pushDestination(state, pushed, opponent);
    if (dest === null) {
      var already = pushed.prone;
      pushed.prone = true;
      events.push({
        type: 'prone',
        pieceId: pushed.uid,
        owner: pushed.owner,
        cell: pushed.cell,
        reason: 'push-blocked',
        alreadyProne: already
      });
      addLog(state, playerLabel(pushed.owner) + 'の ' + pieceName(pushed) +
        (already ? ' は押し出せず転倒したままです。' : ' は押し出せず転倒しました。'));
      return;
    }
    var from = pushed.cell;
    pushed.cell = dest; // prone 状態は維持
    events.push({
      type: 'push',
      pieceId: pushed.uid,
      owner: pushed.owner,
      from: from,
      to: dest,
      byPieceId: opponent.uid,
      prone: pushed.prone
    });
    addLog(state, playerLabel(pushed.owner) + 'の ' + pieceName(pushed) +
      ' が ' + from + ' から ' + dest + ' へ押し出されました。');
  }

  function applyAttack(state, events, action, options) {
    var attacker = pieceById(state, action.pieceId);
    var target = pieceById(state, action.targetId);
    var mods = combatModifiers(state, attacker, target);
    var attackRolls = rollDice(mods.attackDice, options);
    var defenseRolls = rollDice(mods.defenseDice, options);
    var attackTotal = sum(attackRolls);
    var defenseTotal = sum(defenseRolls);
    var diff = attackTotal - defenseTotal;
    var outcome = combatOutcome(diff);

    var combat = {
      attackerId: attacker.uid,
      targetId: target.uid,
      attackerOwner: attacker.owner,
      defenderOwner: target.owner,
      attackerCell: attacker.cell,
      targetCell: target.cell,
      attackDice: mods.attackDice,
      defenseDice: mods.defenseDice,
      attackRolls: attackRolls,
      defenseRolls: defenseRolls,
      attackTotal: attackTotal,
      defenseTotal: defenseTotal,
      diff: diff,
      outcome: outcome,
      modifiers: mods,
      turn: state.turn
    };
    state.lastCombat = combat;

    var event = { type: 'attack' };
    Object.keys(combat).forEach(function (k) { event[k] = combat[k]; });
    event.pieceId = attacker.uid;
    event.owner = attacker.owner;
    events.push(event);

    var resultText = {
      'defender-death': '防御側が倒れました',
      'defender-push': '防御側が押し出されます',
      'attacker-push': '攻撃側が押し出されます',
      'attacker-death': '攻撃側が倒れました'
    }[outcome];
    addLog(state, playerLabel(attacker.owner) + 'の ' + pieceName(attacker) + ' が ' +
      pieceName(target) + ' を攻撃（' + attackTotal + ' 対 ' + defenseTotal +
      '、差 ' + (diff >= 0 ? '+' : '') + diff + '）。' + resultText + '。');

    if (outcome === 'defender-death') {
      killPiece(state, events, target, 'attack');
    } else if (outcome === 'attacker-death') {
      killPiece(state, events, attacker, 'attack');
    } else if (outcome === 'defender-push') {
      applyPush(state, events, target, attacker);
    } else {
      applyPush(state, events, attacker, target);
    }
  }

  /*
   * applyAction(state, action, options?) -> { state: 新state, events }
   * 元の state は変更しない。不正アクションは例外。
   * アクション消費後 actionsLeft が 0 になれば自動でターン交代。
   * 'end' は即交代。勝者確定時は交代しない。
   * options.skipValidation は AI 探索用の内部オプション
   * （legalActions で得た合法手であることが保証される場合のみ）。
   */
  function applyAction(state, action, options) {
    if (!state || !Array.isArray(state.pieces)) throw new Error('state が不正です');
    if (state.winner !== null && state.winner !== undefined) {
      throw new Error('ゲームは終了しています');
    }
    if (!(options && options.skipValidation) && !isLegalAction(state, action)) {
      throw new Error('不正なアクションです: ' + JSON.stringify(action));
    }
    var next = cloneState(state);
    if (!Array.isArray(next.log)) next.log = [];
    var events = [];

    if (action.type === 'end') {
      events.push({ type: 'end', player: next.current });
      addLog(next, playerLabel(next.current) + 'がターンを終了しました。');
      switchTurn(next, events);
      return { state: next, events: events };
    }

    var piece = pieceById(next, action.pieceId);
    if (action.type === 'move') {
      var from = piece.cell;
      piece.cell = action.to;
      events.push({
        type: 'move',
        pieceId: piece.uid,
        owner: piece.owner,
        creatureId: piece.creatureId,
        from: from,
        to: action.to
      });
      addLog(next, playerLabel(piece.owner) + 'の ' + pieceName(piece) +
        ' が ' + from + ' から ' + action.to + ' へ移動しました。');
    } else if (action.type === 'stand') {
      piece.prone = false;
      events.push({
        type: 'stand',
        pieceId: piece.uid,
        owner: piece.owner,
        creatureId: piece.creatureId,
        cell: piece.cell
      });
      addLog(next, playerLabel(piece.owner) + 'の ' + pieceName(piece) + ' が起き上がりました。');
    } else if (action.type === 'attack') {
      applyAttack(next, events, action, options || {});
    }

    next.actionsLeft = Math.max(0, next.actionsLeft - 1);
    if (next.winner === null && next.actionsLeft === 0) {
      switchTurn(next, events);
    }
    return { state: next, events: events };
  }

  /* ---------------- セーブ / ロード ---------------- */

  function serializeState(state) {
    return JSON.stringify(deserializeState(cloneState(state)));
  }

  /*
   * deserializeState(jsonOrObject) -> 検証済み state（入力は変更しない）。
   * 不正データは例外。
   */
  function deserializeState(input) {
    var data = input;
    if (typeof input === 'string') {
      try {
        data = JSON.parse(input);
      } catch (e) {
        throw new Error('セーブデータの JSON が不正です');
      }
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('セーブデータが不正です');
    }
    var state = cloneState(data);

    if (state.version !== STATE_VERSION) {
      throw new Error('対応していないセーブデータのバージョンです: ' + state.version);
    }
    if (typeof state.mode !== 'string' || !state.mode) state.mode = 'cpu';
    if (typeof state.difficulty !== 'string' || !state.difficulty) state.difficulty = 'normal';
    if (state.current !== 0 && state.current !== 1) throw new Error('current が不正です');
    if (!Number.isInteger(state.actionsLeft) || state.actionsLeft < 0 || state.actionsLeft > ACTIONS_PER_TURN) {
      throw new Error('actionsLeft が不正です');
    }
    if (!Number.isInteger(state.turn) || state.turn < 1) throw new Error('turn が不正です');
    if (state.winner !== null && state.winner !== 0 && state.winner !== 1) {
      throw new Error('winner が不正です');
    }
    if (typeof state.suddenDeath !== 'boolean') throw new Error('suddenDeath が不正です');
    if (!Array.isArray(state.pieces) || state.pieces.length !== 8) {
      throw new Error('pieces は 8 体必要です');
    }
    if (state.log === undefined) state.log = [];
    if (!Array.isArray(state.log) || state.log.some(function (s) { return typeof s !== 'string'; })) {
      throw new Error('log が不正です');
    }
    state.log = state.log.slice(-MAX_LOG);
    if (state.lastCombat === undefined) state.lastCombat = null;
    if (state.lastCombat !== null && typeof state.lastCombat !== 'object') {
      throw new Error('lastCombat が不正です');
    }

    var seenUid = {};
    var countByOwner = [0, 0];
    var aliveByOwner = [0, 0];
    var occupiedCell = {};
    state.pieces.forEach(function (p) {
      if (!p || typeof p !== 'object') throw new Error('駒データが不正です');
      if (typeof p.uid !== 'string' || !p.uid || seenUid[p.uid]) {
        throw new Error('駒の uid が不正または重複しています: ' + (p && p.uid));
      }
      seenUid[p.uid] = true;
      if (!creatureById(p.creatureId)) throw new Error('未知のクリーチャー id です: ' + p.creatureId);
      if (p.owner !== 0 && p.owner !== 1) throw new Error('駒の owner が不正です');
      if (!isValidCell(p.cell)) throw new Error('駒の cell が不正です: ' + p.cell);
      if (typeof p.prone !== 'boolean' || typeof p.alive !== 'boolean') {
        throw new Error('駒の prone / alive が不正です');
      }
      countByOwner[p.owner]++;
      if (p.alive) {
        aliveByOwner[p.owner]++;
        if (occupiedCell[p.cell]) {
          // 同マス共存は Sudden Death の中央のみ許可
          if (!(state.suddenDeath && p.cell === 'C')) {
            throw new Error('同じマスに複数の生存駒がいます: ' + p.cell);
          }
        }
        occupiedCell[p.cell] = true;
      }
    });
    if (countByOwner[0] !== 4 || countByOwner[1] !== 4) {
      throw new Error('各プレイヤーの駒は 4 体必要です');
    }
    if (state.winner === null && (aliveByOwner[0] === 0 || aliveByOwner[1] === 0)) {
      throw new Error('生存駒が 0 のプレイヤーがいるのに winner が未確定です');
    }
    if (state.winner !== null && aliveByOwner[1 - state.winner] !== 0) {
      throw new Error('winner と生存駒数が矛盾しています');
    }
    return state;
  }

  /* ---------------- 公開 API ---------------- */

  return {
    VERSION: STATE_VERSION,
    ACTIONS_PER_TURN: ACTIONS_PER_TURN,
    CREATURES: CREATURES,
    CATEGORIES: CATEGORIES.slice(),
    DEFAULT_SELECTIONS: [DEFAULT_SELECTIONS[0].slice(), DEFAULT_SELECTIONS[1].slice()],
    allCells: allCells,
    ALL_CELLS: allCells,
    getAllCells: function () { return allCells.slice(); },
    creatureById: creatureById,
    createGame: createGame,
    legalActions: legalActions,
    isLegalAction: isLegalAction,
    applyAction: applyAction,
    neighbors: neighbors,
    cellCoords: cellCoords,
    parseCell: parseCell,
    isValidCell: isValidCell,
    areAdjacent: areAdjacent,
    pieceAt: pieceAt,
    piecesAt: piecesAt,
    pieceById: pieceById,
    alivePieces: alivePieces,
    reachableCells: reachableCells,
    combatOutcome: combatOutcome,
    diceDistribution: diceDistribution,
    combatModifiers: combatModifiers,
    pushDestination: pushDestination,
    serializeState: serializeState,
    deserializeState: deserializeState,
    cloneState: cloneState
  };
});
