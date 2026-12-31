/* =====================================================================
   お祝い 三：日の出（元日は「初日の出」）。鳥居の上で夜明けを待ち、富士の頂から日が昇る。五羽が、一羽ずつ朝日の前を横切る
   ===================================================================== */
{
  const X = {mejiro:-.48, suzume:-.25, uso:0, yamagara:.25, shimaenaga:.455}, JUN = ['mejiro', 'shimaenaga', 'suzume', 'yamagara', 'uso'], GAWA = {mejiro:-1, suzume:-1, uso:-1, yamagara:1, shimaenaga:1};      // GAWA：飛び立つ側
  const kasa = id=>v3(X[id], 1.147 + .075*Math.pow(Math.abs(X[id])/.72, 2.7), Z_TORII);                                                       // 笠木の雪の上
  const S = (w, h, oy = 0)=>({at:v3(0, 1.02, Z_TORII), w, h, yaw:.04, el:-.15, oy, ox:0}), KIME_E = S(1.20, 1.70, -.015);
  /* 夜明け前の暗さ y と、昇りきった後の金色 g */
  const HE = hemi.color.clone(), KE = key.color.clone(), YORU = new THREE.Color(0x7386dc), KIN = new THREE.Color(0xffb765), KIRI = new THREE.Color(0x232c5c);
  function yoake(y, g){ const [h, k, r] = HIKARI.map(q=>q[1]); hemi.color.copy(HE).lerp(YORU, y); key.color.copy(KE).lerp(KIN, g*.8); hemi.intensity = h*lerp(1, .50, y); key.intensity = k*lerp(1, .08, y); rim.intensity = r*lerp(1, .10, y); scene.fog.color.copy(HAZE).lerp(KIRI, y); skyU.uYo.value = y; skyU.uKin.value = g; for (const m of JIN.hi) m.opacity = lerp(.34, .80, y); }
  const hi = (el, dai)=>{ skyU.uSun.value.y = el; skyU.uDai.value = dai; }, hizasi = ()=>{ const {x, y} = skyU.uSun.value; return camera.position.clone().add(v3(Math.sin(x)*Math.cos(y), Math.sin(y), -Math.cos(x)*Math.cos(y)).multiplyScalar(30)); };      // 日の見える向きの、遠くの点
  /* 朝日の前を横切る間は、影絵にする */
  const MOTO = {}, KAGE = new THREE.Color(.17, .12, .24), _kc = new THREE.Color(), kage = (id, k)=>{ const c = SKIN[id].color, m = MOTO[id] = MOTO[id] || c.clone(); c.copy(m).lerp(_kc.copy(m).multiply(KAGE), k); };
  /* 頂に日が掛かった時の、ひと光り */
  const st = (a, b)=>Math.pow(clamp(1 - Math.abs(a)), 3)*Math.exp(-Math.abs(b)*34), kira = new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(128, (x, y)=>Math.pow(clamp(1 - Math.hypot(x, y)*2.2), 2)*1.2 + st(x, y)*.9 + st(y, x)*.9), color:0xffe9bd, transparent:true, opacity:0, depthWrite:false, fog:false, blending:THREE.AdditiveBlending})); kira.visible = false; scene.add(kira);
  function hikaru(sec){ kira.visible = true; return tween(sec, (_, k)=>{ kira.position.copy(hizasi()).lerp(camera.position, .25); const a = sstep(0, .16, k)*(1 - sstep(.45, 1, k)); kira.material.opacity = a; kira.scale.setScalar(7.5*(.35 + .65*easeOut(clamp(k/.3)))); if (k >= 1) kira.visible = false; }); }
  /* 飛び立って画面の外へ出て、朝日の前を横切り、反対側へ抜ける。日の真ん前に来るのは、始めてからちょうど三拍後。
     抜けていく鳥と、同じ側から入ってくる次の鳥がぶつからないように、一羽おきに奥行きを変え、低く入って高く抜ける */
  const HAKO = .32, soto = (m, y, D)=>fromScreen(m*(1 + .46/(D*TANV*CAM.aspect)), y, D);
  async function yokogiru(b, i){
    const m = GAWA[b.id], D = CAM.d*(i%2 ? .70 : .84), p = b.pos.clone(), up = b.s*HAKO, e = soto(m, .10, CAM.d*.93); b.face(); await b.tobu([p, p.clone().add(v3(m*.14, .34, .10)), p.clone().lerp(e, .55).setY(p.y + .46), e], HAKU*1.5, {fade:.16, ease:t=>t*(1.5 - .5*t)});
    const h = hizasi().project(camera), q = fromScreen(h.x, h.y + .03, D), a = soto(m, h.y - .34, D), c = soto(-m, h.y + .22, D); for (const v of [a, q, c]) v.y -= up; kage(b.id, 1); b.set(a, -m*Math.PI/2); wait(HAKU*1.5 - .01).then(()=>goon(i)); await b.tobu([a, q, c], HAKU*3, {ease:t=>t, speed:1.8, fade:0}); b.g.visible = false; kage(b.id, 0);
  }
  // 笠木へ戻る。真ん中から外へ順に。上で止まって、すとんと下りる
  const MODORU = {uso:0, suzume:.12, yamagara:.26, mejiro:.50, shimaenaga:.80};
  async function modoru(b){ const p = kasa(b.id), m = b.id === 'uso' ? 0 : GAWA[b.id]; await wait(MODORU[b.id]); b.set(v3(p.x + m*1.25, p.y + (m ? .75 : 1.5), 1.0), 0); b.g.visible = true; b.ue = 1; b.eye = null; const t = p.clone().add(v3(0, UKI, 0)); await b.tobu([b.pos.clone(), v3(p.x + m*.45, p.y + .62, .45), t.clone().add(v3(m*.04, .16, .06)), t], .95, {yaw:0}); await suto(b, p); fly.burst('yuki', p, 6, {wide:.08}); if (b.id === 'shimaenaga') SND.fusa(.62, .5); }
  const noboru = k=>{ hi(lerp(.198, .280, k), lerp(1, 4.4, smooth(k))); yoake(1 - sstep(.02, .72, k), sstep(.40, 1, k)); };
  IWAI.hinode = {
    async en(){
      await tobidatsu('#0e1329'); noboru(0); for (const b of goha()){ b.set(kasa(b.id), Math.PI); b.play('idle', {fade:0}); b.air = true; b.g.visible = true; b.ue = null; b.face(.10, 0, 0, 8); } HOME.shimaenaga.play('sit', {fade:0}); kiru(S(1.12, 1.56, -.01)); akeru(1.2); camGo(S(1.26, 1.74, -.02), 4.2);
      await wait(.9); await haku(); KYOKU.naru([['taiko', 48, 0, .5, 62], ['taiko', 48, HAKU*2, .5, 76]]); HOME.yamagara.face(.10, -.55, 0, 5); await wait(HAKU*2); HOME.yamagara.face(.16, 0, 0, 6); HOME.shimaenaga.play('alert', {fade:.15});
      /* 日が昇る */
      const T = HAKU*11.5; tween(T, noboru, t=>t); wait(T*.105).then(()=>{ SND.kiri(); hikaru(2.4); }); await wait(HAKU*2);
      const Y = {}; for (let i = 0; i < 5; i++){ Y[JUN[i]] = yokogiru(HOME[JUN[i]], i); if (i === 1) camGo(S(1.46, 1.96, -.03), 4.0); await wait(HAKU*2); }
      await wait(HAKU*1.6); const M = Promise.all(goha().map(async b=>{ await Y[b.id]; await modoru(b); })); camGo(KIME_E, 2.6); await M; await haku(); yamaon(); utau(); for (let i = 0; i < 6; i++) wait(i*.17).then(()=>fly.burst('kin', fromScreen(lerp(-.8, .8, hash(i + 3)), 1.05, CAM.d*.86), 16, {wide:.34, size:CAM.d*.36})); goha().forEach((b, i)=>wait(Math.abs(X[b.id])*.45).then(()=>{ b.eye = b.id === 'uso' ? 'cool' : 'smile'; b.play(b.id === 'uso' ? 'idle' : 'sing_hop', {fade:.18}); })); await wait(2.2);
    },
    shot:()=>KIME_E,
    sha(){ goha().forEach((b, i)=>{ b.set(kasa(b.id), 0); sugata(b, b.id === 'uso' ? 'idle' : ['sing', 'sing_hop'][i%2], .45 + i*.23, b.id === 'uso' ? 'cool' : 'smile', .04, 0, [.10, -.08, 0, -.12, .12][i]); }); return {cam:S(1.30, 0, -.05), mae:()=>chirasu('kin', 34, (i, q)=>({p:fromScreen(lerp(-.96, .96, hash(i*7 + 6 + q)), lerp(-.20, .97, (i + hash(i*7 + 8))/34), CAM.d*lerp(.72, 1.05, hash(i*7 + 5))), s:CAM.d*.36}))}; },
    kata(){ hi(SUN.el, 1); yoake(0, 0); kira.visible = false; for (const id of IDS) kage(id, 0); },
  };
}
