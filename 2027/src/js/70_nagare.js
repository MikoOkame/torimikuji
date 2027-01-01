/* =====================================================================
   流れ：選ぶ → 渡す → 引いてくる → 開く → 結ぶ
   ===================================================================== */
const HOME = {};                                          // 枝の五羽
let STATE = 'boot', TAP = null, NOW = null;               // NOW：いま進んでいる一回分 {id, b, mates, un, rec, again}

/* ---- 画面に掲げるくじ。場所は画面の割合で持ち、毎フレーム、カメラに合わせて置き直す ---- */
const OKU = .085;                                         // 受け渡しの鳥の頭のすぐ後ろ。これより奥だと、枝の鳥の頭が紙を突き抜ける
const GA = {on:false, k:1, p:v3(), via:0, us:false, q:new QT(), s:1, x:0, y:0, h:.5, rate:null, tilt:0, sway:1};
function kakageru(){
  if (!GA.on) return; const D = CAM.d*(GA.rate || 1) + (GA.rate ? 0 : OKU), sc = GA.h*D*TANV*2/PH, p = fromScreen(GA.x, GA.y, D), t = CLK.t, w = GA.sway;
  const q = camera.quaternion.clone().multiply(new QT().setFromEuler(new THREE.Euler(Math.sin(t*.9)*.03*w, Math.sin(t*.7 + 1)*.055*w, GA.tilt + Math.sin(t*.8 + 2)*.012*w)));
  if (GA.k >= 1){ kuji.g.position.copy(p); kuji.g.quaternion.copy(q); kuji.g.scale.setScalar(sc); }
  else {                                                  // 頭より高くなるまでは、くちばしの前を通す。それから頭の後ろの面へ下げる（まっすぐ結ぶと、くちばしと頭を突き抜ける）
    const k = GA.k, o = GA.us ? .24 : 0, u = smooth(clamp((k - o)/(.80 - o))), d = smooth(clamp((k - .62)/.38)), g = kuji.g; g.position.set(lerp(GA.p.x, p.x, u), lerp(GA.p.y, p.y, u), lerp(lerp(GA.p.z, GA.via, easeOut(clamp(k/.30))), p.z, d)); g.quaternion.slerpQuaternions(GA.q, q, smooth(clamp((k - o)/(.70 - o*.6)))); g.scale.setScalar(lerp(GA.s, sc, u)); }
}
// くちばしより手前へ離してから上げる。引きずってきた紙は後ろにあるので、尾の後ろから上げる
function ageru(sec){ const usiro = GA.us = kuji.g.position.z < MARK.z - .05; hanasu(); GA.p.copy(kuji.g.position); GA.via = usiro ? MARK.z - .44 : GA.p.z + .06; GA.q.copy(kuji.g.quaternion); GA.s = kuji.g.scale.y; GA.on = true; GA.k = 0; return tween(sec, (_, k)=>{ GA.k = k; }); }

/* ---- 結果の構図：縦長はくじが上で鳥が下、横長はくじが右で鳥が左 ---- */
const yoko = ()=>CAM.aspect >= .95;
function kekkaShot(c, A = CAM.aspect){
  const s = c.b.s*(c.mates.length ? 1.04 : 1), wide = SCRIPT[c.id].wide;
  // 縦長：ashi は足の高さ（ボタンのすぐ上。背の低い画面や、下に安全域のある画面では上がる）、aki はその分だけ縮む、鳥の入る高さ
  if (A < .95){ const h = Math.min(.665, 1.62*A), ashi = Math.min(.892, ($('acts').getBoundingClientRect().top - 5)/VIEW.h), aki = Math.min(1, (ashi - .032 - h)/(.860 - h)); return {cam:{at:v3(0, 0, MARK.z), h:Math.max(1.30*s/aki, (wide + .02)/A), w:0, yaw:0, el:.05, oy:.5 - ashi, ox:0}, ga:{x:0, y:1 - 2*(.032 + h/2), h, rate:null, tilt:0}}; }
  const w = c.mates.length ? wide*2.2 : .92*s; return {cam:{at:v3(0, 0, MARK.z), h:Math.max(.62*s, w/A), w:0, yaw:0, el:.05, oy:-.27, ox:c.mates.length ? -.225 : -.19}, ga:{x:.80*Math.min(1, 1/A)*.62, y:.045, h:.86, rate:.40, tilt:0}};
}
const markShot = c=>({at:v3(0, .13*c.b.s, MARK.z), w:SCRIPT[c.id].wide, h:.74, yaw:0, el:.028, oy:yoko() ? -.13 : -.215, ox:0});
SHOT.home = {at:v3(0, 1.17, .9), w:1.30, h:2.3, yaw:0, el:.012, oy:-.055, ox:0};
const shaShot = c=>({at:v3(c.mates.length ? -.04 : 0, .29, -1.36), w:c.mates.length ? 1.0 : .79, h:1.02, yaw:c.mates.length ? .56 : .52, el:.15, oy:-.075, ox:0});   // 門松と鳥居の柱が入らない向き

