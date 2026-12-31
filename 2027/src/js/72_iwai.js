/* =====================================================================
   お祝い：五羽とも引いて結んだ日に、四つの演目から一つ（N、2026-12-31）
     kagami 鳥の鏡餅（73_kagami.js）　mankai 満開（74_mankai.js）　hinode 初日の出（76_hinode.js）　omairi 五羽参り（77_omairi.js）
   どれも二十秒足らずで、五つ続く見せ場 → 山場 → 最後の絵、の順にそろえてある。五つの見せ場は、曲の拍に乗せる。触れると早送り（旅と同じ）
   演目が持つもの：en() 芝居、shot() 最後の絵の構図、sha() 画像の構図（鳥の姿も決める。戻り値はカメラと、描く前後にすること）、kata() 片づけ、fuchi 画像に白いふちを付けるか
   ===================================================================== */
const IWAI = {}; let MAI = null, HARE = null;             // MAI：いまの演目。HARE：その日付と、五羽の運勢（途中で日付が変わっても変わらないように、始める時に控える）
const enmokuMei = (k = SAVE.iwai.k, day = today())=>{ const q = FUMI.iwai[k]; return q.gantan && /-01-01$/.test(day) ? q.gantan : q.name; }, enmokuBun = ()=>FUMI.iwai[MAI].share.replace('{name}', enmokuMei(MAI, HARE.day));
const goha = ()=>IDS.map(id=>HOME[id]);

// 絵を切り替える。動いている途中のカメラも止める（止めないと、前の場面の動きが続いて上書きされる）
const kiru = s=>{ CAM.tw = CAM.free = null; camSet(s); };

async function iwau(){
  const w = SAVE.iwai; MAI = w.k; HARE = {day:w.day, un:Object.fromEntries(IDS.map(id=>[id, id === 'uso' ? DAIKICHI : SAVE.of(id).un]))}; STATE = 'trip'; CLK.speed = 1; UI.home(false);
  for (const b of goha()){ b.free = false; b.mite = null; b.eye = null; b.face(); b.play('idle', {fade:.25}); }
  await IWAI[MAI].en(); SAVE.mita(w); STATE = 'iwai'; CLK.speed = 1; kiru(IWAI[MAI].shot()); UI.acts(true);
}
async function iwaiOwari(){
  if (STATE !== 'iwai') return; STATE = 'trip'; UI.acts(false); await shimeru(); IWAI[MAI].kata(); MAI = null; edaHe(); kiru(SHOT.home); akeru(); ieHe();
}
// 五羽を枝へ戻す
function edaHe(){
  EDA.g.visible = true;
  for (const b of goha()){ const P = EDA.perch[b.id]; b.m.scale.setScalar(b.s); b.m.rotation.set(0, 0, 0); for (const t of b.te){ t.k = 0; t.waki = false; } b.mite = b.eye = b.ue = null; b.rate = 1; b.g.visible = true; b.play('idle', {fade:0}); b.set(P.p, P.yaw); b.air = true; b.face(); Object.assign(b.look, {p:0, y:0, r:0}); }
}

/* ---- 幕：場面を替える間だけ、画面を一色にする ---- */
const makuE = $('maku').style, shimeru = (iro = '#fffdf8', sec = .42)=>{ makuE.background = iro; makuE.visibility = 'visible'; return tween(sec, k=>{ makuE.opacity = k; }); }, akeru = (sec = .75)=>tween(sec, k=>{ makuE.opacity = 1 - k; if (k >= 1) makuE.visibility = 'hidden'; });

/* ---- 曲の拍 ---- */
const HAKU = KYOKU.STEP*4;                                // 一拍の秒数
// mae 秒あとに拍の頭が来る時まで待つ。音を切っている時と、早送りの間は待たない
const haku = (mae = 0)=>{ const t = KYOKU.now; return CLK.speed !== 1 || !SAVE.snd || !SND.ac || SND.ac.state !== 'running' ? wait(0) : wait((HAKU - (t + mae)%HAKU)%HAKU); };
// 五つ続く見せ場の音。レ・ソ・ラだけなので、曲のどこに乗っても濁らない
const GOON = [[[62, 74], 84, 70], [[67, 79], 86, 72], [[69, 81], 88, 74], [[74, 86], 94, 78], [[79, 91], 100, 84]], goon = i=>KYOKU.naru([['koto', GOON[i][0], 0, 1.3, GOON[i][1]], ['tsuzumi', 60, 0, .3, GOON[i][2]]]);
// 山場の音：太鼓と神楽鈴、箏のかき上げ
const YAMAON = [[62, 60], [67, 64], [69, 68], [74, 74], [79, 80], [81, 88], [86, 98]], yamaon = ()=>{ KYOKU.naru([['taiko', 48, 0, .5, 104], ['suzu', 84, 0, .6, 74], ...YAMAON.map(([m, v], i)=>['koto', m, i*KYOKU.STEP/2, 1.6, v])]); SND.rin(); };
// 山場のあとに、声のある鳥が順に鳴く。ずらす秒は手で決めてある
const UTAU = {yamagara:.55, suzume:.87, mejiro:1.25, uso:1.70, shimaenaga:2.15}, utau = ()=>{ for (const b of goha()) wait(UTAU[b.id]).then(()=>b.naku(.8)); };

