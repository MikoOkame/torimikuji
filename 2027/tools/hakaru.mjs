// 測る道具（先に build.mjs。playwright が要る）。絵や音を直したら、渡す前に流す
//   node tools/hakaru.mjs kasanari [yamagara suzume uso shimaenaga mejiro kagami mankai hinode omairi]
//     通しで 1/15 秒ごとに、鳥どうし・鳥と物（くじ・五円玉・鈴緒・賽銭箱・縁・鳥居・三方）の重なりを測る。鳥は、引いて結んだ後、六つの運勢の結果と画像も。名前を渡さなければ九つとも
//   node tools/hakaru.mjs men
//     同じ平面に重なった、色の違う面を探す。二つの面が前後を取り合って、カメラが動くたびにちらつく。出るのは、見えない向きの物も含む
//   node tools/hakaru.mjs oto
//     効果音と鳥の声を一つずつ鳴らして、曲と同じ測り方で大きさを並べる（0.05 秒ごとの大きさの、いちばん大きい所）
//   node tools/hakaru.mjs koe [yamagara suzume uso shimaenaga mejiro kagami mankai hinode omairi]
//     通しで、どの鳥がいつ鳴くかを並べる。声がまだの鳥は、スズメの声を借りて鳴かせる
//   node tools/hakaru.mjs narabe 出力.jpg 鳥か演目 始 終 刻み [列 7] [横 390] [縦 844] [運勢 中吉]
//     その秒ごとの絵を一枚に並べる。芝居とカメラは、これで通して見る
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), NEN = path.basename(root), HI = NEN + '-01-01';
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], TORI = ['yamagara', 'suzume', 'uso', 'shimaenaga', 'mejiro'], ENMOKU = ['kagami', 'mankai', 'hinode', 'omairi'], KOE = fs.readdirSync(path.join(root, 'src/data/koe'));
async function open(id, {W = 390, H = 844, dpr = 1, un = '中吉', init = null} = {}){       // 鳥なら引く前から、演目なら五羽とも結んだ所から
  const b = await chromium.launch({args}), p = await (await b.newContext({viewport:{width:W, height:H}, deviceScaleFactor:1})).newPage(), err = []; p.on('pageerror', e=>err.push(String(e.stack || e).slice(0, 500))); if (init) await p.addInitScript(init); const e = ENMOKU.includes(id);
  await p.addInitScript(([k, log])=>{ localStorage.setItem(k, JSON.stringify({log, snd:1})); }, ['tori-mikuji-' + NEN, e ? TORI.map((b, i)=>({day:HI, b, un:[1, 3, 5, 4, 2][i], tied:1})) : []]);
  await p.goto(pathToFileURL(path.join(root, 'index.html')).href + `?step=1&dpr=${dpr}&day=${HI}` + (e ? '&iwai=' + id : '&un=' + encodeURIComponent(un))); await p.waitForFunction(()=>window.__ready); await p.evaluate(()=>window.__ready); await p.evaluate(nakami); return {b, p, err};
}

