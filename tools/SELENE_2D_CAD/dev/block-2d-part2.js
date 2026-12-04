
  /* ---------- 自動再生デモ：題材 ---------- */
  async function nx2Tour(session, pts, addFn) {
    for (const p of pts) {
      if (!await nx2DemoGoTo(p[0], p[1], session)) return false;
      const c = nx2DemoClientOf(p[0], p[1]);
      nx2DemoRipple(c.x, c.y);
      if (!await nx2DemoSleep(260, session)) return false;
    }
    addFn();
    drawNow();
    return true;
  }
  function nx2RectStep(x, y, w, h) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('rect', sess)) return false;
        if (!await nx2DemoClick(x, y, sess)) return false;
        return nx2DemoClick(x + w, y + h, sess);
      },
      act: () => { nx2AddEnt(nx2EntRect(x, y, w, h)); }
    };
  }
  function nx2CircleStep(cx, cy, r) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('circle', sess)) return false;
        if (!await nx2DemoClick(cx, cy, sess)) return false;
        return nx2DemoClick(cx + r, cy, sess);
      },
      act: () => { nx2AddEnt(nx2EntCircle(cx, cy, r)); }
    };
  }
  function nx2DimStep(x1, y1, x2, y2, ox, oy, offset) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('dim', sess)) return false;
        if (!await nx2DemoClick(x1, y1, sess)) return false;
        if (!await nx2DemoClick(x2, y2, sess)) return false;
        return nx2DemoClick(ox, oy, sess);
      },
      act: () => { nx2AddEnt(nx2EntDim(x1, y1, x2, y2, offset)); }
    };
  }
  function nx2AddStep(pts, addFn) {
    return {
      ui: async (sess) => nx2Tour(sess, pts, addFn),
      act: () => { addFn(); }
    };
  }
  const NX2_DEMO_SCRIPTS = [
    {
      id: 'flange-intro', title: '入門：フランジを描く',
      steps: [
        { cap: '自動再生デモです。四角・円・寸法だけで、フランジ（円盤の部品）を描きます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '外形は160×100の四角です。「矩形」ツールを選んで、向かい合う2つの角をクリックします' }, nx2RectStep(0, 0, 160, 100)),
        Object.assign({ cap: '中心に直径60の円を描きます。「円」ツールで中心と半径をクリックします' }, nx2CircleStep(80, 50, 30)),
        Object.assign({ cap: 'ボルト穴を2つ描きます（直径12）' }, {
          ui: async (s) => {
            const a = nx2CircleStep(30, 25, 6); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(130, 25, 6); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntCircle(30, 25, 6)); nx2AddEnt(nx2EntCircle(130, 25, 6)); }
        }),
        Object.assign({ cap: '上のボルト穴2つです' }, {
          ui: async (s) => {
            const a = nx2CircleStep(30, 75, 6); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(130, 75, 6); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntCircle(30, 75, 6)); nx2AddEnt(nx2EntCircle(130, 75, 6)); }
        }),
        Object.assign({ cap: '中心線を引きます（赤い一点鎖線が中心線です）' }, nx2AddStep([[-10, 50], [170, 50], [80, -10], [80, 110]], () => {
          nx2AddEnt(nx2EntCenter(-10, 50, 170, 50));
          nx2AddEnt(nx2EntCenter(80, -10, 80, 110));
        })),
        Object.assign({ cap: '幅の寸法を入れます。「寸法」ツールで2点をクリックし、寸法線の位置をクリックします' }, nx2DimStep(0, 0, 160, 0, 80, -18, -18)),
        Object.assign({ cap: '高さの寸法を入れます' }, nx2DimStep(160, 0, 160, 100, 178, 50, -18)),
        { cap: '完成です。戻る／進むで見直したり、「ここから自分で作る」で続きを描いたりできます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      id: 'exam-shaft', title: '検定レベル機械1：段付き軸',
      steps: [
        { cap: 'CAD利用技術者検定1級レベルの練習課題です。段付き軸を、寸法を読みながら描きます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'まず中心線を引きます' }, nx2AddStep([[-15, 0], [140, 0]], () => { nx2AddEnt(nx2EntCenter(-15, 0, 140, 0)); })),
        Object.assign({ cap: '1段目：直径40・長さ50です。正面から見ると、幅50・高さ40の四角になります' }, nx2RectStep(0, -20, 50, 40)),
        Object.assign({ cap: '2段目：直径28・長さ45です' }, nx2RectStep(50, -14, 45, 28)),
        Object.assign({ cap: '3段目：直径20・長さ30です。全長は125になります' }, nx2RectStep(95, -10, 30, 20)),
        Object.assign({ cap: '各段の長さの寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, -20, 50, -20, 25, -34, -14); if (!await a.ui(s)) return false;
            const b = nx2DimStep(50, -14, 95, -14, 72, -28, -14); if (!await b.ui(s)) return false;
            const c = nx2DimStep(95, -10, 125, -10, 110, -24, -14); return c.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, -20, 50, -20, -14));
            nx2AddEnt(nx2EntDim(50, -14, 95, -14, -14));
            nx2AddEnt(nx2EntDim(95, -10, 125, -10, -14));
          }
        }),
        Object.assign({ cap: '直径の寸法を入れます（40は1段目の高さ方向で測ります）' }, nx2DimStep(0, -20, 0, 20, -14, 0, 14)),
        { cap: '完成です。検定では、寸法から形を読み取る力が問われます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      id: 'exam-bracket', title: '検定レベル機械2：L字ブラケット',
      steps: [
        { cap: '練習課題2つ目、L字ブラケットです。輪郭は「連続線」で一筆書きします', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '輪郭を描きます。幅120・高さ80・板の厚さ20です' }, nx2AddStep([[0, 0], [120, 0], [120, 20], [20, 20], [20, 80], [0, 80], [0, 0]], () => {
          nx2AddEnt({ id: window.uid(), type: 'polyline', layerId: '0', points: [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 20 }, { x: 20, y: 20 }, { x: 20, y: 80 }, { x: 0, y: 80 }], closed: true, lineType: 'continuous', lineWidth: 0.25 });
        })),
        Object.assign({ cap: '底の部分に穴（直径12）を開けます' }, nx2CircleStep(85, 10, 6)),
        Object.assign({ cap: '立っている部分にも穴を開けます' }, nx2CircleStep(10, 55, 6)),
        Object.assign({ cap: '幅と高さの寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 120, 0, 60, -16, -16); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 80, -16, 40, 16); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 120, 0, -16));
            nx2AddEnt(nx2EntDim(0, 0, 0, 80, 16));
          }
        }),
        Object.assign({ cap: '板の厚さ20の寸法を入れます' }, nx2DimStep(120, 0, 120, 20, 136, 10, -16)),
        { cap: '完成です', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      id: 'arch-room', title: '検定レベル建築1：部屋の平面図',
      steps: [
        { cap: '建築の平面図です。部屋の大きさは4000×3000（約7畳半）、壁の厚さは150です。単位はmmのまま描きます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '壁の外側を描きます' }, nx2RectStep(0, 0, 4000, 3000)),
        Object.assign({ cap: '壁の内側を描きます。この2本の線の間が壁です' }, nx2RectStep(150, 150, 3700, 2700)),
        Object.assign({ cap: 'ドアを描きます。下の壁に、幅900のドアです。葉（とびら）と、開く軌跡の円弧を描きます' }, nx2AddStep([[1000, 150], [1000, 1050]], () => {
          nx2AddEnt(nx2EntLine(1000, 150, 1000, 1050));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 1000, cy: 150, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
        })),
        Object.assign({ cap: '窓を描きます。上の壁に、幅1200の窓です。壁の中に線を2本足すと窓らしくなります' }, nx2AddStep([[1500, 2870], [2700, 2870]], () => {
          nx2AddEnt(nx2EntLine(1500, 2870, 2700, 2870));
          nx2AddEnt(nx2EntLine(1500, 2980, 2700, 2980));
          nx2AddEnt(nx2EntLine(1500, 2850, 1500, 3000));
          nx2AddEnt(nx2EntLine(2700, 2850, 2700, 3000));
        })),
        Object.assign({ cap: '寸法を入れます。幅4000と奥行き3000です' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 4000, 0, 2000, -450, -450); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 3000, -450, 1500, 450); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 4000, 0, -450));
            nx2AddEnt(nx2EntDim(0, 0, 0, 3000, 450));
          }
        }),
        Object.assign({ cap: '部屋の名前を書きます' }, nx2AddStep([[1750, 1400]], () => { nx2AddEnt(nx2EntText(1750, 1400, 250, 'リビング')); })),
        { cap: '完成です。平面図は「真上から見た形」を描くのが基本です', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      id: 'arch-house', title: '検定レベル建築2：住宅の平面図',
      steps: [
        { cap: '住宅の平面図です。8000×6000の中に、リビング・和室・玄関を配置します', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '外壁を描きます（外側と内側の2重線）' }, {
          ui: async (s) => {
            const a = nx2RectStep(0, 0, 8000, 6000); if (!await a.ui(s)) return false;
            const b = nx2RectStep(150, 150, 7700, 5700); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntRect(0, 0, 8000, 6000)); nx2AddEnt(nx2EntRect(150, 150, 7700, 5700)); }
        }),
        Object.assign({ cap: '間仕切り壁を入れます。縦の壁と横の壁で、部屋を分けます' }, nx2AddStep([[4000, 0], [4000, 3600]], () => {
          nx2AddEnt(nx2EntRect(3925, 150, 150, 3450));
          nx2AddEnt(nx2EntRect(4075, 3600, 3775, 150));
        })),
        Object.assign({ cap: '玄関ドア（右下）と、リビングのドアを描きます' }, nx2AddStep([[6900, 150], [6900, 1050]], () => {
          nx2AddEnt(nx2EntLine(6900, 150, 6900, 1050));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 6900, cy: 150, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
          nx2AddEnt(nx2EntLine(4075, 2400, 4975, 2400));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 4075, cy: 2400, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
        })),
        Object.assign({ cap: '窓を2か所に入れます' }, nx2AddStep([[1000, 5870], [3400, 5870]], () => {
          nx2AddEnt(nx2EntLine(1000, 5870, 3400, 5870));
          nx2AddEnt(nx2EntLine(1000, 5980, 3400, 5980));
          nx2AddEnt(nx2EntLine(5600, 5870, 7600, 5870));
          nx2AddEnt(nx2EntLine(5600, 5980, 7600, 5980));
        })),
        Object.assign({ cap: '部屋の名前を書きます' }, nx2AddStep([[1500, 4400]], () => {
          nx2AddEnt(nx2EntText(1300, 4400, 300, 'リビング'));
          nx2AddEnt(nx2EntText(5600, 1500, 300, '和室'));
          nx2AddEnt(nx2EntText(5800, 4400, 300, '玄関'));
        })),
        Object.assign({ cap: '外形の寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 8000, 0, 4000, -500, -500); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 6000, -500, 3000, 500); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 8000, 0, -500));
            nx2AddEnt(nx2EntDim(0, 0, 0, 6000, 500));
          }
        }),
        { cap: '完成です。この調子で、水まわりや階段を足していくと本格的な間取り図になります', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      id: 'drawing-set', title: '図面セット：全体図・部品図・パーツ一覧',
      steps: [
        { cap: '仕上げの題材です。シート機能で「全体図・部品図・パーツ一覧」を、1つの図面ファイルにまとめます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'シート1は全体図です。フランジの組立図を描きます' }, {
          ui: async (s) => {
            const a = nx2RectStep(0, 0, 160, 100); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(80, 50, 30); if (!await b.ui(s)) return false;
            const c = nx2CircleStep(30, 25, 6); if (!await c.ui(s)) return false;
            const d = nx2CircleStep(130, 75, 6); return d.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntRect(0, 0, 160, 100));
            nx2AddEnt(nx2EntCircle(80, 50, 30));
            nx2AddEnt(nx2EntCircle(30, 25, 6));
            nx2AddEnt(nx2EntCircle(130, 75, 6));
          }
        }),
        Object.assign({ cap: 'シート2を追加して、部品図（取付板だけの図面）にします' }, {
          ui: async (s) => {
            if (!await nx2DemoGoTo(80, 50, s)) return false;
            nx2DemoAddSheet('シート2 部品図');
            const a = nx2RectStep(0, 0, 160, 100); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(80, 50, 15); if (!await b.ui(s)) return false;
            const c = nx2DimStep(0, 0, 160, 0, 80, -18, -18); return c.ui(s);
          },
          act: () => {
            nx2DemoAddSheet('シート2 部品図');
            nx2AddEnt(nx2EntRect(0, 0, 160, 100));
            nx2AddEnt(nx2EntCircle(80, 50, 15));
            nx2AddEnt(nx2EntDim(0, 0, 160, 0, -18));
          }
        }),
        Object.assign({ cap: 'シート3を追加して、パーツ一覧の表を作ります。表は「表」ツールで作り、ダブルクリックで編集できます' }, {
          ui: async (s) => {
            nx2DemoAddSheet('シート3 パーツ一覧');
            if (!await nx2DemoGoTo(60, 60, s)) return false;
            const t = nx2MakeTable(0, 40);
            t.cells = [
              ['番号', '部品名', '個数', '仕様'],
              ['1', '取付板', '1', 'SS400 t3'],
              ['2', 'ボルト', '4', 'M12×30'],
              ['3', 'ナット', '4', 'M12'],
              ['4', '座金', '4', 'M12用']
            ];
            nx2AutoFitTable(t);
            nx2AddEnt(t);
            nx2AddEnt(nx2EntText(0, 105, 7, 'パーツ一覧'));
            nx2FitView();
            return nx2DemoSleep(400, s);
          },
          act: () => {
            nx2DemoAddSheet('シート3 パーツ一覧');
            const t = nx2MakeTable(0, 40);
            t.cells = [
              ['番号', '部品名', '個数', '仕様'],
              ['1', '取付板', '1', 'SS400 t3'],
              ['2', 'ボルト', '4', 'M12×30'],
              ['3', 'ナット', '4', 'M12'],
              ['4', '座金', '4', 'M12用']
            ];
            nx2AutoFitTable(t);
            nx2AddEnt(t);
            nx2AddEnt(nx2EntText(0, 105, 7, 'パーツ一覧'));
            nx2FitView();
          }
        }),
        Object.assign({ cap: 'シートを切り替えて見てみます。まずシート1（全体図）です' }, {
          ui: async (s) => {
            const sh = s().sheets[0];
            if (sh) { nx2DemoSwitchSheet(sh.id); nx2FitView(); }
            return nx2DemoSleep(500, s);
          },
          act: () => {
            const sh = s().sheets[0];
            if (sh) { nx2DemoSwitchSheet(sh.id); nx2FitView(); }
          }
        }),
        { cap: '完成です。全体図・部品図・部品表が1ファイルに収まりました。これが図面セットです', ui: async (s) => nx2DemoSleep(300, s), act: () => {} }
      ]
    }
  ];

  /* ---------- 自動再生デモ：再生エンジン ---------- */
  async function nx2DemoRun(session) {
    while (nx2DemoAlive(session) && nx2Demo.idx < nx2DemoSteps().length) {
      if (nx2Demo.paused) { await nx2DemoRawSleep(120); continue; }
      const step = nx2DemoSteps()[nx2Demo.idx];
      nx2DemoSetCaption(step.cap);
      const readMs = Math.min(7000, Math.max(2200, step.cap.length * 120));
      if (!await nx2DemoSleep(readMs, session)) return;
      const ok = step.ui ? await step.ui(session) : true;
      if (!nx2DemoAlive(session)) return;
      if (ok === false) return;
      nx2Demo.idx++;
      nx2Demo.snaps[nx2Demo.idx] = nx2DemoSnap();
      nx2DemoSetProgress();
      if (!await nx2DemoSleep(900, session)) return;
    }
    if (nx2DemoAlive(session)) {
      nx2Demo.playing = false;
      nx2DemoCursorEl().style.display = 'none';
      nx2DemoSetCaption('終わりです。巻き戻して見ることも、ここから自分で作ることもできます');
    }
  }
  function nx2DemoResetRun() {
    nx2DemoClear();
    s().view.scale = 2;
    s().view.panX = (canvas.clientWidth || 800) / 2 - 80 * 2;
    s().view.panY = (canvas.clientHeight || 600) / 2 + 50 * 2;
    drawNow();
    nx2Demo.snaps = [nx2DemoSnap()];
    nx2Demo.idx = 0;
    nx2Demo.started = true;
  }
  function nx2DemoPlay() {
    if (nx2Demo.playing) { nx2Demo.paused = false; return; }
    if (!nx2Demo.started || nx2Demo.idx >= nx2DemoSteps().length) nx2DemoResetRun();
    nx2Demo.playing = true;
    nx2Demo.paused = false;
    const sess = ++nx2Demo.session;
    nx2DemoRun(sess);
  }
  function nx2DemoStop() {
    nx2Demo.session++;
    nx2Demo.playing = false;
    nx2Demo.paused = false;
    nx2DemoCursorEl().style.display = 'none';
  }
  function nx2DemoBack() {
    if (!nx2Demo.started) return;
    nx2DemoStop();
    if (nx2Demo.idx > 0) {
      const target = nx2Demo.idx - 1;
      if (nx2Demo.snaps[target] != null) {
        const d = JSON.parse(nx2Demo.snaps[target]);
        s().sheets = d.sheets;
        s().activeSheetId = d.activeSheetId;
        const sh = s().sheets.find(x => x.id === s().activeSheetId);
        if (sh) s().entities = sh.entities;
        s().selectedIds = new Set();
        if (window.__refreshSheetTabs) window.__refreshSheetTabs();
        drawNow();
        nx2Demo.idx = target;
        nx2DemoSetCaption(target === 0 ? nx2DemoSteps()[0].cap : nx2DemoSteps()[target - 1].cap);
        nx2DemoSetProgress();
      }
    }
  }
  function nx2DemoFwd() {
    if (!nx2Demo.started) nx2DemoResetRun();
    nx2DemoStop();
    if (nx2Demo.idx >= nx2DemoSteps().length) return;
    if (nx2Demo.snaps[nx2Demo.idx + 1] != null) { nx2DemoBackRestore(nx2Demo.idx + 1); return; }
    const step = nx2DemoSteps()[nx2Demo.idx];
    if (step.act) step.act();
    nx2Demo.idx++;
    nx2Demo.snaps[nx2Demo.idx] = nx2DemoSnap();
    nx2DemoSetCaption(step.cap);
    nx2DemoSetProgress();
  }
  function nx2DemoBackRestore(idx) {
    const d = JSON.parse(nx2Demo.snaps[idx]);
    s().sheets = d.sheets;
    s().activeSheetId = d.activeSheetId;
    const sh = s().sheets.find(x => x.id === s().activeSheetId);
    if (sh) s().entities = sh.entities;
    s().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
    nx2Demo.idx = idx;
    nx2DemoSetCaption(nx2DemoSteps()[idx - 1].cap);
    nx2DemoSetProgress();
  }
  function nx2DemoTakeover() {
    nx2DemoStop();
    document.getElementById('nx2-demo-panel').style.display = 'none';
    nx2DemoSetCaption('');
    showToast('ここから自由に描けます');
  }
  document.getElementById('btnNx2Demo').addEventListener('click', () => {
    const p = document.getElementById('nx2-demo-panel');
    p.style.display = p.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('nx2-demo-close').addEventListener('click', () => {
    document.getElementById('nx2-demo-panel').style.display = 'none';
  });
  document.getElementById('nx2-demo-play').addEventListener('click', nx2DemoPlay);
  document.getElementById('nx2-demo-pause').addEventListener('click', () => { if (nx2Demo.playing) nx2Demo.paused = true; });
  document.getElementById('nx2-demo-back').addEventListener('click', nx2DemoBack);
  document.getElementById('nx2-demo-fwd').addEventListener('click', nx2DemoFwd);
  document.getElementById('nx2-demo-stop').addEventListener('click', () => { nx2DemoStop(); showToast('自動再生を止めました'); });
  document.getElementById('nx2-demo-takeover').addEventListener('click', nx2DemoTakeover);
  document.getElementById('nx2-demo-speed').addEventListener('change', e => { nx2Demo.speed = parseFloat(e.target.value) || 1; });
  document.getElementById('nx2-demo-script').addEventListener('change', e => {
    nx2DemoStop();
    nx2Demo.scriptIdx = parseInt(e.target.value, 10) || 0;
    nx2Demo.started = false;
    nx2Demo.snaps = [];
    nx2Demo.idx = 0;
    nx2DemoSetCaption(NX2_DEMO_SCRIPTS[nx2Demo.scriptIdx].title + '。再生ボタンを押すと始まります');
    nx2DemoSetProgress();
  });