/* ---- 触れるのを待つ／早送り。早送りは右上のボタンだけで入り切りする。画面に触れても速くならない（N、2027-01-01）。切るまで続き、効くのは鳥の芝居の間だけ ---- */
let HAYA = false; const hayai = ()=>HAYA && STATE === 'trip' && !TAP;
const fureru = ()=>new Promise(r=>{ TAP = r; });
function touched(){ SND.init(); if (TAP){ const r = TAP; TAP = null; r(); } }

/* ---- 結び目 ---- */
const musubi = new Map();
function slotOf(rec){ return EDA.slots[SAVE.log.indexOf(rec)%EDA.slots.length]; }
function musubu(rec, pop = false){
  for (const [r, g] of musubi) if (r === rec || slotOf(r) === slotOf(rec)){ EDA.g.remove(g); musubi.delete(r); }
  const q = slotOf(rec), i = SAVE.log.indexOf(rec), g = makeKnot(q), {k} = g.userData; k.rotation.z = (hash(i*3 + 1) - .5)*.35; k.rotation.y = (hash(i*3 + 2) - .5)*.5; EDA.g.add(g); musubi.set(rec, g); g.userData.ph = i*1.7;
  if (pop) tween(.42, e=>g.scale.setScalar(Math.max(.01, e)), back); return g;
}
// 引いたくじを結ぶ所にある花とつぼみは、紙に刺さるので引っこめる。呼ぶのは、開いた時と、くじが決まった時（カメラは枝を離れている）
function yokeru(){ EDA.yokeru(SAVE.log.map(slotOf)); }
onTick(()=>{ for (const g of musubi.values()) g.userData.m.rotation.x = Math.sin(CLK.t*1.6 + g.userData.ph)*.10; });