/* ページの中で使う道具 */
function nakami(){
  const g = window.__g, T = g.THREE, V = ()=>new T.Vector3(), yy = ()=>new Promise(r=>{ const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  const bui = n=>/wing_L/.test(n) ? '左翼' : /wing_R/.test(n) ? '右翼' : /tail/.test(n) ? '尾' : /leg|foot|toe|thigh|shin/i.test(n) ? '足' : /head|neck|beak/i.test(n) ? '頭' : '体';
  // 骨で動いた後の皮。頂点の場所（世界）・三角形・頂点ごとの部位
  const kawa = b=>{ const out = []; b.m.traverse(o=>{ if (!o.isSkinnedMesh || !o.visible || o.userData.eye) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const A = o.geometry.attributes, n = A.position.count, a = new Float32Array(n*3), v = V(); if (!o.userData.bui) o.userData.bui = Array.from({length:n}, (_, i)=>{ let m = 0, k = 0; for (let c = 0; c < 4; c++){ const w = A.skinWeight.getComponent(i, c); if (w > m){ m = w; k = A.skinIndex.getComponent(i, c); } } return bui(o.skeleton.bones[k].name); }); for (let i = 0; i < n; i++){ v.fromBufferAttribute(A.position, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); v.toArray(a, i*3); } out.push({a, n, ix:o.geometry.index ? o.geometry.index.array : Uint32Array.from({length:n}, (_, i)=>i), bui:o.userData.bui}); }); return out; };
  const hako = S=>{ const m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const s of S) for (let i = 0; i < s.a.length; i++){ const k = i%3; if (s.a[i] < m[k]) m[k] = s.a[i]; if (s.a[i] > m[k + 3]) m[k + 3] = s.a[i]; } return m; };
  const sub = (a, b)=>[a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b)=>[a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], dt = (a, b)=>a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  // 二つの三角形が交わる線の長さ
  const kiru = (P, Q)=>{ const n = cr(sub(Q[1], Q[0]), sub(Q[2], Q[0])), d = P.map(v=>dt(n, sub(v, Q[0]))), o = []; for (let k = 0; k < 3; k++){ const l = (k + 1)%3; if ((d[k] > 0) !== (d[l] > 0)){ const f = d[k]/(d[k] - d[l]); o.push([0, 1, 2].map(c=>P[k][c] + (P[l][c] - P[k][c])*f)); } } return o.length === 2 ? o : null; };
  const sen = (A, B)=>{ const a = kiru(A, B), c = a && kiru(B, A); if (!c) return 0; const D = sub(a[1], a[0]), L = Math.hypot(...D); if (L < 1e-9) return 0; const u = D.map(v=>v/L), s = a.map(q=>dt(u, q)).sort((x, y)=>x - y), t = c.map(q=>dt(u, q)).sort((x, y)=>x - y); return Math.max(0, Math.min(s[1], t[1]) - Math.max(s[0], t[0])); };
  const sankaku = (S, X)=>{ const out = []; for (const s of S) for (let t = 0; t < s.ix.length; t += 3){ const p = [0, 1, 2].map(k=>{ const i = s.ix[t + k]*3; return [s.a[i], s.a[i + 1], s.a[i + 2]]; }), b = []; let ok = true; for (let k = 0; k < 3 && ok; k++){ b[k] = Math.min(p[0][k], p[1][k], p[2][k]); b[k + 3] = Math.max(p[0][k], p[1][k], p[2][k]); ok = b[k + 3] >= X[k] && b[k] <= X[k + 3]; } if (ok) out.push({p, b, n:s.bui[s.ix[t]]}); } return out; };
  // 鳥と鳥。幅は、二羽を結ぶ向きに測った、重なっている所の厚み
  const futari = (A, B, sa, sb)=>{ const ba = hako(sa), bb = hako(sb), X = [0, 1, 2].map(k=>Math.max(ba[k], bb[k])).concat([3, 4, 5].map(k=>Math.min(ba[k], bb[k]))); if (X[0] > X[3] || X[1] > X[4] || X[2] > X[5]) return null; let L = 0, lo = 9, hi = -9; const w = {}, dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z, l = Math.hypot(dx, dz) || 1; const tb = sankaku(sb, X);
    for (const P of sankaku(sa, X)) for (const Q of tb){ const c = P.b, d = Q.b; if (c[0] > d[3] || d[0] > c[3] || c[1] > d[4] || d[1] > c[4] || c[2] > d[5] || d[2] > c[5]) continue; const s = sen(P.p, Q.p); if (!s) continue; L += s; w[P.n + '×' + Q.n] = (w[P.n + '×' + Q.n] || 0) + s; for (const q of [...P.p, ...Q.p]) if (q[0] >= Math.max(c[0], d[0]) && q[0] <= Math.min(c[3], d[3]) && q[2] >= Math.max(c[2], d[2]) && q[2] <= Math.min(c[5], d[5])){ const e = ((q[0] - A.pos.x)*dx + (q[2] - A.pos.z)*dz)/l; lo = Math.min(lo, e); hi = Math.max(hi, e); } }
    return L > .004 ? [Math.max(.0005, hi - lo), Object.entries(w).sort((x, y)=>y[1] - x[1]).slice(0, 2).map(q=>q[0]).join('・')] : null; };
  // 鳥と、薄い板（くじ・五円玉）。板の中の座標で naka が真の所を、皮が横切る長さ
  const ita = (S, M, naka, k)=>{ const inv = M.clone().invert(), v = V(); let L = 0; for (const s of S){ const l = new Float32Array(s.n*3); for (let i = 0; i < s.n; i++) v.fromArray(s.a, i*3).applyMatrix4(inv).toArray(l, i*3); for (let t = 0; t < s.ix.length; t += 3){ const q = [0, 1, 2].map(j=>s.ix[t + j]*3), pt = []; for (let j = 0; j < 3; j++){ const a = q[j], b = q[(j + 1)%3], za = l[a + 2], zb = l[b + 2]; if ((za > 0) !== (zb > 0)){ const f = za/(za - zb); pt.push([l[a] + (l[b] - l[a])*f, l[a + 1] + (l[b + 1] - l[a + 1])*f]); } } if (pt.length < 2) continue; const [A, B] = pt, n = Math.hypot(B[0] - A[0], B[1] - A[1])*k; for (let j = 0; j < 8; j++){ const u = (j + .5)/8; if (naka(A[0] + (B[0] - A[0])*u, A[1] + (B[1] - A[1])*u)) L += n/8; } } } return L; };
  // 鳥と、箱・縄。皮の頂点が、いちばん深く入った所
  const fukasa = (S, f)=>{ let d = 0, w = ''; for (const s of S) for (let i = 0; i < s.n; i++){ const e = f(s.a[i*3], s.a[i*3 + 1], s.a[i*3 + 2]); if (e > d){ d = e; w = s.bui[i]; } } return [d, w]; };
  // 進める。演目は、最後の絵まで。鳥の旅は、待つ所で触れて、結果を 4 秒見てから結ぶ。minaosu なら、そのあと六つの運勢を順に見直す（喜ぶ・しょげる動きは、運勢ごとに違う）
  const susumu = async (id, each, minaosu = false)=>{
    let t = 0, k = 0, ba = '', yame = false; const koma = async ()=>{ g.frame(1/30, false); t += 1/30; k++; await yy(); if (await each(t, k, ba) === false) yame = true; };
    const gazo = (n, toru)=>{ const R = g.renderer, f = R.render; let mada = true; R.render = ()=>{ if (mada){ mada = false; each(t, 0, '画像 ' + n); } }; toru(); R.render = f; };      // 画像のために鳥を並べた所で、描く代わりに測る
    if (['kagami', 'mankai', 'hinode', 'omairi'].includes(id)){ g.iwau(); while (!yame && g.state !== 'iwai' && t < 40) await koma(); const fin = t; while (!yame && t < fin + .6) await koma(); if (minaosu) gazo('お祝い', ()=>g.shootIwai()); return fin; }
    const hiku = async ()=>{ const t0 = t; g.erabu(id); while (!yame && t < t0 + 90 && (g.state !== 'result' || document.getElementById('acts').classList.contains('off'))){ await koma(); if (g.waiting) g.touched(); } const t1 = t; while (!yame && t < t1 + 4) await koma(); if (yame) return; if (minaosu) gazo(ba.replace('見直し ', '') || '一度目', ()=>g.shoot(g.now)); g.musubiHe(); while (!yame && t < t1 + 20 && (g.state === 'result' || g.state === 'trip')) await koma(); };
    await hiku(); const fin = t; if (minaosu) for (let un = 0; un < g.UN.length && !yame; un++){ ba = '見直し ' + g.UN[un].name; g.SAVE.log[0].un = un; await hiku(); } return fin;
  };
  window.__h = {g, V, kawa, futari, ita, fukasa, susumu, yy};
}

async function kasanari(id){
  const {b, p, err} = await open(id), r = await p.evaluate(async id=>{
    const {g, V, kawa, futari, ita, fukasa, susumu} = __h, R = {}, S = -2.1; let ba = ''; const note = (n, t, v, x)=>{ x = [x, ba].filter(Boolean).join('、'); const o = R[n] || (R[n] = {max:0, at:0, x:'', L:[]}); if (v > o.max) Object.assign(o, {max:v, at:t, x}); const s = o.L[o.L.length - 1]; if (s && t - s[1] < .2 && s[4] === ba){ s[1] = t; if (v > s[2]){ s[2] = v; s[3] = x; } } else o.L.push([t, t, v, x, ba]); };
    const box = (x0, x1, y0, y1, z0, z1)=>(x, y, z)=>Math.min(x - x0, x1 - x, y - y0, y1 - y, z - z0, z1 - z), MONO = [['賽銭箱', box(-.215, .215, 0, .168, S + .692, S + .908), .010], ['社の縁', box(-.46, .46, 0, .2205, S - .34, S + .436), .010], ['鳥居の雪', (x, y, z)=>y < 1.09 || Math.abs(x) > .72 || Math.abs(z - .1) > .075 ? -1 : 1.147 + .075*Math.pow(Math.abs(x)/.72, 2.7) - y, .004], ...(id === 'kagami' ? [['三方', box(-.2025, .2025, .12, .186, 1.0275, 1.4325), .004]] : [])], na = b=>b.id + (!g.now || b === g.now.b ? '' : g.now.mates.includes(b) ? '（連れ）' : '（枝）');
    const end = await susumu(id, (t, k, b)=>{ if (k%2) return; ba = b; const L = g.birds.filter(b=>b.g.visible), memo = new Map(), kw = b=>memo.get(b) || memo.set(b, kawa(b)).get(b), chikai = (b, q, r)=>b.pos.distanceTo(q) < r;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (chikai(L[i], L[j].pos, .62)){ const o = futari(L[i], L[j], kw(L[i]), kw(L[j])); if (o) note(na(L[i]) + ' × ' + na(L[j]), t, ...o); }
      if (g.kuji.g.visible){ const q = g.kuji, s = q.g.scale, hh = q.fold > .9 ? .52/14 : Math.cos((1.6 + 87*q.fold)*Math.PI/180)*.26, M = (q.g.updateMatrixWorld(true), q.g.matrixWorld); for (const b of L) if (chikai(b, q.g.position, Math.hypot(.13*s.x, hh*s.y) + .35*b.s)){ const d = ita(kw(b), M, (x, y)=>Math.abs(x) < .13 && Math.abs(y) < hh, s.x); if (d > .004) note(na(b) + ' × くじ', t, d, ''); } }
      if (g.coin.visible && g.coin.parent){ g.coin.updateMatrixWorld(true); for (const b of L) if (chikai(b, g.coin.position, .45*b.s)){ const d = ita(kw(b), g.coin.matrixWorld, (x, y)=>{ const r = Math.hypot(x, y); return r < .040 && r > .0092; }, 1); if (d > .004) note(na(b) + ' × 五円玉', t, d, ''); } }
      for (const b of L){ if (Math.abs(b.pos.z - S - .64) < .6){ const P = []; for (let i = 1; i < 8; i++) for (let q = 0; q < 4; q++) P.push([g.HIMO.P[i].clone().lerp(g.HIMO.P[i + 1], q/4), i < 7 ? .021 : .026]); const [d, w] = fukasa(kw(b), (x, y, z)=>Math.max(...P.map(([q, r])=>r - Math.hypot(q.x - x, q.y - y, q.z - z)))); if (d > .006) note(na(b) + ' × 鈴緒', t, d, w); }
        for (const [n, f, min] of MONO){ const [d, w] = fukasa(kw(b), f); if (d > min) note(na(b) + ' × ' + n, t, d, w); } } }, true);
    return {R, end}; }, id); await b.close();
  return `■ ${id}　${r.end.toFixed(1)} 秒${err.length ? '　誤り ' + err.join(' / ') : ''}\n` + (Object.entries(r.R).sort((a, b)=>b[1].max - a[1].max).map(([n, o])=>`  ${n}　最大 ${(o.max*1000).toFixed(0)}mm（${o.at.toFixed(1)} 秒）\n     ` + (o.L = o.L.filter(s=>s[2] > o.max*.25)).slice(0, 12).map(s=>`${s[0].toFixed(1)}〜${s[1].toFixed(1)} ${(s[2]*1000).toFixed(0)}mm${s[3] ? ' ' + s[3] : ''}`).join('｜') + (o.L.length > 12 ? `｜ほか ${o.L.length - 12} 回` : '')).join('\n') || '  重なり無し');
}

async function men(id){                                    // 三角形を、乗っている平面ごとに分けて、同じ平面の中で重なる組を探す。鳥（動く皮）と透ける物は見ない
  const {b, p, err} = await open(id, {W:200, H:430}), r = await p.evaluate(async id=>{
    const {g, V, susumu} = __h, T = g.THREE, tri = [], mono = [], M = new T.Matrix4(), W = new T.Matrix4(); if (g.JIN.naka) g.JIN.naka(1); if (id !== 'yamagara') await susumu(id, ()=>{}); g.scene.updateMatrixWorld(true);
    g.scene.traverse(o=>{ const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!o.isMesh || o.isSkinnedMesh || m.transparent || m.isShaderMaterial || !m.depthWrite) return; const {position:P, color:C} = o.geometry.attributes, I = o.geometry.index, n = I ? I.count : P.count, k = mono.push({map:!!m.map, ryo:m.side === T.DoubleSide}) - 1;
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++){ W.copy(o.matrixWorld); if (o.isInstancedMesh){ o.getMatrixAt(i, M); W.multiply(M); } for (let t = 0; t < n; t += 3){ const q = [0, 1, 2].map(j=>I ? I.getX(t + j) : t + j), a = q.map(j=>V().fromBufferAttribute(P, j).applyMatrix4(W)), N = a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])); if (N.lengthSq() < 1e-18) continue; N.normalize(); const c = [m.color.r, m.color.g, m.color.b]; if (C) for (const j of [0, 1, 2]) c[j] *= q.reduce((s, v)=>s + C.array[v*C.itemSize + j], 0)/3*(C.normalized ? 1/255 : 1); tri.push({a, N, d:N.dot(a[0]), k, c}); } } });
    const H = new Map(), futatu = (v, w)=>[Math.floor(v/w), Math.floor(v/w) + 1]; tri.forEach((t, i)=>{ const {x, y, z} = t.N, s = (Math.abs(x) > 1e-3 ? x : Math.abs(y) > 1e-3 ? y : z) < 0 ? -1 : 1; for (const X of futatu(x*s, .02)) for (const Y of futatu(y*s, .02)) for (const Z of futatu(z*s, .02)) for (const D of futatu(t.d*s, .002)){ const k = [X, Y, Z, D].join(); if (H.has(k)) H.get(k).push(i); else H.set(k, [i]); } });
    const men = q=>{ let s = 0; q.forEach((a, i)=>{ const b = q[(i + 1)%q.length]; s += a[0]*b[1] - b[0]*a[1]; }); return s/2; };
    const kasanari = (P, Q)=>{ if (men(Q) < 0) Q = [...Q].reverse(); for (let i = 0; i < Q.length && P.length; i++){ const a = Q[i], b = Q[(i + 1)%Q.length], f = p=>(b[0] - a[0])*(p[1] - a[1]) - (b[1] - a[1])*(p[0] - a[0]), o = []; P.forEach((c, j)=>{ const d = P[(j + 1)%P.length], x = f(c), y = f(d); if (x >= 0) o.push(c); if ((x >= 0) !== (y >= 0)) o.push([0, 1].map(e=>c[e] + (d[e] - c[e])*x/(x - y))); }); P = o; } return P; };
    const mita = new Set(), out = new Map(); for (const L of H.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const k = L[i]*1e6 + L[j], A = tri[L[i]], B = tri[L[j]]; if (mita.has(k)) continue; mita.add(k); const m = mono[A.k], n = mono[B.k], iro = Math.max(...A.c.map((v, e)=>Math.abs(v - B.c[e]))); if (iro < .04 && !(m !== n && (m.map || n.map))) continue; const dot = A.N.dot(B.N); if (Math.abs(dot) < .9998 || dot < 0 && !m.ryo && !n.ryo) continue;
      const U = (Math.abs(A.N.x) < .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).cross(A.N).normalize(), R = A.N.clone().cross(U), S = [A, B].map(t=>t.a.map(q=>[q.dot(U), q.dot(R)])), P = kasanari(...S), ar = P.length > 2 ? Math.abs(men(P)) : 0; if (ar < 1e-6) continue; const c = [0, 1].map(e=>P.reduce((s, q)=>s + q[e], 0)/P.length), at = U.multiplyScalar(c[0]).addScaledVector(R, c[1]).addScaledVector(A.N, A.d); if (Math.abs(B.N.dot(at) - B.d) > .0003) continue;
      const iroNo = t=>(mono[t.k].map ? '絵つき ' : '') + '#' + new T.Color(...t.c).getHexString(), key = [iroNo(A), iroNo(B)].sort().join(' と '), o = out.get(key) || out.set(key, {ar:0, at:at.toArray().map(v=>v.toFixed(2)).join(', '), N:A.N.toArray().map(v=>v.toFixed(1)).join(', ')}).get(key); o.ar += ar; }
    return {n:tri.length, L:[...out].sort((a, b)=>b[1].ar - a[1].ar)}; }, id); await b.close();
  return `■ ${id === 'yamagara' ? '枝の前と社の中' : id}　三角形 ${r.n}${err.length ? '　誤り ' + err.join(' / ') : ''}\n` + (r.L.slice(0, 20).map(([k, o])=>`  ${(o.ar*1e4).toFixed(1)} cm²　${k}　（${o.at}）向き（${o.N}）`).join('\n') || '  重なり無し');
}

