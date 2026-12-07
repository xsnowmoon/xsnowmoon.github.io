import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

/* ================= 材料データベース =================
   σ–ε 曲線は公開資料にみられる代表的な動的圧縮特性の概形を数値化したもの。
   個別製品・ロット・温度で変動する。出典方針はマニュアル参照。 */
const MATERIALS = [
 {id:'eps15', name:'発泡ポリスチレン EPS 密度15', color:0xf2f2f2, set:0.85, zeta:0.09, creep:0.010, repA:0.18,
  pts:[[0,0],[0.05,0.28],[0.10,0.48],[0.20,0.55],[0.30,0.58],[0.40,0.62],[0.50,0.68],[0.60,0.85],[0.70,1.6],[0.80,3.4],[0.90,8.0]],
  desc:'軽量で安価。繰り返し衝撃で性能低下しやすい。'},
 {id:'eps20', name:'発泡ポリスチレン EPS 密度20', color:0xe8e8e8, set:0.85, zeta:0.08, creep:0.010, repA:0.18,
  pts:[[0,0],[0.05,0.45],[0.10,0.78],[0.20,0.88],[0.30,0.92],[0.40,0.97],[0.50,1.05],[0.60,1.30],[0.70,2.4],[0.80,5.0],[0.90,11]],
  desc:'家電梱包の標準。成形コーナーパッドに多用。'},
 {id:'eps25', name:'発泡ポリスチレン EPS 密度25', color:0xdedede, set:0.85, zeta:0.08, creep:0.009, repA:0.17,
  pts:[[0,0],[0.05,0.62],[0.10,1.05],[0.20,1.18],[0.30,1.24],[0.40,1.30],[0.50,1.42],[0.60,1.75],[0.70,3.2],[0.80,6.8],[0.90,15]],
  desc:'やや重い製品・大型家電向け。'},
 {id:'eps30', name:'発泡ポリスチレン EPS 密度30', color:0xd4d4d4, set:0.85, zeta:0.08, creep:0.008, repA:0.16,
  pts:[[0,0],[0.05,0.82],[0.10,1.38],[0.20,1.55],[0.30,1.63],[0.40,1.72],[0.50,1.88],[0.60,2.30],[0.70,4.2],[0.80,9.0],[0.90,20]],
  desc:'重量物・高静的応力向け。'},
 {id:'epe25', name:'発泡ポリエチレン EPE 密度25', color:0xbfe3ff, set:0.50, zeta:0.12, creep:0.025, repA:0.10,
  pts:[[0,0],[0.05,0.06],[0.10,0.11],[0.20,0.17],[0.30,0.22],[0.40,0.28],[0.50,0.36],[0.60,0.50],[0.70,1.05],[0.80,2.3],[0.90,5.5]],
  desc:'柔軟で復元性あり。軽量・壊れやすい製品の全面緩衝に。'},
 {id:'epe35', name:'発泡ポリエチレン EPE 密度35', color:0x9fd4ff, set:0.50, zeta:0.12, creep:0.022, repA:0.10,
  pts:[[0,0],[0.05,0.10],[0.10,0.19],[0.20,0.29],[0.30,0.37],[0.40,0.47],[0.50,0.60],[0.60,0.82],[0.70,1.70],[0.80,3.6],[0.90,8.5]],
  desc:'EPE の高密度側。繰り返し使用にも比較的強い。'},
 {id:'epp30', name:'発泡ポリプロピレン EPP 密度30', color:0xffd9a0, set:0.25, zeta:0.07, creep:0.008, repA:0.03,
  pts:[[0,0],[0.05,0.45],[0.10,0.85],[0.20,1.15],[0.30,1.32],[0.40,1.48],[0.50,1.68],[0.60,2.05],[0.70,3.4],[0.80,6.8],[0.90,14]],
  desc:'復元性が高く繰り返し衝撃に強い。医療・精密機器の通い箱に。'},
 {id:'epp45', name:'発泡ポリプロピレン EPP 密度45', color:0xffc478, set:0.25, zeta:0.07, creep:0.007, repA:0.03,
  pts:[[0,0],[0.05,0.75],[0.10,1.45],[0.20,1.95],[0.30,2.25],[0.40,2.55],[0.50,2.90],[0.60,3.50],[0.70,5.6],[0.80,11],[0.90,23]],
  desc:'EPP の高密度側。重量のある精密機器向け。'},
 {id:'ure25', name:'軟質ウレタンフォーム 密度25', color:0xfff3b0, set:0.35, zeta:0.18, creep:0.035, repA:0.05,
  pts:[[0,0],[0.05,0.02],[0.10,0.045],[0.20,0.075],[0.30,0.10],[0.40,0.13],[0.50,0.18],[0.60,0.27],[0.70,0.50],[0.80,1.15],[0.90,2.8]],
  desc:'非常に柔らかい。軽量で脆弱な製品・光学機器に。減衰が大きい。'},
 {id:'corr', name:'段ボール緩衝材（積層・成形）', color:0xd9a066, set:0.90, zeta:0.15, creep:0.030, repA:0.35,
  pts:[[0,0],[0.05,0.18],[0.10,0.32],[0.20,0.42],[0.30,0.46],[0.40,0.50],[0.50,0.56],[0.60,0.68],[0.70,1.05],[0.80,2.0],[0.90,4.2]],
  desc:'紙系。湿度の影響が大きい。リサイクル性に優れる。'},
 {id:'pulp', name:'パルプモールド', color:0xcbb59a, set:0.80, zeta:0.12, creep:0.025, repA:0.25,
  pts:[[0,0],[0.05,0.25],[0.10,0.45],[0.20,0.62],[0.30,0.72],[0.40,0.82],[0.50,0.95],[0.60,1.20],[0.70,2.0],[0.80,3.8],[0.90,8.0]],
  desc:'古紙成形。瓶類・小型家電の保持緩衝に。湿度で強度低下。'},
 {id:'honey', name:'紙ハニカム', color:0xe0b070, set:0.95, zeta:0.10, creep:0.015, repA:0.40,
  pts:[[0,0],[0.05,1.20],[0.10,1.90],[0.20,2.05],[0.30,2.10],[0.40,2.15],[0.50,2.20],[0.60,2.35],[0.70,2.90],[0.80,4.6],[0.90,9.5]],
  desc:'圧壊プラトーが長く重量物のエネルギー吸収に適する。パレット・投下緩衝に使用。'},
 {id:'honeyL', name:'紙ハニカム（低密度）', color:0xcaa06a, set:0.95, zeta:0.10, creep:0.015, repA:0.40,
  pts:[[0,0],[0.05,0.55],[0.10,0.90],[0.20,0.98],[0.30,1.00],[0.40,1.02],[0.50,1.05],[0.60,1.12],[0.70,1.35],[0.80,2.1],[0.90,4.2]],
  desc:'圧壊応力の低いハニカム。投下プラットフォーム等で受圧面積と組み合わせて使う。'},
];
let customMaterial = null; // {name, pts}
function allMaterials(){ return customMaterial ? [customMaterial, ...MATERIALS] : MATERIALS.slice(); }
function getMaterial(id){ return allMaterials().find(m=>m.id===id) || MATERIALS[1]; }

/* σ–ε 補間とエネルギー積分 */
function sigmaAt(mat, e){
  const p = mat.pts;
  if(e<=0) return 0;
  for(let i=1;i<p.length;i++){
    if(e<=p[i][0]){ const [x0,y0]=p[i-1],[x1,y1]=p[i]; return y0+(y1-y0)*(e-x0)/(x1-x0); }
  }
  return p[p.length-1][1];
}
function energyTo(mat, e){ // ∫0^e σ dε（台形・解析的）
  const p = mat.pts; let s=0;
  for(let i=1;i<p.length;i++){
    const [x0,y0]=p[i-1],[x1,y1]=p[i];
    if(e>=x1){ s += (y0+y1)/2*(x1-x0); }
    else { const y = y0+(y1-y0)*(e-x0)/(x1-x0); s += (y0+y)/2*(e-x0); break; }
  }
  if(e>p[p.length-1][0]) s += p[p.length-1][1]*(e-p[p.length-1][0]);
  return s;
}
/* エネルギー法ソルバー：静的応力 ss [kgf/cm²], 落下高さ H [cm], 厚さ t [cm]
   ∫(σ−ss)dε = ss·H/t を解き、最大ひずみ・ピーク応力・G を返す */
function solveCushion(mat, ss, H, t){
  const target = ss*H/t, N=1200, emax=0.92;
  let prevE=0, prevNet=-0; // net(0)=0
  let root=null;
  let netPrev = 0;
  for(let i=1;i<=N;i++){
    const e = emax*i/N;
    const net = energyTo(mat,e) - ss*e;
    if(net>=target && root===null && i>1){
      // 直前区間で線形補間（ただし沈み込み区間を避けるため最後の crossing を後で採用）
      root = prevE + (target-netPrev)*(e-prevE)/((net-netPrev)||1e-12);
    }
    if(net<target) root=null; // 一旦超えても再び下回る場合は無効化し、最終 crossing を使う
    prevE=e; netPrev=net;
  }
  const netMax = energyTo(mat,emax) - ss*emax;
  if(root===null){
    return {bottoming:true, eps:emax, sig:sigmaAt(mat,emax), G:sigmaAt(mat,emax)/ss, netMax, target};
  }
  const sig = sigmaAt(mat, root);
  return {bottoming:false, eps:root, sig, G:sig/ss, netMax, target};
}
function repFactor(mat, n){ return 1 + mat.repA*Math.log10(Math.max(1,n)); }

/* ================= 製品プリセット（代表値） =================
   [名前, 質量kg, L, W, H(mm), 許容G, 配置, 材料id, 厚さmm, パッドA, パッドB, 備考] */
