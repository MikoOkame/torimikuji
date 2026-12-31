/* =====================================================================
   鈴緒：節でつないだ紐。くちばしで引け、鳥の体や紙に当たれば、よけて曲がる。
   節の位置を骨に渡し、縄の絵はその骨で曲げる（絵の元の形は変えないので、塗りのむらは縄に付いてくる）
   ===================================================================== */
const HIMO = (()=>{
  const TOP = v3(0, .728, Z_SHA + .640), LEN = [.085, .0413, .0413, .0413, .0413, .0413, .0413, .0825], N = LEN.length + 1;   // 鈴・縄を六節・房（房は曲がらない）
  const W = [0, .45, 1, 1, 1, 1, 1, .85, .6], R = [0, .046, .027, .027, .027, .027, .027, .028, .036], S = [0]; for (const l of LEN) S.push(S[S.length - 1] + l);
  const P = S.map(s=>TOP.clone().add(v3(0, -s, 0))), O = P.map(p=>p.clone()), d = v3(), t = v3(), c = v3(), e = v3(), G = {b:null, s:0, k:0, to:v3(), from:v3()}, DOWN = v3(0, -1, 0), STEP = 180;                 // STEP：一秒を何回に刻むか
  let bell, bones = [], cap = [], n = 0;
  /* 組み立て：bell は鈴の組、geo は縄（吊り元を 0 とした、まっすぐな姿） */
  function build(par, bellG, geo, mat){
    bell = bellG; const Q = geo.attributes.position, I = new Uint16Array(Q.count*4), K = new Float32Array(Q.count*4);
    for (let i = 0; i < Q.count; i++){ const s = clamp((-Q.getY(i) - S[1])/LEN[1], 0, 6), j = Math.min(5, Math.floor(s)), f = s >= 6 ? 1 : s - j; I[i*4] = j; I[i*4 + 1] = j + 1; K[i*4] = 1 - f; K[i*4 + 1] = f; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(K, 4));
    const g = new THREE.Group(), m = new THREE.SkinnedMesh(geo, mat); g.position.copy(bell.position); par.add(g); for (let i = 1; i <= 7; i++){ const b = new THREE.Bone(); b.position.set(0, -S[i], 0); g.add(b); bones.push(b); } g.add(m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
  }
  const seg = s=>{ let j = 0; while (j < LEN.length - 1 && s > S[j + 1]) j++; return [j, clamp((s - S[j])/LEN[j])]; };
  const at = (s, out)=>{ const [j, f] = seg(s); return out.lerpVectors(P[j], P[j + 1], f); };
  /* くちばしで引く。長さが足りる所を、くちばしに合わせて動かす */
  const saki = (b, out)=>b.tip.getWorldPosition(out).add(_r.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)).multiplyScalar(.024));   // くちばしの先が、縄の手前の面に触れる所
  function grab(b, slack = 1.03){ saki(b, G.to); G.b = b; G.s = clamp(G.to.distanceTo(TOP)*slack, S[1] + .02, S[8] - .006); G.k = 0; at(G.s, G.from); }
  // 勢いを付ける（秒速）。放す時の kick は、鳥の向いている方へ
  function push(x, z){ for (let i = 2; i < N; i++){ O[i].x -= x*S[i]/S[8]/STEP; O[i].z -= z*S[i]/S[8]/STEP; } }
  function release(kick = 0){ if (G.b && kick) push(Math.sin(G.b.yaw)*kick, Math.cos(G.b.yaw)*kick); G.b = null; }
  // 鳥を、縄の s の所にぶら下げる（鳥の場所は縄が決める）。null で放す
  const T = {b:null, s:0};
  const tsuru = (b, s = .35)=>{ T.b = b; T.s = s; };
  function link(i, j, len, soft){ d.subVectors(P[j], P[i]); const L = d.length() || 1e-6; if (soft && L >= len) return; const k = (L - len)/L/(W[i] + W[j])*(soft || 1); P[i].addScaledVector(d, k*W[i]); P[j].addScaledVector(d, -k*W[j]); }
  /* 当たるもの：鳥は丸の集まり、紙は箱 */
  function hits(i, rr, p){
    for (const [q, r, from] of cap){ if (i < from) continue; d.subVectors(p, q); const L = d.length(), D = r + rr; if (L < D && L > 1e-5){ p.addScaledVector(d, (D - L)/L); n++; } }
    if (kuji.g.visible && HOLD.mode){ const g = kuji.g, s = g.scale; c.copy(p).sub(g.position); if (c.lengthSq() < .09){ const q = _q.copy(g.quaternion).invert(); c.applyQuaternion(q); const x = PW/2*s.x + rr - Math.abs(c.x), y = PH/SEG/2*s.y + rr - Math.abs(c.y), z = .008 + rr - Math.abs(c.z); if (x > 0 && y > 0 && z > 0){ if (z <= x || z <= y) c.set(0, 0, Math.sign(c.z || 1)*z); else if (x < y) c.set(Math.sign(c.x)*x, 0, 0); else c.set(0, Math.sign(c.y)*y, 0); p.add(c.applyQuaternion(g.quaternion)); n++; } } }
  }
  function step(h, wind){
    const damp = Math.exp(-1.15*h), g = -12*h*h;
    for (let i = 1; i < N; i++){ const p = P[i], o = O[i]; d.subVectors(p, o).multiplyScalar(damp).clampLength(0, 3.2*h); o.copy(p); p.add(d); p.y += g; p.x += wind*h*h; }
    n = 0;
    for (let k = 0; k < 9; k++){
      /* 押し出した分は、前の場所にも足す（勢いにしない。足さないと、紙に触れた拍子に縄が飛ぶ） */
      for (let i = 1; i < N; i++){ e.copy(P[i]); hits(i, R[i], P[i]); O[i].add(P[i]).sub(e); } t.lerpVectors(P[7], P[8], .5); e.copy(t); hits(8, .031, t); d.subVectors(t, e); for (const q of [P[7], P[8], O[7], O[8]]) q.add(d);
      if (G.b){ const [j, f] = seg(G.s); at(G.s, t); d.subVectors(G.now, t); const a = 1 - f, m = a*a*Math.sign(W[j]) + f*f; if (W[j]) P[j].addScaledVector(d, a/m); P[j + 1].addScaledVector(d, f/m); }
      for (let i = 2; i < 8; i++) link(i - 1, i + 1, (LEN[i - 1] + LEN[i])*.955, .6);
      for (let i = 0; i < LEN.length; i++) link(i, i + 1, LEN[i]);
    }
    for (let i = 0; i < LEN.length; i++){ d.subVectors(P[i + 1], P[i]); const L = d.length(); if (L > LEN[i]*1.004){ e.copy(P[i + 1]); P[i + 1].copy(P[i]).addScaledVector(d, LEN[i]/L); O[i + 1].add(P[i + 1]).sub(e); } }      // 何があっても、縄は伸びない
    if (n) for (let i = 1; i < N; i++) O[i].lerp(P[i], .10);                     // 触れている間は、早く落ち着く
  }
  G.now = v3();
  function tick(dt){
    if (!bones.length || dt <= 0) return; cap = [];
    for (const b of birds) if (b.g.visible && Math.abs(b.pos.z - TOP.z) < .5 && Math.abs(b.pos.x) < .5) for (const [o, r, beak] of b.tama) if (!(beak && (b === G.b || b === T.b))) cap.push([o.getWorldPosition(v3()), r*b.s, b === T.b ? 7 : 0]);      // ぶら下がっている鳥には、房だけが当たる
    const a = G.b && G.now.clone(); if (G.b){ saki(G.b, G.to); G.k = Math.min(1, G.k + dt/.12); _p.lerpVectors(G.from, G.to, smooth(G.k)); d.subVectors(_p, TOP); const L = d.length(); if (L > G.s) d.multiplyScalar(G.s/L); _p.copy(TOP).add(d); if (!G.on) a.copy(_p); G.on = true; } else G.on = false;
    const m = Math.max(1, Math.round(dt*STEP)), e = G.b && _p.clone(), h = dt/m, wd = (Math.sin(CLK.t*.9) + Math.sin(CLK.t*1.7 + 1))*.10; for (let i = 1; i <= m; i++){ if (e) G.now.lerpVectors(a, e, i/m); step(h, wd); }
    if (T.b){ saki(T.b, _p); T.b.g.position.add(at(T.s, t).sub(_p)); T.b.g.updateMatrixWorld(true); }
    /* 節 → 骨 */
    bell.quaternion.setFromUnitVectors(DOWN, d.subVectors(P[1], TOP).normalize());
    for (let i = 1; i <= 7; i++){ const b = bones[i - 1]; b.position.subVectors(P[i], TOP); d.subVectors(P[i + 1], P[i === 1 || i === 7 ? i : i - 1]).normalize(); b.quaternion.setFromUnitVectors(DOWN, d); }
  }
  return {build, tick, grab, release, push, tsuru, at, P, TOP, get b(){ return G.b; }, get s(){ return G.s; }};
})();