// 音は、時計（window.__t）を手で進めたオフラインの環境で鳴らす
const TOKEI = ()=>{ const O = window.OfflineAudioContext; window.__t = 0; class F extends O { get state(){ return 'running'; } resume(){ return Promise.resolve(); } suspend(){ return Promise.resolve(); } get currentTime(){ return window.__t; } } window.AudioContext = function(){ return window.__ac = new F(2, 44100*132, 44100); }; };
async function koe(id){
  const {b, p, err} = await open(id, {W:200, H:430, un:'大吉', init:TOKEI}); await p.waitForFunction(()=>__g.KOE.R.suzume); const r = await p.evaluate(async id=>{ const {g, susumu} = __h, K = g.KOE, L = [], kari = g.IDS.filter(k=>!K.R[k]); for (const k of kari) K.R[k] = K.R.suzume; g.KYOKU.EV.splice(0, g.KYOKU.EV.length, {t:1e6, p:'koto', m:[60], d:.1, v:0}); g.SND.init(); let n = 0, t0 = 0, ima = '';
    await susumu(id, (t, k, ba)=>{ window.__t = t; if (ba !== ima){ ima = ba; t0 = t; } while (n < K.kiroku.length){ const [i, ie, , l] = K.kiroku[n++]; L.push([ba, t - t0, g.BIRDS[i].name + (ie ? '' : '（連れ）') + (kari.includes(i) ? '＊' : ''), l]); } }, true); return L; }, id); await b.close();
  const ba = [...new Set(r.map(q=>q[0]))]; return `■ ${id}${err.length ? '　誤り ' + err.join(' / ') : ''}\n` + (ba.map(n=>`  ${n || '一度目 大吉'}　` + r.filter(q=>q[0] === n).map(([, t, b])=>`${t.toFixed(1)} ${b}`).join('　')).join('\n') || '  鳴かない');
}

