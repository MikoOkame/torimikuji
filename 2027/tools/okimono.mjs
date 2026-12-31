// 置き物の傷を探す（先に build.mjs。playwright が要る）。鳥の通らない所の傷は、hakaru.mjs の kasanari では出ない。舞台を替えたら、渡す前に流す（二つとも 15 秒前後）
//   node tools/okimono.mjs uki
//     宙に浮いた部品を挙げる。真下にすき間のある物と、ほかの何にも触れていない物。屋根や欄干のように横で支えた物も出るので、絵と見比べて分ける
//   node tools/okimono.mjs musubime
//     枝に結んだくじ（三日分、十五か所）に、枝・花・つぼみ・名札・となりのくじが刺さっていないかを数える。結んだ枝に触れているのは、そのままでいい
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), NEN = path.basename(root), TORI = ['yamagara', 'suzume', 'uso', 'shimaenaga', 'mejiro'], HI = [1, 2, 3].map(d=>`${NEN}-01-0${d}`);
async function toru(log, f){                               // 開いて、ページの中で f を走らせて、三角形をもらってくる
  const b = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await (await b.newContext({viewport:{width:200, height:300}})).newPage(), err = []; p.on('pageerror', e=>err.push(String(e.stack || e).slice(0, 400)));
  await p.addInitScript(([k, log])=>{ localStorage.setItem(k, JSON.stringify({log, snd:1})); }, ['tori-mikuji-' + NEN, log]); await p.goto(pathToFileURL(path.join(root, 'index.html')).href + '?step=1&dpr=.5&day=' + HI[2]); await p.waitForFunction(()=>window.__ready); await p.evaluate(()=>window.__ready);
  await p.evaluate(()=>{ __g.frame(0, false); __g.scene.updateMatrixWorld(true); window.__tri = (geo, m)=>{ const P = geo.attributes.position, I = geo.index, v = __g.v3(), a = []; for (let i = 0, n = I ? I.count : P.count; i < n; i++){ v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m); a.push(v.x, v.y, v.z); } return a; }; });
  const r = await p.evaluate(f); await b.close(); if (err.length) console.log('誤り ' + err.join(' / ')); return r;
}
const mm = v=>(v*1000).toFixed(0);

