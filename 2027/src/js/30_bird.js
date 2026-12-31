/* =====================================================================
   鳥：モデル（v2）・動きの切り替え・首・尾・移動
   ===================================================================== */
let GL = null, V2 = null; const CLIP = {}, SKIN = {};
const b64buf = s=>{ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const loadImg = src=>new Promise((res, rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = rej; i.src = src; });
async function loadBirds(){
  const [g, eye, kari, ...skins] = await Promise.all([new Promise((res, rej)=>new GLTFLoader().parse(b64buf(DATA.glb), '', res, rej)), loadImg('data:image/png;base64,' + DATA.eye), DATA.kari ? loadImg('data:image/jpeg;base64,' + DATA.kari) : null, ...IDS.map(id=>DATA.skin[id] ? loadImg('data:image/jpeg;base64,' + DATA.skin[id]) : null)]);
  GL = g; for (const c of g.animations) CLIP[c.name] = c; V2 = BirdV2(THREE, g, {clone:cloneSkinned, eye}); for (const k in V2.EYES) menuri(V2.EYES[k]);
  const tex = im=>{ const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }, kt = kari && tex(kari);
  IDS.forEach((id, i)=>{ SKIN[id] = nuru(new THREE.MeshLambertMaterial(skins[i] ? {map:tex(skins[i])} : {map:kt, color:BIRDS[id].kari}), true); });
}
// モデルの中の点（組み立てた時の姿勢での場所）を、骨にくっつける
const BEAK = v3(0, .1912, .1109), TAILTIP = {1:v3(0, .055, -.244), 4:v3(0, .006, -.373)};
const KUCHI = v3(0, .1888, .0990);                        // くちばしの下の面。口は開かないので、紙と硬貨は縁をここに当てて下げる。くちばしは縁の上に出るだけで、突き抜けない
/* 胸と腹の前側の点を、着ている体のメッシュから拾う（下げた物は、ここから奥へ入れない）。骨ごとに分けて、骨の中の場所で持つ */
const MUNE = {};
function munePts(id, mesh){
  if (MUNE[id]) return MUNE[id]; const G = mesh.geometry.attributes, sk = mesh.skeleton, by = new Map(), seen = new Set(), p = v3();
  for (let i = 0; i < G.position.count; i++){ p.fromBufferAttribute(G.position, i); if (p.z < .012 || p.y < .040 || p.y > .186 || Math.abs(p.x) > .085) continue; let k = 0, w = -1; for (let q = 0; q < 4; q++){ const v = G.skinWeight.getComponent(i, q); if (v > w){ w = v; k = G.skinIndex.getComponent(i, q); } } const n = sk.bones[k].name; if (n !== 'spine' && n !== 'neck' && n !== 'root') continue;
    const h = p.toArray().map(v=>Math.round(v*400)).join(); if (seen.has(h)) continue; seen.add(h); if (!by.has(k)) by.set(k, []); by.get(k).push(p.clone().applyMatrix4(sk.boneInverses[k])); }
  return MUNE[id] = [...by];
}
const TAMA = [['spine', 0, .112, -.002, .087], ['spine', 0, .100, -.045, .070], ['head', 0, .207, .018, .062], ['head', 0, .193, .094, .013, 1], ...['L', 'R'].flatMap((k, i)=>[['wing_' + k + '_3', .100, .118, -.066, .026], ['wing_' + k + '_3', .180, .117, -.074, .024], ['wing_' + k + '_3', .262, .116, -.084, .020]].map(q=>i ? [q[0], -q[1], ...q.slice(2)] : q))];     // 鈴緒が当たる丸 [骨, 左右, 高さ, 前後, 半径, くちばしか]
const SIPPO = [['tail', 0, .088, -.150, .034], ['tail', 0, .068, -.205, .034]], SIPPO4 = [['tail', 0, .083, -.160, .028], ['tail', 0, .058, -.225, .028], ['tail', 0, .035, -.290, .028], ['tail', 0, .014, -.345, .026]];      // 尾
const HANE = v3(.310, .115, -.090);                       // 左の翼の先
function pin(bone, skel, p){ const o = new THREE.Object3D(), inv = skel.boneInverses[skel.bones.indexOf(bone)]; new M4().multiplyMatrices(inv, new M4().makeTranslation(p.x, p.y, p.z)).decompose(o.position, o.quaternion, o.scale); bone.add(o); return o; }

const _q = new QT(), _q2 = new QT(), _p = v3(), _r = v3(), MAE = .36;
class Bird {
  constructor(id, s = 1){
    const b = BIRDS[id]; this.id = id; this.def = b; this.s = b.s*s; this.g = new THREE.Group(); this.m = V2.make(b.wears, SKIN[id]); this.m.scale.setScalar(this.s); this.g.add(this.m); scene.add(this.g);
    this.m.traverse(o=>{ if (o.isSkinnedMesh){ o.castShadow = !o.userData.eye; o.receiveShadow = false; } });
    const sk = this.m.userData.v2.bird.skeleton, bone = n=>sk.bones.find(q=>q.name === n); this.neck = bone('neck'); this.head = bone('head'); this.tail = bone('tail');
    this.tip = pin(this.head, sk, BEAK); this.tt = pin(this.tail, sk, TAILTIP[b.wears.body] || TAILTIP[1]); this.long = b.wears.body === 4;
    this.kuchi = pin(this.head, sk, KUCHI); this.mune = munePts(id, this.m.userData.v2.bird).map(([k, p])=>[sk.bones[k], p]); this.tama = [...TAMA, ...(b.wears.body === 4 ? SIPPO4 : SIPPO)].map(([n, x, y, z, r, k])=>[pin(bone(n), sk, v3(x, y, z)), r, k]);
    this.hane = ['L', 'R'].map((k, i)=>{ const f = bone(`wing_${k}_2`), h = bone(`wing_${k}_3`); return [f, h, pin(h, sk, v3(HANE.x*(i ? -1 : 1), HANE.y, HANE.z))]; }); this.te = [0, 1].map(()=>({k:0, p:[0, 0, 0, 0]})); this.tj = ['L', 'R'].map(k=>({k:0, to:0, b:[1, 2, 3, 4].map(n=>bone(`wing_${k}_${n}`))})); this.mite = null;
    this.mix = new THREE.AnimationMixer(this.m); this.acts = new Set(); this.blend = new Map(); this.yaw = 0; this.look = {p:0, y:0, r:0, tp:0, ty:0, tr:0, k:7}; this.eye = null; this.lift = 8; this.floor = 0; this.air = false; this.rate = 1; this.ue = null; this.nextIdle = 2 + hash(b.i*3 + 1)*4; this.free = false; this.rest = [this.neck, this.tail, ...this.tj.flatMap(t=>t.b)].map(o=>[o, o.quaternion.clone()]); this.play('idle', {fade:0});
    this.mix.setTime(hash(b.i + 4)*1.9); this.yomu(); for (const t of this.tj) t.q = t.b.map(o=>o.quaternion.clone());      // 待っている時の、たたんだ翼
  }
  // 首・尾・翼の「足す前の値」を、いまの骨から読み直す。mix.setTime・stopAllAction で姿勢を飛ばした時は、必ず呼ぶ
  yomu(){ for (const [o, q] of this.rest) q.copy(o.quaternion); }
  /* 動きの切り替え：今の混ざり具合から混ぜ始める（gamedev-notes の threejs_animation_blending.md） */
  play(name, {loop = true, fade = .18, speed = 1} = {}){
    const a = this.mix.clipAction(CLIP[name]), live = o=>this.acts.has(o) && o.enabled, w = live(a) ? a.getEffectiveWeight() : 0;
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; if (w <= .001 || !loop) a.reset(); a.timeScale = speed; a.play(); a.setEffectiveWeight(w); this.acts.add(a);
    for (const o of this.acts) this.blend.set(o, {from:o === a ? w : (live(o) ? o.getEffectiveWeight() : 0), to:o === a ? 1 : 0, t:0, dur:Math.max(fade, 1e-3)});
    this.cur = name; return a;
  }
  // 一度だけの動き。sec を渡すと、その長さに合わせて速さを変える
  async once(name, {sec = CLIP[name].duration, fade = .10, then = 'idle', part = 1} = {}){ this.play(name, {loop:false, fade, speed:CLIP[name].duration/sec}); await wait(sec*part); if (then) this.play(then, {fade:.20}); }
  tick(dt){
    if (this.s === this.def.s) SKIN[this.id].userData.ue = this.ue !== null ? this.ue : Math.max(sstep(.45, .80, this.g.position.y), sstep(.50, 1.05, this.g.position.z));          // 止まり木と手前では、光を上から当てる（21_suisai.js の UE）
    for (const [o, f] of this.blend){ f.t += dt; const k = f.t >= f.dur ? 1 : sstep(0, 1, f.t/f.dur); o.setEffectiveWeight(f.from + (f.to - f.from)*k); if (k >= 1){ this.blend.delete(o); if (f.to === 0){ o.stop(); this.acts.delete(o); } } }
    // ミキサーは、値の変わらない骨を書き戻さない。首・尾・翼は、足す前の値に戻してから進める（でないと、足した分が毎フレーム積もる）
    for (const [o, q] of this.rest) o.quaternion.copy(q); this.mix.update(dt*this.rate); for (const [o, q] of this.rest) q.copy(o.quaternion);
    for (const t of this.tj){ t.k = damp(t.k, t.to, 10, dt); if (t.k > .002) t.b.forEach((o, j)=>o.quaternion.slerp(t.q[j], t.k)); }
    this.g.rotation.y = this.yaw; this.g.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) if (this.te[i].k > .002) this.tsubasa(i);
    if (this.mite){ const w = this.mite(); if (w) this.watch(w, this.look.k); }
    /* 首：世界の向きで足す（p 上向き＋、y 左右、r かしげ） */
    const L = this.look, e = 1 - Math.exp(-L.k*dt); L.p += (L.tp - L.p)*e; L.y += (L.ty - L.y)*e; L.r += (L.tr - L.r)*e;
    if (Math.abs(L.p) + Math.abs(L.y) + Math.abs(L.r) > .002) this.twist(this.neck, _q2.setFromEuler(new THREE.Euler(-L.p, this.yaw + L.y, L.r, 'YXZ')).multiply(_q.setFromAxisAngle(_r.set(0, 1, 0), -this.yaw)));
    /* 長い尾：ふだんから 8° 上げておき、地面に近づいた時だけ、要る分だけ上げる。枝の上では何もしない */
    if (this.long){ const len = .27*this.s; let need = 0; if (!this.air){ need = 8*DEG; this.bend(need); const y = this.tt.getWorldPosition(_p).y - this.floor - .014*this.s; if (y < 0) need += Math.min(.75, -y/len*1.12); this.bend(-8*DEG); }
      this.lift = this.lift > 1 ? need : damp(this.lift, need, need > this.lift ? 30 : 7, dt); if (this.lift > .002) this.bend(this.lift); }
    V2.blink(this.m, dt, this.eye);
    if (this.free) this.wander(dt);
  }
  twist(bone, dq){ const pq = bone.parent.getWorldQuaternion(new QT()); bone.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq)); bone.updateMatrixWorld(true); }
  bend(a){ this.twist(this.tail, _q.setFromAxisAngle(_r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), a)); }
  /* 翼を前へ回す（拍手など）。i 0 が左、1 が右。te.k は混ぜ具合、te.p は [前腕の向き, 手の向き, 前腕の上げ, 手の上げ]（度。0 が前、＋が外、180 が後ろ）。
     ふだんは外側を通って回る。te.waki を立てると、体の脇を下から前へ回す：隣に鳥がいる時に使う（外を回すと、隣の体を突き抜ける）。行き着く形はどちらも同じ */
  tsubasa(i){
    const {k, p, waki} = this.te[i], s = i ? -1 : 1, [f, h, e] = this.hane[i], A = v3(), B = v3(), dir = (bone, to)=>to.getWorldPosition(B).sub(bone.getWorldPosition(A)).normalize().clone();
    const aim = (bone, to, head, up, k)=>{ let d = dir(bone, to); const now = ((s*(Math.atan2(d.x, d.z) - this.yaw))%TAU + TAU)%TAU, a = lerp(now, head*DEG, k); this.twist(bone, _q2.setFromAxisAngle(_r.set(0, 1, 0), s*(a - now))); d = dir(bone, to); const w = this.yaw + s*a, u0 = Math.asin(clamp(d.y, -1, 1)), u = lerp(u0, up*DEG, k); this.twist(bone, _q2.setFromAxisAngle(_r.set(Math.cos(w), 0, -Math.sin(w)), u0 - u)); };
    if (!waki || k >= .999){ aim(f, h, p[0], p[2], k); aim(h, e, p[1], p[3], k); return; }
    const B2 = [f, h], S = B2.map(b=>b.getWorldQuaternion(new QT())), L = [dir(f, h), dir(h, e)]; aim(f, h, p[0], p[2], 1); aim(h, e, p[1], p[3], 1); const T = B2.map(b=>b.getWorldQuaternion(new QT()));
    const X = v3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), Z = v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), mawasu = (S, L, a, r)=>new QT().setFromAxisAngle(X, -a).multiply(new QT().setFromAxisAngle(L, r)).multiply(S), soto = new QT().setFromAxisAngle(Z, s*Math.sin(k*Math.PI)*8*DEG);
    const R = B2.map((_, j)=>{ const q = j ? sstep(0, .74, k) : sstep(.26, 1, k); return soto.clone().multiply(new QT().slerp(T[j].clone().multiply(mawasu(S[j], L[j], Math.PI, Math.PI*s).invert()), q)).multiply(mawasu(S[j], L[j], Math.PI*q, Math.PI*sstep(.45, 1, q)*s)); });      // 手首を先に折って、短くして通す（伸ばしたまま回すと、先が地面に潜る）
    f.quaternion.copy(f.parent.getWorldQuaternion(new QT()).invert().multiply(R[0])); f.updateMatrixWorld(true); h.quaternion.copy(R[0].clone().invert().multiply(R[1])); h.updateMatrixWorld(true);
  }
  // 動きが翼を広げても、たたんだままにする側（左, 右）。隣に鳥がいる側を広げると、その体を突き抜ける
  tojiru(l = false, r = false){ this.tj[0].to = +l; this.tj[1].to = +r; }
  face(p = 0, y = 0, r = 0, k = 7){ Object.assign(this.look, {tp:p, ty:y, tr:r, k}); }
  // 世界の一点を見る（首は 60° まで）
  watch(w, k = 5){ const h = this.head.getWorldPosition(_p), dx = w.x - h.x, dz = w.z - h.z; let y = Math.atan2(dx, dz) - this.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); this.face(clamp(Math.atan2(w.y - h.y, Math.hypot(dx, dz)), -.6, .7), clamp(y, -1.05, 1.05), 0, k); }
  // 動く物を目で追う。f は場所を返す関数。null でやめて正面に戻る
  ou(f, k = 7){ this.mite = f; this.look.k = k; if (!f) this.face(0, 0, 0, k); }
  set(p, yaw = this.yaw){ this.g.position.copy(p); this.yaw = yaw; this.floor = p.y; }
  get pos(){ return this.g.position; }
  // 足音。何羽かで来る鳥は、重なって大きくならないように、一羽ずつを小さくする
  ashioto(k = 1){ if (!MUON.has(this.id)) SND.step(this.s, k/Math.sqrt(this.def.koe)); }
  naku(vol = 1){ KOE.naku(this, vol); }
  yawTo(p){ return Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  turned(yaw){ const d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); return this.yaw + d; }
  /* ぴょんと跳ぶ。向きも一緒に変える。mawari は回る向き（1 は左回り、-1 は右回り、0 は近い方）：並んだ鳥は、尾が隣と反対の側を通るように回る */
  async hop(to, {sec = .34, yaw = null, big = false, sound = true, mawari = 0} = {}){
    const a = this.pos.clone(), y0 = this.yaw, y1 = yaw === null ? y0 : mawari ? y0 + mawari*(((mawari*(yaw - y0))%TAU + TAU)%TAU) : this.turned(yaw), dy = to.y - a.y; this.floor = Math.min(a.y, to.y); this.play(big ? 'hop_big' : 'hop', {loop:false, fade:.05, speed:CLIP[big ? 'hop_big' : 'hop'].duration/sec});
    await tween(sec, (_, k)=>{ const m = sstep(.10, .74, k); this.g.position.set(lerp(a.x, to.x, m), lerp(a.y, to.y, dy > 0 ? sstep(.08, .50, k) : sstep(.34, .78, k)) + Math.sin(clamp((k - .08)/.68)*Math.PI)*Math.abs(dy)*.42, lerp(a.z, to.z, m)); this.yaw = lerp(y0, y1, m); });
    this.floor = to.y; if (sound) this.ashioto();
  }
  /* 何歩かで行く。歩幅は大きさに合わせ、小さい鳥ほど足を速くする */
  async go(to, {stride = .235, pace = 1, yaw = null, watch = null, mawari = 0} = {}){
    const d = v3().subVectors(to, this.pos), L = Math.hypot(d.x, d.z), n = Math.max(1, Math.round(L/(stride*this.s))), sec = .315*Math.sqrt(this.s)/pace, a = this.pos.clone(), dir = Math.atan2(d.x, d.z);
    for (let i = 1; i <= n; i++) await this.hop(a.clone().lerp(to, i/n), {sec, yaw:i === n && yaw !== null ? yaw : dir, big:i%3 === 2, mawari:i === 1 ? mawari : 0});
    this.play('idle');
  }
  async turn(yaw, sec = .26){ await this.hop(this.pos.clone(), {sec:sec*Math.sqrt(this.s), yaw}); this.play('idle'); }
  /* 飛んで移る。着く所の手前で landing に変わる（landing は体が 0.17 高い所から始まる）。muki は体を行く先へ向ける度合い（0 は向けない）、tobi はもう宙にいる時 */
  async fly(to, {sec = 1.0, yaw = 0, arc = .22, land = .72, sound = true, muki = 1, tobi = false} = {}){
    const a = this.pos.clone(), hi = Math.max(a.y, to.y) + arc, b = v3((a.x + to.x)/2, hi, (a.z + to.z)/2), dir = Math.atan2(to.x - a.x, to.z - a.z), y0 = this.yaw, yd = lerp(y0, this.turned(dir), muki); this.air = true; if (tobi) this.play('flying', {fade:.14, speed:2.1}); else this.play('hop_big', {loop:false, fade:.05, speed:2.2});
    let st = tobi ? 1 : 0; const y1 = yaw;
    await tween(sec, (k, t)=>{ const u = 1 - k; this.g.position.set(u*u*a.x + 2*u*k*b.x + k*k*to.x, u*u*a.y + 2*u*k*b.y + k*k*to.y - (st ? 0 : 0), u*u*a.z + 2*u*k*b.z + k*k*to.z);
      if (st < 1 && t > .12){ st = 1; this.play('flying', {fade:.14, speed:2.1}); } if (st < 2 && t > .60){ st = 2; this.play('landing', {loop:false, fade:.16, speed:CLIP.landing.duration/land}); }
      this.yaw = t < .55 ? lerp(y0, yd, sstep(0, .3, t)) : lerp(yd, yd + Math.atan2(Math.sin(y1 - yd), Math.cos(y1 - yd)), sstep(.55, 1, t)); });
    this.floor = to.y; await wait(Math.max(0, land - sec*.40)); this.air = false; this.yaw = y1; this.play('idle', {fade:.25}); if (sound) this.ashioto();
  }
  /* 点をつないだ道に沿って飛ぶ（着地はしない）。飛ぶ動きの間、体は置いた場所より 0.2 高い。yaw を渡すと、終わりにその向きになる */
  async tobu(pts, sec, {yaw = null, speed = 2.1, ease = smooth, fade = .12, muki = 1} = {}){
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), d = v3(), y0 = this.yaw, mix = (a, b, k)=>a + Math.atan2(Math.sin(b - a), Math.cos(b - a))*k; this.air = true; this.play('flying', {fade, speed});
    await tween(sec, (k, t)=>{ cv.getPointAt(k, this.g.position); cv.getTangentAt(k, d); const f = Math.hypot(d.x, d.z) > .08 ? Math.atan2(d.x, d.z) : this.yaw, y = mix(y0, f, sstep(0, .22, t)*muki); this.yaw = yaw === null ? y : mix(y, yaw, sstep(.60, 1, t)); }, ease);
  }
  /* 枝から出る・枝へ戻る。枝の上で翼を広げると、隣の鳥を打つ。翼は、枝の前（MAE）に出ている間だけ広げる */
  async deru(){ const p = this.pos.clone(); this.air = true; this.play('hop_big', {loop:false, fade:.06}); await tween(.34, (_, k)=>{ const m = sstep(.16, 1, k); this.g.position.set(p.x, p.y - .05*m*m, p.z + MAE*m); }); }
  async modoru({p, yaw}, sec = 1.05){
    const a = this.pos.clone(), e = v3(p.x, p.y - .06, p.z + MAE), z = Math.max(a.z, e.z) + .05; await this.tobu([a, v3(lerp(a.x, p.x, .62), p.y*.34, z), v3(lerp(a.x, p.x, .96), p.y*.76, z), e], sec, {yaw, muki:0});
    this.play('hop', {loop:false, fade:.16, speed:1.5}); await tween(.30, (_, k)=>{ const m = sstep(0, 1, k); this.g.position.set(lerp(e.x, p.x, m), lerp(e.y, p.y, m) + Math.sin(k*Math.PI)*.05, lerp(e.z, p.z, m)); }); this.set(p, yaw); this.play('idle', {fade:.2}); this.ashioto();
  }
  /* 枝の上でのひとり遊び */
  wander(dt){
    if ((this.nextIdle -= dt) > 0) return; const r = Math.random(); this.nextIdle = 3.5 + Math.random()*6;
    if (r < .30) this.face((Math.random() - .3)*.5, (Math.random() - .5)*1.5, (Math.random() - .5)*.5, 9);
    else if (r < .48) this.face();
    else { const c = r < .62 ? 'preen' : r < .74 ? 'stretch' : r < .88 ? 'sing' : 'hop'; this.face(); this.play(c, {loop:false, fade:.25}); if (c === 'sing') this.naku(.7); const n = this.cur; wait(CLIP[c].duration - .1).then(()=>{ if (this.free && this.cur === n) this.play('idle', {fade:.3}); }); this.nextIdle += CLIP[c].duration; }
  }
  gone(){ scene.remove(this.g); birds.splice(birds.indexOf(this), 1); }
}
const birds = [];
const hatch = (id, s)=>{ const b = new Bird(id, s); birds.push(b); return b; };
onTick(dt=>{ for (const b of birds.slice()) b.tick(dt); });