const P = (name,m,L,W,H,G,place,mat,t,pa,pb,note)=>({name,m,L,W,H,G,place,mat,t,pa,pb,note});
const PRESETS = [
 // テレビ・ディスプレイ
 P('テレビ 24型',3.2,560,330,60,65,'corner','eps20',60,55,55,'小型液晶テレビ'),
 P('テレビ 32型',5.5,730,430,80,60,'corner','eps20',50,90,90,''),
 P('テレビ 40型',8.5,900,520,80,55,'corner','eps20',70,75,70,''),
 P('テレビ 43型',9.5,970,570,80,55,'corner','eps20',80,75,75,''),
 P('テレビ 50型',12,1120,650,80,52,'corner','eps20',80,85,75,''),
 P('テレビ 55型',14,1230,710,80,50,'corner','eps20',80,90,80,''),
 P('テレビ 65型',21,1450,840,80,45,'corner','eps25',100,100,90,''),
 P('テレビ 75型',30,1680,970,90,42,'corner','eps25',100,110,100,''),
 P('PCモニター 24型',3.5,550,330,60,60,'corner','eps20',60,55,55,''),
 P('PCモニター 27型',4.8,620,360,60,58,'corner','eps20',50,85,85,''),
 P('PCモニター 32型',6.5,720,420,70,55,'corner','eps20',70,70,65,''),
 // 家電
 P('冷蔵庫（小型 150L級）',45,550,600,1300,40,'corner','eps25',40,90,90,''),
 P('冷蔵庫（大型 500L級）',95,750,750,1850,35,'corner','eps25',30,110,110,''),
 P('洗濯機（縦型）',35,600,600,1000,42,'corner','eps25',100,90,90,''),
 P('洗濯機（ドラム式）',68,600,650,850,40,'corner','eps25',25,100,90,''),
 P('電子レンジ',12,500,400,300,55,'corner','eps20',70,70,70,''),
 P('オーブンレンジ',16,550,450,350,50,'corner','eps20',80,75,75,''),
 P('掃除機（キャニスター）',5.5,420,300,250,55,'corner','eps20',70,50,50,''),
 P('ロボット掃除機',3.8,350,350,100,60,'corner','epe35',80,60,60,''),
 P('エアコン室内機',11,800,300,220,50,'corner','eps20',70,80,60,''),
 P('エアコン室外機',42,800,320,550,45,'corner','eps20',30,90,75,''),
 P('空気清浄機',8,400,250,600,50,'corner','eps20',80,70,70,''),
 P('炊飯器（5.5合）',4.5,280,380,250,55,'corner','pulp',70,45,45,''),
 P('食器洗い乾燥機（卓上）',22,550,350,450,45,'corner','eps20',100,80,80,''),
 P('ウォーターサーバー',16,320,350,1000,45,'corner','eps20',80,75,75,''),
 P('ミシン',7,420,180,300,50,'corner','eps20',80,40,40,''),
 // IT機器
 P('HDD 3.5インチ（単体）',0.65,147,102,26,250,'full','epe35',30,0,0,'非動作時衝撃仕様の代表値'),
 P('HDD 2.5インチ（単体）',0.12,100,70,10,300,'full','epe25',25,0,0,'非動作時衝撃仕様の代表値'),
 P('SSD（2.5インチ）',0.08,100,70,8,400,'full','epe25',25,0,0,'半導体のため堅牢'),
 P('ノートPC 13型',1.3,310,220,20,90,'frame','epe35',50,0,0,'フレーム幅は自動設定'),
 P('ノートPC 15型',1.9,360,250,25,85,'frame','epe35',40,0,0,''),
 P('デスクトップPC（タワー）',9,450,200,450,50,'corner','eps20',80,40,40,''),
 P('ミニPC',1.2,200,200,60,80,'full','epe35',100,0,0,''),
 P('サーバー 1U ラック型',13,700,440,45,40,'corner','epp30',100,75,75,'精密電子機器として低めに設定'),
 P('サーバー タワー型',16,500,220,450,42,'corner','eps20',80,55,55,''),
 P('NAS（4ベイ・HDD搭載）',5,220,180,220,55,'corner','epp30',60,40,40,''),
 P('UPS（小型無停電電源）',8,350,150,220,55,'full','eps20',120,0,0,'鉛蓄電池内蔵で重い'),
 P('プリンター（インクジェット）',6,450,350,180,50,'corner','eps20',80,65,65,''),
 P('プリンター（レーザー複合機）',14,450,420,320,45,'corner','eps20',80,75,75,''),
 P('スキャナー（フラットベッド）',3.2,460,300,60,55,'corner','epe35',70,75,75,'光学系を含む'),
 P('プロジェクター',3.5,330,270,110,55,'corner','epe35',80,45,45,'レンズ保護が要点'),
 P('家庭用ゲーム機',3.4,390,105,260,60,'corner','eps20',60,60,60,'縦置き想定寸法'),
 P('Wi-Fiルーター',0.5,220,160,50,90,'full','epe25',100,0,0,''),
 // 精密・医療
 P('電子顕微鏡',48,520,620,720,25,'corner','eps25',60,85,85,'極めて脆弱。専用梱包前提'),
 P('光学顕微鏡（研究用）',9,350,300,450,30,'corner','honey',70,50,50,''),
 P('内視鏡システム（スコープ）',2.5,400,150,150,35,'full','ure25',120,0,0,'光学部品'),
 P('超音波診断装置（ポータブル）',6,380,320,90,35,'corner','epp30',100,55,55,''),
 P('超音波診断装置（据置）',65,600,550,1250,30,'corner','epp30',40,100,100,''),
 P('分光光度計',14,480,350,250,30,'corner','epp30',120,90,90,'分析装置の代表'),
 P('オシロスコープ',11,450,220,350,32,'corner','epp30',120,40,40,'計測器の代表'),
 P('精密電子天秤',4,350,300,350,35,'full','ure25',100,0,0,''),
 P('遠心分離機（卓上）',22,400,350,350,40,'corner','eps25',120,60,60,'回転機を含む'),
 P('インキュベーター（小型）',28,550,500,650,38,'corner','eps25',120,85,85,''),
 P('心電計',3.5,320,280,120,45,'corner','epp30',70,45,45,''),
 P('輸液ポンプ',2.2,220,180,220,50,'corner','epp30',60,40,40,''),
 // 楽器
 P('アップライトピアノ',240,1500,600,1280,25,'frame','eps25',50,0,0,'重量物。フレーム固定＋要所緩衝'),
 P('グランドピアノ（脚・ペダル別梱）',320,1500,1480,380,22,'frame','eps25',60,0,0,'本体のみの代表寸法'),
 P('アコースティックギター',4.2,1050,400,130,50,'corner','ure25',120,65,65,'ハードケース併用が前提'),
 P('バイオリン',0.9,600,210,110,45,'corner','ure25',120,40,40,'ケース込み'),
 P('チェロ',5.5,1250,450,280,40,'corner','eps20',80,75,75,'ケース込み'),
 P('トランペット',1.8,550,220,220,55,'corner','epe35',70,55,55,'ケース込み'),
 P('ドラムセット（分割梱包・1箱）',18,650,650,550,50,'corner','eps20',80,80,80,''),
 P('電子キーボード（61鍵）',8,1000,350,120,55,'corner','epe35',100,60,60,''),
 // ガラス・陶器・酒類
 P('ワインボトル 6本ケース',9,320,230,320,55,'full','pulp',70,0,0,'パルプモールド仕切り'),
 P('ワインボトル 12本ケース',17,420,320,320,50,'corner','pulp',80,55,55,''),
 P('日本酒 一升瓶 6本ケース',13,340,230,420,50,'full','pulp',60,0,0,''),
 P('ガラス器セット（コップ類）',2.8,300,300,250,40,'corner','pulp',80,50,50,''),
 P('陶器 食器セット',5.5,400,300,250,45,'corner','pulp',80,50,50,''),
 P('花瓶（大型・陶磁器）',4,300,300,600,38,'corner','epe35',120,75,75,''),
 P('ガラス水槽（60cm）',12,600,300,360,35,'corner','eps20',120,75,75,'ガラス面保護が要点'),
 P('シャンデリア（照明器具）',9,700,700,500,32,'corner','epe35',120,120,120,'吊り保持が望ましい'),
 P('姿見（大型鏡）',10,500,40,1600,35,'frame','eps25',100,0,0,''),
 // 工業製品
 P('小型モーター（0.75kW級）',16,300,220,240,70,'corner','eps25',60,65,65,'回転機'),
 P('中型モーター（5kW級）',65,480,350,400,65,'corner','eps25',25,85,85,''),
 P('ポンプ（渦巻き）',28,450,300,350,60,'corner','eps25',70,75,75,''),
 P('金型（プレス用・小型）',85,400,400,250,80,'full','corr',25,0,0,'堅牢だが重量物'),
 P('減速機',35,400,300,320,65,'corner','eps25',60,75,75,''),
 P('エアコンプレッサー（小型）',24,550,250,500,55,'corner','eps20',60,75,75,''),
 P('制御盤（小型）',20,600,250,500,45,'corner','eps20',100,75,75,'電子部品を含む'),
 P('主軸ユニット（工作機械部品）',30,500,300,300,45,'corner','epp30',100,50,50,'精密部品'),
 P('油圧バルブセット（箱）',12,400,300,200,75,'full','corr',50,0,0,''),
 P('ベアリング（大型・単体）',9,300,300,120,90,'full','corr',40,0,0,''),
 // 車両・バイク
 P('乗用車（通常輸送・衝撃評価）',1300,4500,1750,1500,8,'corner','ure25',25,295,295,'輸送時の衝撃環境評価シナリオ（代表値）。固縛・輪止め併用が前提'),
 P('軽自動車（通常輸送・衝撃評価）',850,3400,1480,1550,8,'corner','honey',80,250,250,'輸送時の衝撃環境評価シナリオ（代表値）'),
 P('大型バイク（クレート梱包）',265,2350,950,1250,15,'frame','epp30',60,0,0,'木枠・スチールフレームのクレート＋要所緩衝、車体固定が前提'),
 P('中型バイク（クレート梱包）',170,2200,850,1200,18,'frame','eps25',50,0,0,'クレート＋車体固定が前提'),
 P('スクーター（クレート梱包）',115,1950,720,1150,20,'frame','eps20',50,0,0,'クレート＋車体固定が前提'),
 P('自転車（輪行箱）',13,1450,250,850,55,'frame','corr',50,0,0,'段ボール輪行箱の代表'),
 // 美術品・スポーツ・その他
 P('絵画（額装・中型）',6,800,60,650,35,'full','epe35',100,0,0,'画面保護＋浮かし保持が望ましい'),
 P('絵画（額装・大型）',14,1200,70,950,32,'full','epe35',120,0,0,''),
 P('掛軸（桐箱入り）',1.5,900,120,120,45,'corner','epe25',120,40,40,''),
 P('ブロンズ彫刻（中型）',22,450,450,700,40,'corner','epp30',80,75,75,'木枠併用が前提'),
 P('ゴルフバッグ（クラブ一式）',11,1250,280,350,60,'corner','epe35',80,45,45,''),
 P('スキー板（ペア）',5,1750,150,120,65,'corner','corr',30,40,40,''),
 P('サーフボード',4,2100,550,80,45,'corner','epe35',80,90,90,'ノーズ・テール保護が要点'),
 P('キャンプテント（一式）',8,650,250,250,70,'corner','corr',30,40,40,''),
 P('釣竿（ロッドケース）',2,1500,120,120,60,'corner','corr',60,40,40,''),
 P('産業用ドローン（大型）',14,900,900,450,45,'corner','epp30',70,100,100,''),
 P('3Dプリンター',18,500,500,550,45,'corner','eps20',100,75,75,''),
 P('太陽光パネル（1枚）',20,1750,1050,40,40,'frame','epe35',100,0,0,'ガラス面保護が要点'),
 P('ポータブル電源（蓄電池）',22,450,300,300,55,'full','eps20',70,0,0,'リチウム電池内蔵'),];

const PRESET_H = {"冷蔵庫（小型 150L級）": 20, "冷蔵庫（大型 500L級）": 15, "洗濯機（ドラム式）": 15, "エアコン室外機": 20, "電子顕微鏡": 20, "超音波診断装置（据置）": 15, "アップライトピアノ": 15, "グランドピアノ（脚・ペダル別梱）": 15, "中型モーター（5kW級）": 15, "金型（プレス用・小型）": 15, "乗用車（通常輸送・衝撃評価）": 15, "軽自動車（通常輸送・衝撃評価）": 15, "大型バイク（クレート梱包）": 15, "中型バイク（クレート梱包）": 15, "スクーター（クレート梱包）": 15}; // 規格区分による推奨落下高さ(cm)
const PRESET_FW = {"ノートPC 13型": 40, "ノートPC 15型": 40, "アップライトピアノ": 40, "グランドピアノ（脚・ペダル別梱）": 40, "姿見（大型鏡）": 40, "大型バイク（クレート梱包）": 40, "中型バイク（クレート梱包）": 40, "スクーター（クレート梱包）": 40, "自転車（輪行箱）": 40, "太陽光パネル（1枚）": 40}; // フレーム幅(mm)
/* 車両パラシュート投下は特殊パターンとして別枠（applyPreset で分岐） */
const AIRDROP_PRESET = {name:'車両 パラシュート投下（空挺投下）', m:1800, L:4200, W:1900, H:1600, G:12, place:'corner', mat:'honeyL', t:600, pa:800, pb:600,
  note:'投下プラットフォーム＋紙ハニカム緩衝の代表シナリオ。入力は降下速度（標準 7.5 m/s）。緩衝材は全面ではなく要所のパッド配置（800×600 mm×4）とし、姿勢は底面のみで評価します。値は公開資料の代表値。'};

