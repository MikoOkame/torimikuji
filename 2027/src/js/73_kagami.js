/* =====================================================================
   お祝い 一：鳥の鏡餅。三方の上に、大きい鳥から順に乗る。てっぺんに橙が落ちてきて、塔が揺れる
   ===================================================================== */
{
  const DAN = ['uso', 'suzume', 'yamagara', 'mejiro', 'shimaenaga'], NEKASE = -.10, Y0 = .1885, SIZUMI = .012, Z0 = MARK.z - .07;      // NEKASE：少し後ろへ寝かせて、頭のてっぺんを体の真ん中へ寄せる。SIZUMI：柔らかい腹が、下の頭をくるむ分
  const c0 = Math.cos(NEKASE), s0 = Math.sin(NEKASE), UE = [.220*c0 - .040*s0, .220*s0 + .040*c0], HARA = .022*c0;                       // 座った姿での、頭のてっぺん（高さ・前後）と、腹の底の前後（大きさ 1 あたり）
  /* 塔：q は段ごとのつぶれ、a は揺れ（高さ 1 の所の横のずれ）。どちらもばね */
  const T = {n:0, q:[0, 0, 0, 0, 0], v:[0, 0, 0, 0, 0], a:0, w:0, o:DAN.map(()=>v3())}, TORI = ()=>DAN.map(id=>HOME[id]);
  const dan = (i, ugoku = true, o = v3())=>{ let y = Y0, z = Z0; for (let j = 0; j < i; j++){ const s = BIRDS[DAN[j]].s; y += (UE[0]*(1 - (ugoku ? T.q[j] : 0)) - SIZUMI)*s; z += UE[1]*s + HARA*BIRDS[DAN[j + 1]].s; } return o.set(ugoku ? T.a*Math.pow(y - Y0, 1.5) : 0, y, z); };
  const keru = (i, k = 1, yoko = 0)=>{ for (let j = 0; j <= i; j++) T.v[j] += 3.6*k*Math.pow(.74, i - j); T.w += yoko; };
  let G = null, dai = null, top = null; const DAI = {on:false, y:0, r:0};
  onTick(dt=>{
    if (!T.n) return; for (let n = Math.max(1, Math.round(dt*120)), e = dt/n; n--;){ for (let j = 0; j < T.n; j++){ T.v[j] += (-T.q[j]*430 - T.v[j]*13)*e; T.q[j] = clamp(T.q[j] + T.v[j]*e, -.16, .30); } T.w += (-T.a*62 - T.w*2.3)*e; T.a += T.w*e; }
    for (let i = 0; i < T.n; i++){ const b = HOME[DAN[i]], q = T.q[i]; dan(i, true, b.g.position).add(T.o[i]); b.m.scale.set(b.s*(1 + q*.55), b.s*(1 - q), b.s*(1 + q*.55)); b.m.rotation.set(NEKASE, 0, -T.a*1.5*Math.sqrt(b.g.position.y - Y0)); }
  });
  onTick(()=>{ if (!DAI.on) return; const b = HOME.shimaenaga; top.getWorldPosition(dai.position); dai.position.y += DAI.y; dai.rotation.set(0, DAI.r, b.m.rotation.z*.8); });

  /* 三方・敷き紙（四方紅）・裏白・橙 */
  function tsukuru(){
    G = new THREE.Group(); G.position.set(0, 0, Z0); scene.add(G); const k = new Kit(), KI = 0xe3c79c, KI2 = 0xd4b385, W = .405, D = .236, R = W/2, Y = .1875, H = .345, w = H - R;
    k.box(D, .134, D, KI, at(0, .067, 0), .004); k.box(D + .024, .012, D + .024, KI2, at(0, .136, 0), .003); k.box(W - .006, .013, W - .006, KI, at(0, .148, 0), .003); for (const s of [-1, 1]){ k.box(W, .040, .012, KI, at(0, .165, s*(R - .006)), .003); k.box(.012, .040, W - .024, KI2, at(s*(R - .006), .165, 0), .003); }
    for (const a of [0, Math.PI/2, -Math.PI/2]){ const f = []; for (let i = 0; i < 20; i++){ const q = i/20*TAU, r = .037*(1 + .42*Math.pow(Math.max(0, Math.cos(q)), 14)); f.push([-Math.sin(q)*r, Math.cos(q)*r, 0]); } k.add(polys([f]), 0x6b4b3a, new M4().makeRotationY(a).multiply(at(0, .062, D/2 + .0016))); }       // 胴のくり抜き
    k.mesh({mott:.18, grain:.10}, G);
    const p = new Kit(), KA = 0xfffaf0, BE = 0xd0432f, both = (f, c)=>p.add(polys([f, f.slice().reverse()]), c); const ue = [[w, R], [R, w], [R, -w], [w, -R], [-w, -R], [-R, -w], [-R, w], [-w, R]].map(([x, z])=>[x, Y, z]); p.add(polys([ue]), KA);
    for (let q = 0; q < 4; q++){ const r = new M4().makeRotationY(q*Math.PI/2), t = (x, y, z)=>v3(x, y, z).applyMatrix4(r).toArray(), z = R + .0035, y1 = Y - w; both([t(-w, Y, z), t(0, y1, z + .010), t(w, Y, z)], KA); const e = .016;
      for (const s of [-1, 1]) both([t(s*w, Y, z + .0014), t(0, y1, z + .0114), t(0, y1 + e*1.42, z + .0106), t(s*(w - e*1.42), Y, z + .0014)], BE); both([t(-w, Y, z), t(w, Y, z), t(w, Y + .0002, R), t(-w, Y + .0002, R)], KA); const a = [w, R], b = [R, w], m = e*.71; both([t(a[0], Y + .0012, a[1]), t(b[0], Y + .0012, b[1]), t(b[0] - m, Y + .0012, b[1] - m), t(a[0] - m, Y + .0012, a[1] - m)], BE); }      // ふちの紅。垂れた三角と、角を落とした辺
    p.mesh({grain:.06, mott:.05}, G);
    const u = new Kit(); for (const s of [-1, 1]) for (const [x1, z1, y1, L] of [[.31, .20, .135, 1], [.33, -.02, .150, .92]]){ const c = curve([s*.04, Y + .006, z1*.3], [s*x1*.52, Y + .014, z1*.75], [s*x1*.82, Y - .004, z1], [s*x1*1.08, y1, z1*1.12]); u.add(tube(c, t=>lerp(.0026, .0010, t), {n:10, k:4}), 0x6d7f45);
      for (let i = 1; i < 15; i++){ const t = i/15.5, o = c.getPointAt(t), d = c.getTangentAt(t), l = .062*L*Math.pow(Math.sin(Math.min(1, t*1.35 + .16)*Math.PI*.5), .7)*(1 - Math.pow(t, 3)*.75); for (const m of [-1, 1]){ const n = v3(-d.z, 0, d.x).multiplyScalar(m), e = o.clone().addScaledVector(n, l).addScaledVector(d, l*.55).add(v3(0, -l*.22, 0)), a = o.clone().addScaledVector(d, .0085), b = o.clone().addScaledVector(d, -.0085), h = o.clone().lerp(e, .5).addScaledVector(d, .0105).add(v3(0, .003, 0)); const f = [a, h, e, b].map(q=>q.toArray()); u.add(polys([f, f.slice().reverse()]), i%2 ? 0x7fa35f : 0x6f9553); } } }      // 裏白
    u.mesh({grain:.12, mott:.18}, G);
    dai = new THREE.Group(); scene.add(dai); const m = new Kit(), r = .050; m.add(lump(r, 5, .020, 3), 0xf0882a, at(0, r*.90, 0, 0, 0, 0, v3(1, .90, 1))); m.cyl(.0032, .0044, .020, 6, 0x6b7a3c, at(0, r*1.84, 0, 0, 0, .12)); for (let i = 0; i < 5; i++){ const a = i*TAU/5; m.add(polys([[[0, r*1.80, 0], [Math.sin(a - .35)*.007, r*1.797, Math.cos(a - .35)*.007], [Math.sin(a)*.0135, r*1.765, Math.cos(a)*.0135], [Math.sin(a + .35)*.007, r*1.797, Math.cos(a + .35)*.007]]]), 0x7f8f45); }
    for (const [a, L, up] of [[1.9, .080, .55], [-1.2, .066, .75]]){ const f = [], n = 7, P = (t, s)=>{ const x = t*L, z = Math.sin(Math.pow(t, .8)*Math.PI)*L*.26*s, y = Math.sin(t*1.7)*L*up*.6 + Math.abs(s)*.004; return [x*Math.cos(a) + z*Math.sin(a), r*1.86 + y, -x*Math.sin(a) + z*Math.cos(a)]; }; for (let i = 0; i < n; i++) for (const s of [-1, 1]){ const q = [P(i/n, 0), P((i + 1)/n, 0), P((i + 1)/n, s), P(i/n, s)]; f.push(q, q.slice().reverse()); } m.add(polys(f), 0x4e8050); }
    m.mesh({grain:.10, mott:.16}, dai); const b = HOME.shimaenaga, sk = b.m.userData.v2.bird.skeleton; top = pin(b.head, sk, v3(0, .2655, .012));
  }
  const S = (y, h, el = .02)=>({at:v3(0, y, MARK.z), w:.50, h, yaw:0, el, oy:-.02, ox:0}), YOSE = [[.40, 1.06], [.46, 1.22], [.54, 1.42], [.62, 1.62], [.70, 1.84]], ME = {uso:'half', suzume:null, yamagara:null, mejiro:'smile', shimaenaga:null};
  const mugyu = i=>{ for (let j = 0; j < i; j++){ const b = HOME[DAN[j]]; b.eye = 'shut'; wait(.30 + j*.03).then(()=>{ if (b.eye === 'shut') b.eye = ME[b.id]; }); } };
  // 乗る：飛んできて、上で一度止まり、翼を畳みながら落ちる。乗った時の場所のずれは、すぐに消す
  async function chakuza(b, i, k, ma){ b.play('sit', {fade:ma + .03}); tween(ma, q=>{ b.m.rotation.x = NEKASE*q; }); await wait(ma); const d = T.o[i].copy(b.pos).sub(dan(i)); T.n = i + 1; const d0 = d.clone(); tween(.16, q=>d.copy(d0).multiplyScalar(1 - q)); keru(i, k, (i%2 ? -1 : 1)*.10*i); mugyu(i); b.eye = ME[b.id]; b.face(-.13, 0, 0, 6); SND.fusa(b.s, k); goon(i); fly.burst('yuki', b.pos, 5, {wide:.09}); }
  async function noru(i){
    const b = HOME[DAN[i]], p = dan(i, false), m = i%2 ? -1 : 1; b.m.rotation.set(0, 0, 0); b.set(v3(m*1.15, p.y + .95, MARK.z + .75), m > 0 ? -1.2 : 1.2); b.ue = 1; b.face(); b.g.visible = true;
    await b.tobu([b.pos.clone(), v3(m*.52, p.y + .52, MARK.z + .42), p.clone().add(v3(m*.10, .18, .10)), p], .86, {yaw:0}); await chakuza(b, i, 1, .13);
  }
  /* ゆきは小さい。下から塔のまわりを上っていき、てっぺんを行きすぎて、落ちてくる */
  async function yuki(){
    const i = 4, b = HOME.shimaenaga, p = dan(i, false), z = MARK.z + .42; b.m.rotation.set(0, 0, 0); b.set(v3(-.85, .12, z + .1), 1.3); b.ue = 1; b.eye = 'yarare'; b.g.visible = true; const y = HOME.mejiro; y.ou(()=>b.pos, 9);
    await b.tobu([b.pos.clone(), v3(-.05, .30, z), v3(.27, .52, z), v3(-.02, .72, z), v3(-.27, .90, z), v3(-.05, 1.12, z), v3(.10, 1.34, z - .15), p.clone().add(v3(0, .42, .02))], 1.95, {yaw:0, speed:3.4, ease:t=>t}); y.ou(null, 12); b.play('sit', {fade:.16}); tween(.30, q=>{ b.m.rotation.x = NEKASE*q; }); await tween(.30, (_, q)=>{ b.g.position.y = p.y + .42*(1 - q*q); }); await chakuza(b, i, 1.25, 0); wait(.5).then(()=>{ b.eye = null; });
  }
  async function daidai(){
    const h = HOME.shimaenaga; DAI.on = true; DAI.y = 1.5; dai.visible = true; h.face(.42, 0, 0, 7);
    await tween(.62, (_, k)=>{ DAI.y = 1.5*(1 - k*k); DAI.r = k*5; }); h.face(-.13, 0, 0, 20); keru(4, 1.5, 1.15); for (const b of TORI()) b.eye = b === h ? 'yarare' : 'blank'; SND.kon(1); SND.fusa(.62, 1.1); KYOKU.naru([['tsuzumi', 67, 0, .2, 84]]);
    tween(.40, (_, k)=>{ DAI.y = .115*4*k*(1 - k); DAI.r = 5 + k*1.28; }).then(()=>{ keru(4, .7); SND.fusa(.62, .6); });
  }
  const kime = ()=>Object.assign(S(.72, yoko() ? 2.20 : 1.86, -.075), yoko() ? {oy:.055} : null), OTTO = [84, 96, 22, 34];                          // 翼を横へ張って、釣り合いを取る
  IWAI.kagami = {
    async en(){
      await tobidatsu(); if (!G){ tsukuru(); renderer.compile(scene, camera); } G.visible = true; dai.visible = false; DAI.on = false; T.n = 0; T.a = T.w = 0; T.q.fill(0); T.v.fill(0); for (const b of goha()) b.g.visible = false; kiru(S(...YOSE[0])); G.position.y = .9; akeru();
      await wait(.45); await tween(.30, (_, k)=>{ G.position.y = .9*(1 - k*k); }); SND.kon(1); SND.fusa(1.2, .8); fly.burst('yuki', v3(0, .02, Z0), 22, {wide:.22, up:.10}); await wait(.30);
      for (let i = 0; i < 4; i++){ await haku(.99); camGo(S(...YOSE[i]), 1.25); noru(i); await wait(HAKU*2 - .16); }
      await haku(2.25); camGo(S(...YOSE[4]), 2.0); await yuki(); await wait(HAKU*1.2);
      await haku(.62); await daidai(); await wait(.10); for (const b of TORI()) te(b, OTTO, .20); await wait(1.9); await Promise.all(TORI().map(b=>te(b, OTTO, .42, 0)));
      await haku(); for (const b of TORI()) b.eye = b.id === 'uso' ? 'cool' : 'smile'; yamaon(); utau(); for (let i = 0; i < 6; i++) wait(i*.17).then(()=>fly.burst('kin', fromScreen(lerp(-.8, .8, hash(i + 3)), 1.05, CAM.d*.86), 16, {wide:.34, size:CAM.d*.36})); camGo(kime(), 1.9); await wait(1.9);
      (async ()=>{ for (let i = 0; MAI === 'kagami'; i++){ await wait(2.4 + (i%3)*.5); if (STATE === 'iwai'){ T.w += i%2 ? .14 : -.14; if (i%3 === 1) HOME.shimaenaga.face(-.13, i%2 ? .5 : -.5, 0, 5); if (i%3 === 2) HOME.shimaenaga.face(-.13); } } })();      // 絵になってからも、かすかに揺れている
    },
    shot:()=>kime(),
    sha(){ T.n = 0; DAN.forEach((id, i)=>{ const b = HOME[id]; b.set(dan(i, false), 0); b.m.scale.setScalar(b.s); b.m.rotation.set(NEKASE, 0, 0); sugata(b, 'sit', .3 + i*.31, id === 'uso' ? 'cool' : id === 'shimaenaga' ? 'open' : 'smile', -.13); }); b5(); return {cam:Object.assign(S(.72, 1.86, -.085), {oy:.120}), mae:()=>chirasu('kin', 34, (i, q)=>({p:fromScreen(lerp(-.96, .96, hash(i*7 + 6 + q)), lerp(-.10, .97, (i + hash(i*7 + 8))/34), CAM.d*lerp(.72, 1.30, hash(i*7 + 5))), s:CAM.d*.36})), ato:()=>{ T.n = 5; }}; },
    kata(){ T.n = 0; DAI.on = false; G.visible = dai.visible = false; },
  };
  const b5 = ()=>{ HOME.shimaenaga.g.updateMatrixWorld(true); top.getWorldPosition(dai.position); dai.rotation.set(0, DAI.r, 0); };
}