/* ---- 選ぶ ---- */
async function erabu(id){
  if (STATE !== 'home') return; asa(); STATE = 'trip'; SND.init(); UI.home(false);
  const b = HOME[id], rec = SAVE.of(id), c = NOW = {id, b, mates:[], rec, again:!!rec, un:rec ? rec.un : 0}; b.free = false; b.face(); b.eye = null; EDA.tags[id].userData.kv = 1.6; b.naku();        // 呼ばれて、返事をする
  if (rec) return mouIchido(c);
  await b.deru(); camGo(markShot(c), 1.5); await SCRIPT[id].kuru(c);
  /* 渡す */
  STATE = 'coin'; await Promise.all([coinCome(b.s), wait(.35).then(()=>UI.say(FUMI.say.coin))]); await fureru(); UI.say(null); STATE = 'trip';
  c.un = draw(); c.rec = SAVE.add(id, c.un); yokeru(); prepare(c);                                    // くじは渡した時に決まる。途中で閉じても、同じくじが残る
  await SCRIPT[id].uke(c);
  /* 社へ */
  camFollow(b, markShot(c), shaShot(c), MARK.z, POS.mae(b.s).z); await SCRIPT[id].hiku(c); camFollow(b, markShot(c), shaShot(c), MARK.z, POS.mae(b.s).z, .30); await SCRIPT[id].kaeru(c);
  /* 開く */
  for (const q of minna(c)) q.face(-.22, 0, 0, 10); await wait(.24); GA.x = 0; GA.y = yoko() ? .40 : .30; GA.h = yoko() ? .62 : 1.10*CAM.aspect; GA.rate = null; GA.tilt = 0; GA.sway = 1; SND.kami(1); const G = ageru(id === 'shimaenaga' ? 1.45 : 1.05); wait(.40).then(()=>{ narabu(c); for (const q of minna(c)) q.face(.30, 0, 0, 5); }); await G;
  STATE = 'open'; UI.say(FUMI.say.open); await fureru(); UI.say(null); STATE = 'result'; await hiraku(c);
}
// 紙に刷る。裏は、畳んでいる間ずっと見えているので地紋だけ。ウソが直した裏は、表を開いてから刷る（uragaki）
const uragaki = c=>{ const u = kuji.tex[1]; drawKuji(u.image, c.id, DAIKICHI, c.rec.day, {naoshi:c.un}); u.needsUpdate = true; };
function prepare(c){
  const [f, u] = kuji.tex, uso = c.id === 'uso', nao = uso && c.un !== DAIKICHI, day = c.rec.day; c.naosu = nao;
  drawKuji(f.image, c.id, c.un, day, {mae:nao}); drawUra(u.image); f.needsUpdate = u.needsUpdate = true; kuji.kakusu(true);
}
async function hiraku(c){
  kuji.kakusu(false); UI.onoff(false); UI.haya();                                        // くじの角に重なるので、開いている間は引っこめる
  const A0 = CAM.aspect, {cam, ga} = kekkaShot(c); camGo(cam, 1.15); const a = {x:GA.x, y:GA.y, h:GA.h, f:kuji.fold, r:GA.rate}; if (ga.rate){ GA.rate = (CAM.d + OKU)/CAM.d; a.r = GA.rate; } SND.hiraku(1.05/CLK.speed);
  await tween(1.05, (k, t)=>{ GA.x = lerp(a.x, ga.x, k); GA.y = lerp(a.y, ga.y, k); GA.h = lerp(a.h, ga.h, k); if (ga.rate) GA.rate = lerp(a.r, ga.rate, k); const q = sstep(.05, .92, t); kuji.set(a.f*(1 - q)); if (!(c.naosu && c.again)) kuji.flip = Math.PI*(1 - sstep(.04, .46, t)); });
  if (CAM.aspect !== A0) layout();      // ひらいている間に、画面の向きが変わった
  if (c.naosu && !c.again){ uragaki(c); await naosu(c); }
  yorokobu(c, c.id === 'uso' ? DAIKICHI : c.un); await wait(.7); if (NOW === c && STATE === 'result') UI.acts(true, c);
}

// 連れがいる鳥は、開く前に横へ並び直す
// [x, 向き, 待ち]。スズメは、くじを持ってきた二羽が左右へ開いて、後ろの一羽が真ん中へ出る（すれ違わせない）
const NARABI = {suzume:[[-.226, .16, .12], [0, 0, .40], [.226, -.16, .20]], mejiro:[[-.092, 0, .12], [.092, 0, .21]]};
function narabu(c){ const L = NARABI[c.id]; if (L) minna(c).forEach(async (b, i)=>{ const [x, yaw, ma] = L[i]; await wait(ma); await b.hop(v3(x, 0, MARK.z - (c.id === 'suzume' && i !== 1 ? .02 : 0)), {sec:.32, yaw}); b.play('idle'); }); }

/* ---- ウソが、引いたくじを裏返す ---- */
async function naosu(c){
  const b = c.b, side = yoko(); b.face(.62, side ? .7 : 0, 0, 6); await wait(1.05); b.eye = 'flat'; await wait(.55); b.face(0, 0, 0, 9); await wait(.30); b.eye = 'cool'; await wait(.45);
  const kaesu = async ()=>{ SND.kami(5); await wait(.05); SND.kami(3); fly.burst('kin', kuji.g.localToWorld(v3(0, -.05, .02)), 16, {wide:.20*kuji.g.scale.x, up:.10, size:kuji.g.scale.x*.62}); await tween(.62, k=>{ kuji.flip = Math.PI*k; }, back); };
  if (side){ await b.hop(MARK, {sec:.30, yaw:1.15}); b.play('peck', {loop:false, fade:.06, speed:2.2}); b.face(.55, 0, 0, 14); await wait(.24); await kaesu(); b.eye = 'cool'; await b.hop(MARK, {sec:.30, yaw:0}); }
  else {
    await b.hop(MARK, {sec:.32, yaw:Math.PI - .55}); b.face(.55, 0, 0, 12); const y = kuji.g.localToWorld(v3(0, -PH*.47, 0)).y - .205*b.s, z0 = MARK.z; b.play('hop_big', {loop:false, fade:.05, speed:.95}); let hit = false, P = null;
    const z1 = kuji.g.position.z + .122*b.s; await tween(.54, (_, k)=>{ b.g.position.y = Math.sin(k*Math.PI)*Math.max(.02, y - .03); b.g.position.z = lerp(z0, z1, Math.sin(k*Math.PI)); if (k > .46 && !hit){ hit = true; b.face(-.2, 0, 0, 40); P = kaesu(); } }); b.g.position.copy(MARK); b.play('idle'); b.ashioto(); b.face(); await P; await b.hop(MARK, {sec:.32, yaw:0});
  }
  b.play('idle'); b.eye = null;
}