/* ================= 入力読み取り ================= */
const $ = id => document.getElementById(id);
const num = (id, def=0) => { const v = parseFloat($(id).value); return isFinite(v) ? v : def; };
function readState(){
  const mode = $('dMode').value;
  const vel = num('dVel',3.0); // m/s
  const Hcm = mode==='himpact' ? (vel*100)**2/(2*981) : num('dH',60);
  const mat = getMaterial($('matSel').value);
  const place = $('placeSel').value;
  const L=num('pL',400), W=num('pW',300), H=num('pH',200);
  let areaFace; // cm²（底面落下時の受圧面積）
  if(place==='full') areaFace = L*W/100;
  else if(place==='corner') areaFace = 4*num('padA',100)*num('padB',100)/100;
  else { const fw=num('frameW',60); areaFace = Math.max(10,(L*W-(L-2*fw)*(W-2*fw))/100); }
  return {
    name:$('pName').value, mass:num('pMass',10), L, W, H, allowG:num('pAllowG',60),
    mode, vel, Hcm, mat, place, t:num('cushT',50),
    areaFace, fEdge:num('fEdge',0.5), fCorner:num('fCorner',0.25),
    nDrops:Math.max(1,Math.round(num('nDrops',1))), kTemp:num('kTemp',1), kHum:num('kHum',1),
    ori:{face:$('oriFace').checked, edge:$('oriEdge').checked, corner:$('oriCorner').checked},
    zeta:num('vibZeta',0.08), creepDays:num('creepDays',30),
  };
}
function oriArea(st, ori){
  if(ori==='face') return st.areaFace;
  if(ori==='edge') return st.areaFace*st.fEdge;
  return st.areaFace*st.fCorner;
}
function evalOrientation(st, ori){
  const A = oriArea(st, ori), ss = st.mass/A, t = st.t/10; // t: cm
  const r = solveCushion(st.mat, ss, st.Hcm, t);
  const kRep = repFactor(st.mat, st.nDrops);
  const kAll = kRep*st.kTemp*st.kHum;
  const Gc = r.G*kAll;
  const delta = r.eps*st.t; // mm
  const resid = st.t - delta*st.mat.set;
  const v = Math.sqrt(2*981*st.Hcm); // cm/s
  const pulseT = Math.PI*v/(2*Math.max(1,r.G)*981)*1000; // ms（補正前 G で代表）
  const margin = (st.allowG-Gc)/st.allowG*100;
  return {ori, A, ss, ...r, kRep, kAll, Gc, delta, resid, pulseT, margin,
          judge: r.bottoming ? 'bottom' : (Gc<=st.allowG ? (margin<15?'warn':'ok') : 'bad')};
}
function evalAll(st){
  const out = {};
  for(const o of ['face','edge','corner']) if(st.ori[o]) out[o]=evalOrientation(st,o);
  return out;
}
function worstOf(res){ let w=null; for(const k in res) if(!w || res[k].Gc>w.Gc) w=res[k]; return w; }

/* 振動：静的たわみ・固有振動数・伝達率 */
function vibAnalysis(st){
  const ss = st.mass/st.areaFace, t = st.t/10;
  // σ(εst)=ss となる εst（最初の crossing）
  let est=0.001; for(let e=0.001;e<0.9;e+=0.001){ if(sigmaAt(st.mat,e)>=ss){ est=e; break; } est=e; }
  const slope = (sigmaAt(st.mat,Math.min(0.92,est+0.01))-sigmaAt(st.mat,Math.max(0,est-0.01)))/((Math.min(0.92,est+0.01)-Math.max(0,est-0.01))||0.02);
  const fn = (1/(2*Math.PI))*Math.sqrt(981*Math.max(0.01,slope)/(ss*t));
  return {ss, est, dst:est*st.t, slope, fn};
}
function transmissibility(f, fn, z){
  const r=f/fn; return Math.sqrt((1+(2*z*r)**2)/((1-r*r)**2+(2*z*r)**2));
}
/* クリープ簡易モデル */
function creepAnalysis(st){
  const ss = st.mass/st.areaFace;
  const plateau = sigmaAt(st.mat,0.30);
  const ratio = Math.min(1.2, ss/Math.max(0.01,plateau));
  const loss = tauH => st.mat.creep*Math.pow(ratio,0.7)*Math.log10(1+tauH); // 厚さ減少率
  return {ss, ratio, loss, tAfter: st.t*(1-loss(st.creepDays*24))};
}
/* 箱圧縮（簡易マッキー式, SI） */
function bctAnalysis(){
  const ect=num('ectIn',5.0), cal=num('calIn',4.0);
  const per = 2*(num('boxL',520)+num('boxW',420)); // mm
  const bctN = 5.87*ect*Math.sqrt(cal*per); // N
  const derated = bctN*num('kRHb',0.7)*num('kTimeB',0.8);
  const gross=num('grossMass',11), n=Math.max(1,Math.round(num('stackN',3))), sf=num('sfStack',3);
  const load = (n-1)*gross; // kgf（最下段が受ける質量）
  const allow = derated/9.80665/sf; // kgf
  const maxN = 1+Math.floor(allow/Math.max(0.01,gross));
  return {ect, cal, per, bctKgf:bctN/9.80665, deratedKgf:derated/9.80665, load, allow, maxN, ok: allow>=load};
}

/* ================= 系列評価（規格の落下手順） ================= */
function evalArea(st, A){
  const ss = st.mass/A, t = st.t/10;
  const r = solveCushion(st.mat, ss, st.Hcm, t);
  const kRep = repFactor(st.mat, st.nDrops), kAll = kRep*st.kTemp*st.kHum;
  const Gc = r.G*kAll;
  const margin = (st.allowG-Gc)/st.allowG*100;
  return {A, ss, ...r, kRep, kAll, Gc, delta:r.eps*st.t, margin,
          judge: r.bottoming ? 'bottom' : (Gc<=st.allowG ? (margin<15?'warn':'ok') : 'bad')};
}
function faceBearings(st){
  // 各面の受圧面積 [cm²]（配置スタイルに応じて）
  const dims = {bottom:[st.L,st.W], top:[st.L,st.W], sideA:[st.L,st.H], sideB:[st.W,st.H]};
  const out = {};
  for(const k in dims){
    const [a,b]=dims[k];
    if(st.place==='full') out[k]=a*b/100;
    else if(st.place==='corner') out[k]=4*num('padA',100)*num('padB',100)/100;
    else { const fw=num('frameW',60); out[k]=Math.max(5,(a*b-Math.max(0,(a-2*fw))*Math.max(0,(b-2*fw)))/100); }
  }
  return out;
}
function evalSequence(st){
  const fb = faceBearings(st);
  const drops = [];
  const corner = evalArea(st, fb.bottom*st.fCorner);
  drops.push({no:1, label:'角（最脆弱角）', ...corner});
  const edges = [
    ['稜（底面―側面A）', Math.sqrt(fb.bottom*fb.sideA)*st.fEdge],
    ['稜（底面―側面B）', Math.sqrt(fb.bottom*fb.sideB)*st.fEdge],
    ['稜（側面A―側面B・縦）', Math.sqrt(fb.sideA*fb.sideB)*st.fEdge],
  ];
  edges.forEach((e,i)=>drops.push({no:2+i, label:e[0], ...evalArea(st, e[1])}));
  const faces = [['面（底面）',fb.bottom],['面（側面A）',fb.sideA],['面（側面B）',fb.sideB],
                 ['面（側面A 反対）',fb.sideA],['面（側面B 反対）',fb.sideB],['面（上面）',fb.top]];
  faces.forEach((f,i)=>drops.push({no:5+i, label:f[0], ...evalArea(st, f[1])}));
  return drops;
}

/* ================= SVG チャート ================= */
function fmt(x,d=1){ return isFinite(x)? x.toFixed(d) : '—'; }
function svgChart(o){
  const W=o.w||640, H=o.h||260, ml=54, mr=14, mt=12, mb=34;
  const iw=W-ml-mr, ih=H-mt-mb;
  const xs=o.series.flatMap(s=>s.pts.map(p=>p[0])), ys=o.series.flatMap(s=>s.pts.map(p=>p[1]));
  let x0=o.xMin??Math.min(...xs), x1=o.xMax??Math.max(...xs), y0=o.yMin??Math.min(...ys,0), y1=o.yMax??Math.max(...ys);
  if(o.yPad!==false) y1*=1.12;
  const X = v => o.xLog ? ml + iw*(Math.log10(Math.max(v,1e-9))-Math.log10(x0))/(Math.log10(x1)-Math.log10(x0))
                       : ml + iw*(v-x0)/((x1-x0)||1);
  const Y = v => o.yLog ? mt + ih - ih*(Math.log10(Math.max(v,1e-9))-Math.log10(y0))/(Math.log10(y1)-Math.log10(y0))
                       : mt + ih - ih*(v-y0)/((y1-y0)||1);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">`;
  // grid + ticks
  const ticks=(a,b,log)=>{ const t=[]; if(log){ for(let e=Math.ceil(Math.log10(a));e<=Math.floor(Math.log10(b));e++) t.push(10**e); }
    else { const step=(b-a)/5; for(let i=0;i<=5;i++) t.push(a+step*i); } return t; };
  for(const v of ticks(x0,x1,o.xLog)){ s+=`<line class="grid" x1="${X(v)}" y1="${mt}" x2="${X(v)}" y2="${mt+ih}"/><text x="${X(v)}" y="${mt+ih+14}" text-anchor="middle">${o.xFmt?o.xFmt(v):fmt(v,Math.abs(v)<10?1:0)}</text>`; }
  for(const v of ticks(y0,y1,o.yLog)){ s+=`<line class="grid" x1="${ml}" y1="${Y(v)}" x2="${ml+iw}" y2="${Y(v)}"/><text x="${ml-5}" y="${Y(v)+3}" text-anchor="end">${o.yFmt?o.yFmt(v):fmt(v,Math.abs(v)<10?1:0)}</text>`; }
  s+=`<line class="axis" x1="${ml}" y1="${mt+ih}" x2="${ml+iw}" y2="${mt+ih}"/><line class="axis" x1="${ml}" y1="${mt}" x2="${ml}" y2="${mt+ih}"/>`;
  if(o.hline!=null) s+=`<line x1="${ml}" y1="${Y(o.hline)}" x2="${ml+iw}" y2="${Y(o.hline)}" stroke="#ff6b5e" stroke-dasharray="5 4"/><text x="${ml+iw-4}" y="${Y(o.hline)-4}" text-anchor="end" fill="#ff6b5e">${o.hlineLabel||''}</text>`;
  if(o.shade){ s+=`<polygon points="${o.shade.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}" fill="rgba(77,163,255,.25)"/>`; }
  for(const ser of o.series){
    const d = ser.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' ');
    s+=`<path d="${d}" fill="none" stroke="${ser.color||'#4da3ff'}" stroke-width="${ser.width||2}" ${ser.dash?`stroke-dasharray="${ser.dash}"`:''}/>`;
  }
  for(const m of (o.markers||[])){
    s+=`<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="4.5" fill="#ffb454" stroke="#0b0f14" stroke-width="1.5"/><text x="${X(m.x)+8}" y="${Y(m.y)-6}" fill="#ffb454">${m.label||''}</text>`;
  }
  s+=`<text x="${ml+iw/2}" y="${H-2}" text-anchor="middle">${o.xLabel||''}</text>`;
  s+=`<text x="13" y="${mt+ih/2}" text-anchor="middle" transform="rotate(-90 13 ${mt+ih/2})">${o.yLabel||''}</text>`;
  s+='</svg>';
  return s;
}
const chartCache = {}; // レポート・印刷用に最新 SVG を保持