/* ---- 前ぶれ：太鼓が一つ鳴って顔を上げ、枝から飛び立つ。幕が閉まるまで ---- */
const SOTO = {suzume:[[-.75, 1.25, 1.7], [-1.5, 1.9, 2.5]], yamagara:[[.05, 1.15, 1.75], [.25, 2.3, 3.2]], uso:[[.80, 1.35, 1.6], [1.5, 1.9, 2.4]], mejiro:[[-.45, 1.75, 1.3], [-1.0, 2.6, 2.2]], shimaenaga:[[.45, 1.80, 1.3], [1.0, 2.7, 2.2]]}, SAKI = {suzume:0, yamagara:.10, uso:.16, mejiro:.06, shimaenaga:.24};
const maebure = ()=>{ KYOKU.naru([['taiko', 48, 0, .4, 92], ['suzu', 84, .02, .5, 66]]); for (const b of goha()) wait(SAKI[b.id]*.7).then(()=>{ b.play('alert', {fade:.12}); b.face(.30, 0, 0, 9); }); return wait(.85); };
async function tobidatsu(iro){
  await maebure(); const T = goha().map(b=>wait(SAKI[b.id]).then(()=>{ b.face(); return b.tobu([b.pos.clone(), ...SOTO[b.id].map(p=>v3(...p))], .90, {ease:t=>t*t*(1.7 - .7*t)}); }));
  await wait(.60); await Promise.all([...T, shimeru(iro)]); EDA.g.visible = false;
}

// 上で止まり、翼を畳みながら、すとんと下りる。広げた翼は隣の鳥の頭より上にあるので、当たらない
const UKI = .10; async function suto(b, p, {clip = 'idle', sec = .20, sound = true} = {}){ const a = b.pos.clone(); b.play(clip, {fade:sec + .03}); await tween(sec, (_, k)=>{ b.g.position.set(lerp(a.x, p.x, k), lerp(a.y, p.y, k*k), lerp(a.z, p.z, k)); }); b.set(p); if (sound) b.ashioto(); }
// 構図 s のカメラを一瞬だけ作って、f を呼ぶ。画面の場所から、物を置く所を決める時に使う
function utsushi(s, f, A = CAM.aspect){ const {at, ...rest} = Object.assign({}, CAM, {at:CAM.at.clone()}); CAM.free = null; camSet(s); CAM.sway = 0; camApply(A); const r = f(); CAM.at.copy(at); Object.assign(CAM, rest); camApply(); return r; }