async function uki(){
  const M = await toru([], ()=>{ const g = __g, out = [], tori = new Set(); for (const id of g.IDS) g.HOME[id].g.traverse(o=>tori.add(o)); g.scene.traverseVisible(o=>{ const P = o.geometry && o.geometry.attributes.position; if (!o.isMesh || o.isInstancedMesh || tori.has(o) || !P || P.count > 60000) return; const c = o.geometry.attributes.color, I = o.geometry.index; out.push({a:__tri(o.geometry, o.matrixWorld), c:c ? Array.from({length:(I ? I.count : P.count)/3}, (_, t)=>{ const i = I ? I.getX(t*3) : t*3; return [c.getX(i), c.getY(i), c.getZ(i)].map(v=>v.toFixed(2)).join(); }) : null}); }); return out; });
  /* 頂点を分け合う面をつないで、部品に分ける */
  const B = []; for (const {a, c} of M){ const n = a.length/9, par = Array.from({length:n}, (_, i)=>i), f = i=>{ while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, mita = new Map(), G = new Map(); for (let i = 0; i < n*3; i++){ const k = [0, 1, 2].map(e=>a[i*3 + e].toFixed(4)).join(), t = i/3 | 0; if (mita.has(k)) par[f(t)] = f(mita.get(k)); else mita.set(k, t); }
    for (let t = 0; t < n; t++){ const r = f(t); if (!G.has(r)) G.set(r, {T:[], lo:[9, 9, 9], hi:[-9, -9, -9], c:c ? c[t] : ''}); const q = G.get(r), s = a.slice(t*9, t*9 + 9); q.T.push(s); s.forEach((v, k)=>{ q.lo[k%3] = Math.min(q.lo[k%3], v); q.hi[k%3] = Math.max(q.hi[k%3], v); }); } B.push(...G.values()); }
  /* 上下に貫く線が、どの部品のどの高さを通るか */
  const C = .05, masu = new Map(), sora = B.map(q=>q.hi[0] - q.lo[0] > 5 || q.hi[1] - q.lo[1] > 3); B.forEach((q, i)=>{ for (const t of q.T){ const [x0, x1] = [Math.min, Math.max].map(f=>Math.floor(f(t[0], t[3], t[6])/C)), [z0, z1] = [Math.min, Math.max].map(f=>Math.floor(f(t[2], t[5], t[8])/C)); if ((x1 - x0)*(z1 - z0) > 40000) continue; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++){ const k = x + ',' + z; if (!masu.has(k)) masu.set(k, []); masu.get(k).push([i, t]); } } });
  const tate = (x, z, me)=>{ const o = []; for (const [i, t] of masu.get(Math.floor(x/C) + ',' + Math.floor(z/C)) || []){ if (i === me) continue; const d = (t[5] - t[8])*(t[0] - t[6]) + (t[6] - t[3])*(t[2] - t[8]); if (Math.abs(d) < 1e-12) continue; const u = ((t[5] - t[8])*(x - t[6]) + (t[6] - t[3])*(z - t[8]))/d, v = ((t[8] - t[2])*(x - t[6]) + (t[0] - t[6])*(z - t[8]))/d, w = 1 - u - v; if (Math.min(u, v, w) >= -1e-4) o.push([i, u*t[1] + v*t[4] + w*t[7]]); } return o; };
  const sukima = ([x, y, z], me)=>Math.min(...tate(x, z, me).map(q=>y - q[1]).filter(d=>d > -.004), 9), naka = ([x, y, z], me)=>{ const u = new Map(), s = new Map(); for (const [i, h] of tate(x + .00013, z + .00017, me)) if (!sora[i]){ const m = h > y ? u : s; m.set(i, (m.get(i) || 0) + 1); } return [...u].filter(([i, n])=>n%2 && (s.get(i) || 0)%2).map(q=>q[0]); };      // naka：その点が中に入っている部品
  const yoso = q=>q.hi[0] - q.lo[0] > 6 || q.lo[2] < -4.5, kaku = q=>`下端 ${mm(q.lo[1])}mm　大きさ ${q.hi.map((h, k)=>mm(h - q.lo[k])).join('×')}　中心（${[0, 1, 2].map(k=>((q.lo[k] + q.hi[k])/2).toFixed(2)).join(', ')}）　色 ${q.c}`, ten = q=>q.T.flatMap(t=>[t.slice(0, 3), t.slice(3, 6), t.slice(6, 9)]);
  const L = []; B.forEach((q, i)=>{ if (yoso(q) || q.lo[1] > 1.6 || q.lo[1] < 0) return; const V = ten(q).filter(v=>v[1] < q.lo[1] + .003), c = [0, 2].map(k=>V.reduce((a, v)=>a + v[k], 0)/V.length), P = [[c[0], q.lo[1], c[1]], ...V.slice(0, 40).map(v=>[c[0] + (v[0] - c[0])*.92, v[1], c[1] + (v[2] - c[1])*.92])]; if (P.some(v=>naka(v, i).length)) return; const s = Math.min(...P.map(v=>sukima(v, i))); if (s > .0015) L.push([s, q]); });
  console.log(`部品 ${B.length}\n\n真下にすき間のある物`); for (const [s, q] of L.sort((a, b)=>a[1].lo[2] - b[1].lo[2])) console.log(`  すき間 ${s > 5 ? '下に何も無い' : mm(s) + 'mm'}　${kaku(q)}`);
  const fure = new Set(); B.forEach((q, i)=>{ for (const t of q.T){ const [a, b, c] = [t.slice(0, 3), t.slice(3, 6), t.slice(6, 9)], m = (u, v, k)=>u.map((x, e)=>x + (v[e] - x)*k); let r = []; for (const v of [a, b, c, m(a, b, .5), m(b, c, .5), m(c, a, .5), m(m(a, b, .5), c, 1/3)]) r.push(...naka(v, i)); if (r.length){ fure.add(i); for (const k of r) fure.add(k); if (r.length > 12) break; } } });
  console.log('\nほかの何にも触れていない物'); B.forEach((q, i)=>{ if (!fure.has(i) && !yoso(q)) console.log('  ' + kaku(q)); });
}