function renderCharts(st, res){
  const worst = worstOf(res); if(!worst) return;
  // G–時間パルス（半正弦波）
  const T = worst.pulseT, pts=[];
  for(let i=0;i<=40;i++){ const t=T*i/40; pts.push([t, worst.Gc*Math.sin(Math.PI*t/T)]); }
  chartCache.pulse = svgChart({series:[{pts,color:'#4da3ff'}], xMin:0, xMax:T, yMin:0,
    xLabel:'時間 (ms)', yLabel:'加速度 (G)', hline:st.allowG, hlineLabel:'許容 '+st.allowG+' G'});
  $('chPulse').innerHTML = chartCache.pulse;
  // σ–ε
  const mp=[]; for(let i=0;i<=60;i++){ const e=0.92*i/60; mp.push([e, sigmaAt(st.mat,e)]); }
  const shade=[[0,0]]; for(let e=0;e<=worst.eps;e+=0.02) shade.push([e, sigmaAt(st.mat,e)]); shade.push([worst.eps,0]);
  chartCache.se = svgChart({series:[{pts:mp,color:'#3ecf6f'}], xMin:0, xMax:0.92, yMin:0, shade,
    markers:[{x:worst.eps, y:worst.sig, label:`設計点 ε=${fmt(worst.eps,2)} σ=${fmt(worst.sig,2)}`}],
    xLabel:'ひずみ ε', yLabel:'応力 σ (kgf/cm²)'});
  $('chSE').innerHTML = chartCache.se;
  // 緩衝曲線
  const series=[]; const cols=['#4da3ff','#3ecf6f','#ffb454','#c792ff','#ff8fa3'];
  [25,50,75,100].forEach((tm,idx)=>{
    const p=[]; for(let i=0;i<=28;i++){ const ss=10**(-2+ (2.3)*i/28); const r=solveCushion(st.mat, ss, st.Hcm, tm/10); p.push([ss, Math.min(400,r.G)]); }
    series.push({pts:p, color:cols[idx], width: tm===st.t?3:1.6, dash: tm===st.t?'':'4 3'});
  });
  const face = res.face || worst;
  chartCache.cushion = svgChart({series, xLog:true, xMin:0.01, xMax:2, yMin:0, yMax:300,
    markers:[{x:face.ss, y:Math.min(300,face.G), label:`設計点 t=${st.t}mm`}],
    xLabel:'静的応力 (kgf/cm²)', yLabel:'最大加速度 (G)', hline:st.allowG, hlineLabel:'許容 '+st.allowG+' G'});
  $('chCushion').innerHTML = chartCache.cushion +
    `<div class="note">線：左から厚さ 25 / 50 / 75 / 100 mm（太線＝現在の厚さ）。補正係数を含まない素の緩衝曲線です。</div>`;
  // 振動
  const va = vibAnalysis(st);
  const vp=[]; for(let i=0;i<=80;i++){ const f=10**(-0.3+ (2.6)*i/80); vp.push([f, Math.min(8,transmissibility(f, va.fn, st.zeta))]); }
  chartCache.vib = svgChart({series:[{pts:vp,color:'#c792ff'}], xLog:true, xMin:0.5, xMax:200, yMin:0, yMax:8,
    markers:[{x:va.fn, y:Math.min(8,transmissibility(va.fn,va.fn,st.zeta)), label:`共振 ${fmt(va.fn,1)} Hz`}],
    xLabel:'振動数 (Hz)', yLabel:'伝達率', hline:1, hlineLabel:'伝達率 1'});
  $('chVib').innerHTML = chartCache.vib;
  $('vibOut').innerHTML = `<div class="kv">
    <span>静的応力（面）</span><b>${fmt(va.ss,3)} kgf/cm²</b>
    <span>静的ひずみ / たわみ</span><b>${fmt(va.est,3)} / ${fmt(va.dst,1)} mm</b>
    <span>固有振動数 fn</span><b>${fmt(va.fn,1)} Hz</b>
    <span>共振時の伝達率（ピーク）</span><b>${fmt(transmissibility(va.fn,va.fn,st.zeta),1)} 倍</b></div>
    <div class="note">輸送振動で問題になりやすい 3〜30 Hz 帯に共振がある場合は、緩衝材の硬さ・受圧面積の見直しが有効です。</div>`;
  // クリープ
  const ca = creepAnalysis(st), cp=[];
  for(let i=0;i<=60;i++){ const th=10**(-1+ (6)*i/60); cp.push([th, st.t*(1-ca.loss(th))]); }
  chartCache.creep = svgChart({series:[{pts:cp,color:'#ffb454'}], xLog:true, xMin:0.1, xMax:1e5, yMin:0,
    markers:[{x:st.creepDays*24, y:ca.tAfter, label:`${st.creepDays}日後 ${fmt(ca.tAfter,1)} mm`}],
    xLabel:'時間 (h)', yLabel:'厚さ (mm)'});
  $('chCreep').innerHTML = chartCache.creep;
  $('creepOut').innerHTML = `<div class="kv">
    <span>応力比（静的応力／プラトー応力）</span><b>${fmt(ca.ratio,2)}</b>
    <span>${st.creepDays} 日後の厚さ</span><b>${fmt(ca.tAfter,1)} mm（減少 ${fmt(st.t-ca.tAfter,1)} mm / ${fmt((st.t-ca.tAfter)/st.t*100,1)}%）</b></div>`;
  // 箱圧縮
  const b = bctAnalysis();
  $('bctOut').innerHTML = `<div class="kv">
    <span>箱周長</span><b>${b.per} mm</b>
    <span>箱圧縮強さ BCT（推定）</span><b>${fmt(b.bctKgf,0)} kgf</b>
    <span>低下係数後の強さ</span><b>${fmt(b.deratedKgf,0)} kgf</b>
    <span>最下段の積載荷重（${num('stackN',3)}段）</span><b>${fmt(b.load,1)} kgf</b>
    <span>許容積載荷重（安全率 ${num('sfStack',3)}）</span><b>${fmt(b.allow,0)} kgf</b>
    <span>積み重ね可否</span><b class="${b.ok?'j-ok':'j-bad'}">${b.ok?'○ 積み重ね可能':'× 強度不足'}</b>
    <span>許容段数（目安）</span><b>${b.maxN} 段</b></div>`;
}

const ORI_LABEL = {face:'面落下', edge:'陵（辺）落下', corner:'角落下'};
const JUDGE_TXT = {ok:'<span class="judge j-ok">◎ 合格</span>', warn:'<span class="judge j-warn">△ 合格（余裕小）</span>',
                   bad:'<span class="judge j-bad">× 不合格</span>', bottom:'<span class="judge j-bad">× 底づき</span>'};
function renderResults(st, res){
  const worst = worstOf(res);
  $('areaVal').textContent = fmt(st.areaFace,0);
  $('kRepVal').textContent = '×'+fmt(repFactor(st.mat, st.nDrops),2);
  $('dVelEq').textContent = fmt((num('dVel',3)*100)**2/(2*981),0);
  if(!worst){ $('resBanner').innerHTML=''; $('resTable').innerHTML='<div class="note">評価する姿勢が選択されていません。</div>'; $('seqTable').innerHTML=''; return; }
  const cls = worst.judge==='ok'?'ok':(worst.judge==='warn'?'warn':'bad');
  $('resBanner').innerHTML = `<div class="banner ${cls}">最悪ケース：${ORI_LABEL[worst.ori]} 最大加速度 ${fmt(worst.Gc,1)} G（許容 ${st.allowG} G）／ 余裕率 ${fmt(worst.margin,0)}% ${worst.bottoming?'／ ⚠ 底づき（緩衝材が潰れきっています）':''} — ${JUDGE_TXT[worst.judge]}</div>`;
  let h = `<table><tr><th class="l">姿勢</th><th>受圧面積<br>(cm²)</th><th>静的応力<br>(kgf/cm²)</th><th>最大ひずみ</th><th>圧縮量<br>(mm)</th><th>衝撃後<br>残存厚さ(mm)</th><th>最大G<br>(補正前)</th><th>補正<br>係数</th><th>最大G<br>(補正後)</th><th>余裕率</th><th>判定</th></tr>`;
  for(const o of ['face','edge','corner']){ const r=res[o]; if(!r) continue;
    h += `<tr${r===worst?' style="background:rgba(255,180,84,.08)"':''}><td class="l">${ORI_LABEL[o]}</td><td>${fmt(r.A,0)}</td><td>${fmt(r.ss,3)}</td><td>${fmt(r.eps,2)}</td><td>${fmt(r.delta,1)}</td><td>${fmt(r.resid,1)}</td><td>${fmt(r.G,1)}</td><td>×${fmt(r.kAll,2)}</td><td><b>${fmt(r.Gc,1)}</b></td><td>${fmt(r.margin,0)}%</td><td>${JUDGE_TXT[r.judge]}</td></tr>`;
  }
  h += '</table>';
  h += `<div class="note">衝撃パルス持続時間（最悪姿勢・半正弦波近似）：約 ${fmt(worst.pulseT,1)} ms ／ 衝突速度 ${fmt(Math.sqrt(2*9.81*st.Hcm/100),2)} m/s ／ 補正係数内訳：繰り返し ×${fmt(worst.kRep,2)}・温度 ×${fmt(st.kTemp,2)}・温湿度 ×${fmt(st.kHum,2)}</div>`;
  $('resTable').innerHTML = h;
  // 系列評価
  const seqMode = $('seqSel').value;
  if(seqMode!=='none'){
    const drops = evalSequence(st);
    const w = drops.reduce((a,b)=> b.Gc>a.Gc?b:a, drops[0]);
    let sh = `<h3 style="margin:12px 0 4px;color:var(--accent)">${seqMode==='ista'?'ISTA 1A':'JIS Z 0202'} 落下系列の評価（全10回）</h3>`;
    sh += `<table><tr><th>#</th><th class="l">方向</th><th>受圧面積(cm²)</th><th>静的応力</th><th>最大ひずみ</th><th>最大G(補正後)</th><th>判定</th></tr>`;
    for(const d of drops) sh += `<tr${d===w?' style="background:rgba(255,107,94,.10)"':''}><td>${d.no}</td><td class="l">${d.label}</td><td>${fmt(d.A,0)}</td><td>${fmt(d.ss,3)}</td><td>${fmt(d.eps,2)}${d.bottoming?'（底づき）':''}</td><td><b>${fmt(d.Gc,1)}</b></td><td>${JUDGE_TXT[d.judge]}</td></tr>`;
    sh += `</table><div class="note">系列内の最悪は #${w.no} ${w.label}（${fmt(w.Gc,1)} G）。面の受圧面積は各面の寸法から、稜は隣接2面の相乗平均×稜係数、角は底面×角係数で近似しています（マニュアル参照）。</div>`;
    $('seqTable').innerHTML = sh;
    chartCache.seqDrops = drops;
  } else { $('seqTable').innerHTML=''; chartCache.seqDrops=null; }
  renderCharts(st, res);
}

