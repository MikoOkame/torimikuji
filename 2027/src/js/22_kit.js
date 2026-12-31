/* =====================================================================
   形の部品：色つきの面をためて、一つのメッシュにまとめる
   ===================================================================== */
const _c = new THREE.Color();
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1)=>new M4().compose(v3(x, y, z), new QT().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? v3(s, s, s) : s);
class Kit {
  constructor(){ this.p = []; this.n = []; this.c = []; }
  // geo を m の位置に置いて足す。vary：同じ色の部品どうしの、ほんの少しの色の違い
  add(geo, color, m = null, vary = 0){
    let g = geo.index ? geo.toNonIndexed() : geo; if (m){ g = g === geo ? geo.clone() : g; g.applyMatrix4(m); }
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position.array, N = g.attributes.normal.array, k = 1 + (vary ? (hash(this.p.length + 31) - .5)*2*vary : 0), fn = typeof color === 'function' && color; if (!fn) _c.set(color);
    for (let i = 0; i < P.length; i++){ this.p.push(P[i]); this.n.push(N[i]); } for (let i = 0; i < P.length/3; i++){ if (fn) _c.set(fn(P[i*3], P[i*3 + 1], P[i*3 + 2])); this.c.push(_c.r*k, _c.g*k, _c.b*k); }
    return this;
  }
  box(w, h, d, color, m, c = .006, vary = .05){ return this.add(cbox(w, h, d, c), color, m, vary); }
  cyl(r0, r1, h, seg, color, m, vary = .04){ return this.add(new THREE.CylinderGeometry(r0, r1, h, seg, 1), color, m, vary); }   // r0 が上
  geo(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
  mesh(o = {}, parent = scene, shadow = true){ const m = new THREE.Mesh(this.geo(), lam(0xffffff, o, {vertexColors:true})); m.castShadow = shadow; m.receiveShadow = true; parent && parent.add(m); return m; }
}
// 面のならび（凸の多角形）から、面ごとに平らな形を作る
function polys(list){ const p = []; for (const f of list) for (let i = 1; i < f.length - 1; i++) p.push(...f[0], ...f[i], ...f[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
// 角を少し落とした箱。角に光が乗って、板らしく見える
function cbox(w, h, d, c = .006){
  c = Math.min(c, w*.45, h*.45, d*.45); const X = w/2, Y = h/2, Z = d/2, f = [];
  const out = (a, n)=>{ const e1 = v3(...a[1]).sub(v3(...a[0])), e2 = v3(...a[2]).sub(v3(...a[0])); return e1.cross(e2).dot(n) < 0 ? a.slice().reverse() : a; };
  const push = (a, n)=>f.push(out(a, v3(...n)));
  for (const s of [-1, 1]){
    push([[s*X, -Y + c, -Z + c], [s*X, Y - c, -Z + c], [s*X, Y - c, Z - c], [s*X, -Y + c, Z - c]], [s, 0, 0]);
    push([[-X + c, s*Y, -Z + c], [X - c, s*Y, -Z + c], [X - c, s*Y, Z - c], [-X + c, s*Y, Z - c]], [0, s, 0]);
    push([[-X + c, -Y + c, s*Z], [X - c, -Y + c, s*Z], [X - c, Y - c, s*Z], [-X + c, Y - c, s*Z]], [0, 0, s]);
    for (const t of [-1, 1]){
      push([[-X + c, s*Y, t*(Z - c)], [X - c, s*Y, t*(Z - c)], [X - c, s*(Y - c), t*Z], [-X + c, s*(Y - c), t*Z]], [0, s, t]);
      push([[s*X, -Y + c, t*(Z - c)], [s*X, Y - c, t*(Z - c)], [s*(X - c), Y - c, t*Z], [s*(X - c), -Y + c, t*Z]], [s, 0, t]);
      push([[s*X, t*(Y - c), -Z + c], [s*X, t*(Y - c), Z - c], [s*(X - c), t*Y, Z - c], [s*(X - c), t*Y, -Z + c]], [s, t, 0]);
      for (const u of [-1, 1]) push([[s*X, t*(Y - c), u*(Z - c)], [s*(X - c), t*Y, u*(Z - c)], [s*(X - c), t*(Y - c), u*Z]], [s, t, u]);
    }
  }
  return polys(f);
}
// x に長い梁。dy(x) で反らせ、端は slant だけ外へ傾ける
function beam(len, h, d, {n = 14, dy = ()=>0, slant = 0} = {}){
  const f = [], L = len/2, P = i=>{ const u = -1 + 2*i/n, x = u*L; return {x0:x, x1:x + Math.sign(u)*(Math.abs(u) > .999 ? slant : slant*Math.abs(u)*Math.abs(u)), y:dy(x)}; };
  for (let i = 0; i < n; i++){ const a = P(i), b = P(i + 1), z = d/2, A = [a.x0, a.y - h/2], B = [b.x0, b.y - h/2], C = [b.x1, b.y + h/2], D = [a.x1, a.y + h/2];
    f.push([[...A, z], [...B, z], [...C, z], [...D, z]], [[...B, -z], [...A, -z], [...D, -z], [...C, -z]], [[...D, z], [...C, z], [...C, -z], [...D, -z]], [[...A, -z], [...B, -z], [...B, z], [...A, z]]); }
  const a = P(0), b = P(n), z = d/2;
  f.push([[a.x0, a.y - h/2, -z], [a.x0, a.y - h/2, z], [a.x1, a.y + h/2, z], [a.x1, a.y + h/2, -z]], [[b.x0, b.y - h/2, z], [b.x0, b.y - h/2, -z], [b.x1, b.y + h/2, -z], [b.x1, b.y + h/2, z]]);
  return polys(f);
}
// 折れ線（z, y）を x に伸ばした、厚みのある面。屋根と、その上の雪に使う。up(u) は端のせり上がり（u は -1〜1）
function sheet(prof, w, th, {n = 10, up = ()=>0, rag = 0} = {}){
  const f = [], X = i=>(-1 + 2*i/n)*w/2, m = prof.length;
  const nor = prof.map((p, j)=>{ const a = prof[Math.max(0, j - 1)], b = prof[Math.min(m - 1, j + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy); return [-dy/l, dz/l]; }).map(q=>q[1] < 0 ? [-q[0], -q[1]] : q);
  const T = (i, j)=>{ const u = -1 + 2*i/n, y = up(u), r = rag && (j === 0 || j === m - 1) ? (hash(i*7 + j) - .5)*rag : 0; return [X(i), prof[j][1] + nor[j][1]*th + y, prof[j][0] + nor[j][0]*th + r]; };
  const U = (i, j)=>{ const u = -1 + 2*i/n; return [X(i), prof[j][1] + up(u), prof[j][0]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++){ f.push([T(i, j), T(i, j + 1), T(i + 1, j + 1), T(i + 1, j)], [U(i, j), U(i + 1, j), U(i + 1, j + 1), U(i, j + 1)]); }
  for (let j = 0; j < m - 1; j++){ f.push([U(0, j), U(0, j + 1), T(0, j + 1), T(0, j)], [U(n, j + 1), U(n, j), T(n, j), T(n, j + 1)]); }
  for (let i = 0; i < n; i++){ f.push([U(i, 0), T(i, 0), T(i + 1, 0), U(i + 1, 0)], [U(i + 1, m - 1), T(i + 1, m - 1), T(i, m - 1), U(i, m - 1)]); }
  return polys(f);
}
// 曲線に沿った、先細りの管。r(t) は太さ、sq はつぶし（雪の帯）
function tube(curve, r, {n = 24, k = 7, sq = 1, lift = 0, cap = true, wob = 0, nobi = 0} = {}){
  const pos = [], idx = [], fr = curve.computeFrenetFrames(n, false), up = v3(0, 1, 0), a = v3(), b = v3(), o = v3();
  for (let i = 0; i <= n; i++){ const t = i/n, p = curve.getPointAt(t), T = fr.tangents[i]; if (nobi && (i === 0 || i === n)) p.addScaledVector(T, i ? nobi : -nobi); a.crossVectors(up, T); if (a.lengthSq() < 1e-5) a.set(1, 0, 0); a.normalize(); b.crossVectors(T, a).normalize(); const R = r(t)*(1 + (wob ? (hash(i*13 + 5) - .5)*wob : 0));
    for (let j = 0; j < k; j++){ const h = j/k*TAU; o.copy(p).addScaledVector(a, Math.cos(h)*R).addScaledVector(b, Math.sin(h)*R*sq).addScaledVector(b, lift*R); pos.push(o.x, o.y, o.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++){ const p = i*k + j, q = i*k + (j + 1)%k; idx.push(p, q, p + k, q, q + k, p + k); }
  if (cap) for (const i of [0, n]) for (let j = 1; j < k - 1; j++) i ? idx.push(i*k, i*k + j, i*k + j + 1) : idx.push(0, j + 1, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const curve = (...p)=>new THREE.CatmullRomCurve3(p.map(q=>v3(...q)), false, 'centripetal');
// でこぼこした丸（石・雪だまり・木の葉のかたまり）
function lump(r, seed, amp = .12, det = 2, flat = false){ const g0 = new THREE.IcosahedronGeometry(r, det), P = g0.attributes.position, p = v3();
  for (let i = 0; i < P.count; i++){ p.fromBufferAttribute(P, i); const q = p.clone().normalize(), n = Math.sin(q.x*3.1 + seed)*Math.sin(q.y*2.7 + seed*1.7)*Math.sin(q.z*3.3 + seed*.6) + .5*Math.sin(q.x*6.1 + seed*2.1)*Math.sin(q.z*5.7 - seed); p.multiplyScalar(1 + n*amp); P.setXYZ(i, p.x, p.y, p.z); }
  if (flat) g0.computeVertexNormals(); else { const n = v3(), N = g0.attributes.normal, key = i=>`${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, sum = {}; g0.computeVertexNormals(); for (let i = 0; i < P.count; i++){ n.fromBufferAttribute(N, i); (sum[key(i)] = sum[key(i)] || v3()).add(n); } for (let i = 0; i < P.count; i++){ n.copy(sum[key(i)]).normalize(); N.setXYZ(i, n.x, n.y, n.z); } }
  return g0;
}