async function musubime(){
  const M = await toru(HI.flatMap(day=>TORI.map((b, un)=>({day, b, un, tied:1}))), ()=>{ const g = __g, W = new g.THREE.Matrix4(), out = {k:[], 枝と雪:[], 花:[], つぼみ:[], 名札:[]}, kn = new Set(), fuda = new Set(); for (const k of g.musubi.values()){ out.k.push(__tri(k.userData.m.geometry, k.userData.m.matrixWorld)); k.traverse(o=>kn.add(o)); } for (const id of g.IDS) g.EDA.tags[id].traverse(o=>fuda.add(o));      // 帯は枝に巻く物なので、結び目と二本の端だけを見る
    g.EDA.g.traverse(o=>{ if (!o.isMesh || !o.visible || kn.has(o)) return; if (!o.isInstancedMesh) out[fuda.has(o) ? '名札' : '枝と雪'].push(__tri(o.geometry, o.matrixWorld)); else for (let i = 0; i < o.count; i++){ o.getMatrixAt(i, W); if (W.determinant()) out[o.geometry === g.EDA.hana.geo ? '花' : 'つぼみ'].push(__tri(o.geometry, W.premultiply(o.matrixWorld))); } }); return out; });
  const sub = (a, b)=>a.map((v, k)=>v - b[k]), cr = (a, b)=>[a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], dot = (a, b)=>a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const sasu = (p, q, [A, B, C])=>{ const d = sub(q, p), e = sub(B, A), f = sub(C, A), h = cr(d, f), a = dot(e, h); if (Math.abs(a) < 1e-14) return false; const s = sub(p, A), u = dot(s, h)/a, w = cr(s, e), v = dot(d, w)/a, t = dot(f, w)/a; return u >= 0 && v >= 0 && u + v <= 1 && t >= 0 && t <= 1; };      // 線分 pq が三角形を貫くか
  const T = a=>Array.from({length:a.length/9}, (_, i)=>{ const q = [0, 3, 6].map(k=>a.slice(i*9 + k, i*9 + k + 3)); return {q, lo:[0, 1, 2].map(k=>Math.min(q[0][k], q[1][k], q[2][k])), hi:[0, 1, 2].map(k=>Math.max(q[0][k], q[1][k], q[2][k]))}; }), hanare = (a, b)=>[0, 1, 2].some(k=>a.lo[k] > b.hi[k] || b.lo[k] > a.hi[k]);
  const kazu = (X, Y)=>{ const H = {lo:[0, 1, 2].map(k=>Math.min(...X.map(t=>t.lo[k]))), hi:[0, 1, 2].map(k=>Math.max(...X.map(t=>t.hi[k])))}; let n = 0; for (const y of Y) if (!hanare(H, y)) for (const x of X) if (!hanare(x, y) && [0, 1, 2].some(k=>sasu(x.q[k], x.q[(k + 1)%3], y.q) || sasu(y.q[k], y.q[(k + 1)%3], x.q))) n++; return n; };
  const K = M.k.map(T), S = Object.entries(M).filter(([n])=>n !== 'k').map(([n, L])=>[n, L.map(T)]); let n = 0; console.log(`結び目 ${K.length}　` + S.slice(1, 3).map(([n, L])=>`${n} ${L.length}`).join('　'));
  K.forEach((k, i)=>{ const r = [...S.map(([n, L])=>{ const c = L.map(y=>kazu(k, y)).filter(v=>v); return c.length ? `${n} ${c.length} 個（${c.reduce((a, v)=>a + v)} 面）` : ''; }), ...K.map((o, j)=>j > i && kazu(k, o) ? `結び目 ${j + 1}` : '')].filter(v=>v); if (r.length){ n++; console.log(`  結び目 ${i + 1}　` + r.join('　')); } }); if (!n) console.log('  刺さっている物は無い');
}

const f = {uki, musubime}[process.argv[2]]; if (f) await f(); else for (const g of [uki, musubime]) await g();
