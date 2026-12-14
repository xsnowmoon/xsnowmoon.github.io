(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.WizardChessAI = factory(root.WizardChessEngine);
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';

  var VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  var PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };

  function evaluate(state) {
    if (state.winner === 'w') return 100000;
    if (state.winner === 'b') return -100000;
    if (state.winner === 'draw') return 0;
    var score = 0;
    for (var i = 0; i < 64; i++) {
      var p = state.board[i];
      if (!p) continue;
      var pstIndex = p.color === 'w' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
      var v = VALUE[p.type] + PST[p.type][pstIndex];
      score += p.color === 'w' ? v : -v;
    }
    return score;
  }

  function orderedMoves(state) {
    return Engine.legalMoves(state, state.turn).map(function (m) {
      var s = 0;
      if (m.capture) s += 10 * VALUE[m.capture] - VALUE[state.board[m.from].type] / 10;
      if (m.promotion) s += VALUE[m.promotion];
      return { move: m, score: s };
    }).sort(function (a, b) { return b.score - a.score; })
      .map(function (x) { return x.move; });
  }

  function negamax(state, depth, alpha, beta, ply) {
    if (state.winner === 'draw') return 0;
    if (state.winner) return -100000 + ply;
    if (depth === 0) {
      var e = evaluate(state);
      return state.turn === 'w' ? e : -e;
    }
    var moves = orderedMoves(state);
    if (!moves.length) return state.check ? -100000 + ply : 0;
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var next = Engine.applyMove(state, moves[i]).state;
      var score = -negamax(next, depth - 1, -beta, -alpha, ply + 1);
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function chooseMove(state, level) {
    var moves = orderedMoves(state);
    if (!moves.length) return null;
    if (level === 'easy' && Math.random() < 0.35) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
    var depth = level === 'hard' ? 3 : level === 'easy' ? 1 : 2;
    var scored = moves.map(function (m) {
      var next = Engine.applyMove(state, m).state;
      var score = -negamax(next, depth - 1, -Infinity, Infinity, 1);
      if (level === 'easy') score += Math.random() * 120;
      else if (level === 'normal') score += Math.random() * 12;
      return { move: m, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    return scored[0].move;
  }

  return { chooseMove: chooseMove, evaluate: evaluate };
});