/* ---- 画像（1080 × 1350）：最後の絵に、五枚の運勢の札と、演目の名前・日付を載せる ---- */
function shootIwai(){
  const E = IWAI[MAI], keep = Object.assign({}, CAM, {at:CAM.at.clone()}), birds5 = goha().map(b=>({b, p:b.pos.clone(), yaw:b.yaw, look:Object.assign({}, b.look), cur:b.cur, t:b.mix.clipAction(CLIP[b.cur]).time, eye:b.eye}));
  const {cam, mae, ato} = E.sha(); camSet(cam); CAM.sway = 0; renderer.setPixelRatio(1); renderer.setSize(PHOTO.W, PHOTO.H, false); camApply(PHOTO.W/PHOTO.H); const back = mae && mae(); paint(PHOTO.W/PHOTO.H); if (back) back(); if (ato) ato();
  const cv = document.createElement('canvas'); cv.width = PHOTO.W; cv.height = PHOTO.H; const x = cv.getContext('2d'); x.drawImage(canvas, 0, 0); if (E.fuchi){ x.strokeStyle = '#fffdf8'; x.lineWidth = 48; x.strokeRect(0, 0, PHOTO.W, PHOTO.H); } goMai(x); photoText(x);
  renderer.setPixelRatio(dpr); fit(); const {at, ...rest} = keep; CAM.at.copy(at); Object.assign(CAM, rest); for (const {b, p, yaw, look, cur, t, eye} of birds5){ b.set(p, yaw); Object.assign(b.look, look); b.eye = eye; b.mix.stopAllAction(); b.yomu(); b.acts.clear(); b.blend.clear(); b.play(cur, {fade:0}).time = t; b.tick(0); } paint(); return cv;
}
// 鳥を、決めた姿で止める。動きの名前・その秒・目・首（上下・左右・かしげ）
function sugata(b, clip, t, eye = 'open', p = 0, y = 0, r = 0){ b.mix.stopAllAction(); b.acts.clear(); b.blend.clear(); const a = b.mix.clipAction(CLIP[clip]); a.reset(); a.setEffectiveWeight(1); a.timeScale = 1; a.play(); b.mix.setTime(t); b.yomu(); Object.assign(b.look, {p, y, r, tp:p, ty:y, tr:r}); b.eye = eye; b.tick(0); }
// 画像に散らす花びら・紙吹雪。f(何枚目か, 種) が場所と大きさを返す。鳥の顔に掛かる物は、種を替えて置き直す
function chirasu(kind, n, f){
  const K = goha().map(b=>{ const h = b.tip.getWorldPosition(v3()), c = h.clone().project(camera), e = h.clone().add(v3(.088*b.s, 0, 0)).project(camera); return [c.x, c.y, Math.abs(e.x - c.x)]; });
  return fly.still(kind, i=>{ let o; for (let j = 0; j < 12; j++){ o = f(i, j*997); const q = o.p.clone().project(camera); if (K.every(([x, y, r])=>Math.hypot(q.x - x, (q.y - y)/camera.aspect) > r + .02)) break; } return o; }, n);
}
/* 五枚の札：引いた順ではなく、枝の番号の順。くじの紙と同じ色と枠 */
function goMai(x){
  const W = 170, H = 268, G = 20, X0 = (PHOTO.W - W*5 - G*4)/2, Y0 = PHOTO.H - 92 - H;
  IDS.forEach((id, i)=>{ const un = HARE.un[id], red = un === DAIKICHI, blue = un === KYO; x.save(); x.translate(X0 + i*(W + G) + W/2, Y0 + H/2 + [5, -4, 3, -5, 4][i]); x.rotate([-.018, .012, -.006, .016, -.012][i]);
    x.fillStyle = '#5b4f78'; x.fillRect(-W/2 + 3, -H/2 + 6, W, H); x.fillStyle = KAMI; x.fillRect(-W/2, -H/2, W, H); x.strokeStyle = SHU; x.lineWidth = 3; x.strokeRect(-W/2 + 8, -H/2 + 8, W - 16, H - 16);
    if (red || blue){ x.fillStyle = red ? SHU2 : AI; x.fillRect(-W/2 + 13, -H/2 + 73, W - 26, H - 86); } else { x.fillStyle = SHU; x.fillRect(-W/2 + 13, -H/2 + 72, W - 26, 2); }
    x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 32px Miku'; [...BIRDS[id].name].forEach((c, j, a)=>x.fillText(c, (j - (a.length - 1)/2)*35, -H/2 + 33)); x.font = '500 16px Miku'; x.fillText(`（${BIRDS[id].shu}）`, 0, -H/2 + 59); koji(x, UN[un].name, 0, 31, 112, 164, red ? '#fff3dc' : blue ? '#eceaf2' : SHU, red ? SHU2 : blue ? AI : KAMI); x.restore(); });
  /* 右上：演目の名前と日付。絵の上に直に載る字なので、白で縁取る */
  const fuchi = (t, cx, y, size, col, lw)=>{ x.lineJoin = 'round'; x.font = `800 ${size}px Miku`; x.textAlign = 'center'; x.textBaseline = 'middle'; [...t].forEach((c, i)=>{ const cy = y + size*(.5 + i*1.06); x.strokeStyle = '#fffdf8'; x.lineWidth = lw; x.strokeText(c, cx, cy); }); [...t].forEach((c, i)=>{ x.fillStyle = col; x.fillText(c, cx, y + size*(.5 + i*1.06)); }); };
  fuchi(enmokuMei(MAI, HARE.day), PHOTO.W - 100, 56, 104, '#b5301f', 20); fuchi(wareki(HARE.day), PHOTO.W - 194, 62, 34, '#352a44', 11);
}