/* ================= 3D 表示 ================= */
const view = $('view3d');
const renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0e13);
const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2027, 1.1));
const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2.5,4,2); scene.add(dl);
const dl2 = new THREE.DirectionalLight(0x88aaff, 0.7); dl2.position.set(-3,2,-2); scene.add(dl2);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(30,30), new THREE.MeshStandardMaterial({color:0x141a21, roughness:1}));
ground.rotation.x = -Math.PI/2; ground.position.y = -0.001; scene.add(ground);
const grid = new THREE.GridHelper(10, 50, 0x2c3949, 0x1c2733); scene.add(grid);

let asm = null, prodMesh = null, botCushions = [], topCushions = [], importedGeo = null;
const M = mm => mm/1000;
function boxMesh(w,h,d,color,opts={}){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    new THREE.MeshStandardMaterial({color, roughness:0.75, metalness:0.05, ...opts}));
  return m;
}
function disposeGroup(g){ g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material && o.material.dispose) o.material.dispose(); }); }

function buildAssembly(st){
  if(asm){ scene.remove(asm); disposeGroup(asm); }
  asm = new THREE.Group(); botCushions=[]; topCushions=[];
  const L=M(st.L), W=M(st.W), H=M(st.H), t=M(st.t);
  // 製品
  if(importedGeo){
    prodMesh = new THREE.Mesh(importedGeo, new THREE.MeshStandardMaterial({color:0x7fb2e5, roughness:0.5, metalness:0.25}));
    const bb = importedGeo.boundingBox, sz = new THREE.Vector3(); bb.getSize(sz);
    const c = new THREE.Vector3(); bb.getCenter(c);
    prodMesh.geometry = importedGeo; // 座標は mm 単位で保持し group 側で縮尺
    prodMesh.position.set(-c.x/1000, -bb.min.y/1000 + t, -c.z/1000);
    prodMesh.scale.setScalar(0.001);
    prodMesh.userData.baseY = prodMesh.position.y; prodMesh.userData.isImport = true;
  } else {
    prodMesh = boxMesh(L,H,W,0x7fb2e5,{roughness:0.45, metalness:0.2});
    prodMesh.position.y = t + H/2; prodMesh.userData.baseY = prodMesh.position.y;
  }
  asm.add(prodMesh);
  // 緩衝材
  const cmat = st.mat.color;
  const addCush = (mesh, top)=>{ mesh.userData.top = top; (top?topCushions:botCushions).push(mesh); asm.add(mesh); };
  if(st.place==='full'){
    const b = boxMesh(L,t,W,cmat); b.position.y=t/2; addCush(b,false);
    const tp = boxMesh(L,t,W,cmat); tp.position.y=t+H+t/2; addCush(tp,true);
  } else if(st.place==='corner'){
    const pa=M(num('padA',100)), pb=M(num('padB',100));
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const b = boxMesh(pa,t,pb,cmat); b.position.set(sx*(L/2-pa/2), t/2, sz*(W/2-pb/2)); addCush(b,false);
      const tp = boxMesh(pa,t,pb,cmat); tp.position.set(sx*(L/2-pa/2), t+H+t/2, sz*(W/2-pb/2)); addCush(tp,true);
    }
  } else {
    const fw=M(num('frameW',60));
    const mk=(top)=>{
      const y = top? t+H+t/2 : t/2;
      const b1=boxMesh(L,t,fw,cmat); b1.position.set(0,y, (W/2-fw/2)); addCush(b1,top);
      const b2=boxMesh(L,t,fw,cmat); b2.position.set(0,y,-(W/2-fw/2)); addCush(b2,top);
      const b3=boxMesh(fw,t,Math.max(0.01,W-2*fw),cmat); b3.position.set( (L/2-fw/2),y,0); addCush(b3,top);
      const b4=boxMesh(fw,t,Math.max(0.01,W-2*fw),cmat); b4.position.set(-(L/2-fw/2),y,0); addCush(b4,top);
    };
    mk(false); mk(true);
  }
  // 外箱
  if($('boxUse').checked){
    const bl=M(num('boxL',520)), bw=M(num('boxW',420)), bh=M(num('boxH',340));
    const boxG = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(bl,bh,bw),
      new THREE.MeshStandardMaterial({color:0xd9a066, transparent:true, opacity:0.13, roughness:0.9, side:THREE.DoubleSide, depthWrite:false}));
    shell.position.y = bh/2; boxG.add(shell);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry),
      new THREE.LineBasicMaterial({color:0xd9a066}));
    edges.position.y = bh/2; boxG.add(edges);
    asm.add(boxG);
  }
  scene.add(asm);
  // カメラのフレーミング（対象サイズが大きく変わったら合わせ直す）
  const maxDim = Math.max(L, W, H);
  if(!buildAssembly.framed || maxDim > buildAssembly.framed*1.6 || maxDim < buildAssembly.framed*0.35){
    const d = maxDim*2.3 + 0.5;
    camera.position.set(d*0.85, d*0.62, d*0.85);
    controls.target.set(0, (2*t+H)/2, 0);
    buildAssembly.framed = maxDim;
  }
}
function resize(){
  const w = view.clientWidth, h = view.clientHeight;
  if(w>0 && h>0){ renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); }
}
new ResizeObserver(resize).observe(view);

/* 落下アニメーション */
const anim = {playing:false, time:0, dur:3};
function animPose(st, res){
  const ori = $('animOri').value;
  const r = res[ori] || worstOf(res); if(!r) return null;
  const t = st.t/1000, H = st.H/1000;
  const tFall = Math.sqrt(2*(st.Hcm/100)/9.81)*1.6; // ゆっくり目に
  const tImp = Math.max(0.8, Math.min(2.2, r.pulseT/1000*14));
  const tSettle = 0.9;
  const dur = tFall + tImp + tSettle;
  const epsMax = r.eps, residT = (st.t - (r.delta*st.mat.set))/1000;
  return {r, t, H, tFall, tImp, tSettle, dur, epsMax, residT,
    pose(time){
      let drop = st.Hcm/1000, comp = 0, tilt = 0; // drop: 製品群の追加高さ, comp: 底緩衝材の現厚さ
      let curT = t;
      if(time < tFall){
        const u = time/tFall; drop = (st.Hcm/1000)*(1-u*u); tilt = u;
      } else if(time < tFall+tImp){
        const u = (time-tFall)/tImp; drop = 0; comp = Math.sin(Math.PI*u)*epsMax; curT = t*(1-comp); tilt = 1;
      } else {
        const u = Math.min(1,(time-tFall-tImp)/tSettle);
        drop = 0; curT = residT + (t-residT)*0; // 衝撃後は残存厚さで静止
        curT = residT; tilt = 1;
        // 小さな跳ね返り
        drop = Math.sin(u*Math.PI)*0.01*(1-u);
      }
      return {drop, curT, tilt};
    }};
}
let curPose = null;
function applyPose(st, p){
  if(!asm || !p) return;
  const H = st.H/1000, t = st.t/1000;
  for(const c of botCushions){ c.scale.y = p.curT/t; c.position.y = p.curT/2; }
  const lift = p.drop + (p.curT - t);
  if(prodMesh){
    if(prodMesh.userData.isImport) prodMesh.position.y = prodMesh.userData.baseY + lift;
    else prodMesh.position.y = prodMesh.userData.baseY + lift;
  }
  for(const c of topCushions) c.position.y += 0; // 上パッドは製品と一緒に移動させるため group 化の代わりに個別調整
  // 上パッド・製品をまとめて動かす：asm 内の上部要素は position を再計算
  const ori = $('animOri').value;
  asm.rotation.set(0,0,0);
  if(ori==='edge'){ asm.rotation.z = -0.42*p.tilt; asm.position.y = Math.abs(Math.sin(asm.rotation.z))* (st.L/1000)/2 * 0; }
  if(ori==='corner'){ asm.rotation.z = -0.30*p.tilt; asm.rotation.x = 0.30*p.tilt; }
  asm.position.y = 0;
  // 上パッド追随
  for(const c of topCushions){ const base = t + H + t/2; c.position.y = base + lift; }
}
let lastRes = null, lastSt = null;
const clock = new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt = Math.min(0.05, clock.getDelta());
  if(anim.playing && curPose){
    anim.time += dt*parseFloat($('animSpeed').value);
    if(anim.time >= curPose.dur){ anim.time = curPose.dur; anim.playing=false; $('btnPlay').textContent='▶ 落下アニメーション再生'; }
    applyPose(lastSt, curPose.pose(anim.time));
    $('animState').textContent = `再生中 ${fmt(anim.time,1)} / ${fmt(curPose.dur,1)} 秒（衝撃の瞬間はスローモーション）`;
  }
  controls.update();
  renderer.render(scene, camera);
});
function snapshot(phase){
  // phase: 0=空中, 1=接触直前, 2=最大圧縮, 3=静止
  if(!curPose || !lastSt) return null;
  const times = [0, curPose.tFall*0.98, curPose.tFall + curPose.tImp/2, curPose.dur];
  applyPose(lastSt, curPose.pose(times[phase]));
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  applyPose(lastSt, curPose.pose(anim.time));
  return url;
}

