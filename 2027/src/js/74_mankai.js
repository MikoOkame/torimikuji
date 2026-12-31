/* =====================================================================
   お祝い 二：満開。きょう結んだ五つのくじから、順に梅が咲き広がる。咲きそろうと、風が花びらを運び、頭の上の枝まで花で埋まる
   ===================================================================== */
{
  let H = null, U = null, J = null; const Zp = v3(0, 0, 1), M = new M4(), Q0 = new QT(), nul = new M4().makeScale(0, 0, 0), IRO = c=>c < .26 ? 0xf3a3b4 : c < .48 ? 0xe97f98 : c < .78 ? 0xf8c4cd : c < .88 ? 0xdd6482 : 0xfdebee;
  /* 咲く所：枝・小枝・画面の外の枝に、もとの花のすき間を埋めるように置く。鳥と名札の場所（busy）と、結んだ紙（ataru）はよける */
  function tsukuru(){
    const {geo, mat, all, tips, far, busy, ataru} = EDA.hana, K = [...musubi.keys()].map(slotOf), L = [], oku = (p, d, s, r)=>{ d.normalize(); if (!busy(p.x, p.y) && !K.some(q=>ataru(q, p, .033*(.88 + hash(s + 1)*.62), d.z)) && L.every(q=>q.p.distanceToSquared(p) > r*r)) L.push({p, q:new QT().setFromUnitVectors(Zp, d).multiply(new QT().setFromAxisAngle(Zp, hash(s)*6)), s:.88 + hash(s + 1)*.62, c:hash(s + 2), t:9}); };
    all.forEach(([cv, r], w)=>{ for (let j = 0; j < 190; j++){ const t = .10 + j/190*.90, a = lerp(-1.1, 1.25, hash(j*3 + w*700)), R = r(t) + .006 + hash(j*3 + 1 + w*700)*.030, p = cv.getPointAt(Math.min(1, t)); oku(p.add(v3(0, Math.sin(a)*R, Math.cos(a)*R*.9)), v3((hash(j + 5 + w*90) - .5)*1.1, Math.sin(a)*.9, .8), 1000 + j + w*400, .030); } });
    tips.forEach(([c], i)=>{ for (let j = 0; j < 13; j++){ const p = c.getPointAt(Math.min(1, .22 + j*.066)), a = hash(i*31 + j)*TAU; oku(p.add(v3(Math.cos(a)*.020, Math.sin(a)*.020, .006 + hash(i*31 + j + 7)*.014)), v3(Math.cos(a)*.7, Math.sin(a)*.7, .85), 2000 + i*20 + j, .026); } });
    far.forEach((c, i)=>{ for (let j = 0; j < 46; j++){ const p = c.getPointAt(Math.min(1, .16 + j*.0185)), a = hash(i*77 + j)*TAU; oku(p.add(v3(Math.cos(a)*.028, Math.sin(a)*.028, .015)), v3(Math.cos(a)*.7, Math.sin(a)*.7, .85), 3000 + i*60 + j, .030); } });
    H = {m:hanaMesh(L, geo, mat, EDA.g), L, k:0, live:false}; H.L.forEach((o, i)=>H.m.setMatrixAt(i, nul)); H.m.castShadow = true;
    /* 頭の上の枝。画面の左上と右上の角から出る。大きさは、角からの長さを 1 とした割合で作り、置く時に画面に合わせる（oku2） */
    U = new THREE.Group(); U.visible = false; scene.add(U); U.userData.e = [-1, 1].map(s=>{
      const g = new THREE.Group(), k = new Kit(), F = [], P = l=>new THREE.CatmullRomCurve3(l.map(([x, y, z])=>v3(-s*x, y, z)), false, 'centripetal'), m = s < 0 ? 1 : .80; U.add(g);
      const E = [[P([[-.30, .04, 0], [.10*m, -.10, .02], [.42*m, -.13, .03], [.70*m, -.24, 0], [.92*m, -.27, -.03]]), .034, .008], [P([[.22*m, -.115, .02], [.34*m, -.30, .05], [.30*m, -.47, .06], [.40*m, -.60, .05]]), .018, .005], [P([[.54*m, -.17, .02], [.66*m, -.06, .04], [.84*m, -.05, .03]]), .014, .005], [P([[-.10, -.03, 0], [-.02, -.26, .04], [.08*m, -.42, .03], [.06*m, -.62, .02]]), .020, .005]];
      E.forEach(([c, r0, r1], i)=>{ k.add(tube(c, t=>lerp(r0, r1, Math.pow(t, .8)), {n:22, k:7, wob:.16}), i ? 0x7a5a50 : 0x6a4c47); for (let j = 0; j < 90; j++){ const t = .10 + j/90*.92; if (t > 1) break; const n = 4000 + i*200 + j + (s > 0 ? 5000 : 0), a = hash(n)*TAU, R = .012 + hash(n + 3)*.050, p = c.getPointAt(t).add(v3(Math.cos(a)*R, Math.sin(a)*R, .020 + hash(n + 4)*.030)); if (F.every(q=>q.p.distanceToSquared(p) > .0030)) F.push({p, q:new QT().setFromUnitVectors(Zp, v3(Math.cos(a)*.8, Math.sin(a)*.8, .9).normalize()).multiply(new QT().setFromAxisAngle(Zp, hash(n + 5)*6)), s:2.0 + hash(n + 1)*1.1, c:hash(n + 2)}); } });
      k.mesh({grain:.3, mott:.5}, g, false); const f = hanaMesh(F, geo, mat, g); F.forEach((o, i)=>f.setMatrixAt(i, M.compose(o.p, o.q, _r.set(o.s, o.s, o.s)))); f.castShadow = false; f.visible = true; return g; });
    /* 参道に積もる花びら */
    const n = 170, ji = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 5).rotateX(-Math.PI/2), nuru(new THREE.MeshLambertMaterial({color:0xffffff, side:THREE.DoubleSide, emissive:0x3a2030})), n), c = new THREE.Color(); J = {m:ji, k:0, on:false, L:[]}; for (let i = 0; i < n; i++){ const s = .0095 + hash(i*7 + 5)*.0065; J.L.push({m:new M4().compose(v3(lerp(-.50, .50, hash(i*7)), .0045 + hash(i*7 + 3)*.004, lerp(-.95, 2.3, hash(i*7 + 1))), new QT().setFromEuler(new THREE.Euler((hash(i*7 + 2) - .5)*.5, hash(i*7 + 4)*6, (hash(i*7 + 6) - .5)*.5)), v3(s, s, s*1.3)), t:hash(i*7 + 9)}); ji.setMatrixAt(i, nul); ji.setColorAt(i, c.set(IRO(hash(i*3 + 5)))); } ji.frustumCulled = false; ji.receiveShadow = true; scene.add(ji);
  }
  function hanaMesh(L, geo, mat, par){ const m = new THREE.InstancedMesh(geo, mat, L.length), c = new THREE.Color(); L.forEach((o, i)=>m.setColorAt(i, c.set(IRO(o.c)))); m.frustumCulled = false; m.visible = false; par.add(m); return m; }
  const tumoru = k=>{ J.k = k; J.L.forEach((o, i)=>J.m.setMatrixAt(i, k > o.t*.9 ? o.m : nul)); J.m.instanceMatrix.needsUpdate = true; J.m.visible = k > 0; };
  // 頭の上の枝を、構図 s の画面の角に合わせて置く。長さの単位は、狭い方の辺の半分
  const kazaru = (s, A = CAM.aspect)=>utsushi(s, ()=>{ const D = CAM.d*.50, u = D*TANV*Math.min(A, .95); U.userData.e.forEach((g, i)=>{ g.position.copy(fromScreen(i ? 1 : -1, 1, D)); g.quaternion.copy(camera.quaternion); g.scale.setScalar(u); }); }, A);
  onTick(dt=>{ if (!H || !H.live) return; H.k += dt; let mada = false; H.L.forEach((o, i)=>{ const k = clamp((H.k - o.t)/.42); if (k < 1) mada = true; if (o.k === k) return; o.k = k; const s = k <= 0 ? 0 : o.s*(k >= 1 ? 1 : back(k)); H.m.setMatrixAt(i, s > 0 ? M.compose(o.p, Q0.copy(o.q).multiply(_q.setFromAxisAngle(Zp, (1 - k)*1.6)), _r.set(s, s, s)) : nul); }); H.m.instanceMatrix.needsUpdate = true; if (!mada) H.live = false; });
  onTick(()=>{ if (U && U.visible) U.userData.e.forEach((g, i)=>{ g.children[0].rotation.z = g.children[1].rotation.z = Math.sin(CLK.t*.8 + i*2)*.012; }); });
  const kyo = ()=>IDS.map(id=>SAVE.of(id)).sort((a, b)=>SAVE.log.indexOf(a) - SAVE.log.indexOf(b));      // きょうの分を、引いた順に
  const YORI = p=>({at:v3(clamp(p.x, -.40, .40), p.y + .02, p.z), w:.56, h:.86, yaw:0, el:.02, oy:0, ox:0}), KIME_E = {at:v3(0, 1.19, .9), w:1.36, h:2.22, yaw:0, el:.012, oy:-.045, ox:0};
  const chiru = (n, sec)=>{ for (let i = 0; i < n; i++) wait(sec*i/n).then(()=>fly.burst('ume', fromScreen(lerp(-1.6, .7, hash(i*3 + 1)), lerp(.05, 1.25, hash(i*3 + 2)), CAM.d*lerp(.52, 1.02, hash(i*3 + 3))), 4, {wide:.18, vx:.95, up:.05, size:CAM.d*.31})); };
  IWAI.mankai = {
    async en(){
      if (!H){ tsukuru(); renderer.compile(scene, camera); } const R = kyo(), P = R.map(r=>musubi.get(r).position); H.L.forEach((o, i)=>{ o.k = -1; H.m.setMatrixAt(i, nul); }); H.m.instanceMatrix.needsUpdate = true; H.m.visible = true; tumoru(0); await maebure(); for (const b of goha()) b.play('idle', {fade:.25});
      camGo(YORI(P[0]), 1.25); await wait(1.0); await haku(.10); H.k = 0; H.live = true; const D = HAKU*2;
      /* 咲く順：いちばん近い結び目から。結び目どうしの間は二拍 */
      H.L.forEach(o=>{ let bi = 0, bd = 9; P.forEach((p, i)=>{ const d = Math.hypot(p.x - o.p.x, (p.y - o.p.y)*1.5); if (d < bd){ bd = d; bi = i; } }); o.t = bi*D + bd*(bd > .5 ? 1.15 : 1.55); });
      for (let i = 0; i < 5; i++){
        const g = musubi.get(R[i]); tween(.55, k=>g.scale.setScalar(1 + Math.sin(k*Math.PI)*.75), t=>t); goon(i); for (let j = 0; j < 7; j++) wait(.06 + j*.075).then(()=>SND.pop(j + i, 1 - j*.09)); fly.burst('ume', P[i].clone().add(v3(0, .02, .06)), 14, {wide:.10, up:.16, vz:.10});
        const near = goha().reduce((a, b)=>a.pos.distanceTo(P[i]) < b.pos.distanceTo(P[i]) ? a : b); for (const b of goha()) b.watch(P[i], 6); wait(.25).then(()=>{ near.eye = 'smile'; near.once('hop', {sec:.40}); }); if (i === 0) wait(D*.80).then(()=>camGo({at:v3(0, 1.16, .9), w:1.06, h:1.75, yaw:0, el:.012, oy:-.02, ox:0}, D*2.4)); await wait(D);
      }
      /* 風。花びらが横へ流れる間に、頭の上の枝の下まで引く。五羽が歌う */
      for (const b of goha()){ b.eye = null; b.face(.16, -.35, 0, 5); } SND.kaze(4.8, .55); kazaru(KIME_E); U.visible = true; chiru(74, 4.6); await wait(.5); camGo(KIME_E, 3.4); tween(5.0, k=>tumoru(k), t=>t); await wait(1.4); for (const b of goha()) b.face(.10, 0, 0, 5);
      await haku(); yamaon(); utau(); goha().forEach((b, i)=>wait(i*.09).then(()=>{ b.eye = 'smile'; b.play('sing_hop', {fade:.18}); })); for (let i = 0; i < 3; i++) wait(i*.3).then(()=>fly.burst('kin', fromScreen(lerp(-.6, .6, i/2), 1.05, CAM.d*.80), 12, {wide:.40, size:CAM.d*.30})); await wait(3.2);
      (async ()=>{ for (let i = 0; MAI === 'mankai'; i++){ await wait(.45); if (STATE === 'iwai') fly.burst('ume', fromScreen(lerp(-1.2, .9, hash(i*5 + 1)), 1.08, CAM.d*lerp(.62, 1.0, hash(i*5 + 2))), 2, {wide:.12, vx:.30, size:CAM.d*.28}); } })();
    },
    shot(){ kazaru(KIME_E); return KIME_E; },
    /* 画像：名札は、下の五枚の札と同じ事なので隠す。右上の枝は、演目の名前に場所をゆずる */
    sha(){
      goha().forEach((b, i)=>sugata(b, ['sing', 'sing_hop', 'sing_hop', 'sing_hop', 'sing'][i], [.45, .68, .45, 1.14, 1.37][i], 'smile', .06, 0, [.10, -.08, .06, -.12, .12][i])); const cam = {at:v3(0, 1.17, .9), w:1.40, h:0, yaw:0, el:.01, oy:-.03, ox:0}, tags = IDS.map(id=>EDA.tags[id]);
      return {cam, mae:()=>{ for (const t of tags) t.visible = false; kazaru(cam, PHOTO.W/PHOTO.H); U.userData.e[1].visible = false; return chirasu('ume', 76, (i, q)=>({p:fromScreen(lerp(-.98, .98, hash(i*7 + 6 + q)), lerp(-.45, .97, (i + hash(i*7 + 8))/76), CAM.d*lerp(.58, 1.05, hash(i*7 + 5))), s:CAM.d*.30})); }, ato:()=>{ for (const t of tags) t.visible = true; U.userData.e[1].visible = true; kazaru(KIME_E); }};
    },
    kata(){ U.visible = false; J.m.visible = false; },          // 枝の花は、その日のあいだ咲いたまま（saki）
    saki(on){ if (!on){ if (H) H.m.visible = false; return; } if (!H) tsukuru(); H.L.forEach(o=>{ o.t = 0; o.k = -1; }); H.k = 9; H.live = true; H.m.visible = true; },
  };
}
