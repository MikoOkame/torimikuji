/* =====================================================================
   お祝い 四：五羽参り。五羽そろって二礼二拍手一礼をして、社から金の光をもらい、鳥居の前で集合写真を撮る
   ===================================================================== */
{
  /* 社の前の並び [左右, 社からの距離]。社に近い列が小さい二羽。となりの鳥が左右のどちらにいるか（tonari）も持つ */
  const RETU = {suzume:[-.285, 1.66, 0, 1], uso:[0, 1.60, 1, 1], yamagara:[.275, 1.66, 1, 0], mejiro:[-.146, 1.27, 0, 1], shimaenaga:[.142, 1.27, 0, 0]}, JUN = ['mejiro', 'shimaenaga', 'yamagara', 'suzume', 'uso'];
  const tatsu = id=>v3(RETU[id][0], 0, Z_SHA + RETU[id][1]), OKURE = id=>id === 'shimaenaga' ? .34 : 0;      // ゆきは、いつも少し遅れる
  /* 集合写真の並び [左右, 前後, 向き]。大きい三羽が後ろ、小さい二羽は前でしゃがむ */
  const NARABI5 = {suzume:[-.262, -.17, .10], uso:[0, -.19, 0], yamagara:[.255, -.17, -.10], mejiro:[-.130, .19, .06], shimaenaga:[.128, .20, -.08]}, oku5 = id=>v3(NARABI5[id][0], 0, MARK.z + NARABI5[id][1]);
  const kime = ()=>({at:v3(0, .30, MARK.z), w:.80, h:yoko() ? 1.32 : 1.50, yaw:0, el:.035, oy:yoko() ? .025 : -.125, ox:0});      // 横長は、下の真ん中のボタンが鳥に被らないように、上へ寄せる
  const ushiro = {at:v3(0, .36, -1.02), w:.96, h:1.12, yaw:0, el:.085, oy:-.05, ox:0};                    // 後ろから。五羽の背中と、社の灯り
  const kou = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0xffa63e, opacity:0, transparent:true, depthWrite:false, fog:false, blending:THREE.AdditiveBlending})); kou.position.set(0, .43, Z_SHA + .40); kou.visible = false; scene.add(kou);      // 社からこぼれる光
  const waku = on=>$('waku').classList.toggle('off', !on);                                              // 焼いた写真の、白いふち
  /* 写真の瞬間の姿。みんな正面を向く（N、2026-12-31）：待ちの動きは首を左右に振るので、まっすぐな 0〜.3 秒だけを使い、体の内向きは首で打ち消す */
  const toru = ()=>goha().forEach((b, i)=>{ const [, , yaw] = NARABI5[b.id]; b.set(oku5(b.id), yaw); sugata(b, b.id === 'mejiro' || b.id === 'shimaenaga' ? 'sit' : 'idle', i*.05, b.id === 'uso' ? 'cool' : b.id === 'shimaenaga' ? 'shut' : 'smile', .04, -yaw, [-.10, .08, 0, .10, .10][i]); });
  IWAI.omairi = {
    async en(){
      await tobidatsu(); for (const b of goha()){ const p = tatsu(b.id); b.air = false; b.ue = null; b.face(); b.play('idle', {fade:0}); b.set(v3(p.x*.8, 0, p.z + .50 + JUN.indexOf(b.id)*.17), Math.PI); } kiru({at:v3(0, .25, -.02), w:.98, h:1.14, yaw:.13, el:.22, oy:-.06, ox:0}); akeru(); camGo({at:v3(0, .29, -.72), w:.90, h:1.08, yaw:.09, el:.18, oy:-.05, ox:0}, 2.8);
      /* 一羽ずつ、列に着く */
      await wait(.25); const go = JUN.map((id, i)=>wait(i*HAKU*.62).then(async ()=>{ const b = HOME[id]; await b.go(tatsu(id), {yaw:Math.PI, stride:.30, pace:1.25}); goon(i); })); await Promise.all(go); await wait(.20);
      /* 戸が開く。中から見た五羽 */
      for (const b of goha()){ const [, , l, r] = RETU[b.id]; tonari(b, !!l, !!r); } uchikara({w:.415, x:.004, y:.306, ty:.150, tz:1.50, z:.285, fov:44, oy:-.27, sec:2.4}); await wait(1.45); const R = {d:.52, down:.40, hold:.20, up:.42}, minna5 = f=>Promise.all(goha().map(b=>wait(OKURE(b.id)).then(()=>f(b))));
      await haku(.40); minna5(b=>ojigi(b, R)); await wait(HAKU*2); minna5(b=>ojigi(b, R)); await wait(HAKU*2 - .35);
      /* 二拍手。ウソは一呼吸おいて構える（三羽が同時に翼を前へ回すと、すき間でぶつかる） */
      for (const b of goha()) wait(b.id === 'uso' ? .20 : OKURE(b.id)*.8).then(async ()=>{ await kamae(b, .34); await te(b, AWASE, .20); }); await wait(.80); await haku(.20); for (let i = 0; i < 2; i++){ for (const b of goha()) wait(OKURE(b.id)).then(()=>utsu(b, {open:.12, shut:.08, oto:b.id === 'uso' ? 1 : .55})); wait(.20).then(()=>KYOKU.naru([['tsuzumi', 60, 0, .3, 80]])); await wait(HAKU); } await wait(.30); goha().forEach(b=>orosu(b, .36)); await wait(.40);
      /* 最後の礼は、後ろから。社から金の光がこぼれる */
      kiru(ushiro); camGo(Object.assign({}, ushiro, {w:.88, h:1.04}), 3.4); JIN.naka(0); akarusa(.66); for (const b of goha()) tonari(b, false, false); minna5(b=>ojigi(b, {d:.58, down:.44, hold:.78, up:.50})); await wait(.62); await haku();
      yamaon(); for (let i = 0; i < 12; i++) wait(i*.09).then(()=>fly.burst('kin', v3(lerp(-.15, .15, hash(i + 4)), .42 + hash(i)*.14, Z_SHA + .62), 14, {wide:.18, vz:2.6, up:.62, size:1.15})); for (let i = 0; i < 6; i++) wait(.45 + i*.16).then(()=>fly.burst('kin', fromScreen(lerp(-.8, .8, hash(i + 3)), 1.04, CAM.d*.62), 14, {wide:.30, size:CAM.d*.28})); kou.visible = true; JIN.naka(1); tween(2.4, (_, k)=>{ const q = sstep(0, .22, k)*(1 - .45*sstep(.5, 1, k)); JIN.fuku = q*2.4; JIN.open(JIN.k); kou.material.opacity = q*.95; kou.scale.setScalar(1.0 + q*1.7); akarusa(.66 + .34*q); }); await wait(.80); for (const b of goha()) wait(OKURE(b.id)*2).then(()=>b.face(.55, 0, 0, 6)); await wait(1.25);
      /* 集合写真。ゆきだけ、後ろに隠れてしまう */
      await shimeru('#fffdf8', .30); kou.visible = false; JIN.fuku = JIN.k = 0; JIN.naka(0); akarusa(1); const y = HOME.shimaenaga; for (const b of goha()){ const [, , yaw] = NARABI5[b.id]; b.set(oku5(b.id), yaw); b.face(); b.play(b.id === 'mejiro' ? 'sit' : 'idle', {fade:0}); b.ue = 1; } y.set(v3(.128, 0, MARK.z - .66), 0); kiru(kime()); akeru(.45); await wait(.35);
      y.eye = 'yarare'; for (let i = 0; i < 2; i++){ haneru(y, .27, .52); await wait(.60); } y.eye = null; for (const b of goha()) if (b !== y) b.face(.05, b.pos.x < .1 ? .7 : -.8, 0, 9); HOME.uso.eye = 'half'; HOME.suzume.naku(.8); await y.go(v3(.475, 0, MARK.z - .56), {yaw:.3, stride:.34, pace:1.8}); await y.go(v3(.43, 0, MARK.z + .21), {yaw:-1.2, stride:.32, pace:1.7}); await y.go(oku5(y.id), {yaw:NARABI5[y.id][2], stride:.32, pace:1.6}); y.play('sit', {fade:.12}); y.naku(.8); for (const b of goha()) b.face(); HOME.uso.eye = null;
      await haku(); for (let i = 0; i < 3; i++){ KYOKU.naru([['tsuzumi', i < 2 ? 60 : 67, 0, .3, 76 + i*8]]); for (const b of goha()) b.face(i < 2 ? -.10 : .04, 0, [.10, -.08, 0, -.12, .12][IDS.indexOf(b.id)]*(i === 2), 14); if (i === 1) for (const b of goha()) b.eye = b.id === 'uso' ? 'cool' : 'smile'; if (i === 2){ wait(HAKU - .08).then(()=>{ y.eye = 'shut'; }); } await wait(HAKU); }
      SND.kasha(); makuE.background = '#ffffff'; makuE.visibility = 'visible'; makuE.opacity = 1; for (let i = 0; i < 4; i++) fly.burst('kin', fromScreen(lerp(-.7, .7, i/3), 1.02, CAM.d*.88), 13, {wide:.30, size:CAM.d*.36}); waku(true); toru(); for (const b of goha()) b.rate = 0; await wait(.10); await akeru(.55); await wait(1.5);        // 焼き上がった写真なので、五羽はもう動かない
    },
    shot:kime, fuchi:true,
    /* 撮った瞬間の写真。ゆきは目をつぶっている */
    sha(){ toru(); return {cam:{at:v3(0, .30, MARK.z), w:.94, h:0, yaw:0, el:.035, oy:.045, ox:0}, mae:()=>chirasu('kin', 30, (i, q)=>({p:fromScreen(lerp(-.96, .96, hash(i*7 + 6 + q)), lerp(-.10, .97, (i + hash(i*7 + 8))/30), CAM.d*lerp(.72, 1.15, hash(i*7 + 5))), s:CAM.d*.36}))}; },
    kata(){ waku(false); kou.visible = false; JIN.fuku = JIN.k = 0; JIN.naka(0); akarusa(1); },
  };
}
