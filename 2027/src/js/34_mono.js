/* =====================================================================
   小道具：五円玉・くじの紙・枝の結び目・舞うもの
   ===================================================================== */
/* ---- 五円玉。穴にくちばしを通して運ぶ ---- */
function makeCoin(){
  const R = .040, H = .0092, g = new THREE.Group(), S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), m = S/2;
  x.fillStyle = '#dcb04c'; x.fillRect(0, 0, S, S); for (let i = 0; i < 700; i++){ x.fillStyle = i%2 ? '#d6a844' : '#e2b858'; x.fillRect(hash(i)*S, hash(i + 900)*S, 2 + hash(i + 40)*16, 1.5); }
  const ring = (r, w, col)=>{ x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(m, m, r, 0, TAU); x.stroke(); }, twice = f=>{ x.save(); x.translate(3, 3); f('#fbe3a0'); x.restore(); f('#85591a'); };
  twice(col=>{ ring(238, 7, col); ring(66, 6, col); x.fillStyle = col; for (let i = 0; i < 16; i++){ x.save(); x.translate(m, m); x.rotate(i/16*TAU); x.fillRect(-6, 68, 12, 13); x.restore(); } });
  twice(col=>{ x.fillStyle = col; x.font = '800 132px Miku'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('五', m - 72, 112); x.fillText('円', m + 72, 112); x.lineWidth = 7; x.strokeStyle = col; for (let i = 0; i < 6; i++){ const y = 352 + i*21, w = Math.sqrt(Math.max(0, 214*214 - (y - m)*(y - m))); x.beginPath(); for (let q = -w; q <= w; q += 6){ const yy = y + Math.sin(q*.055 + i*1.9)*4; q === -w ? x.moveTo(m + q, yy) : x.lineTo(m + q, yy); } x.stroke(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = nuru(new THREE.MeshPhongMaterial({map:t, specular:0x8a7440, shininess:46, emissive:0x2a1c06})), side = nuru(new THREE.MeshPhongMaterial({color:0xcf9f40, specular:0x8a7440, shininess:46, emissive:0x2a1c06})), D = .0062;
  const face = new THREE.RingGeometry(H, R*.97, 44, 1), f = new THREE.Mesh(face, mat), b = new THREE.Mesh(face, mat); f.position.z = D/2; b.position.z = -D/2; b.rotation.y = Math.PI;
  const kaku = l=>{ const q = new THREE.LatheGeometry(l.map(p=>new THREE.Vector2(...p)), 44); q.rotateX(Math.PI/2); return new THREE.Mesh(q, side); }, e = kaku([[R*.97, -D*.5], [R, -D*.36], [R, D*.36], [R*.97, D*.5]]), a = kaku([[H, D*.5], [H, -D*.5]]);   // ふちと、穴の内側。表と裏の面は上の二枚だけ（重ねると、ちらつく）
  for (const o of [f, b, e, a]){ o.castShadow = true; g.add(o); } g.visible = false; scene.add(g); return g;
}

/* ---- くじの紙：横に折り目の入った細長い紙。fold 1 で畳んだ小さな札、0 で開いた紙 ---- */
const PW = .26, PH = .52, SEG = 7;   // 折りの数は奇数。偶数だと、畳んだ時に両面とも表が出て、開く前に運勢が見える
class Kuji {
  constructor(){
    this.g = new THREE.Group(); this.mid = new THREE.Group(); this.in = new THREE.Group(); this.g.add(this.mid); this.mid.add(this.in); this.fold = 1; this.tex = [0, 1].map(()=>{ const c = document.createElement('canvas'); c.width = 1000; c.height = 2000; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    this.mesh = [0, 1].map(k=>{ const g = new THREE.BufferGeometry(), uv = [], n = SEG*6; for (let i = 0; i < SEG; i++){ const a = 1 - i/SEG, b = 1 - (i + 1)/SEG, q = [[0, a], [0, b], [1, b], [0, a], [1, b], [1, a]]; for (const [u, v] of k ? q.slice().reverse() : q) uv.push(k ? 1 - u : u, v); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map:this.tex[k], vertexColors:true, fog:false})); m.frustumCulled = false; this.in.add(m); return m; });
    this.sh = new THREE.Mesh(new THREE.BoxGeometry(PW, PH/SEG, .004), new THREE.MeshBasicMaterial({colorWrite:false, depthWrite:false})); this.sh.castShadow = true; this.in.add(this.sh);   // 影だけを落とす、見えない札
    this.set(1); this.g.visible = false; scene.add(this.g);
  }
  // 裏返し。畳んでいる間は π（裏が外）で、開きながら 0（表）になる
  get flip(){ return this.mid.rotation.y; } set flip(a){ this.mid.rotation.y = a; }
  // 運んでいる間は、表にも地紋を貼っておく（折り目のすき間から、運勢の色が見えてしまうため）
  kakusu(on){ this.mesh[0].material.map = this.tex[on ? 1 : 0]; }
  set(f){
    this.fold = f; const L = PH/SEG, th = (1.6 + 87*f)*DEG, c = Math.cos(th)*L, s = Math.sin(th)*L, up = 1.0, dn = 1 - .19*Math.sin(th) - .028;
    this.mesh.forEach((m, k)=>{ const P = m.geometry.attributes.position, C2 = m.geometry.attributes.color; let v = 0;
      for (let i = 0; i < SEG; i++){ const y0 = (SEG/2 - i)*c, y1 = y0 - c, z0 = (i%2 ? s : 0) - s/2, z1 = (i%2 ? 0 : s) - s/2, q = [[-1, y0, z0], [-1, y1, z1], [1, y1, z1], [-1, y0, z0], [1, y1, z1], [1, y0, z0]], sh = (i%2) === k ? dn : up; for (const [x, y, z] of k ? q.slice().reverse() : q){ P.setXYZ(v, x*PW/2, y, z); C2.setXYZ(v++, sh, sh*.995, sh*.985); } }
      P.needsUpdate = C2.needsUpdate = true; });
    this.in.rotation.x = Math.PI/2*sstep(.80, 1, f); this.sh.rotation.x = Math.PI/2; this.sh.scale.set(1, 1, 1); this.sh.castShadow = f > .5;
  }
}

/* ---- 枝の結び目：枝に巻いた帯と、前で交わる二本の端。刷った朱が少しだけのぞく。q は結ぶ所（EDA.slots）。帯は枝の芯 q.c を囲み、枝の向き q.d に合わせる ---- */
const knotGeo = {};
function makeKnot(q){
  if (!knotGeo.g){ const k = new Kit(), P = 0xfffaf0, P2 = 0xf1e8d8, R = 0xd0523f;
    const tail = (s, L, tw)=>{ const w = .0135, n = 6, pt = i=>{ const t = i/n; return [s*(.004 + t*t*.018 + t*.010), -.004 - t*L, Math.sin(t*2.4 + tw)*.006]; }, q = (i, x0, x1, col, z = 0)=>{ const a = pt(i), b = pt(i + 1), f = [[a[0] + x0, a[1], a[2] + z], [b[0] + x0, b[1], b[2] + z], [b[0] + x1, b[1] - .002, b[2] + .002 + z], [a[0] + x1, a[1] - .002, a[2] + .002 + z]]; k.add(polys(z ? [f] : [f, f.slice().reverse()]), col); };
      for (let i = 0; i < n; i++){ q(i, -w, w, i%2 ? P : P2); q(i, -w*.76, -w*.62, R, .0008); if (s > 0 && i > 2) q(i, -w*.25, w*.45, i === 4 ? R : 0xdc7a68, .0008); } };
    tail(-1, .088, .3); tail(1, .076, 1.4); k.box(.031, .025, .015, P, at(0, .002, .004, 0, 0, .35), .005); k.box(.027, .017, .010, P2, at(.002, .004, .012, 0, 0, -.55), .004); knotGeo.g = k.geo();
    const g = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); g.rotateZ(Math.PI/2); knotGeo.obi = g; knotGeo.mat = nuru(new THREE.MeshLambertMaterial({color:0xffffff, vertexColors:true, side:THREE.DoubleSide, emissive:0x4a443e})); knotGeo.mat2 = nuru(new THREE.MeshLambertMaterial({color:0xf6efe0, side:THREE.DoubleSide, emissive:0x3a3632})); }
  const g = new THREE.Group(), k = new THREE.Group(), m = new THREE.Mesh(knotGeo.g, knotGeo.mat), o = new THREE.Mesh(knotGeo.obi, knotGeo.mat2), R = q.r*1.10 + .0025;
  o.scale.set(.027, R, R); o.quaternion.setFromUnitVectors(v3(1, 0, 0), q.d); o.position.copy(q.c).sub(q.p); m.position.z = R + .002 - q.r*.4; k.add(m); g.add(k, o); for (const e of [m, o]) e.castShadow = true; g.position.copy(q.p); g.userData = {k, m}; return g;
}

/* ---- 舞うもの：雪のかけら・梅の花びら・金の紙 ---- */
const fly = (()=>{
  const N = 420, g = new THREE.CircleGeometry(1, 5), m = new THREE.InstancedMesh(g, nuru(new THREE.MeshLambertMaterial({color:0xffffff, side:THREE.DoubleSide, emissive:0x3a3440})), N), L = [], M = new M4(), q = new QT(), e = new THREE.Euler(), zero = new M4().makeScale(0, 0, 0), c = new THREE.Color(); m.frustumCulled = false; for (let i = 0; i < N; i++){ m.setMatrixAt(i, zero); m.setColorAt(i, c.set(0xffffff)); L.push({on:false}); } scene.add(m); let n = 0, live = 0;
  const KIND = {yuki:{col:[0xffffff, 0xeef2ff], s:[.004, .010], grav:.9, drag:1.4, spread:.10, v:.16, life:1.3}, ume:{col:[0xf3a3b4, 0xf8c4cd, 0xe97f98], s:[.010, .016], grav:.16, drag:2.0, spread:.5, v:.12, life:5}, kin:{col:[0xf6d885, 0xe8b850, 0xe0563f, 0xfff4dc], s:[.0085, .0135], grav:.24, drag:1.7, spread:.5, v:.16, life:4.5}, kami:{col:[0xfffaf0], s:[.004, .008], grav:.5, drag:2, spread:.06, v:.2, life:1.2}};
  function burst(kind, p, count, {wide = null, up = 0, vz = 0, vx = 0, size = 1} = {}){ const K = KIND[kind]; for (let i = 0; i < count; i++){ const o = L[n = (n + 1)%N], r = Math.random, w = wide === null ? K.spread : wide; Object.assign(o, {on:true, K, t:0, x:p.x + (r() - .5)*w*2, y:p.y + (r() - .5)*w*.5, z:p.z + (r() - .5)*w*.9, vx:vx*(.6 + r()*.6) + (r() - .5)*K.v*2, vy:up + (r() - .3)*K.v, vz:vz*(.6 + r()*.6) + (r() - .5)*K.v, s:lerp(...K.s, r())*size, a:r()*6, b:r()*6, wa:(r() - .5)*7, wb:(r() - .5)*7, life:K.life*(.7 + r()*.5)}); m.setColorAt(n, c.set(K.col[Math.floor(r()*K.col.length)])); } m.instanceColor.needsUpdate = true; }
  onTick(dt=>{ let any = 0; L.forEach((o, i)=>{ if (!o.on) return; any++; o.t += dt; o.vy -= o.K.grav*dt; const d = Math.exp(-o.K.drag*dt); o.vx = o.vx*d + Math.sin(o.t*2.2 + o.a)*.16*dt; o.vy *= d; o.vz *= d; o.x += o.vx*dt; o.y += o.vy*dt; o.z += o.vz*dt; o.a += o.wa*dt; o.b += o.wb*dt; const k = o.s*sstep(0, .08, o.t)*(1 - sstep(o.life - .5, o.life, o.t)); if (o.t > o.life || o.y < .004){ o.on = false; m.setMatrixAt(i, zero); return; } m.setMatrixAt(i, M.compose(_p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.a, o.b, 0)), _r.set(k, k*1.25, k))); }); if (any || live) m.instanceMatrix.needsUpdate = true; live = any; });
  // 画像用：決めた散らし方で止めて置く。戻り値を呼ぶと元に戻る
  function still(kind, at, count){ const K = KIND[kind], keep = m.instanceMatrix.array.slice(), kc = m.instanceColor.array.slice(); for (let i = 0; i < N; i++) m.setMatrixAt(i, zero);
    for (let i = 0; i < count; i++){ const p = at(i), k = lerp(...K.s, hash(i*5 + 1))*p.s; m.setMatrixAt(i, M.compose(_p.copy(p.p), q.setFromEuler(e.set(hash(i*5 + 2)*6, hash(i*5 + 3)*6, hash(i*5 + 4)*6)), _r.set(k, k*1.25, k))); m.setColorAt(i, c.set(K.col[i%K.col.length])); } m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    return ()=>{ m.instanceMatrix.array.set(keep); m.instanceColor.array.set(kc); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }; }
  return {burst, still};
})();