/* ================= 3Dモデル読込（OBJ / STL 自前パーサ） ================= */
function geometryFromPositions(pos){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos),3));
  g.computeVertexNormals(); g.computeBoundingBox();
  return g;
}
function parseSTL(buf){
  const dv = new DataView(buf);
  const isBin = buf.byteLength >= 84 && (84 + dv.getUint32(80,true)*50 === buf.byteLength);
  const pos = [];
  if(isBin){
    const n = dv.getUint32(80,true); let off = 84;
    for(let i=0;i<n;i++){
      off += 12; // 法線
      for(let k=0;k<3;k++){ pos.push(dv.getFloat32(off,true), dv.getFloat32(off+4,true), dv.getFloat32(off+8,true)); off += 12; }
      off += 2;
    }
  } else {
    const txt = new TextDecoder().decode(buf);
    const re = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g; let m;
    while((m = re.exec(txt))) pos.push(+m[1], +m[2], +m[3]);
  }
  if(pos.length<9) throw new Error('STL から三角形を読み取れませんでした');
  return geometryFromPositions(pos);
}
function parseOBJ(text){
  const vs = []; const pos = [];
  const lines = text.split(/\r?\n/);
  for(const ln of lines){
    const p = ln.trim().split(/\s+/);
    if(p[0]==='v') vs.push([+p[1],+p[2],+p[3]]);
    else if(p[0]==='f'){
      const idx = p.slice(1).map(tok=>{ let i = parseInt(tok.split('/')[0],10); if(i<0) i = vs.length + i + 1; return i-1; });
      for(let k=1;k+1<idx.length;k++){ for(const j of [idx[0], idx[k], idx[k+1]]){ const v = vs[j]; if(v) pos.push(v[0],v[1],v[2]); } }
    }
  }
  if(pos.length<9) throw new Error('OBJ から面を読み取れませんでした');
  return geometryFromPositions(pos);
}
function meshVolume(g){
  const p = g.getAttribute('position'); let v = 0;
  for(let i=0;i<p.count;i+=3){
    const ax=p.getX(i),ay=p.getY(i),az=p.getZ(i), bx=p.getX(i+1),by=p.getY(i+1),bz=p.getZ(i+1), cx=p.getX(i+2),cy=p.getY(i+2),cz=p.getZ(i+2);
    v += (ax*(by*cz-bz*cy) - ay*(bx*cz-bz*cx) + az*(bx*cy-by*cx))/6;
  }
  return Math.abs(v);
}
async function loadModelFile(file){
  const unit = parseFloat($('impUnit').value);
  const buf = await file.arrayBuffer();
  let g;
  if(/\.stl$/i.test(file.name)){ g = parseSTL(buf); g.rotateX(-Math.PI/2); } // STL は Z-up 前提で Y-up へ変換
  else if(/\.obj$/i.test(file.name)) g = parseOBJ(new TextDecoder().decode(buf));
  else throw new Error('対応形式は OBJ / STL です');
  g.scale(unit, unit, unit); // mm へ
  g.computeBoundingBox();
  const bb = g.boundingBox, sz = new THREE.Vector3(); bb.getSize(sz);
  importedGeo = g;
  $('pL').value = Math.round(sz.x); $('pW').value = Math.round(sz.z); $('pH').value = Math.round(sz.y);
  const vol = meshVolume(g)/1000; // cm³
  $('impInfo').innerHTML = `読込完了：<b>${file.name}</b> ／ 外形 ${fmt(sz.x,0)} × ${fmt(sz.z,0)} × ${fmt(sz.y,0)} mm ／ 体積 約 ${fmt(vol,0)} cm³（閉じたメッシュの場合）／ 寸法欄へ反映しました。質量は製品の実測値を入力してください。`;
  refresh();
}

/* ================= 自動設計 ================= */
function autoDesign(){
  const st = readState();
  const mats = allMaterials();
  const thickList = st.mass>300 ? [40,60,80,100,150,200,300] : [20,30,40,50,60,80,100,120];
  const fracs = [0.15, 0.22, 0.30];
  const cands = [];
  for(const m of mats){
    for(const t of thickList){
      for(const f of fracs){
        const pa = Math.max(40, Math.round(st.L*f/5)*5), pb = Math.max(40, Math.round(st.W*f/5)*5);
        const A = 4*pa*pb/100;
        const tmp = {...st, mat:m, t, place:'corner'};
        const rs = {face:evalArea(tmp, A), edge:evalArea(tmp, A*st.fEdge), corner:evalArea(tmp, A*st.fCorner)};
        const worst = Math.max(rs.face.Gc, rs.edge.Gc, rs.corner.Gc);
        const vol = 8*pa*pb*t/1000; // cm³（8隅分）
        cands.push({m, t, pa, pb, A, worst, vol, ok: worst<=st.allowG, bottom: rs.face.bottoming||rs.corner.bottoming});
      }
    }
  }
  const feas = cands.filter(c=>c.ok).sort((a,b)=> (a.vol-b.vol) || (a.worst-b.worst));
  const best = feas.length ? feas[0] : cands.slice().sort((a,b)=>a.worst-b.worst)[0];
  // 適用
  if(customMaterial && best.m.id==='custom'){ /* matSel に custom が含まれる */ }
  $('matSel').value = best.m.id;
  $('placeSel').value = 'corner';
  $('padA').value = best.pa; $('padB').value = best.pb;
  $('cushT').value = best.t; $('cushTRange').value = Math.min(120, best.t);
  let h = '';
  if(feas.length){
    h += `<div class="banner ok">自動設計を適用しました：${best.m.name} ／ 厚さ ${best.t} mm ／ コーナーパッド ${best.pa}×${best.pb} mm（8隅）→ 最悪 G ${fmt(best.worst,1)}（許容 ${st.allowG}）</div>`;
  } else {
    h += `<div class="banner bad">許容 G ${st.allowG} を満たす組み合わせが探索範囲にありませんでした。一番近い案（最悪 G ${fmt(best.worst,1)}、あと ${fmt(best.worst-st.allowG,1)} G 不足）を適用しています。落下高さを下げる、製品の脆弱部を補強する、懸垂保持などの別レイアウトを検討してください。</div>`;
  }
  const show = (feas.length? feas.slice(0,5) : cands.sort((a,b)=>a.worst-b.worst).slice(0,5));
  h += `<table><tr><th class="l">候補（材料／厚さ／パッド）</th><th>最悪G</th><th>緩衝材体積(L)</th><th>判定</th></tr>`;
  for(const c of show) h += `<tr${c===best?' style="background:rgba(77,163,255,.10)"':''}><td class="l">${c.m.name} ／ ${c.t}mm ／ ${c.pa}×${c.pb}mm</td><td>${fmt(c.worst,1)}</td><td>${fmt(c.vol/1000,1)}</td><td>${c.ok?'<span class="j-ok">○</span>':'<span class="j-bad">×</span>'}</td></tr>`;
  h += `</table><div class="note">レイアウトは成形発泡材の典型（8隅コーナーパッド＋上下押さえ）を仮定。探索は材料×厚さ×パッド寸法の組合せで、最悪姿勢の G が許容以下になる案から緩衝材体積の小さい順に選んでいます。適用後は通常の入力として手動調整できます。</div>`;
  $('autoResults').innerHTML = h;
  refresh();
}

/* ================= プリセット適用 ================= */
function applyPreset(p){
  const wasHimpact = $('dMode').value==='himpact';
  $('dMode').value = 'drop';
  if(wasHimpact && !PRESET_H[p.name]){ $('dH').value = 60; $('dHRange').value = 60; }
  $('pName').value = p.name; $('pMass').value = p.m; $('pL').value = p.L; $('pW').value = p.W; $('pH').value = p.H;
  $('pAllowG').value = p.G; $('matSel').value = p.mat; $('placeSel').value = p.place;
  $('cushT').value = p.t; $('cushTRange').value = Math.min(120,p.t);
  if(p.place==='corner'){ $('padA').value = p.pa||120; $('padB').value = p.pb||120; }
  if(p.place==='frame'){ $('frameW').value = PRESET_FW[p.name] || 60; }
  if(PRESET_H[p.name]){ $('dMode').value='drop'; $('dH').value = PRESET_H[p.name]; $('dHRange').value = Math.min(150, PRESET_H[p.name]); }
  $('oriFace').checked = true; $('oriEdge').checked = true; $('oriCorner').checked = true;
  boxAuto = true; grossAuto = true;
  $('presetProdInfo').textContent = `適用しました：${p.name}（代表値）。` + (p.note||'');
  refresh();
}
function applyAirdrop(){
  const p = AIRDROP_PRESET;
  $('pName').value = p.name; $('pMass').value = p.m; $('pL').value = p.L; $('pW').value = p.W; $('pH').value = p.H;
  $('pAllowG').value = p.G; $('matSel').value = p.mat; $('placeSel').value = p.place;
  $('cushT').value = p.t; $('cushTRange').value = 120;
  $('padA').value = p.pa; $('padB').value = p.pb;
  $('oriFace').checked = true; $('oriEdge').checked = false; $('oriCorner').checked = false;
  $('dMode').value = 'himpact'; $('dVel').value = 7.5;
  boxAuto = true; grossAuto = true;
  $('presetProdInfo').textContent = p.note;
  refresh();
}

/* ================= ケース保存 ================= */
const INPUT_IDS = ['pName','pMass','pL','pW','pH','pAllowG','dMode','dH','dVel','presetSel','seqSel','oriFace','oriEdge','oriCorner','fEdge','fCorner','nDrops','kTemp','kHum','matSel','cushT','placeSel','padA','padB','frameW','boxUse','boxL','boxW','boxH','fluteSel','ectIn','calIn','vibZeta','creepDays','grossMass','stackN','sfStack','kRHb','kTimeB'];
function gatherInputs(){ const o={}; for(const id of INPUT_IDS){ const el=$(id); if(!el) continue; o[id] = el.type==='checkbox' ? el.checked : el.value; } return o; }
function applyInputs(o){ for(const id of INPUT_IDS){ const el=$(id); if(!el || !(id in o)) continue; if(el.type==='checkbox') el.checked = !!o[id]; else el.value = o[id]; } }
const CASE_KEY = 'kansho_cases_v1';
function loadCases(){ try { return JSON.parse(localStorage.getItem(CASE_KEY)||'{}'); } catch(e){ return {}; } }
function saveCases(c){ localStorage.setItem(CASE_KEY, JSON.stringify(c)); }
function refreshCaseSel(){
  const cases = loadCases(); const sel = $('caseSel');
  sel.innerHTML = '';
  const names = Object.keys(cases);
  if(!names.length){ sel.innerHTML = '<option value="">（保存済みケースなし）</option>'; return; }
  for(const n of names){ const op = document.createElement('option'); op.value=n; op.textContent = `${n}（${cases[n].savedAt}）`; sel.appendChild(op); }
}