async function oto(){
  const {b, p, err} = await open('yamagara', {W:200, H:300, init:TOKEI}); await p.waitForFunction(n=>Object.keys(__g.KOE.R).length === n, KOE.length);
  const r = await p.evaluate(async ()=>{ const g = __g, S = g.SND, K = g.KYOKU, EV = K.EV.splice(0, K.EV.length, {t:1e6, p:'koto', m:[60], d:.1, v:0}); S.init(); let T0 = 0; const D = 2.6, N = 44100, W = 2205;      // 曲は、譜面を抜いて止めておき、最後にまとめて鳴らす
    const L = [['足 やま', ()=>S.step(1)], ['足 うそ', ()=>S.step(1.17)], ['五円玉 来る', ()=>S.coin(0)], ['五円玉 くわえる', ()=>S.coin(1)], ['賽銭 桟に当たる', ()=>S.kon(0)], ['賽銭 転がる', ()=>S.koro(.8)], ['賽銭 落ちる', ()=>S.ochiru()], ['鈴', ()=>S.suzu(0)], ['返事の鈴', ()=>S.rin()], ['拍手', ()=>S.hakushu(1.1)], ['拍手 小', ()=>S.hakushu(.68)], ['戸 開く', ()=>S.to(1, .5)], ['紙 抜く', ()=>S.kami(0)], ['紙 引く', ()=>S.kami(1)], ['紙 ひらく', ()=>S.hiraku(1.05)], ['紙 裏返す', ()=>S.kami(3)], ['紙 結ぶ', ()=>S.kami(4)],
      ['祝 頭に乗る', ()=>S.fusa(1.17)], ['祝 つぼみ七つ', ()=>{ for (let j = 0; j < 7; j++){ window.__t = T0 + j*.075; S.pop(j, 1 - j*.09); } }], ['祝 風', ()=>S.kaze(4.8)], ['', ()=>{}], ['祝 写真機', ()=>S.kasha()], ['祝 日の出の光', ()=>S.kiri()], ['', ()=>{}], ['祝 見せ場 一', ()=>g.goon(0)], ['祝 見せ場 五', ()=>g.goon(4)], ['祝 山場', ()=>g.yamaon()], ['', ()=>{}], ...Object.keys(g.KOE.R).map(k=>['声 ' + g.BIRDS[k].name, ()=>g.HOME[k].naku()])];
    L.forEach(([, f], i)=>{ window.__t = T0 = .2 + i*D; f(); }); const T1 = window.__t = .2 + L.length*D + 2, x = K.tsunagu(S.ac, S.bus); for (const e of EV) if (e.t < 38) K.hiku(x, e, T1 + e.t); const buf = await window.__ac.startRendering(), a = buf.getChannelData(0), c = buf.getChannelData(1), dB = v=>10*Math.log10(v + 1e-12);
    const mado = (s, e)=>{ const v = []; for (let k = s; k < e - W; k += W/3 | 0){ let n = 0; for (let q = k; q < k + W; q++) n += (a[q]*a[q] + c[q]*c[q])/2; v.push(n/W); } return v.sort((x, y)=>y - x).map(dB); }, m = mado(Math.floor((T1 + 1)*N), Math.floor((T1 + 38)*N));
    return {kyoku:[m[0], m[m.length*.1 | 0], m[m.length >> 1]], L:L.map(([n], i)=>{ const s = Math.floor((.2 + i*D)*N); return [n, mado(s, s + Math.floor((D - .1)*N))[0]]; }).filter(q=>q[0])}; }); await b.close();
  const naka = r.kyoku[2]; console.log(`曲（頭から 38 秒）　いちばん大きい所 ${r.kyoku[0].toFixed(1)} dB・上から一割 ${r.kyoku[1].toFixed(1)}・まんなか ${naka.toFixed(1)}\n` + r.L.map(([n, v])=>`  ${v.toFixed(1).padStart(6)} dB（曲のまんなかより ${(v > naka ? '+' : '') + (v - naka).toFixed(0)}）　${n}`).join('\n') + (err.length ? '\n誤り ' + err.join(' / ') : ''));
}