/* ---- 運勢ごとの、鳥のようす。koe は鳴く時（秒）。末吉と凶では鳴かない ---- */
const YOSU = {大吉:{clip:'sing_hop', eye:'smile', koe:[.45, 2.50]}, 中吉:{clip:'sing', eye:'smile', koe:[.95]}, 小吉:{clip:'idle', eye:null, f:[.05, 0, .32], koe:[.55]}, 吉:{clip:'idle', eye:'smile', f:[.05, 0, 0], koe:[.90]}, 末吉:{clip:'sit', eye:'half', f:[0, 0, 0]}, 凶:{clip:'idle', eye:'sad', f:[-.42, 0, 0]}};
// 並んでいる間は、隣の鳥がいる側の翼をたたんでおく
function narabiHane(L){ for (const b of L){ const x = L.filter(o=>o !== b).map(o=>(o.pos.x - b.pos.x)*Math.cos(b.yaw) - (o.pos.z - b.pos.z)*Math.sin(b.yaw)); b.tojiru(x.some(v=>v > 0), x.some(v=>v < 0)); } }
function yorokobu(c, un){
  narabiHane(minna(c));
  const u = UN[un].name, y = YOSU[u], live = ()=>NOW === c && STATE === 'result'; if (u === '大吉') for (let i = 0; i < 5; i++) wait(i*.34).then(()=>{ if (live()) fly.burst('kin', fromScreen(yoko() ? -.35 : 0, 1.06, CAM.d*.82), 14, {wide:yoko() ? .34 : .30, size:CAM.d*.82/2}); });
  for (const s of y.koe || []) wait(s).then(()=>nakikawasu(minna(c), 1, live));
  minna(c).forEach(async (b, i)=>{ b.face(); await wait(i*.13); if (!live()) return;
    if (u === '凶'){ b.face(-.10, .55, 0, 11); await wait(.22); b.face(-.10, -.55, 0, 11); await wait(.24); b.face(-.10, .40, 0, 11); await wait(.22); if (!live()) return; } else if (u === '中吉'){ await b.once('hop_big', {sec:.42}); if (live()) await b.once('hop_big', {sec:.42}); if (!live()) return; } else if (u === '吉'){ await unazuku(b, 2); if (!live()) return; } else if (u === '小吉'){ await b.once('hop', {sec:.38}); if (!live()) return; }
    b.eye = c.id === 'uso' && u === '大吉' ? 'cool' : y.eye; b.play(y.clip, {fade:.2}); if (y.f) b.face(y.f[0], y.f[1], y.f[2]*(i%2 ? -1 : 1), 5); });
}

/* ---- きょう引いたくじを、もう一度見る ---- */
async function mouIchido(c){
  prepare(c); if (c.naosu) uragaki(c); const k = musubi.get(c.rec), from = k ? k.position.clone() : HOME[c.id].tip.getWorldPosition(v3()); STATE = 'trip'; if (k){ EDA.g.remove(k); musubi.delete(c.rec); fly.burst('yuki', from, 8); } SND.kami(4);
  kuji.set(1); kuji.flip = Math.PI; HOLD.mode = null; scene.attach(kuji.g); kuji.g.visible = true; kuji.g.position.copy(from); kuji.g.rotation.set(0, 0, 0); kuji.g.scale.setScalar(.35);
  camGo(markShot(c), 1.3); GA.x = 0; GA.y = yoko() ? .40 : .30; GA.h = yoko() ? .62 : 1.10*CAM.aspect; GA.rate = null; GA.tilt = 0; GA.sway = 1;
  /* 鳥が先に降りて、紙は後を追う。枝の鳥のくちばしより手前へ離してから下ろす（まっすぐ下ろすと、枝の鳥と、降りていく鳥を突き抜ける） */
  const A = wait(.90).then(()=>{ const G = ageru(1.0); GA.via = TEMAE; return G; }); await c.b.deru(); await SCRIPT[c.id].kuru(c); await A; if (c.later) await c.later; STATE = 'result'; await hiraku(c);
}