/* ================= レポート ================= */
function conditionsTable(st){
  return `<table><tr><th>項目</th><th>値</th></tr>
  <tr><td>製品</td><td>${st.name} ／ ${st.mass} kg ／ ${st.L}×${st.W}×${st.H} mm ／ 許容 ${st.allowG} G</td></tr>
  <tr><td>衝撃条件</td><td>${st.mode==='himpact' ? `水平衝撃 速度 ${st.vel} m/s（等価落下高さ ${fmt(st.Hcm,0)} cm）` : `自由落下 ${fmt(st.Hcm,0)} cm`}</td></tr>
  <tr><td>緩衝材</td><td>${st.mat.name} ／ 厚さ ${st.t} mm ／ 配置 ${st.place==='full'?'全面パッド':st.place==='corner'?'コーナーパッド':'額縁フレーム'} ／ 受圧面積（面） ${fmt(st.areaFace,0)} cm²</td></tr>
  <tr><td>補正</td><td>落下回数 ${st.nDrops} 回 ／ 温度 ×${fmt(st.kTemp,2)} ／ 温湿度 ×${fmt(st.kHum,2)}</td></tr></table>`;
}
function resultsTableHTML(st, res){
  const worst = worstOf(res); if(!worst) return '<p>結果なし</p>';
  let h = `<p><b>最悪ケース：${ORI_LABEL[worst.ori]} 最大加速度 ${fmt(worst.Gc,1)} G（許容 ${st.allowG} G）／ 余裕率 ${fmt(worst.margin,0)}%</b></p>`;
  h += `<table><tr><th>姿勢</th><th>受圧面積(cm²)</th><th>静的応力</th><th>最大ひずみ</th><th>圧縮量(mm)</th><th>最大G(補正後)</th><th>余裕率</th></tr>`;
  for(const o of ['face','edge','corner']){ const r=res[o]; if(!r) continue;
    h += `<tr><td>${ORI_LABEL[o]}</td><td>${fmt(r.A,0)}</td><td>${fmt(r.ss,3)}</td><td>${fmt(r.eps,2)}</td><td>${fmt(r.delta,1)}</td><td>${fmt(r.Gc,1)}</td><td>${fmt(r.margin,0)}%</td></tr>`; }
  return h + '</table>';
}
function reportViewerScript(st, res){
  const worst = worstOf(res);
  const params = {L:st.L, W:st.W, H:st.H, t:st.t, place:st.place, padA:num('padA',100), padB:num('padB',100), frameW:num('frameW',60),
    matColor:'#'+st.mat.color.toString(16).padStart(6,'0'), Hcm:st.Hcm, eps:worst?worst.eps:0.3, set:st.mat.set, delta:worst?worst.delta:10,
    geoB64: null};
  if(importedGeo){
    const pos = importedGeo.getAttribute('position');
    if(pos.count*3*4 < 3_000_000){
      const bytes = new Uint8Array(new Float32Array(pos.array).buffer);
      let bin=''; for(let i=0;i<bytes.length;i+=8192) bin += String.fromCharCode.apply(null, bytes.subarray(i,i+8192));
      params.geoB64 = btoa(bin);
    }
  }
  const js = 'const P=' + JSON.stringify(params) + ';\n' +
`const cvs=document.getElementById("v3d"); const r=new THREE.WebGLRenderer({canvas:cvs,antialias:true});
const sc=new THREE.Scene(); sc.background=new THREE.Color(0x0a0e13);
const cam=new THREE.PerspectiveCamera(45, 16/10, 0.01, 200);
const ct=new OrbitControls(cam, cvs); ct.enableDamping=true;
sc.add(new THREE.HemisphereLight(0xdfe8ff,0x1a2027,1.1));
const dl=new THREE.DirectionalLight(0xffffff,2.2); dl.position.set(2.5,4,2); sc.add(dl);
const gr=new THREE.Mesh(new THREE.PlaneGeometry(30,30), new THREE.MeshStandardMaterial({color:0x141a21})); gr.rotation.x=-Math.PI/2; sc.add(gr);
const M=v=>v/1000; const L=M(P.L),W=M(P.W),H=M(P.H),T=M(P.t);
const grp=new THREE.Group(); sc.add(grp);
function bx(w,h,d,c,x,y,z){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color:c,roughness:0.7})); m.position.set(x,y,z); grp.add(m); return m; }
let prod;
if(P.geoB64){ const bin=atob(P.geoB64); const buf=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) buf[i]=bin.charCodeAt(i);
  const g=new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buf.buffer),3)); g.computeVertexNormals(); g.computeBoundingBox();
  prod=new THREE.Mesh(g, new THREE.MeshStandardMaterial({color:0x7fb2e5,roughness:0.5})); prod.scale.setScalar(0.001);
  const bb=g.boundingBox; prod.position.set(-(bb.min.x+bb.max.x)/2000, -bb.min.y/1000+T, -(bb.min.z+bb.max.z)/2000); grp.add(prod); prod.userData.y=prod.position.y;
} else { prod=bx(L,H,W,0x7fb2e5,0,T+H/2,0); prod.userData.y=T+H/2; }
const bots=[];
function cush(w,d,x,z,top){ const m=bx(w,T,d,P.matColor,x, top? T+H+T/2 : T/2, z); if(!top) bots.push(m); else m.userData.topY=T+H+T/2, m.userData.top=true, tops.push(m); }
const tops=[];
if(P.place==="full"){ cush(L,W,0,0,false); cush(L,W,0,0,true); }
else if(P.place==="corner"){ const pa=M(P.padA),pb=M(P.padB); for(const sx of [-1,1]) for(const sz of [-1,1]){ cush(pa,pb,sx*(L/2-pa/2),sz*(W/2-pb/2),false); cush(pa,pb,sx*(L/2-pa/2),sz*(W/2-pb/2),true); } }
else { const fw=M(P.frameW); const fr=(top)=>{ cush(L,fw,0,(W/2-fw/2),top); cush(L,fw,0,-(W/2-fw/2),top); cush(fw,Math.max(0.01,W-2*fw),(L/2-fw/2),0,top); cush(fw,Math.max(0.01,W-2*fw),-(L/2-fw/2),0,top); }; fr(false); fr(true); }
const dist=Math.max(L,W,H)*2.6+0.6; cam.position.set(dist*0.9,dist*0.7,dist*0.9); ct.target.set(0,(2*T+H)/2,0);
let playing=false, t0=0;
const tFall=Math.sqrt(2*(P.Hcm/100)/9.81)*1.6, tImp=1.2, tSet=0.9, dur=tFall+tImp+tSet;
function pose(time){ let drop=P.Hcm/1000, curT=T;
  if(time<tFall){ const u=time/tFall; drop=(P.Hcm/1000)*(1-u*u); }
  else if(time<tFall+tImp){ const u=(time-tFall)/tImp; drop=0; curT=T*(1-Math.sin(Math.PI*u)*P.eps); }
  else { drop=0; curT=M(P.t-P.delta*P.set); }
  for(const b of bots){ b.scale.y=curT/T; b.position.y=curT/2; }
  const lift=drop+(curT-T); prod.position.y=prod.userData.y+lift;
  for(const tp of tops) tp.position.y=tp.userData.topY+lift; }
document.getElementById("playBtn").addEventListener("click",()=>{ playing=!playing; if(anim>=dur) anim=0; document.getElementById("playBtn").textContent=playing?"⏸ 一時停止":"▶ 再生"; });
let anim=0, last=performance.now();
function loop(now){ requestAnimationFrame(loop); const dt=Math.min(0.05,(now-last)/1000); last=now;
  if(playing){ anim+=dt; if(anim>=dur){ anim=dur; playing=false; document.getElementById("playBtn").textContent="▶ 再生"; } pose(anim); }
  ct.update(); r.render(sc,cam); }
function rs(){ const w=cvs.clientWidth||640; cvs.width=w; cvs.height=w*10/16; cam.aspect=w/(w*10/16); cam.updateProjectionMatrix(); r.setSize(w,w*10/16,false); }
window.addEventListener("resize",rs); rs(); pose(0); requestAnimationFrame(loop);`;
  return js;
}
function buildReportHTML(){
  const st = lastSt, res = lastRes; if(!st || !res) return null;
  const frames = [0,1,2,3].map(i=>snapshot(i)).filter(Boolean);
  const viewer = reportViewerScript(st, res);
  const html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>緩衝包装設計レポート ' + st.name + '</title>' +
  '<style>body{font-family:sans-serif;background:#0e1319;color:#e8edf3;margin:24px;line-height:1.6}table{border-collapse:collapse;margin:10px 0}th,td{border:1px solid #2c3949;padding:5px 8px}h1{font-size:20px}h2{color:#4da3ff;font-size:16px;margin-top:26px}img{max-width:48%}canvas{width:100%;max-width:760px;background:#0a0e13}.note{color:#9aa7b5;font-size:12px}</style>' +
  '<script type="importmap">{"imports":{"three":"data:text/javascript;base64,' + window.__THREE_B64__ + '","three/addons/OrbitControls.js":"data:text/javascript;base64,' + window.__OC_B64__ + '"}}<\/script></head><body>' +
  '<h1>緩衝包装設計レポート：' + st.name + '</h1><p class="note">緩衝職人 Ver.20261207.1.00 ／ Snow Moon ／ ' + new Date().toLocaleString('ja-JP') + '</p>' +
  '<h2>設計条件</h2>' + conditionsTable(st) +
  '<h2>計算結果</h2>' + resultsTableHTML(st, res) +
  ($('seqTable').innerHTML ? '<h2>落下系列の評価</h2>' + $('seqTable').innerHTML : '') +
  '<h2>グラフ</h2>' + chartCache.pulse + chartCache.se + chartCache.cushion +
  '<h2>振動・クリープ</h2>' + chartCache.vib + chartCache.creep +
  '<h2>3D（回転・ズーム・再生可能）</h2><canvas id="v3d"></canvas><br><button id="playBtn">▶ 再生</button>' +
  '<h2>落下キーフレーム</h2>' + frames.map(u=>'<img src="'+u+'">').join(' ') +
  '<h2>計算方法と限界</h2><p class="note">エネルギー収支に基づく緩衝計算（緩衝曲線法）。材料の σ–ε 特性は公開資料の代表値であり、個別製品の最終確認には実機落下試験（JIS Z 0200／Z 0202）が必要です。詳細はマニュアル参照。</p>' +
  '<script type="module">import * as THREE from "three"; import { OrbitControls } from "three/addons/OrbitControls.js"; window.THREE=THREE; window.OrbitControls=OrbitControls;<\/script>' +
  '<script type="module">' + viewer + '<\/script></body></html>';
  return html;
}

/* ================= ヘルプ ================= */
const HELP_HTML = `
<h2>緩衝職人 ヘルプ・計算方法</h2>
<h3>使い方</h3>
<p>製品（寸法または OBJ／STL モデル）・落下条件・緩衝材を設定すると、姿勢ごとの最大衝撃加速度 G を計算します。入力を変えると 3D 表示・グラフ・結果が即時に更新されます。「緩衝材を自動作成」は許容 G を満たす材料・厚さ・パッド寸法を探索して自動設定します。設計は「ケース保存」で名前を付けて保存・復元できます。</p>
<h3>計算方法（概要）</h3>
<p>静的応力 σs＝W/A（W：製品重量 kgf、A：受圧面積 cm²）。落下で緩衝材が吸収すべきエネルギーの収支
∫₀^εmax (σ(ε)−σs) dε ＝ σs・H/t（H：落下高さ、t：緩衝材厚さ）を材料の σ–ε 曲線上で解き、最大ひずみ εmax とピーク応力 σ(εmax) を得て、最大加速度 G＝σ(εmax)/σs とします。これは緩衝曲線法と等価なエネルギー法です。G–時間波形は半正弦波パルスを仮定し、持続時間は運動量保存から決めています。導出の詳細・出典はマニュアルに記載しています。</p>
<h3>STEP / IGES について</h3>
<p>本バージョンでは OBJ／STL のみ対応します。STEP／IGES の解釈には CAD カーネル（OpenCascade 等）が必要で、完全オフライン配布に同梱すると配布サイズと検証範囲が大きく膨らむため見送りました。CAD ソフト側で STL（バイナリ）または OBJ に書き出してから読み込んでください。</p>
<h3>限界</h3>
<p>本ツールの結果は公開代表値に基づく工学的な推定です。有限要素解析ではなく、材料のばらつき・温度・湿度・製品内部の応答は簡略化しています。最終設計は実機落下試験で確認してください。</p>`;

/* ================= 全体更新 ================= */
let boxAuto = true, grossAuto = true;
function refresh(){
  $('dHVal').textContent = $('dH').value + ' cm';
  $('cushTVal').textContent = $('cushT').value + ' mm';
  $('rowDropH').style.display = $('dMode').value==='drop' ? '' : 'none';
  $('rowVel').style.display = $('dMode').value==='himpact' ? '' : 'none';
  $('rowPad').style.display = $('placeSel').value==='corner' ? '' : 'none';
  $('rowFrame').style.display = $('placeSel').value==='frame' ? '' : 'none';
  const st = readState();
  if(boxAuto){ $('boxL').value = Math.round(st.L+40); $('boxW').value = Math.round(st.W+40); $('boxH').value = Math.round(st.H+2*st.t); }
  if(grossAuto){ $('grossMass').value = Math.round(st.mass*1.1*10)/10; }
  const res = evalAll(st);
  lastSt = st; lastRes = res;
  renderResults(st, res);
  buildAssembly(st);
  curPose = animPose(st, res);
  anim.time = 0;
  if(curPose) applyPose(st, curPose.pose(0));
}