async function narabe(out, id, a, z, d, N = 7, W = 390, H = 844, un = '中吉'){
  const {b, p, err} = await open(id, {W:+W, H:+H, dpr:Math.min(1, 300/W), un}), u = await p.evaluate(async ([id, a, z, d, N])=>{ const {g, susumu} = __h, E = g.renderer.domElement, L = []; let T = a; await susumu(id, t=>{ if (t < T - 1e-4) return; g.paint(); const c = document.createElement('canvas'); c.width = E.width; c.height = E.height; c.getContext('2d').drawImage(E, 0, 0); L.push([c, T.toFixed(2)]); T += d; if (T > z + 1e-6) return false; });
    const w = E.width, h = E.height, c = document.createElement('canvas'); c.width = w*Math.min(N, L.length); c.height = h*Math.ceil(L.length/N); const x = c.getContext('2d'); x.font = 'bold 22px sans-serif'; x.lineWidth = 4; L.forEach(([v, s], k)=>{ const X = k%N*w, Y = (k/N | 0)*h; x.drawImage(v, X, Y); x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.strokeText(s, X + 8, Y + 26); x.fillText(s, X + 8, Y + 26); }); return c.toDataURL('image/jpeg', .88); }, [id, +a, +z, +d, +N]); await b.close();
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); console.log(out + ' に並べた' + (err.length ? '　誤り ' + err.join(' / ') : ''));
}

const [nani, ...q] = process.argv.slice(2), ALL = [...TORI, ...ENMOKU], mittu = (l, f)=>Promise.all([0, 1, 2].map(async ()=>{ while (l.length) console.log(await f(l.shift())); }));      // 三つ同時に
if (nani === 'oto') await oto();
else if (nani === 'koe'){ const L = q.filter(n=>ALL.includes(n)); await mittu(L.length ? L : [...ALL], koe); }
else if (nani === 'men') await mittu(['yamagara', ...ENMOKU], men);
else if (nani === 'narabe' && q.length >= 5 && ALL.includes(q[1])) await narabe(...q);
else if (nani === 'kasanari'){ const L = q.filter(n=>ALL.includes(n)); await mittu(L.length ? L : [...ALL], kasanari); }
else console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 12).join('\n'));
