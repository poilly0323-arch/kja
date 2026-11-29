/* =========================================================
   games.js — 스페셜 스테이지: 오목 & 체스
   (엔진 + 화면을 함께 담당. 외부 라이브러리 없음)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- 작은 도우미 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function node(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function charName(cfg, idx) { return (cfg.names && cfg.names[idx]) || (idx === 0 ? '플레이어 1' : '플레이어 2'); }
  function nickName(cfg, idx) {
    try {
      var n = cfg.charNames && cfg.charNames[idx];
      if (n && String(n).trim()) return String(n).trim();
      return window.Chars.name(cfg.chars && cfg.chars[idx]);
    } catch (e) { return idx === 0 ? '모찌' : '코코'; }
  }
  function aiName(cfg) { return nickName(cfg, 1) + ' AI'; }
  function josaGa(name) {
    var s = String(name || '');
    if (!s) return s + '가';
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return s + ((c - 0xAC00) % 28 > 0 ? '이' : '가');
    return s + '가';
  }
  function charSvg(cfg, idx, mood) {
    try { return window.Chars.svg(cfg.chars[idx], mood); } catch (e) { return ''; }
  }

  /* =========================================================
     1. 오목
     ========================================================= */
  var ON = 15;
  var ODIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function omokWin(b, idx, p) {
    var x = idx % ON, y = Math.floor(idx / ON);
    for (var d = 0; d < 4; d++) {
      var dx = ODIRS[d][0], dy = ODIRS[d][1];
      var cells = [idx], cx, cy, s;
      for (s = 1; s >= -1; s -= 2) {
        cx = x + dx * s; cy = y + dy * s;
        while (cx >= 0 && cx < ON && cy >= 0 && cy < ON && b[cy * ON + cx] === p) {
          cells.push(cy * ON + cx);
          cx += dx * s; cy += dy * s;
        }
      }
      if (cells.length >= 5) return cells;
    }
    return null;
  }

  /* 한 방향 패턴 점수 (idx에 p를 둔다고 가정) */
  var PATTERNS = [
    ['11111', 10000000],
    ['011110', 1000000],
    ['011112', 120000], ['211110', 120000],
    ['11101', 110000], ['10111', 110000], ['11011', 110000],
    ['001110', 30000], ['011100', 30000], ['011010', 30000], ['010110', 30000],
    ['001100', 1200], ['001100', 1200],
    ['211100', 900], ['001112', 900], ['011000', 900], ['000110', 900],
    ['001010', 400], ['010100', 400],
    ['00100', 200]
  ];

  function omokDirScore(b, idx, dx, dy, p) {
    var x = idx % ON, y = Math.floor(idx / ON);
    var s = '';
    for (var k = -5; k <= 5; k++) {
      if (k === 0) { s += '1'; continue; }
      var cx = x + dx * k, cy = y + dy * k;
      if (cx < 0 || cx >= ON || cy < 0 || cy >= ON) { s += '2'; continue; }
      var v = b[cy * ON + cx];
      s += v === p ? '1' : (v === 0 ? '0' : '2');
    }
    var best = 0;
    for (var i = 0; i < PATTERNS.length; i++) {
      if (s.indexOf(PATTERNS[i][0]) >= 0) { best = PATTERNS[i][1]; break; }
    }
    if (!best) {
      var cnt = 1;
      for (var a = 1; a <= 4; a++) { if (x + dx * a >= 0 && x + dx * a < ON && y + dy * a >= 0 && y + dy * a < ON && b[(y + dy * a) * ON + (x + dx * a)] === p) cnt++; else break; }
      for (var q = 1; q <= 4; q++) { if (x - dx * q >= 0 && x - dx * q < ON && y - dy * q >= 0 && y - dy * q < ON && b[(y - dy * q) * ON + (x - dx * q)] === p) cnt++; else break; }
      best = cnt >= 3 ? 60 : (cnt === 2 ? 20 : 5);
    }
    return best;
  }

  function omokPoint(b, idx, p) {
    var total = 0;
    for (var d = 0; d < 4; d++) total += omokDirScore(b, idx, ODIRS[d][0], ODIRS[d][1], p);
    return total;
  }

  function omokNear(b, idx) {
    var x = idx % ON, y = Math.floor(idx / ON);
    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) {
        var cx = x + dx, cy = y + dy;
        if (cx >= 0 && cx < ON && cy >= 0 && cy < ON && b[cy * ON + cx]) return true;
      }
    }
    return false;
  }

  function omokAI(st) {
    var b = st.b, me = 2, op = 1;
    var cands = [];
    for (var i = 0; i < ON * ON; i++) {
      if (b[i] === 0 && omokNear(b, i)) cands.push(i);
    }
    if (!cands.length) return 7 * ON + 7;

    var k;
    /* 1) 이길 수 있는 자리 */
    for (k = 0; k < cands.length; k++) {
      var c1 = cands[k];
      b[c1] = me;
      var w = omokWin(b, c1, me);
      b[c1] = 0;
      if (w) return c1;
    }
    /* 2) 상대가 이길 자리는 막기 */
    for (k = 0; k < cands.length; k++) {
      var c2 = cands[k];
      b[c2] = op;
      var w2 = omokWin(b, c2, op);
      b[c2] = 0;
      if (w2) return c2;
    }
    /* 3) 점수로 고르기 */
    var best = null, bestScore = -1;
    for (k = 0; k < cands.length; k++) {
      var c = cands[k];
      var atk = omokPoint(b, c, me);
      var def = omokPoint(b, c, op);
      var cx = c % ON, cy = Math.floor(c / ON);
      var center = 10 - Math.abs(7 - cx) - Math.abs(7 - cy);
      var sc = atk * 1.15 + def * 1.0 + center + Math.random() * 3;
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return best == null ? 112 : best;
  }

  function omokNew(aiMode) {
    return {
      b: new Array(ON * ON).fill(0),
      h: [],
      turn: 1,
      over: false,
      winCells: null,
      last: -1,
      aiMode: !!aiMode,
      started: false
    };
  }

  var OmokUI = {
    open: function (root, cfg) {
      var st = omokNew(cfg.mode === 'ai');
      var api = {};

      root.innerHTML = '' +
        '<div class="game-wrap">' +
        '  <div class="game-top">' +
        '    <button class="btn-ghost btn-sm" data-o="exit">← 나가기</button>' +
        '    <div class="seg" role="group" aria-label="대전 방식">' +
        '      <button class="seg-btn' + (st.aiMode ? '' : ' on') + '" data-o="mode" data-mode="duo">번갈아</button>' +
        '      <button class="seg-btn' + (st.aiMode ? ' on' : '') + '" data-o="mode" data-mode="ai">' + esc(aiName(cfg)) + '</button>' +
        '    </div>' +
        '    <button class="btn-ghost btn-sm" data-o="restart">↺ 다시</button>' +
        '  </div>' +
        '  <div class="game-players" id="omokPlayers"></div>' +
        '  <div class="omok-board-wrap"><div class="omok-board" id="omokBoard"></div></div>' +
        '  <div class="game-status" id="omokStatus"></div>' +
        '  <div class="game-actions">' +
        '    <button class="btn-line" data-o="undo">무르기</button>' +
        '    <button class="btn-gold" data-o="hint">도움말</button>' +
        '  </div>' +
        '  <div class="game-note">가로·세로·대각선 5개를 먼저 이으면 승리예요. 마지막에 둔 돌에는 표시가 생겨요.</div>' +
        '</div>';

      var boardEl = $('#omokBoard', root);
      var statusEl = $('#omokStatus', root);
      var playersEl = $('#omokPlayers', root);

      function playerChip(idx, mood) {
        var active = (st.turn === idx + 1) && !st.over;
        return '<div class="gp' + (active ? ' on' : '') + ' ' + (idx === 0 ? 'side-a' : 'side-b') + '">' +
          '<div class="gp-ava">' + charSvg(cfg, idx, active ? 'happy' : 'idle') + '</div>' +
          '<div class="gp-txt"><b>' + esc(charName(cfg, idx)) + '</b><span>' + esc(nickName(cfg, idx)) + ' · ' +
          (idx === 0 ? '검은 돌' : (st.aiMode ? '흰 돌 · AI' : '흰 돌')) + '</span></div>' +
          '<i class="stone stone-' + (idx === 0 ? 'b' : 'w') + '"></i>' +
          '</div>';
      }

      function render() {
        var html = '';
        for (var i = 0; i < ON * ON; i++) {
          var cls = 'ocell';
          var v = st.b[i];
          var inner = '';
          if (v) {
            inner += '<i class="stone stone-' + (v === 1 ? 'b' : 'w') + '"></i>';
            if (st.last === i) inner += '<i class="stone-last"></i>';
            if (st.winCells && st.winCells.indexOf(i) >= 0) inner += '<i class="stone-win"></i>';
          }
          html += '<button class="' + cls + '" data-i="' + i + '" aria-label="' +
            (Math.floor(i / ON) + 1) + '줄 ' + (i % ON + 1) + '칸' + (v ? (v === 1 ? ' 검은 돌' : ' 흰 돌') : ' 비어 있음') + '">' + inner + '</button>';
        }
        boardEl.innerHTML = html;
        playersEl.innerHTML = playerChip(0) + playerChip(1);
        if (st.over) {
          var txt = st.winner ? (esc(charName(cfg, st.winner - 1)) + ' 승리! 🎉') : '무승부예요';
          statusEl.innerHTML = '<span class="status-big">' + txt + '</span>';
        } else {
          var who = st.turn === 1 ? charName(cfg, 0) : (st.aiMode ? aiName(cfg) : charName(cfg, 1));
          var moodTxt = st.h.length ? '' : ' — 먼저 두는 사람은 ' + esc(charName(cfg, 0)) + '!';
          statusEl.innerHTML = '<b>' + esc(who) + '</b> 차례' + moodTxt;
        }
      }

      function finish(winnerIdx) {
        st.over = true;
        st.winner = winnerIdx;
        render();
        if (cfg.onResult) cfg.onResult('omok', winnerIdx, st.aiMode);
      }

      function place(i) {
        if (st.over || st.b[i]) return false;
        st.b[i] = st.turn;
        st.h.push({ i: i, p: st.turn });
        st.last = i;
        st.started = true;
        var win = omokWin(st.b, i, st.turn);
        if (win) { st.winCells = win; finish(st.turn); return true; }
        if (st.h.length >= ON * ON) { finish(0); return true; }
        st.turn = st.turn === 1 ? 2 : 1;
        render();
        return true;
      }

      function aiTurn() {
        if (st.over || st.turn !== 2 || !st.aiMode) return;
        statusEl.innerHTML = '<b>' + esc(aiName(cfg)) + '</b>가 고민 중<span class="dots"></span>';
        setTimeout(function () {
          if (st.over) return;
          var mv = omokAI(st);
          place(mv);
        }, 320);
      }

      boardEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.ocell') : null;
        if (!btn) return;
        if (st.over) return;
        if (st.aiMode && st.turn === 2) return;
        var i = parseInt(btn.getAttribute('data-i'), 10);
        if (place(i) && st.aiMode && !st.over) aiTurn();
      });

      root.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-o]') : null;
        if (!t) return;
        var act = t.getAttribute('data-o');
        if (act === 'exit') { if (cfg.onExit) cfg.onExit(); }
        else if (act === 'restart') {
          st = omokNew(st.aiMode); render();
        }
        else if (act === 'mode') {
          var mode = t.getAttribute('data-mode');
          if ((mode === 'ai') !== st.aiMode) {
            st = omokNew(mode === 'ai'); render();
          }
        }
        else if (act === 'undo') {
          if (!st.h.length) return;
          st.over = false; st.winCells = null; st.winner = null;
          var back = st.aiMode ? 2 : 1;
          for (var k = 0; k < back && st.h.length; k++) {
            var mv = st.h.pop();
            st.b[mv.i] = 0;
          }
          st.last = st.h.length ? st.h[st.h.length - 1].i : -1;
          st.turn = st.h.length % 2 === 0 ? 1 : 2;
          render();
        }
        else if (act === 'hint') {
          showToast('5개를 먼저 이으면 승리! 대각선도 가능해요 🐾');
        }
      });

      render();
      api.destroy = function () { root.innerHTML = ''; };
      return api;
    }
  };

  /* =========================================================
     2. 체스
     ========================================================= */
  var CVAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var PST_P = [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0
  ];
  var PST_N = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50
  ];
  var PST_B = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20
  ];
  var PST_R = [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0
  ];
  var PST_K = [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20
  ];

  function idxRC(i) { return [i >> 3, i & 7]; }
  function rcIdx(r, c) { return r * 8 + c; }
  function inside(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

  function chessNew() {
    var b = new Array(64).fill(null);
    var back = 'rnbqkbnr';
    for (var c = 0; c < 8; c++) {
      b[c] = 'b' + back.charAt(c);
      b[8 + c] = 'bp';
      b[48 + c] = 'wp';
      b[56 + c] = 'w' + back.charAt(c);
    }
    return { b: b, turn: 'w', cast: { wk: true, wq: true, bk: true, bq: true }, ep: -1, half: 0, full: 1, h: [] };
  }

  function other(color) { return color === 'w' ? 'b' : 'w'; }

  function mk(from, to, p, cap, fl) {
    return { from: from, to: to, p: p, cap: cap || null, fl: fl || {} };
  }

  function pushPawn(ms, from, to, p, promoRow, nr) {
    if (nr === promoRow) ms.push(mk(from, to, p, null, { promo: 'q' }));
    else ms.push(mk(from, to, p, null, {}));
  }

  function genPseudo(st, color) {
    var ms = [], b = st.b;
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (!p || p.charAt(0) !== color) continue;
      var t = p.charAt(1);
      var rc = idxRC(i), r = rc[0], c = rc[1];
      var d, k, nr, nc, to, q;

      if (t === 'p') {
        d = color === 'w' ? -1 : 1;
        var startRow = color === 'w' ? 6 : 1;
        var promoRow = color === 'w' ? 0 : 7;
        nr = r + d;
        if (inside(nr, c) && !b[rcIdx(nr, c)]) {
          var one = rcIdx(nr, c);
          if (nr === promoRow) ms.push(mk(i, one, p, null, { promo: 'q' }));
          else ms.push(mk(i, one, p, null, {}));
          var nr2 = r + 2 * d;
          if (r === startRow && inside(nr2, c) && !b[rcIdx(nr2, c)]) {
            ms.push(mk(i, rcIdx(nr2, c), p, null, { dbl: true }));
          }
        }
        for (k = -1; k <= 1; k += 2) {
          nr = r + d; nc = c + k;
          if (!inside(nr, nc)) continue;
          to = rcIdx(nr, nc);
          if (b[to] && b[to].charAt(0) !== color) {
            if (nr === promoRow) ms.push(mk(i, to, p, b[to], { promo: 'q' }));
            else ms.push(mk(i, to, p, b[to], {}));
          } else if (!b[to] && st.ep === to) {
            ms.push(mk(i, to, p, null, { ep: true }));
          }
        }
      }
      else if (t === 'n' || t === 'k') {
        var offs = t === 'n'
          ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
          : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (q = 0; q < offs.length; q++) {
          nr = r + offs[q][0]; nc = c + offs[q][1];
          if (!inside(nr, nc)) continue;
          to = rcIdx(nr, nc);
          if (!b[to]) ms.push(mk(i, to, p, null, {}));
          else if (b[to].charAt(0) !== color) ms.push(mk(i, to, p, b[to], {}));
        }
        if (t === 'k') {
          /* 캐슬링 */
          if (color === 'w' && i === 60) {
            if (st.cast.wk && b[63] === 'wr' && !b[61] && !b[62] &&
              !isAttacked(st, 60, 'b') && !isAttacked(st, 61, 'b') && !isAttacked(st, 62, 'b')) {
              ms.push(mk(60, 62, p, null, { castle: 'k' }));
            }
            if (st.cast.wq && b[56] === 'wr' && !b[59] && !b[58] && !b[57] &&
              !isAttacked(st, 60, 'b') && !isAttacked(st, 59, 'b') && !isAttacked(st, 58, 'b')) {
              ms.push(mk(60, 58, p, null, { castle: 'q' }));
            }
          } else if (color === 'b' && i === 4) {
            if (st.cast.bk && b[7] === 'br' && !b[5] && !b[6] &&
              !isAttacked(st, 4, 'w') && !isAttacked(st, 5, 'w') && !isAttacked(st, 6, 'w')) {
              ms.push(mk(4, 6, p, null, { castle: 'k' }));
            }
            if (st.cast.bq && b[0] === 'br' && !b[3] && !b[2] && !b[1] &&
              !isAttacked(st, 4, 'w') && !isAttacked(st, 3, 'w') && !isAttacked(st, 2, 'w')) {
              ms.push(mk(4, 2, p, null, { castle: 'q' }));
            }
          }
        }
      }
      else {
        var dirs = [];
        if (t === 'b' || t === 'q') dirs = dirs.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
        if (t === 'r' || t === 'q') dirs = dirs.concat([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        for (q = 0; q < dirs.length; q++) {
          nr = r + dirs[q][0]; nc = c + dirs[q][1];
          while (inside(nr, nc)) {
            to = rcIdx(nr, nc);
            if (!b[to]) ms.push(mk(i, to, p, null, {}));
            else {
              if (b[to].charAt(0) !== color) ms.push(mk(i, to, p, b[to], {}));
              break;
            }
            nr += dirs[q][0]; nc += dirs[q][1];
          }
        }
      }
    }
    return ms;
  }

  function isAttacked(st, sq, by) {
    var b = st.b, rc = idxRC(sq), r = rc[0], c = rc[1], k, nr, nc;
    /* 폰 */
    var pd = by === 'w' ? 1 : -1;
    for (k = -1; k <= 1; k += 2) {
      nr = r + pd; nc = c + k;
      if (inside(nr, nc) && b[rcIdx(nr, nc)] === by + 'p') return true;
    }
    /* 나이트 */
    var kn = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
    for (k = 0; k < 8; k++) {
      nr = r + kn[k][0]; nc = c + kn[k][1];
      if (inside(nr, nc) && b[rcIdx(nr, nc)] === by + 'n') return true;
    }
    /* 킹 */
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        nr = r + dr; nc = c + dc;
        if (inside(nr, nc) && b[rcIdx(nr, nc)] === by + 'k') return true;
      }
    }
    /* 슬라이딩 */
    var rays = [[1, 0, 'r'], [-1, 0, 'r'], [0, 1, 'r'], [0, -1, 'r'],
      [1, 1, 'b'], [1, -1, 'b'], [-1, 1, 'b'], [-1, -1, 'b']];
    for (k = 0; k < rays.length; k++) {
      nr = r + rays[k][0]; nc = c + rays[k][1];
      while (inside(nr, nc)) {
        var pp = b[rcIdx(nr, nc)];
        if (pp) {
          if (pp.charAt(0) === by) {
            var tt = pp.charAt(1);
            if (tt === 'q' || tt === rays[k][2]) return true;
          }
          break;
        }
        nr += rays[k][0]; nc += rays[k][1];
      }
    }
    return false;
  }

  function kingSq(st, color) {
    var k = color + 'k';
    for (var i = 0; i < 64; i++) if (st.b[i] === k) return i;
    return -1;
  }

  function inCheck(st, color) {
    var k = kingSq(st, color);
    if (k < 0) return true;
    return isAttacked(st, k, other(color));
  }

  function applyMove(st, mv) {
    var b = st.b.slice();
    var cast = { wk: st.cast.wk, wq: st.cast.wq, bk: st.cast.bk, bq: st.cast.bq };
    var p = mv.p, color = p.charAt(0), t = p.charAt(1);
    b[mv.from] = null;
    b[mv.to] = mv.fl.promo ? color + 'q' : p;
    if (mv.fl.ep) {
      b[color === 'w' ? mv.to + 8 : mv.to - 8] = null;
    }
    if (mv.fl.castle === 'k') { b[mv.to - 1] = b[mv.to + 1]; b[mv.to + 1] = null; }
    if (mv.fl.castle === 'q') { b[mv.to + 1] = b[mv.to - 2]; b[mv.to - 2] = null; }
    if (t === 'k') {
      if (color === 'w') { cast.wk = false; cast.wq = false; } else { cast.bk = false; cast.bq = false; }
    }
    if (t === 'r') {
      if (mv.from === 56) cast.wq = false;
      if (mv.from === 63) cast.wk = false;
      if (mv.from === 0) cast.bq = false;
      if (mv.from === 7) cast.bk = false;
    }
    if (mv.to === 56) cast.wq = false;
    if (mv.to === 63) cast.wk = false;
    if (mv.to === 0) cast.bq = false;
    if (mv.to === 7) cast.bk = false;
    var ep = mv.fl.dbl ? (color === 'w' ? mv.from - 8 : mv.from + 8) : -1;
    var captured = mv.cap || mv.fl.ep;
    return {
      b: b,
      turn: other(color),
      cast: cast,
      ep: ep,
      half: (t === 'p' || captured) ? 0 : st.half + 1,
      full: st.full + (color === 'b' ? 1 : 0),
      h: st.h
    };
  }

  function legalMoves(st) {
    var color = st.turn, out = [], ps = genPseudo(st, color);
    for (var i = 0; i < ps.length; i++) {
      var n = applyMove(st, ps[i]);
      if (!inCheck(n, color)) out.push(ps[i]);
    }
    return out;
  }

  function insufficientMaterial(st) {
    var counts = {}, pieces = [];
    for (var i = 0; i < 64; i++) {
      var p = st.b[i];
      if (!p || p.charAt(1) === 'k') continue;
      pieces.push(p);
    }
    if (!pieces.length) return true;
    if (pieces.length === 1 && (pieces[0].charAt(1) === 'b' || pieces[0].charAt(1) === 'n')) return true;
    return false;
  }

  function statusOf(st) {
    var lm = legalMoves(st);
    var chk = inCheck(st, st.turn);
    if (!lm.length) {
      if (chk) return { over: true, winner: other(st.turn), reason: 'checkmate', check: true };
      return { over: true, winner: null, reason: 'stalemate', check: false };
    }
    if (st.half >= 100) return { over: true, winner: null, reason: 'fifty', check: chk };
    if (insufficientMaterial(st)) return { over: true, winner: null, reason: 'material', check: chk };
    return { over: false, check: chk, moves: lm };
  }

  function evaluate(st) {
    var score = 0;
    for (var i = 0; i < 64; i++) {
      var p = st.b[i];
      if (!p) continue;
      var color = p.charAt(0), t = p.charAt(1);
      var v = CVAL[t] || 0;
      var idx = color === 'w' ? i : (63 - i);
      if (t === 'p') v += PST_P[idx];
      else if (t === 'n') v += PST_N[idx];
      else if (t === 'b') v += PST_B[idx];
      else if (t === 'r') v += PST_R[idx];
      else if (t === 'k') v += PST_K[idx];
      else if (t === 'q') v += 0;
      score += color === 'w' ? v : -v;
    }
    return score;
  }

  function orderMoves(ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      var s = 0;
      if (m.cap) s += 10 * (CVAL[m.cap.charAt(1)] || 0) - (CVAL[m.p.charAt(1)] || 0);
      if (m.fl.promo) s += 800;
      if (m.fl.castle) s += 30;
      m._s = s;
    }
    ms.sort(function (a, b) { return b._s - a._s; });
    return ms;
  }

  var NODES = 0;
  function search(st, depth, alpha, beta) {
    NODES++;
    if (depth === 0) {
      var e = evaluate(st);
      return st.turn === 'w' ? e : -e;
    }
    var ms = legalMoves(st);
    if (!ms.length) return inCheck(st, st.turn) ? -99000 + (10 - depth) : 0;
    orderMoves(ms);
    var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var n = applyMove(st, ms[i]);
      var sc = -search(n, depth - 1, -beta, -alpha);
      if (sc > best) best = sc;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function chessAI(st, depth) {
    depth = depth || 3;
    var ms = legalMoves(st);
    if (!ms.length) return null;
    orderMoves(ms);
    var best = null, bestScore = -Infinity;
    var alpha = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var n = applyMove(st, ms[i]);
      var sc = -search(n, depth - 1, -Infinity, -alpha);
      if (sc > bestScore) { bestScore = sc; best = ms[i]; }
      if (sc > alpha) alpha = sc;
    }
    return best;
  }

  var GLYPH = {
    w: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
  };
  var KOREAN_P = { k: '킹', q: '퀸', r: '룩', b: '비숍', n: '나이트', p: '폰' };

  var ChessUI = {
    open: function (root, cfg) {
      var aiMode = cfg.mode === 'ai';
      var st = chessNew();
      var sel = -1;
      var legal = [];
      var lastMove = null;
      var overInfo = null;
      var thinking = false;
      var hist = [];
      var api = {};

      function humanTurn(color) {
        return !aiMode || color === 'w';
      }

      root.innerHTML = '' +
        '<div class="game-wrap">' +
        '  <div class="game-top">' +
        '    <button class="btn-ghost btn-sm" data-c="exit">← 나가기</button>' +
        '    <div class="seg" role="group" aria-label="대전 방식">' +
        '      <button class="seg-btn' + (aiMode ? '' : ' on') + '" data-c="mode" data-mode="duo">번갈아</button>' +
        '      <button class="seg-btn' + (aiMode ? ' on' : '') + '" data-c="mode" data-mode="ai">' + esc(aiName(cfg)) + '</button>' +
        '    </div>' +
        '    <button class="btn-ghost btn-sm" data-c="restart">↺ 다시</button>' +
        '  </div>' +
        '  <div class="chess-topinfo" id="chessInfo"></div>' +
        '  <div class="chess-captured" id="chessCapTop"></div>' +
        '  <div class="chess-board-wrap"><div class="chess-board" id="chessBoard"></div></div>' +
        '  <div class="chess-captured" id="chessCapBot"></div>' +
        '  <div class="game-status" id="chessStatus"></div>' +
        '  <div class="game-actions">' +
        '    <button class="btn-line" data-c="undo">무르기</button>' +
        '    <button class="btn-gold" data-c="tip">도움말</button>' +
        '  </div>' +
        '  <div class="game-note">기물을 누르면 갈 수 있는 칸이 표시돼요. 폰이 끝 줄에 닿으면 자동으로 퀸이 돼요.</div>' +
        '</div>';

      var boardEl = $('#chessBoard', root);
      var statusEl = $('#chessStatus', root);
      var infoEl = $('#chessInfo', root);
      var capTopEl = $('#chessCapTop', root);
      var capBotEl = $('#chessCapBot', root);

      function sqName(i) {
        var rc = idxRC(i);
        return 'abcdefgh'.charAt(rc[1]) + (8 - rc[0]);
      }

      function capturedList() {
        var start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
        var now = { w: { p: 0, n: 0, b: 0, r: 0, q: 1 }, b: { p: 0, n: 0, b: 0, r: 0, q: 1 } };
        for (var i = 0; i < 64; i++) {
          var p = st.b[i];
          if (!p) continue;
          var c = p.charAt(0), t = p.charAt(1);
          if (now[c][t] != null) now[c][t]++;
        }
        var lost = { w: [], b: [] };
        ['p', 'n', 'b', 'r', 'q'].forEach(function (t) {
          var wl = start[t] - now.w[t];
          var bl = start[t] - now.b[t];
          for (var k = 0; k < wl; k++) lost.w.push(t);
          for (var j = 0; j < bl; j++) lost.b.push(t);
        });
        return lost;
      }

      function capRow(lost, color) {
        if (!lost[color].length) return '<span class="cap-empty">—</span>';
        return lost[color].map(function (t) {
          return '<span class="cap-p ' + (color === 'w' ? 'white' : 'black') + '">' + GLYPH[color][t] + '</span>';
        }).join('');
      }

      function render() {
        var html = '';
        for (var i = 0; i < 64; i++) {
          var rc = idxRC(i), r = rc[0], c = rc[1];
          var light = (r + c) % 2 === 0;
          var cls = 'csq ' + (light ? 'light' : 'dark');
          if (sel === i) cls += ' sel';
          if (lastMove && (lastMove.from === i || lastMove.to === i)) cls += ' last';
          var p = st.b[i];
          var target = null;
          for (var k = 0; k < legal.length; k++) {
            if (legal[k].from === sel && legal[k].to === i) { target = legal[k]; break; }
          }
          if (target) cls += p ? ' can-cap' : ' can-move';
          if (overInfo && overInfo.reason === 'checkmate' && p === st.turn + 'k') cls += ' mate';
          else if (!overInfo || !overInfo.over) { if (p === st.turn + 'k' && inCheck(st, st.turn)) cls += ' check'; }
          var inner = '';
          if (p) {
            var color = p.charAt(0);
            inner = '<span class="cpiece ' + (color === 'w' ? 'white' : 'black') + '">' + GLYPH[color][p.charAt(1)] + '</span>';
          }
          if (target && !p) inner += '<span class="move-dot"></span>';
          if (c === 0) inner += '<span class="coord rank">' + (8 - r) + '</span>';
          if (r === 7) inner += '<span class="coord file">' + 'abcdefgh'.charAt(c) + '</span>';
          html += '<button class="' + cls + '" data-i="' + i + '" aria-label="' + sqName(i) + (p ? ' ' + (p.charAt(0) === 'w' ? '백' : '흑') + KOREAN_P[p.charAt(1)] : ' 빈 칸') + '">' + inner + '</button>';
        }
        boardEl.innerHTML = html;

        var lost = capturedList();
        capTopEl.innerHTML = '<span class="cap-label">' + esc(josaGa(charName(cfg, 1))) + ' 잡은 기물</span>' + capRow(lost, 'w');
        capBotEl.innerHTML = '<span class="cap-label">' + esc(josaGa(charName(cfg, 0))) + ' 잡은 기물</span>' + capRow(lost, 'b');

        infoEl.innerHTML = '' +
          '<div class="gp' + (st.turn === 'w' && !overInfo ? ' on' : '') + '">' +
          '<div class="gp-ava">' + charSvg(cfg, 0, st.turn === 'w' && !overInfo ? 'happy' : 'idle') + '</div>' +
          '<div class="gp-txt"><b>' + esc(charName(cfg, 0)) + '</b><span>' + esc(nickName(cfg, 0)) + ' · 백 · ' + (aiMode ? '나' : '선수') + '</span></div>' +
          '</div>' +
          '<div class="vs">vs</div>' +
          '<div class="gp' + (st.turn === 'b' && !overInfo ? ' on' : '') + '">' +
          '<div class="gp-ava">' + charSvg(cfg, 1, st.turn === 'b' && !overInfo ? 'happy' : 'idle') + '</div>' +
          '<div class="gp-txt"><b>' + esc(charName(cfg, 1)) + '</b><span>' + esc(nickName(cfg, 1)) + ' · 흑 · ' + (aiMode ? 'AI' : '후수') + '</span></div>' +
          '</div>';

        if (overInfo) {
          var msg;
          if (overInfo.winner) msg = '<span class="status-big">' + esc(charName(cfg, overInfo.winner === 'w' ? 0 : 1)) + ' 승리! 🎉</span>' +
            '<span class="status-sub">' + (overInfo.reason === 'checkmate' ? '체크메이트' : '기권승') + '</span>';
          else msg = '<span class="status-big">무승부 🤝</span><span class="status-sub">' +
            (overInfo.reason === 'stalemate' ? '스테일메이트' : overInfo.reason === 'fifty' ? '50수 규칙' : '기물 부족') + '</span>';
          statusEl.innerHTML = msg;
        } else if (thinking) {
          statusEl.innerHTML = '<b>' + esc(aiName(cfg)) + '</b>가 생각 중<span class="dots"></span>';
        } else if (aiMode && st.turn === 'b') {
          statusEl.innerHTML = '<b>' + esc(aiName(cfg)) + '</b> 차례';
        } else {
          var who = st.turn === 'w' ? charName(cfg, 0) : charName(cfg, 1);
          statusEl.innerHTML = '<b>' + esc(who) + '</b> 차례' + (inCheck(st, st.turn) ? ' <span class="chk-badge">체크!</span>' : '');
        }
      }

      function doMove(mv) {
        hist.push({ st: st, last: lastMove });
        st = applyMove(st, mv);
        lastMove = { from: mv.from, to: mv.to };
        sel = -1; legal = [];
        var s = statusOf(st);
        if (s.over) {
          overInfo = s;
          render();
          if (cfg.onResult) cfg.onResult('chess', s.winner === 'w' ? 0 : (s.winner === 'b' ? 1 : null), aiMode);
        } else {
          overInfo = null;
          render();
        }
      }

      function aiMove() {
        if (overInfo || st.turn !== 'b' || !aiMode) return;
        thinking = true;
        render();
        setTimeout(function () {
          var mv = null;
          try { mv = chessAI(st, 3); } catch (err) { mv = null; }
          thinking = false;
          if (!mv) {
            var s = statusOf(st);
            overInfo = s.over ? s : { over: true, winner: 'w', reason: 'resign' };
            render();
            return;
          }
          doMove(mv);
        }, 260);
      }

      boardEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.csq') : null;
        if (!btn) return;
        if (overInfo || thinking) return;
        if (!humanTurn(st.turn)) return;
        var i = parseInt(btn.getAttribute('data-i'), 10);
        var p = st.b[i];

        if (sel >= 0) {
          var chosen = null;
          for (var k = 0; k < legal.length; k++) {
            if (legal[k].to === i) { chosen = legal[k]; break; }
          }
          if (chosen) {
            doMove(chosen);
            aiMove();
            return;
          }
        }
        if (p && p.charAt(0) === st.turn) {
          sel = i;
          legal = legalMoves(st).filter(function (m) { return m.from === i; });
        } else {
          sel = -1; legal = [];
        }
        render();
      });

      root.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-c]') : null;
        if (!t) return;
        var act = t.getAttribute('data-c');
        if (act === 'exit') { if (cfg.onExit) cfg.onExit(); }
        else if (act === 'restart') {
          st = chessNew(); sel = -1; legal = []; lastMove = null; overInfo = null; hist = []; thinking = false;
          render();
        }
        else if (act === 'mode') {
          var mode = t.getAttribute('data-mode');
          if ((mode === 'ai') !== aiMode) {
            aiMode = mode === 'ai';
            st = chessNew(); sel = -1; legal = []; lastMove = null; overInfo = null; hist = []; thinking = false;
            render();
          }
        }
        else if (act === 'undo') {
          if (!hist.length || thinking) return;
          var back = aiMode ? 2 : 1;
          for (var k = 0; k < back && hist.length; k++) {
            var prev = hist.pop();
            st = prev.st; lastMove = prev.last;
          }
          sel = -1; legal = []; overInfo = null;
          render();
        }
        else if (act === 'tip') {
          showToast('기물을 누르면 갈 수 있는 칸이 점으로 보여요. 체크메이트를 노려 보세요! ♟️');
        }
      });

      render();
      api.destroy = function () { root.innerHTML = ''; };
      return api;
    }
  };

  /* =========================================================
     3. 토스트 (게임 화면 공용)
     ========================================================= */
  function showToast(msg) {
    var box = document.getElementById('toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toast';
      document.body.appendChild(box);
    }
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { box.classList.remove('show'); }, 2600);
  }

  window.OmokGame = OmokUI;
  window.ChessGame = ChessUI;
  window.showToast = showToast;
  /* 테스트용 노출 */
  window.__engines = {
    chessNew: chessNew, legalMoves: legalMoves, applyMove: applyMove, statusOf: statusOf,
    genPseudo: genPseudo, inCheck: inCheck, chessAI: chessAI, evaluate: evaluate,
    omokNew: omokNew, omokWin: omokWin, omokAI: omokAI, omokPoint: omokPoint
  };
})();