/* ================= 初期化・イベント ================= */
function init(){
  const ms = $('matSel');
  for(const m of allMaterials()){ const o=document.createElement('option'); o.value=m.id; o.textContent=m.name; ms.appendChild(o); }
  ms.value = 'eps20';
  const ps = $('presetProd');
  const op0 = document.createElement('option'); op0.value=''; op0.textContent='（プリセットを選ぶ）'; ps.appendChild(op0);
  PRESETS.forEach((p,i)=>{ const o=document.createElement('option'); o.value='p'+i; o.textContent=p.name; ps.appendChild(o); });
  const oa = document.createElement('option'); oa.value='airdrop'; oa.textContent=AIRDROP_PRESET.name; ps.appendChild(oa);
  $('matInfo').textContent = getMaterial('eps20').desc;
  document.querySelectorAll('section>h2').forEach(h=>{
    h.addEventListener('click', ()=>{ const sec=h.parentElement; sec.classList.toggle('closed'); h.querySelector('.arrow').textContent = sec.classList.contains('closed')?'▶':'▼'; });
  });
  const rerun = ()=>refresh();
  document.querySelectorAll('input,select,textarea').forEach(el=>{
    if(el.id==='custPts'||el.id==='custName'||el.id==='caseName') return;
    el.addEventListener('input', rerun); el.addEventListener('change', rerun);
  });
  $('matSel').addEventListener('change', ()=>{
    const m = getMaterial($('matSel').value);
    $('matInfo').textContent = m.desc || '';
    $('vibZeta').value = m.zeta;
  });
  $('dHRange').addEventListener('input', ()=>{ $('dH').value = $('dHRange').value; refresh(); });
  $('dH').addEventListener('input', ()=>{ $('dHRange').value = Math.min(150, Math.max(10, num('dH',60))); });
  $('cushTRange').addEventListener('input', ()=>{ $('cushT').value = $('cushTRange').value; refresh(); });
  $('cushT').addEventListener('input', ()=>{ $('cushTRange').value = Math.min(120, Math.max(10, num('cushT',50))); });
  for(const id of ['boxL','boxW','boxH']) $(id).addEventListener('input', ()=>{ boxAuto=false; });
  $('grossMass').addEventListener('input', ()=>{ grossAuto=false; });
  $('btnBoxAuto').addEventListener('click', ()=>{ boxAuto=true; refresh(); });
  // 試験水準プリセット
  $('presetSel').addEventListener('change', ()=>{
    const v = $('presetSel').value; if(v==='manual') return;
    const gross = num('pMass',10)*1.1;
    let H, label;
    if(v==='ista1a'){ H = gross<=9.5?76 : gross<=18.6?61 : gross<=27.7?46 : gross<=45.4?31 : gross<=68?20 : 15; label='ISTA 1A'; $('seqSel').value='ista'; }
    else { H = gross<=10?80 : gross<=20?60 : gross<=30?45 : gross<=40?35 : gross<=50?25 : 20; label='JIS Z 0202 目安'; $('seqSel').value='jis'; }
    $('dMode').value='drop'; $('dH').value=H; $('dHRange').value=Math.min(150,H);
    $('presetInfo').textContent = `${label}：総質量 ${fmt(gross,1)} kg 区分 → 落下高さ ${H} cm を設定`;
    refresh();
  });
  $('fluteSel').addEventListener('change', ()=>{
    const f = $('fluteSel').value;
    const tbl = {C:[5.0,4.0], A:[5.8,5.0], B:[4.3,3.0], AB:[9.0,8.0]};
    if(tbl[f]){ $('ectIn').value = tbl[f][0]; $('calIn').value = tbl[f][1]; refresh(); }
  });
  // カスタム材料
  $('btnCustApply').addEventListener('click', ()=>{
    try {
      const pts = $('custPts').value.trim().split(/\r?\n/).map(ln=>ln.split(',').map(s=>parseFloat(s))).filter(a=>a.length>=2 && isFinite(a[0]) && isFinite(a[1]));
      pts.sort((a,b)=>a[0]-b[0]);
      if(pts.length<3) throw new Error('3点以上必要です');
      if(pts[0][0]!==0) pts.unshift([0,0]);
      customMaterial = {id:'custom', name:$('custName').value||'カスタム材料', color:0xa0e8c0, set:0.6, zeta:0.10, creep:0.02, repA:0.10, pts, desc:'ユーザー入力の σ–ε 曲線'};
      const sel = $('matSel'); sel.innerHTML='';
      for(const m of allMaterials()){ const o=document.createElement('option'); o.value=m.id; o.textContent=m.name; sel.appendChild(o); }
      sel.value='custom'; $('matInfo').textContent = customMaterial.desc; $('vibZeta').value = 0.10;
      $('custMsg').textContent = '適用しました（計算に反映されています）';
      refresh();
    } catch(e){ $('custMsg').textContent = '入力エラー：' + e.message; }
  });
  // 自動設計・プリセット
  $('btnAuto').addEventListener('click', autoDesign);
  $('btnPresetApply').addEventListener('click', ()=>{
    const v = $('presetProd').value;
    if(!v) { $('presetProdInfo').textContent='プリセットを選んでから「適用」を押してください。'; return; }
    if(v==='airdrop') applyAirdrop();
    else applyPreset(PRESETS[parseInt(v.slice(1),10)]);
  });
  // アニメーション
  $('btnPlay').addEventListener('click', ()=>{
    if(!curPose) return;
    if(anim.time>=curPose.dur) anim.time = 0;
    anim.playing = !anim.playing;
    $('btnPlay').textContent = anim.playing ? '⏸ 一時停止' : '▶ 落下アニメーション再生';
  });
  $('btnRewind').addEventListener('click', ()=>{ anim.time=0; anim.playing=false; $('btnPlay').textContent='▶ 落下アニメーション再生'; if(curPose&&lastSt) applyPose(lastSt, curPose.pose(0)); });
  $('btnViewReset').addEventListener('click', ()=>{ buildAssembly.framed = undefined; refresh(); });
  $('animOri').addEventListener('change', ()=>{ if(lastSt&&lastRes){ curPose = animPose(lastSt, lastRes); anim.time=0; if(curPose) applyPose(lastSt, curPose.pose(0)); } });
  // 読込
  $('btnImpFile').addEventListener('click', ()=>$('fileImp').click());
  $('fileImp').addEventListener('change', async e=>{ if(e.target.files[0]){ try{ await loadModelFile(e.target.files[0]); }catch(err){ $('impInfo').textContent='読込エラー：'+err.message; } } });
  $('btnImpClear').addEventListener('click', ()=>{ importedGeo=null; $('impInfo').textContent='モデルをクリアしました。寸法入力の製品として扱います。'; refresh(); });
  view.addEventListener('dragover', e=>{ e.preventDefault(); });
  view.addEventListener('drop', async e=>{ e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if(f){ try{ await loadModelFile(f); }catch(err){ $('impInfo').textContent='読込エラー：'+err.message; } } });
  // ケース
  $('btnCaseSave').addEventListener('click', ()=>{
    const name = $('caseName').value.trim() || ($('pName').value + ' ' + new Date().toLocaleDateString('ja-JP'));
    const cases = loadCases(); const st = readState(); const res = evalAll(st); const w = worstOf(res);
    cases[name] = {savedAt: new Date().toLocaleString('ja-JP'), inputs: gatherInputs(),
      summary: w ? `最悪 ${ORI_LABEL[w.ori]} ${fmt(w.Gc,1)} G（許容 ${st.allowG}）` : ''};
    saveCases(cases); refreshCaseSel(); $('caseSel').value = name;
    $('caseMsg').textContent = `ケース「${name}」を保存しました。${cases[name].summary}`;
  });
  $('btnCaseLoad').addEventListener('click', ()=>{
    const name = $('caseSel').value; const cases = loadCases();
    if(!cases[name]){ $('caseMsg').textContent='ケースが選ばれていません。'; return; }
    applyInputs(cases[name].inputs); boxAuto=false;
    $('caseMsg').textContent = `ケース「${name}」を読み込みました。${cases[name].summary||''}`;
    refresh();
  });
  $('btnCaseDel').addEventListener('click', ()=>{
    const name = $('caseSel').value; const cases = loadCases();
    if(cases[name]){ delete cases[name]; saveCases(cases); refreshCaseSel(); $('caseMsg').textContent = `ケース「${name}」を削除しました。`; }
  });
  $('btnCaseExport').addEventListener('click', ()=>{
    const name = $('caseSel').value || 'current'; const cases = loadCases();
    const data = cases[name] || {savedAt:new Date().toLocaleString('ja-JP'), inputs:gatherInputs(), summary:''};
    const blob = new Blob([JSON.stringify({caseName:name, ...data}, null, 2)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kansho-case-' + name.replace(/[^\w\-]+/g,'_') + '.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  });
  $('btnCaseImport').addEventListener('click', ()=>$('fileCase').click());
  $('fileCase').addEventListener('change', async e=>{
    const f = e.target.files[0]; if(!f) return;
    try {
      const obj = JSON.parse(await f.text());
      const name = obj.caseName || f.name.replace(/\.json$/i,'');
      const cases = loadCases(); cases[name] = {savedAt: obj.savedAt||new Date().toLocaleString('ja-JP'), inputs: obj.inputs||{}, summary: obj.summary||''};
      saveCases(cases); refreshCaseSel(); $('caseSel').value = name;
      applyInputs(cases[name].inputs); refresh();
      $('caseMsg').textContent = `ケース「${name}」を読み込んで適用しました。`;
    } catch(err){ $('caseMsg').textContent = 'JSON 読込エラー：' + err.message; }
  });
  // レポート・印刷・ヘルプ
  $('btnReport').addEventListener('click', ()=>{
    const html = buildReportHTML(); if(!html) return;
    const blob = new Blob([html], {type:'text/html'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    const slug = lastSt ? lastSt.name.replace(/[^\w\-]+/g,'_').replace(/^_+|_+$/g,'') : '';
    a.download = 'kansho-report-' + (slug || 'design') + '.html'; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  });
  $('btnPrint').addEventListener('click', ()=>{
    const st = lastSt, res = lastRes; if(!st||!res) return;
    const frames = [0,1,2,3].map(i=>snapshot(i)).filter(Boolean);
    $('printReport').innerHTML = `<h1>緩衝包装設計 試験結果レポート（${new Date().toLocaleDateString('ja-JP')}）</h1>` +
      `<h2>設計条件</h2>${conditionsTable(st)}<h2>計算結果</h2>${resultsTableHTML(st,res)}` +
      ($('seqTable').innerHTML ? `<h2>落下系列</h2>${$('seqTable').innerHTML}` : '') +
      `<h2>グラフ</h2>${chartCache.pulse||''}${chartCache.se||''}${chartCache.cushion||''}${chartCache.vib||''}${chartCache.creep||''}` +
      `<h2>落下キーフレーム</h2>${frames.map(u=>`<img src="${u}" style="width:48%">`).join(' ')}` +
      `<p>緩衝職人 Ver.20261207.1.00 ／ Snow Moon。エネルギー法（緩衝曲線法）による推定値です。最終確認には実機落下試験が必要です。</p>`;
    window.print();
  });
  $('btnHelp').addEventListener('click', ()=>{ $('helpBody').innerHTML = HELP_HTML; $('helpModal').classList.add('open'); });
  $('btnHelpClose').addEventListener('click', ()=>$('helpModal').classList.remove('open'));
  refreshCaseSel();
  refresh();
  resize();
}
init();
