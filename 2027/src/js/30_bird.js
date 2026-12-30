/* =====================================================================
   鳥：モデル（v2）・動きの切り替え・首・尾・移動
   ===================================================================== */
let GL = null, V2 = null; const CLIP = {}, SKIN = {};
const b64buf = s=>{ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const loadImg = src=>new Promise((res, rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = rej; i.src = src; });
async function loadBirds(){
  const [g, eye, kari, ...skins] = await Promise.all([new Promise((res, rej)=>new GLTFLoader().parse(b64buf(DATA.glb), '', res, rej)), loadImg('data:image/png;base64,' + DATA.eye), DATA.kari ? loadImg('data:image/jpeg;base64,' + DATA.kari) : null, ...IDS.map(id=>DATA.skin[id] ? loadImg('data:image/jpeg;base64,' + DATA.skin[id]) : null)]);
  GL = g; for (const c of g.animations) CLIP[c.name] = c; V2 = BirdV2(THREE, g, {clone:cloneSkinned, eye});
  const tex = im=>{ const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }, kt = kari && tex(kari);
  IDS.forEach((id, i)=>{ SKIN[id] = new THREE.MeshLambertMaterial(skins[i] ? {map:tex(skins[i])} : {map:kt, color:BIRDS[id].kari}); });
}
// モデルの中の点（組み立てた時の姿勢での場所）を、骨にくっつける
const BEAK = v3(0, .1965, .110), TAILTIP = {1:v3(0, .055, -.244), 4:v3(0, .006, -.373)};
function pin(bone, skel, p){ const o = new THREE.Object3D(), inv = skel.boneInverses[skel.bones.indexOf(bone)]; new M4().multiplyMatrices(inv, new M4().makeTranslation(p.x, p.y, p.z)).decompose(o.position, o.quaternion, o.scale); bone.add(o); return o; }

const _q = new QT(), _q2 = new QT(), _p = v3(), _r = v3();
class Bird {
  constructor(id, s = 1){
    const b = BIRDS[id]; this.id = id; this.def = b; this.s = b.s*s; this.g = new THREE.Group(); this.m = V2.make(b.wears, SKIN[id]); this.m.scale.setScalar(this.s); this.g.add(this.m); scene.add(this.g);
    this.m.traverse(o=>{ if (o.isSkinnedMesh){ o.castShadow = !o.userData.eye; o.receiveShadow = false; } });
    const sk = this.m.userData.v2.bird.skeleton, bone = n=>sk.bones.find(q=>q.name === n); this.neck = bone('neck'); this.head = bone('head'); this.tail = bone('tail');
    this.tip = pin(this.head, sk, BEAK); this.tt = pin(this.tail, sk, TAILTIP[b.wears.body] || TAILTIP[1]); this.long = b.wears.body === 4;
    this.mix = new THREE.AnimationMixer(this.m); this.acts = new Set(); this.blend = new Map(); this.yaw = 0; this.look = {p:0, y:0, r:0, tp:0, ty:0, tr:0, k:7}; this.eye = null; this.lift = 8; this.floor = 0; this.air = false; this.rate = 1; this.nextIdle = 2 + hash(b.i*3 + 1)*4; this.free = false; this.rest = [this.neck, this.tail].map(o=>[o, o.quaternion.clone()]); this.play('idle', {fade:0});
    this.mix.setTime(hash(b.i + 4)*1.9); this.yomu();
  }
  // 首と尾の「足す前の値」を、いまの骨から読み直す。mix.setTime・stopAllAction で姿勢を飛ばした時は、必ず呼ぶ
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
    for (const [o, f] of this.blend){ f.t += dt; const k = f.t >= f.dur ? 1 : sstep(0, 1, f.t/f.dur); o.setEffectiveWeight(f.from + (f.to - f.from)*k); if (k >= 1){ this.blend.delete(o); if (f.to === 0){ o.stop(); this.acts.delete(o); } } }
    // ミキサーは、値の変わらない骨を書き戻さない。首と尾は、足す前の値に戻してから進める（でないと、足した分が毎フレーム積もる）
    for (const [o, q] of this.rest) o.quaternion.copy(q); this.mix.update(dt*this.rate); for (const [o, q] of this.rest) q.copy(o.quaternion); this.g.rotation.y = this.yaw; this.g.updateMatrixWorld(true);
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
  face(p = 0, y = 0, r = 0, k = 7){ Object.assign(this.look, {tp:p, ty:y, tr:r, k}); }
  // 世界の一点を見る（首は 60° まで）
  watch(w, k = 5){ const h = this.head.getWorldPosition(_p), dx = w.x - h.x, dz = w.z - h.z; let y = Math.atan2(dx, dz) - this.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); this.face(clamp(Math.atan2(w.y - h.y, Math.hypot(dx, dz)), -.6, .7), clamp(y, -1.05, 1.05), 0, k); }
  set(p, yaw = this.yaw){ this.g.position.copy(p); this.yaw = yaw; this.floor = p.y; }
  get pos(){ return this.g.position; }
  yawTo(p){ return Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  turned(yaw){ const d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); return this.yaw + d; }
  /* ぴょんと跳ぶ。向きも一緒に変える */
  async hop(to, {sec = .34, yaw = null, big = false, sound = true} = {}){
    const a = this.pos.clone(), y0 = this.yaw, y1 = yaw === null ? y0 : this.turned(yaw), dy = to.y - a.y; this.floor = Math.min(a.y, to.y); this.play(big ? 'hop_big' : 'hop', {loop:false, fade:.05, speed:CLIP[big ? 'hop_big' : 'hop'].duration/sec});
    await tween(sec, (_, k)=>{ const m = sstep(.10, .74, k); this.g.position.set(lerp(a.x, to.x, m), lerp(a.y, to.y, dy > 0 ? sstep(.08, .50, k) : sstep(.34, .78, k)) + Math.sin(clamp((k - .08)/.68)*Math.PI)*Math.abs(dy)*.42, lerp(a.z, to.z, m)); this.yaw = lerp(y0, y1, m); });
    this.floor = to.y; if (sound) SND.step(this.s);
  }
  /* 何歩かで行く。歩幅は大きさに合わせ、小さい鳥ほど足を速くする */
  async go(to, {stride = .235, pace = 1, yaw = null, watch = null} = {}){
    const d = v3().subVectors(to, this.pos), L = Math.hypot(d.x, d.z), n = Math.max(1, Math.round(L/(stride*this.s))), sec = .315*Math.sqrt(this.s)/pace, a = this.pos.clone(), dir = Math.atan2(d.x, d.z);
    for (let i = 1; i <= n; i++) await this.hop(a.clone().lerp(to, i/n), {sec, yaw:i === n && yaw !== null ? yaw : dir, big:i%3 === 2});
    this.play('idle');
  }
  async turn(yaw, sec = .26){ await this.hop(this.pos.clone(), {sec:sec*Math.sqrt(this.s), yaw}); this.play('idle'); }
  /* 飛んで移る。着く所の手前で landing に変わる（landing は体が 0.17 高い所から始まる） */
  async fly(to, {sec = 1.0, yaw = 0, arc = .22, land = .72} = {}){
    const a = this.pos.clone(), hi = Math.max(a.y, to.y) + arc, b = v3((a.x + to.x)/2, hi, (a.z + to.z)/2), dir = Math.atan2(to.x - a.x, to.z - a.z), y0 = this.yaw, yd = this.turned(dir); this.air = true; this.play('hop_big', {loop:false, fade:.05, speed:2.2});
    let st = 0; const y1 = yaw;
    await tween(sec, (k, t)=>{ const u = 1 - k; this.g.position.set(u*u*a.x + 2*u*k*b.x + k*k*to.x, u*u*a.y + 2*u*k*b.y + k*k*to.y - (st ? 0 : 0), u*u*a.z + 2*u*k*b.z + k*k*to.z);
      if (st < 1 && t > .12){ st = 1; this.play('flying', {fade:.14, speed:2.1}); } if (st < 2 && t > .60){ st = 2; this.play('landing', {loop:false, fade:.16, speed:CLIP.landing.duration/land}); }
      this.yaw = t < .55 ? lerp(y0, yd, sstep(0, .3, t)) : lerp(yd, yd + Math.atan2(Math.sin(y1 - yd), Math.cos(y1 - yd)), sstep(.55, 1, t)); });
    this.floor = to.y; await wait(Math.max(0, land - sec*.40)); this.air = false; this.yaw = y1; this.play('idle', {fade:.25}); SND.step(this.s);
  }
  /* 枝の上でのひとり遊び */
  wander(dt){
    if ((this.nextIdle -= dt) > 0) return; const r = Math.random(); this.nextIdle = 3.5 + Math.random()*6;
    if (r < .30) this.face((Math.random() - .3)*.5, (Math.random() - .5)*1.5, (Math.random() - .5)*.5, 9);
    else if (r < .48) this.face();
    else { const c = r < .62 ? 'preen' : r < .74 ? 'stretch' : r < .88 ? 'sing' : 'hop'; this.face(); this.play(c, {loop:false, fade:.25}); const n = this.cur; wait(CLIP[c].duration - .1).then(()=>{ if (this.free && this.cur === n) this.play('idle', {fade:.3}); }); this.nextIdle += CLIP[c].duration; }
  }
  gone(){ scene.remove(this.g); birds.splice(birds.indexOf(this), 1); }
}
const birds = [];
const hatch = (id, s)=>{ const b = new Bird(id, s); birds.push(b); return b; };
onTick(dt=>{ for (const b of birds.slice()) b.tick(dt); });
