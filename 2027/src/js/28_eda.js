/* =====================================================================
   梅の枝：五羽が止まり、引いたくじを結ぶ所
   ===================================================================== */
const EDA = {perch:{}, slots:[], tags:{}};
function buildEda(){
  const g = new THREE.Group(); scene.add(g); EDA.g = g;
  const lo = curve([-1.36, .66, .50], [-.98, .86, .74], [-.62, .965, .88], [-.30, .975, .94], [.02, .955, .96], [.34, .985, .95], [.62, 1.050, .90], [.86, 1.16, .84], [1.02, 1.30, .80]);
  const hi = curve([-1.34, .98, .42], [-1.02, 1.21, .62], [-.66, 1.345, .76], [-.32, 1.375, .82], [.02, 1.365, .84], [.32, 1.405, .82], [.56, 1.500, .76], [.70, 1.63, .70]);
  const rl = t=>lerp(.052, .0095, Math.pow(t, .8)), rh = t=>lerp(.044, .0085, Math.pow(t, .8));
  const k = new Kit(), sn = new Kit(), BARK = 0x6a4c47, B2 = 0x7a5a50, all = [[lo, rl], [hi, rh]];
  const limb = (cv, r, n = 30, snow = true)=>{ k.add(tube(cv, r, {n, k:8, wob:.16}), BARK); if (snow) sn.add(tube(cv, t=>r(t)*.86, {n, k:7, sq:.62, lift:.62, wob:.5, nobi:.0025}), 0xeff2fb); };
  const far = []; limb(lo, rl, 44); limb(hi, rh, 40);
  limb(curve([-1.52, -.05, .42], [-1.44, .22, .46], [-1.40, .48, .49], [-1.42, .76, .44], [-1.36, 1.02, .40], [-1.44, 1.36, .30], [-1.36, 1.74, .20]), t=>lerp(.125, .040, Math.pow(t, .7)), 24, false);
  for (const p of [[[-1.42, .80, .42], [-1.72, 1.02, .46], [-2.02, 1.12, .60], [-2.30, 1.32, .66]], [[-1.40, 1.30, .32], [-1.70, 1.56, .22], [-1.86, 1.86, .28], [-2.12, 2.06, .20]], [[-1.38, 1.70, .20], [-1.16, 1.96, .26], [-.92, 2.06, .40], [-.70, 2.24, .44]], [[-1.38, 1.70, .20], [-1.46, 2.02, .10], [-1.36, 2.36, .06]]]) { const c = curve(...p); far.push(c); limb(c, t=>lerp(.040, .008, t), 18); }
  /* 鳥と名札の場所。小枝と花はここをよける。AKI は、名札の左右に空けておく幅を札の字数で持ったもの：札の名前を替えても、枝ぶりと結ぶ所を動かさない */
  const AKI = {suzume:3, yamagara:4, uso:2, mejiro:3, shimaenaga:5};
  const SEAT = [['suzume', 0, -.40, .22], ['yamagara', 0, .005, .04], ['uso', 0, .415, -.22], ['mejiro', 1, -.215, .16], ['shimaenaga', 1, .215, -.16]];
  const busy = (x, y)=>SEAT.some(([id, w, sx])=>{ const base = w ? 1.385 : .975, hw = BIRDS[id].s*.13 + .02, tw = AKI[id]*.018 + .05; return (y > base - .01 && y < base + BIRDS[id].s*.29 && Math.abs(x - sx) < hw) || (y <= base + .02 && y > base - .17 && Math.abs(x - sx) < tw); });
  /* 小枝：[どの枝, 場所 t, 向き(x, y, z), 長さ] */
  const ko = [[0, .20, -.2, 1, .3, .20], [0, .30, .15, -1, .5, .17], [0, .43, -.3, -1, .35, .19], [0, .56, .2, -1, .5, .18], [0, .66, .5, 1, .2, .20], [0, .72, .3, -1, .3, .22], [0, .83, .9, -.6, .3, .20], [0, .90, -.2, 1, .1, .17], [1, .24, -.3, 1, .2, .20], [1, .35, .2, 1, .1, .22], [1, .47, -.2, 1, .3, .17], [1, .58, .25, 1, .15, .21], [1, .70, .8, -.7, .4, .19], [1, .80, .9, .3, .3, .18], [1, .88, -.5, 1, .1, .16]], tips = [], rk = t=>lerp(.0105, .0045, t), rf = t=>lerp(.040, .008, t);
  ko.forEach(([w, t, x, y, z, L], i)=>{ const p = all[w][0].getPointAt(t), d = v3(x, y, z).normalize(), q = p.clone().addScaledVector(d, L*.5).add(v3((hash(i) - .5)*.05, .012, 0)), e = p.clone().addScaledVector(d, L).add(v3((hash(i + 9) - .5)*.04, y > 0 ? .03 : .02, (hash(i + 5) - .5)*.05)), c = new THREE.CatmullRomCurve3([p, q, e]); if (busy(e.x, e.y) || busy(q.x, q.y)) return; limb(c, rk, 8, y > -.3); tips.push([c, y]); });
  k.mesh({grain:.3, mott:.5}, g); sn.mesh({grain:.06, mott:.05}, g);

  /* 止まる所。大きい三羽が下、小さい二羽が上 */
  const onX = (cv, r, x)=>{ let a = 0, b = 1; for (let i = 0; i < 40; i++){ const m = (a + b)/2; cv.getPointAt(m).x < x ? a = m : b = m; } const p = cv.getPointAt(a); return {t:a, p:v3(p.x, p.y + r(a)*1.28, p.z), bottom:p.y - r(a), rad:r(a)}; };
  for (const [id, w, x, yaw] of SEAT) EDA.perch[id] = Object.assign(onX(...all[w], x), {yaw});

  /* 点 p（大きさ r）が、q に結んだ紙に刺さるか。nz は、花が正面をどれだけ向いているか（1 で真正面）。紙の前と後ろにあるだけの物は、刺さる物に入れない */
  const ataru = (q, p, r, nz = 0)=>{ const y = q.p.y + .015 - p.y, t = clamp((y - .019)/.088); return y > -r && y < .109 + r && Math.abs(p.x - q.p.x) < .020 + t*.042 + r && Math.abs(p.z - q.p.z - q.r*.70 - .0045) < r*Math.sqrt(1 - nz*nz) + .014 + t*.012; };
  /* 結ぶ所：上から順に埋めると寄って見えるので、離れた所から順に */
  const cand = []; for (const [cv, r] of all) for (let i = 0; i < 40; i++){ const t = .17 + i*.0215, p = cv.getPointAt(Math.min(t, 1)); if (t > .985) break; if (IDS.some(id=>Math.abs(EDA.perch[id].p.x - p.x) < .062 + (.036*AKI[id] + .046)*.42 && Math.abs(EDA.perch[id].p.y - p.y) < .2)) continue; cand.push({p:v3(p.x, p.y - r(t)*.2, p.z + r(t)*.4), r:r(t), up:cv === hi, c:p, d:cv.getTangentAt(Math.min(t, 1))}); }
  tips.forEach(([c, y], i)=>{ if (y > 0) for (const t of [.55, .85]){ const p = c.getPointAt(t); cand.push({p:v3(p.x, p.y, p.z + .004), r:.007, up:true, c:p, d:c.getTangentAt(t), eda:c}); } });
  const near = q=>Math.abs(q.p.x) < .56 ? 1 : .45; const first = cand.reduce((a, q)=>Math.abs(q.p.x + .2) + Math.abs(q.p.y - .96) < Math.abs(a.p.x + .2) + Math.abs(a.p.y - .96) ? q : a), order = [first]; const rest = new Set(cand.filter(q=>!tips.some(([c])=>c !== q.eda && Array.from({length:25}, (_, i)=>c.getPointAt(i/24)).some(p=>ataru(q, p, .008))))); rest.delete(first);      // 小枝が紙を突き抜ける所には結ばない
  while (rest.size){ let best = null, bd = -1; for (const q of rest){ let d = 9; for (const o of order) d = Math.min(d, Math.hypot(q.p.x - o.p.x, (q.p.y - o.p.y)*1.4)); d *= near(q); if (d > bd){ bd = d; best = q; } } order.push(best); rest.delete(best); }
  EDA.slots = order;

  /* 梅の花とつぼみ。花びらは、まん中が深い盃の形。底の白い丸は、花びらの間に空く穴をふさぐ */
  const fk = new Kit(); for (let i = 0; i < 5; i++){ const a = i*TAU/5, c = new THREE.CircleGeometry(.0165, 9), P = c.attributes.position; for (let j = 0; j < P.count; j++) P.setZ(j, .010*Math.pow(Math.hypot(P.getX(j), P.getY(j))/.0165, 2)*.5); c.computeVertexNormals(); fk.add(c, 0xffffff, at(Math.cos(a)*.0165, Math.sin(a)*.0165, .003, Math.sin(a)*.35, -Math.cos(a)*.35, 0)); } fk.add(new THREE.CircleGeometry(.0105, 7), 0xffffff, at(0, 0, .0015)); fk.add(new THREE.CircleGeometry(.006, 6), 0xffd36a, at(0, 0, .0075)); for (let i = 0; i < 7; i++){ const a = i*TAU/7; fk.add(new THREE.CircleGeometry(.0018, 4), 0xffc94a, at(Math.cos(a)*.0105, Math.sin(a)*.0105, .0095)); }
  const spots = [], put = (p, d, seed, ...eda)=>{ if (!busy(p.x, p.y)) spots.push([p, d.normalize(), seed, ...eda]); };       // eda：付いている枝・そこまでの割合・太さ
  tips.forEach(([c, y], i)=>{ for (let j = 0; j < 4; j++){ const t = .35 + j*.21, p = c.getPointAt(Math.min(1, t)); if (hash(i*9 + j) > .28) put(p, v3((hash(i*5 + j) - .5)*1.5, (hash(i*7 + j) - .3)*1.2, .9), i*10 + j, c, Math.min(1, t), rk); } });
  for (const [cv, r] of all) for (let j = 0; j < 17; j++){ const t = .22 + j*.045 + (hash(j + 60) - .5)*.02; if (t > 1) break; if (hash(j*3 + (cv === hi ? 90 : 0)) > .52){ const p = cv.getPointAt(t); put(p.add(v3(0, (hash(j + 33) > .5 ? 1 : -1)*r(t)*.9, r(t)*.8)), v3((hash(j) - .5), (hash(j + 2) - .4)*1.3, .8), 300 + j + (cv === hi ? 50 : 0), cv, t, r); } }
  far.forEach((c, i)=>{ for (let j = 0; j < 8; j++){ const p = c.getPointAt(.42 + j*.082); if (hash(i*11 + j) > .25) put(p.add(v3((hash(j + i) - .5)*.03, (hash(j + 1 + i) - .5)*.03, .012)), v3(hash(j + 3 + i) - .5, hash(j + 4 + i) - .5, .8), 500 + i*20 + j, c, .42 + j*.082, rf); } });
  const fl = new THREE.InstancedMesh(fk.geo(), nuru(new THREE.MeshLambertMaterial({color:0xffffff, vertexColors:true, side:THREE.DoubleSide, emissive:0x3a1c28})), spots.length), bk = new THREE.IcosahedronGeometry(.0085, 1), bu = new THREE.InstancedMesh(bk, nuru(new THREE.MeshLambertMaterial({color:0xc6425c})), spots.length*2), col = new THREE.Color(), Zp = v3(0, 0, 1); let nf = 0, nb = 0;
  /* 花を先に置き、つぼみは同じ枝の少し先と手前に付ける。枝の表面に付け、花とは重ねない。F は、紙を結ぶ時によける物の一覧（yokeru） */
  const F = [], hanas = [], mes = [], nul = new M4().makeScale(0, 0, 0);
  spots.forEach(([p, d, s])=>{ if (hash(s + 2) <= .22) return; const q = new QT().setFromUnitVectors(Zp, d).multiply(new QT().setFromAxisAngle(Zp, hash(s)*6)), sz = .92 + hash(s + 1)*.42, o = p.clone().addScaledVector(d, .012); hanas.push([o, sz]); F.push({p:o, r:.033*sz, nz:d.z, m:new M4().compose(o, q, v3(sz, sz, sz)), me:fl, i:nf}); fl.setColorAt(nf++, col.set([0xf3a3b4, 0xe97f98, 0xf8c4cd, 0xdd6482][Math.floor(hash(s + 4)*4)])); });
  spots.forEach(([p, d, s, cv, t0, r])=>{ const L = cv.getLength(); for (let j = 0; j < 2; j++) if (hash(s + 6 + j) > .45) for (let k = 0; k < 6; k++){
    const z = .8 + hash(s + 13 + j)*.6, t = t0 + (j + k & 1 ? 1 : -1)*(.018 + k*.008 + hash(s + j + k)*.016)/L; if (t < .04 || t > 1) continue;
    const T = cv.getTangentAt(t), n = v3(0, 0, 1).addScaledVector(T, -T.z).normalize(), a = lerp(-1.25, 1.25, hash(s + 11 + j + k*3)), e = v3().crossVectors(T, n), o = cv.getPointAt(t).addScaledVector(n, Math.cos(a)*(r(t) + .0065*z)).addScaledVector(e, Math.sin(a)*(r(t) + .0065*z));
    if (busy(o.x, o.y) || hanas.some(([h, g])=>h.distanceTo(o) < .031*g + .0085*z) || mes.some(h=>h.distanceTo(o) < .015)) continue; mes.push(o); F.push({p:o, r:.0085*z, nz:0, m:at(o.x, o.y, o.z, 0, 0, 0, z), me:bu, i:nb++}); break; } });
  EDA.yokeru = L=>{ for (const f of F) f.me.setMatrixAt(f.i, L.some(q=>ataru(q, f.p, f.r, f.nz)) ? nul : f.m); fl.instanceMatrix.needsUpdate = bu.instanceMatrix.needsUpdate = true; }; EDA.yokeru([]);
  EDA.hana = {geo:fl.geometry, mat:fl.material, ga:bu.material, all, tips, far, busy, ataru};                      // 満開（72_iwai.js）で使う
  fl.count = nf; bu.count = nb; for (const m of [fl, bu]){ m.castShadow = true; m.frustumCulled = false; g.add(m); }

  /* 名札：板に名前。引いた日は、下に運勢の紙が付く */
  for (const id of IDS){ const b = BIRDS[id], P = EDA.perch[id], n = [...b.name].length, w = .036*n + .046, h = .062, t = new THREE.Group(), c = document.createElement('canvas'); c.width = Math.round(w*2600); c.height = Math.round(h*2600); const x = c.getContext('2d');
    x.fillStyle = '#c99a6c'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 46; i++){ x.fillStyle = i%2 ? '#c2925f' : '#d2a679'; const y = hash(i + b.i*50)*c.height; x.fillRect(0, y, c.width, 1 + hash(i + 7)*3); } x.fillStyle = '#3b2620'; x.font = '800 96px Miku'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...b.name].forEach((ch, i)=>x.fillText(ch, c.width/2 + (i - (n - 1)/2)*93, c.height/2 + 4));
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const side = nuru(new THREE.MeshLambertMaterial({color:0xa9794f})), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .010), [side, side, side, side, nuru(new THREE.MeshLambertMaterial({map:tx})), side]); m.position.y = -.040 - h/2; m.castShadow = true; t.add(m);
    for (const s of [-1, 1]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, .046, 4), nuru(new THREE.MeshLambertMaterial({color:0xc9463a}))); l.position.set(s*w*.34, -.018, 0); t.add(l); }
    t.position.set(P.p.x, P.bottom + .008, P.p.z + P.rad*.35); t.userData = {ph:b.i*1.3, w, h, bottom:-.040 - h}; g.add(t); EDA.tags[id] = t; }

  /* 名札の下に下げる、きょうの運勢 */
  const slip = {}; EDA.mark = (id, un)=>{ const t = EDA.tags[id]; if (slip[id]){ const s = slip[id]; t.remove(s); s.geometry.dispose(); s.material.map.dispose(); s.material.dispose(); slip[id] = null; } if (un === null) return; const a = [...UN[un].name], w = .050, h = .030 + .042*a.length, c = document.createElement('canvas'); c.width = Math.round(w*3000); c.height = Math.round(h*3000); const x = c.getContext('2d'); x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = BIRDS[id] && '#b8392a'; x.fillRect(0, 0, c.width, 10); x.fillStyle = un === KYO ? '#3b4468' : '#b8392a'; x.font = '800 116px Miku'; x.textAlign = 'center'; x.textBaseline = 'middle'; a.forEach((ch, i)=>x.fillText(ch, c.width/2, c.height/2 + 6 + (i - (a.length - 1)/2)*122));
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), nuru(new THREE.MeshLambertMaterial({map:tx, side:THREE.DoubleSide, emissive:0x2c2830}))); m.position.set(0, t.userData.bottom - h/2 + .004, .004); m.castShadow = true; t.add(m); slip[id] = m; };
  onTick(dt=>{ for (const id of IDS){ const t = EDA.tags[id], u = t.userData; u.kv = (u.kv || 0) + (-(u.kick || 0)*90 - (u.kv || 0)*3.2)*dt; u.kick = (u.kick || 0) + u.kv*dt; t.rotation.z = Math.sin(CLK.t*1.1 + u.ph)*.035 + u.kick*.5; t.rotation.x = Math.sin(CLK.t*.8 + t.userData.ph*2)*.05; } });
}
