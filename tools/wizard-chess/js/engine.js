(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WizardChessEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FILES = 'abcdefgh';
  var BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  function idx(file, rank) { return rank * 8 + file; }
  function fileOf(i) { return i % 8; }
  function rankOf(i) { return Math.floor(i / 8); }
  function inside(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }
  function opp(c) { return c === 'w' ? 'b' : 'w'; }
  function squareName(i) { return FILES[fileOf(i)] + (8 - rankOf(i)); }

  function createGame() {
    var board = new Array(64).fill(null);
    for (var f = 0; f < 8; f++) {
      board[idx(f, 0)] = { type: BACK[f], color: 'b' };
      board[idx(f, 1)] = { type: 'p', color: 'b' };
      board[idx(f, 6)] = { type: 'p', color: 'w' };
      board[idx(f, 7)] = { type: BACK[f], color: 'w' };
    }
    return {
      board: board, turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null, halfmove: 0, fullmove: 1,
      winner: null, check: false, history: []
    };
  }

  function cloneState(s) {
    return {
      board: s.board.map(function (p) { return p ? { type: p.type, color: p.color } : null; }),
      turn: s.turn,
      castling: { wK: !!s.castling.wK, wQ: !!s.castling.wQ, bK: !!s.castling.bK, bQ: !!s.castling.bQ },
      enPassant: s.enPassant == null ? null : s.enPassant,
      halfmove: s.halfmove || 0, fullmove: s.fullmove || 1,
      winner: s.winner || null, check: !!s.check,
      history: (s.history || []).map(function (h) {
        return { move: Object.assign({}, h.move), san: h.san };
      })
    };
  }

  function findKing(board, color) {
    for (var i = 0; i < 64; i++) {
      var p = board[i];
      if (p && p.type === 'k' && p.color === color) return i;
    }
    return -1;
  }

  function isAttacked(board, sq, by) {
    var f = fileOf(sq), r = rankOf(sq), i, df, dr, nf, nr, p;
    var pawnRank = by === 'w' ? r + 1 : r - 1;
    for (i = -1; i <= 1; i += 2) {
      if (inside(f + i, pawnRank)) {
        p = board[idx(f + i, pawnRank)];
        if (p && p.color === by && p.type === 'p') return true;
      }
    }
    {
      var knight = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
      for (i = 0; i < knight.length; i++) {
        nf = f + knight[i][0]; nr = r + knight[i][1];
        if (inside(nf, nr)) { p = board[idx(nf, nr)]; if (p && p.color === by && p.type === 'n') return true; }
      }
      for (df = -1; df <= 1; df++) for (dr = -1; dr <= 1; dr++) {
        if (!df && !dr) continue;
        nf = f + df; nr = r + dr;
        if (inside(nf, nr)) { p = board[idx(nf, nr)]; if (p && p.color === by && p.type === 'k') return true; }
      }
      var dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for (i = 0; i < dirs.length; i++) {
        df = dirs[i][0]; dr = dirs[i][1]; nf = f + df; nr = r + dr;
        while (inside(nf, nr)) {
          p = board[idx(nf, nr)];
          if (p) {
            if (p.color === by) {
              var diag = df !== 0 && dr !== 0;
              if (p.type === 'q' || (diag && p.type === 'b') || (!diag && p.type === 'r')) return true;
            }
            break;
          }
          nf += df; nr += dr;
        }
      }
    }
    return false;
  }

  function inCheck(board, color) {
    var k = findKing(board, color);
    return k >= 0 && isAttacked(board, k, opp(color));
  }

  function pseudoMoves(state, color) {
    var board = state.board, moves = [];
    function add(from, to, extra) {
      var m = { from: from, to: to };
      if (extra) Object.assign(m, extra);
      var target = board[to];
      if (target && target.color !== color) m.capture = target.type;
      moves.push(m);
    }
    for (var i = 0; i < 64; i++) {
      var p = board[i];
      if (!p || p.color !== color) continue;
      var f = fileOf(i), r = rankOf(i);
      if (p.type === 'p') {
        var dir = color === 'w' ? -1 : 1;
        var startRank = color === 'w' ? 6 : 1;
        var promoRank = color === 'w' ? 0 : 7;
        var oneR = r + dir;
        function pawnAdd(to, extra) {
          if (rankOf(to) === promoRank) {
            ['q', 'r', 'b', 'n'].forEach(function (pr) {
              var e = Object.assign({}, extra || {}); e.promotion = pr; add(i, to, e);
            });
          } else add(i, to, extra);
        }
        if (inside(f, oneR) && !board[idx(f, oneR)]) {
          pawnAdd(idx(f, oneR));
          var twoR = r + dir * 2;
          if (r === startRank && !board[idx(f, twoR)]) add(i, idx(f, twoR));
        }
        [-1, 1].forEach(function (df) {
          var nf = f + df;
          if (!inside(nf, oneR)) return;
          var to = idx(nf, oneR), target = board[to];
          if (target && target.color !== color) pawnAdd(to);
          else if (!target && state.enPassant === to) {
            var capSq = idx(nf, r), cap = board[capSq];
            if (cap && cap.type === 'p' && cap.color !== color) add(i, to, { enPassant: true, capture: 'p' });
          }
        });
      } else if (p.type === 'n' || p.type === 'k') {
        var steps = p.type === 'n'
          ? [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]
          : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
        steps.forEach(function (d) {
          var nf = f + d[0], nr = r + d[1];
          if (!inside(nf, nr)) return;
          var t = board[idx(nf, nr)];
          if (!t || t.color !== color) add(i, idx(nf, nr));
        });
        if (p.type === 'k') addCastling(state, color, i, moves);
      } else {
        var dirs = [];
        if (p.type === 'b' || p.type === 'q') dirs = dirs.concat([[1,1],[1,-1],[-1,1],[-1,-1]]);
        if (p.type === 'r' || p.type === 'q') dirs = dirs.concat([[1,0],[-1,0],[0,1],[0,-1]]);
        dirs.forEach(function (d) {
          var nf = f + d[0], nr = r + d[1];
          while (inside(nf, nr)) {
            var t = board[idx(nf, nr)];
            if (!t) add(i, idx(nf, nr));
            else { if (t.color !== color) add(i, idx(nf, nr)); break; }
            nf += d[0]; nr += d[1];
          }
        });
      }
    }
    return moves;
  }

  function addCastling(state, color, kingSq, moves) {
    var home = color === 'w' ? 60 : 4;
    if (kingSq !== home || inCheck(state.board, color)) return;
    var enemy = opp(color);
    var specs = [
      { key: color + 'K', rookFrom: home + 3, empty: [home + 1, home + 2], safe: [home + 1, home + 2], to: home + 2, side: 'K' },
      { key: color + 'Q', rookFrom: home - 4, empty: [home - 1, home - 2, home - 3], safe: [home - 1, home - 2], to: home - 2, side: 'Q' }
    ];
    specs.forEach(function (sp) {
      if (!state.castling[sp.key]) return;
      var rook = state.board[sp.rookFrom];
      if (!rook || rook.type !== 'r' || rook.color !== color) return;
      if (sp.empty.some(function (sq) { return state.board[sq]; })) return;
      if (sp.safe.some(function (sq) { return isAttacked(state.board, sq, enemy); })) return;
      moves.push({ from: kingSq, to: sp.to, castle: sp.side });
    });
  }

  function applyToBoard(board, move) {
    var b = board.map(function (p) { return p ? { type: p.type, color: p.color } : null; });
    var piece = b[move.from];
    b[move.from] = null;
    if (move.enPassant) b[idx(fileOf(move.to), rankOf(move.from))] = null;
    b[move.to] = move.promotion ? { type: move.promotion, color: piece.color } : piece;
    if (move.castle) {
      var home = piece.color === 'w' ? 60 : 4;
      if (move.castle === 'K') { b[home + 1] = b[home + 3]; b[home + 3] = null; }
      else { b[home - 1] = b[home - 4]; b[home - 4] = null; }
    }
    return b;
  }

  function legalMoves(state, color) {
    color = color || state.turn;
    if (state.winner) return [];
    return pseudoMoves(state, color).filter(function (m) {
      return !inCheck(applyToBoard(state.board, m), color);
    });
  }

  function insufficientMaterial(board) {
    var rest = board.filter(Boolean);
    if (rest.some(function (p) { return 'pqr'.indexOf(p.type) >= 0; })) return false;
    var minors = rest.filter(function (p) { return p.type === 'b' || p.type === 'n'; });
    if (minors.length <= 1) return true;
    if (minors.length === 2 && minors.every(function (p) { return p.type === 'b'; }) &&
        minors[0].color !== minors[1].color) {
      var squares = [];
      board.forEach(function (p, i) { if (p && p.type === 'b') squares.push((fileOf(i) + rankOf(i)) % 2); });
      return squares[0] === squares[1];
    }
    return false;
  }

  function moveToSan(state, move) {
    var piece = state.board[move.from];
    if (!piece) return '';
    if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';
    var san = '';
    var isCapture = !!state.board[move.to] || !!move.enPassant;
    if (piece.type === 'p') {
      if (isCapture) san += FILES[fileOf(move.from)] + 'x';
      san += squareName(move.to);
      if (move.promotion) san += '=' + move.promotion.toUpperCase();
    } else {
      san += piece.type.toUpperCase().replace('N', 'N');
      var others = legalMoves(state, piece.color).filter(function (m) {
        return m.to === move.to && m.from !== move.from &&
          state.board[m.from] && state.board[m.from].type === piece.type;
      });
      if (others.length) {
        var sameFile = others.some(function (m) { return fileOf(m.from) === fileOf(move.from); });
        san += sameFile ? String(8 - rankOf(move.from)) : FILES[fileOf(move.from)];
      }
      if (isCapture) san += 'x';
      san += squareName(move.to);
    }
    return san;
  }

  function applyMove(state, move) {
    if (!move || typeof move.from !== 'number' || typeof move.to !== 'number') {
      throw new Error('不正な手です');
    }
    var legal = legalMoves(state, state.turn);
    var found = null;
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      if (m.from === move.from && m.to === move.to) {
        if (m.promotion) {
          if ((move.promotion || 'q') === m.promotion) { found = m; break; }
        } else { found = m; break; }
      }
    }
    if (!found) throw new Error('その手は指せません: ' + squareName(move.from) + '-' + squareName(move.to));

    var san = moveToSan(state, found);
    var next = cloneState(state);
    var piece = next.board[found.from];
    var captured = found.enPassant
      ? next.board[idx(fileOf(found.to), rankOf(found.from))]
      : next.board[found.to];
    var events = [{ type: 'move', move: Object.assign({}, found), piece: piece.type, color: piece.color }];
    if (captured) events.push({ type: 'capture', piece: captured.type, color: captured.color, square: found.to });
    if (found.castle) events.push({ type: 'castle', side: found.castle });
    if (found.promotion) events.push({ type: 'promotion', piece: found.promotion });
    if (found.enPassant) events.push({ type: 'enPassant' });

    next.board = applyToBoard(next.board, found);
    if (piece.type === 'k') {
      next.castling[piece.color + 'K'] = false;
      next.castling[piece.color + 'Q'] = false;
    }
    [[63, 'wK'], [56, 'wQ'], [7, 'bK'], [0, 'bQ']].forEach(function (pair) {
      if (found.from === pair[0] || found.to === pair[0]) next.castling[pair[1]] = false;
    });
    next.enPassant = (piece.type === 'p' && Math.abs(found.to - found.from) === 16)
      ? (found.from + found.to) / 2 : null;
    next.halfmove = (piece.type === 'p' || captured) ? 0 : next.halfmove + 1;
    if (piece.color === 'b') next.fullmove++;
    next.turn = opp(piece.color);
    next.check = inCheck(next.board, next.turn);
    var replies = legalMoves(next, next.turn);
    if (replies.length === 0) {
      if (next.check) {
        next.winner = piece.color;
        events.push({ type: 'checkmate', winner: piece.color });
        san += '#';
      } else {
        next.winner = 'draw';
        events.push({ type: 'stalemate' });
      }
    } else if (next.halfmove >= 100) {
      next.winner = 'draw';
      events.push({ type: 'draw', reason: 'fifty' });
    } else if (insufficientMaterial(next.board)) {
      next.winner = 'draw';
      events.push({ type: 'draw', reason: 'material' });
    } else if (next.check) {
      events.push({ type: 'check', color: next.turn });
      san += '+';
    }
    next.history.push({ move: Object.assign({}, found), san: san });
    return { state: next, events: events };
  }

  return {
    createGame: createGame,
    legalMoves: legalMoves,
    applyMove: applyMove,
    squareName: squareName,
    moveToSan: moveToSan,
    cloneState: cloneState,
    isAttacked: isAttacked,
    inCheck: inCheck
  };
});
