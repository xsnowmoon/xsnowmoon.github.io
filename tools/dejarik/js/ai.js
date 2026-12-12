/*
 * 『デジャリック ホロチェス』CPU AI
 *
 * クラシックスクリプト（file:// 対応、ES モジュール不使用）。
 * ブラウザ: window.DejarikAI（先に engine.js を読み込むこと）
 * Node: module.exports（./engine.js を require）。
 *
 * API:
 *   chooseAction(state, player, difficulty?, rng?) -> 合法手 1 つ
 *     difficulty: 'easy' | 'normal' | 'hard' | 'expert'（省略時 normal）
 *     rng: [0,1) を返す関数（省略時 Math.random）。{rng} 形式も可。
 *   evaluate(state, player) -> player 視点の評価値（大きいほど有利）
 *
 * 難易度:
 *   EASY   : 合法手からランダム（攻撃を優遇）。他に手があれば end は選ばない。
 *   NORMAL : 1 手先の期待値評価。戦闘はダイス分布から結果カテゴリ
 *            （防御側死亡 / 防御側押し出し / 攻撃側押し出し / 攻撃側死亡）の
 *            確率を求め、期待値で比較する。
 *   HARD   : 3 プライ expectimax（相手の応手と戦闘の偶然を含む）。
 *   EXPERT : 4 プライ expectimax。候補手を上位に絞り、通常 1 秒以内を目安。
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), root);
  } else {
    root.DejarikAI = factory(root.DejarikEngine, root);
  }
})(typeof self !== 'undefined' ? self : this, function (engine, root) {
  'use strict';

  function getEngine() {
    var e = engine || (root && root.DejarikEngine);
    if (!e) throw new Error('DejarikEngine が読み込まれていません（engine.js を先に読み込んでください）');
    return e;
  }

  var WIN_SCORE = 100000;

  /* ---------------- 評価関数 ---------------- */

  function pieceValue(creature) {
    return 100 + creature.attack * 18 + creature.defense * 16 + creature.move * 10;
  }

  function positionBonus(cell) {
    if (cell === 'C') return 30;
    if (cell.charAt(0) === '1') return 14;
    return 0;
  }

  // 隣接・座標のキャッシュ（探索で何度も使うため）
  var neighborCache = null;
  var coordsCache = null;
  function caches(E) {
    if (!neighborCache) {
      neighborCache = {};
      coordsCache = {};
      E.allCells.forEach(function (cell) {
        neighborCache[cell] = E.neighbors(cell);
        coordsCache[cell] = E.cellCoords(cell);
      });
    }
    return { neighbors: neighborCache, coords: coordsCache };
  }

  function evaluate(state, player) {
    var E = getEngine();
    var aliveCount = [0, 0];
    state.pieces.forEach(function (p) { if (p.alive) aliveCount[p.owner]++; });
    if (state.winner !== null && state.winner !== undefined) {
      var base = state.winner === player ? WIN_SCORE : -WIN_SCORE;
      // 勝ちは早いほど、負けは遅いほど（残存数で微調整）
      return base + (aliveCount[player] - aliveCount[1 - player]) * 10;
    }
    var nb = caches(E).neighbors;
    // マス -> 生存駒リスト（Sudden Death の中央共存に対応）
    var occupancy = {};
    state.pieces.forEach(function (p) {
      if (!p.alive) return;
      if (!occupancy[p.cell]) occupancy[p.cell] = [];
      occupancy[p.cell].push(p);
    });
    var scores = [aliveCount[0] * 25, aliveCount[1] * 25]; // 残存数
    state.pieces.forEach(function (p) {
      if (!p.alive) return;
      var score = pieceValue(E.creatureById(p.creatureId)) + positionBonus(p.cell);
      if (p.prone) score -= 35;
      var allyAdjacent = false;
      var enemyAdjacent = 0;
      var adjacentCells = nb[p.cell].concat([p.cell]); // 同マス共存も隣接扱い
      adjacentCells.forEach(function (cell) {
        var occupants = occupancy[cell];
        if (!occupants) return;
        occupants.forEach(function (q) {
          if (q.uid === p.uid) return;
          if (q.owner === p.owner) allyAdjacent = true;
          else enemyAdjacent++;
        });
      });
      if (allyAdjacent) score += 10; // Reinforced の布陣
      if (enemyAdjacent === 1) score -= 6; // 敵隣接の脅威
      if (enemyAdjacent >= 2) score -= 22 + (enemyAdjacent - 2) * 8; // 包囲（Flanking 圏）
      if (p.prone && enemyAdjacent > 0) score -= 12;
      // 機動性: 空いている隣接マスの数
      if (!p.prone && !state.suddenDeath) {
        nb[p.cell].forEach(function (cell) {
          if (!occupancy[cell]) score += 1.5;
        });
      }
      scores[p.owner] += score;
      // この駒に相手が2体以上隣接 = 相手側の Flanking 布陣ボーナス
      if (enemyAdjacent >= 2) scores[1 - p.owner] += 12;
    });
    var total = scores[player] - scores[1 - player];
    // 手番のテンポ
    if (state.current === player) total += state.actionsLeft * 2;
    else total -= state.actionsLeft * 2;
    return total;
  }

  /* ---------------- 戦闘の期待値 ---------------- */

  var distCache = {};
  function distribution(E, n) {
    if (!distCache[n]) distCache[n] = E.diceDistribution(n);
    return distCache[n];
  }

  // 結果カテゴリごとの確率 {outcome: probability}
  function outcomeProbabilities(E, attackDice, defenseDice) {
    var atkDist = distribution(E, attackDice);
    var defDist = distribution(E, defenseDice);
    var probs = {
      'defender-death': 0,
      'defender-push': 0,
      'attacker-push': 0,
      'attacker-death': 0
    };
    Object.keys(atkDist).forEach(function (aKey) {
      Object.keys(defDist).forEach(function (dKey) {
        var diff = Number(aKey) - Number(dKey);
        probs[E.combatOutcome(diff)] += atkDist[aKey] * defDist[dKey];
      });
    });
    return probs;
  }

  // 合計 total を n 個のダイス目（各 1〜6）に分解する。
  function diceForTotal(n, total) {
    var rolls = [];
    var rest = total;
    for (var k = 0; k < n; k++) {
      var left = n - k - 1;
      var v = Math.max(1, Math.min(6, rest - left));
      // 残りで達成できる範囲に収める
      while (rest - v > left * 6) v++;
      while (rest - v < left) v--;
      rolls.push(v);
      rest -= v;
    }
    return rolls;
  }

  /*
   * 指定カテゴリの結果を強制する diceRoller を作る。
   * カテゴリ内の代表 diff を選び、攻撃合計・防御合計の組を決める。
   * そのカテゴリが起こり得ない場合は null。
   */
  function forcedRoller(attackDice, defenseDice, outcome) {
    var minDiff = attackDice - defenseDice * 6;
    var maxDiff = attackDice * 6 - defenseDice;
    var ranges = {
      'defender-death': [5, Infinity],
      'defender-push': [1, 4],
      'attacker-push': [-4, 0],
      'attacker-death': [-Infinity, -5]
    };
    var range = ranges[outcome];
    var lo = Math.max(range[0], minDiff);
    var hi = Math.min(range[1], maxDiff);
    if (lo > hi) return null;
    // カテゴリ中央寄りの代表 diff
    var preferred = {
      'defender-death': 6,
      'defender-push': 2,
      'attacker-push': -2,
      'attacker-death': -6
    }[outcome];
    var diff = Math.max(lo, Math.min(hi, preferred));
    for (var atkTotal = attackDice; atkTotal <= attackDice * 6; atkTotal++) {
      var defTotal = atkTotal - diff;
      if (defTotal < defenseDice || defTotal > defenseDice * 6) continue;
      var queue = [diceForTotal(attackDice, atkTotal), diceForTotal(defenseDice, defTotal)];
      return function () { return queue.shift(); };
    }
    return null;
  }

  /*
   * アクション適用後の状態リスト [{state, probability}]。
   * 攻撃は結果カテゴリごとに分岐し、それ以外は確率 1 の 1 状態。
   */
  function actionOutcomes(E, state, action) {
    // action は legalActions 由来なので検証を省き、探索用にログ等を落とす
    function light(next) {
      next.log = [];
      next.lastCombat = null;
      return next;
    }
    if (action.type !== 'attack') {
      return [{
        state: light(E.applyAction(state, action, { skipValidation: true }).state),
        probability: 1
      }];
    }
    var mods = E.combatModifiers(state, action.pieceId, action.targetId);
    var probs = outcomeProbabilities(E, mods.attackDice, mods.defenseDice);
    var outcomes = [];
    Object.keys(probs).forEach(function (outcome) {
      var p = probs[outcome];
      if (p <= 0) return;
      var roller = forcedRoller(mods.attackDice, mods.defenseDice, outcome);
      if (!roller) return;
      var next = E.applyAction(state, action,
        { diceRoller: roller, skipValidation: true }).state;
      outcomes.push({ state: light(next), probability: p });
    });
    return outcomes;
  }

  // 1 手先の期待値（NORMAL 用 / 候補手の順位付け用）
  function expectedValueAfter(E, state, action, player) {
    var total = 0;
    actionOutcomes(E, state, action).forEach(function (o) {
      total += o.probability * evaluate(o.state, player);
    });
    return total;
  }

  /* ---------------- 探索（HARD / EXPERT） ---------------- */

  // 手番プレイヤーにとっての簡易ヒューリスティクス（候補を絞る順位付け用）。
  function actionHeuristic(E, state, action) {
    if (action.type === 'end') return -100;
    var piece = E.pieceById(state, action.pieceId);
    if (!piece) return -100;
    if (action.type === 'stand') return 40;
    if (action.type === 'attack') {
      var target = E.pieceById(state, action.targetId);
      var mods = E.combatModifiers(state, piece, target);
      var score = 60 + (mods.attackDice - mods.defenseDice) * 12;
      if (target && target.prone) score += 15;
      if (mods.flanking) score += 10;
      return score;
    }
    // move: 中央寄り・味方隣接・敵への接近を優遇、敵隣接の孤立は減点
    var score2 = positionBonus(action.to) * 1.5;
    var allyAdj = false;
    var enemyAdj = 0;
    var nearestEnemy = 99;
    var cache = caches(E);
    var destNeighbors = cache.neighbors[action.to];
    var a = cache.coords[action.to];
    state.pieces.forEach(function (q) {
      if (!q.alive || q.uid === piece.uid) return;
      if (destNeighbors.indexOf(q.cell) !== -1) {
        if (q.owner === piece.owner) allyAdj = true;
        else enemyAdj++;
      }
      if (q.owner !== piece.owner) {
        var b = cache.coords[q.cell];
        var d = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z));
        if (d < nearestEnemy) nearestEnemy = d;
      }
    });
    if (allyAdj) score2 += 10;
    if (enemyAdj === 1) score2 += 8; // 次の攻撃機会
    if (enemyAdj >= 2) score2 -= 18; // 包囲される位置
    score2 -= nearestEnemy * 10;
    return score2;
  }

  function orderedActions(E, state, actions, limit) {
    var scored = actions.map(function (action, idx) {
      return { action: action, score: actionHeuristic(E, state, action), idx: idx };
    });
    scored.sort(function (a, b) {
      return b.score - a.score || a.idx - b.idx;
    });
    var result = scored.map(function (s) { return s.action; });
    if (limit && result.length > limit) result = result.slice(0, limit);
    return result;
  }

  var SEARCH_TIMEOUT = { timeout: true };
  var lastSearchStats = null;

  /*
   * expectimax: depth プライ先まで読む。評価は rootPlayer 視点。
   * 手番が rootPlayer なら最大化、相手なら最小化、攻撃は確率で期待値化。
   * ctx.deadline を過ぎたら SEARCH_TIMEOUT を投げて打ち切る（実用速度の保証）。
   */
  function search(E, state, rootPlayer, depth, ctx) {
    if ((++ctx.nodes & 255) === 0 && Date.now() > ctx.deadline) throw SEARCH_TIMEOUT;
    if (state.winner !== null && state.winner !== undefined) return evaluate(state, rootPlayer);
    if (depth <= 0) return evaluate(state, rootPlayer);
    var actions = E.legalActions(state, state.current);
    if (actions.length === 0) return evaluate(state, rootPlayer);
    // 候補手を上位に絞る（攻撃の偶然分岐があるため強めに絞る）
    var limit = depth >= 3 ? 6 : depth === 2 ? 5 : 5;
    actions = orderedActions(E, state, actions, limit);
    var maximizing = state.current === rootPlayer;
    var best = maximizing ? -Infinity : Infinity;
    for (var k = 0; k < actions.length; k++) {
      var value = 0;
      var outcomes = actionOutcomes(E, state, actions[k]);
      for (var j = 0; j < outcomes.length; j++) {
        value += outcomes[j].probability *
          search(E, outcomes[j].state, rootPlayer, depth - 1, ctx);
      }
      if (maximizing ? value > best : value < best) best = value;
    }
    return best;
  }

  function chooseBySearch(E, state, player, depth, rng) {
    var startedAt = Date.now();
    var actions = E.legalActions(state, player).filter(function (a) { return a.type !== 'end'; });
    // まず 1 手先期待値で順位付けし、上位だけ深く読む
    var rootLimit = depth >= 4 ? 8 : 10;
    var scored = actions.map(function (action) {
      return { action: action, value: expectedValueAfter(E, state, action, player) };
    });
    scored.sort(function (a, b) { return b.value - a.value; });
    if (scored.length > rootLimit) scored = scored.slice(0, rootLimit);

    // 1手の思考は通常1秒以内が目安。時間切れ時は評価済み候補の最良、
    // 1つも終わらなければ1手先期待値の最良を返す。
    var budgetMs = depth >= 4 ? 900 : 700;
    var ctx = { deadline: startedAt + budgetMs, nodes: 0 };
    var bestValue = -Infinity;
    var bestActions = [];
    var completed = 0;
    var timedOut = false;
    for (var i = 0; i < scored.length; i++) {
      var entry = scored[i];
      var value;
      try {
        value = 0;
        var outcomes = actionOutcomes(E, state, entry.action);
        for (var j = 0; j < outcomes.length; j++) {
          value += outcomes[j].probability *
            search(E, outcomes[j].state, player, depth - 1, ctx);
        }
      } catch (err) {
        if (err === SEARCH_TIMEOUT) { timedOut = true; break; }
        throw err;
      }
      completed++;
      // 同点はランダムに散らす（微小なノイズ）
      value += rng() * 0.001;
      if (value > bestValue + 1e-9) {
        bestValue = value;
        bestActions = [entry.action];
      } else if (Math.abs(value - bestValue) <= 1e-9) {
        bestActions.push(entry.action);
      }
      if (Date.now() > ctx.deadline) { timedOut = completed < scored.length; break; }
    }
    lastSearchStats = {
      depth: depth,
      nodes: ctx.nodes,
      rootCandidates: scored.length,
      completedRootCandidates: completed,
      timedOut: timedOut,
      elapsedMs: Date.now() - startedAt
    };
    if (bestActions.length === 0) return scored[0].action;
    return bestActions[Math.floor(rng() * bestActions.length)];
  }

  /* ---------------- 公開 API ---------------- */

  function normalizeDifficulty(difficulty) {
    var d = typeof difficulty === 'string' ? difficulty.toLowerCase() : 'normal';
    if (d !== 'easy' && d !== 'normal' && d !== 'hard' && d !== 'expert') return 'normal';
    return d;
  }

  function chooseAction(state, player, difficulty, rng) {
    var E = getEngine();
    var random = Math.random;
    if (typeof rng === 'function') random = rng;
    else if (rng && typeof rng.rng === 'function') random = rng.rng;
    else if (typeof difficulty === 'function') random = difficulty;
    var level = normalizeDifficulty(typeof difficulty === 'string' ? difficulty : state.difficulty);

    var actions = E.legalActions(state, player);
    if (actions.length === 0) return null;
    var nonEnd = actions.filter(function (a) { return a.type !== 'end'; });
    if (nonEnd.length === 0) return { type: 'end' };

    // 探索用にログを落とした軽い state を使う（元の state は変更しない）
    var work = E.cloneState(state);
    work.log = [];
    work.lastCombat = null;

    if (level === 'easy') {
      var weighted = [];
      nonEnd.forEach(function (action) {
        var weight = action.type === 'attack' ? 3 : action.type === 'stand' ? 2 : 1;
        for (var k = 0; k < weight; k++) weighted.push(action);
      });
      return weighted[Math.floor(random() * weighted.length)];
    }

    if (level === 'normal') {
      var bestValue = -Infinity;
      var best = [];
      nonEnd.forEach(function (action) {
        var value = expectedValueAfter(E, work, action, player) + random() * 0.001;
        if (value > bestValue + 1e-9) {
          bestValue = value;
          best = [action];
        } else if (Math.abs(value - bestValue) <= 1e-9) {
          best.push(action);
        }
      });
      return best[Math.floor(random() * best.length)];
    }

    var depth = level === 'expert' ? 4 : 3;
    return chooseBySearch(E, work, player, depth, random);
  }

  return {
    chooseAction: chooseAction,
    evaluate: evaluate,
    // 直近の HARD/EXPERT 探索統計（調整・確認用）
    getLastSearchStats: function () { return lastSearchStats; },
    // テスト・調整用
    _outcomeProbabilities: function (attackDice, defenseDice) {
      return outcomeProbabilities(getEngine(), attackDice, defenseDice);
    },
    _expectedValueAfter: function (state, action, player) {
      return expectedValueAfter(getEngine(), state, action, player);
    }
  };
});