/* ---- 枝に結ぶ ---- */
const TEMAE = 1.22;                                       // 枝の鳥のくちばしより手前。ここを通して、結ぶ所の真正面から枝へ入れる
async function musubiHe(){
  const c = NOW; if (!c || STATE !== 'result') return; STATE = 'trip'; UI.acts(false); UI.haya(); const rec = c.rec, q = slotOf(rec);
  for (const b of minna(c)){ b.eye = null; b.face(.30, 0, 0, 6); b.play('idle'); b.mite = null; b.tojiru(); }
  /* 細く畳む → 上がる → 枝へ → 巻く */
  SND.kami(4); GA.sway = 0; const h0 = GA.h; await tween(.60, k=>{ kuji.set(k*.985); GA.h = lerp(h0, h0*.55, k); });
  GA.on = false; const g = kuji.g, p0 = g.position.clone(), q0 = g.quaternion.clone(), s0 = g.scale.x, e = q.p.clone().add(v3(0, 0, q.r + .02)), kd = new QT().setFromEuler(new THREE.Euler(0, 0, Math.PI/2)); camGo({at:v3(clamp(q.p.x, -.42, .42), q.p.y - .03, q.p.z), w:.74, h:.90, yaw:0, el:.02, oy:0, ox:0}, 1.50); for (const b of minna(c)) b.ou(()=>g.position, 5);
  await tween(1.25, (_, t)=>{ const f = smooth(clamp(t/.30)), k = smooth(clamp((t - .05)/.72)), n = smooth(clamp((t - .74)/.26)); g.position.set(lerp(p0.x, e.x, k), lerp(p0.y, e.y, k), lerp(lerp(p0.z, TEMAE, f), e.z, n)); g.quaternion.slerpQuaternions(q0, kd, k); g.scale.set(lerp(s0, .30, k), lerp(s0, .24, k), lerp(s0, .24, k)); });
  SND.kami(4); await tween(.46, k=>{ const a = k*TAU*1.25; g.position.set(e.x, q.p.y + Math.sin(a)*(q.r + .02), q.p.z + Math.cos(a)*(q.r + .02)); g.rotation.set(-a, 0, Math.PI/2); g.scale.multiplyScalar(.98); });
  g.visible = false; SAVE.tie(rec); musubu(rec, true); SND.kami(5); fly.burst('yuki', q.p, 12, {wide:.07}); fly.burst('ume', q.p.clone().add(v3(0, .06, .04)), 5, {wide:.12}); fuda(c.id); for (const b of minna(c)) b.ou(null, 6);
  /* 結び終わってから、鳥が枝へ帰る */
  const home = Promise.all([(async ()=>{ await wait(.30); await c.b.modoru(EDA.perch[c.id]); c.b.naku(.8); })(), ...c.mates.map(async (m, i)=>{ const x = m.pos.x > .05 ? 1 : -1; await wait(x > 0 ? .45 : .90); await m.fly(v3(x*2.0, 1.5 + i*.2, 2.4), {sec:1.2, yaw:x*1.3, arc:.1, land:.3}); m.gone(); })]);      // 連れは、立っている側へ抜ける
  await wait(.55); await Promise.all([home, camGo(SHOT.home, 1.35)]); NOW = null; SAVE.sorotta && !SAVE.iwai.mi ? iwau() : ieHe();
}
function fuda(id, kick = true){ const r = SAVE.of(id); EDA.mark(id, r ? (id === 'uso' ? DAIKICHI : r.un) : null); if (kick && r) EDA.tags[id].userData.kv = 2.2; }

/* ---- 枝の前 ---- */
function ieHe(){ STATE = 'home'; UI.haya(); for (const id of IDS){ HOME[id].free = true; HOME[id].nextIdle = Math.min(HOME[id].nextIdle, 4); } camSet(SHOT.home); UI.home(true); asa(); }
