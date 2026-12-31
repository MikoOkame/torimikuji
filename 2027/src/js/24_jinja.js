/* =====================================================================
   境内：参道・鳥居・社・賽銭箱・鈴・門松・灯籠。鳥の背（0.255）に合わせた小さな社。奥が -z
   ===================================================================== */
const C = {shu:0xcf4a34, shuD:0xa83a2c, kuro:0x3a3242, ki:0x94694c, kiD:0x6b4a3d, kiL:0xb98a62, yane:0x5d4e5a, kin:0xdcb35c, ishi:0x949bb4, ishiD:0x767d9a, wara:0xdcc28a, waraD:0xb6955c, kami:0xf6f0e2, take:0x8aa65a, takeL:0xe6e2b4, matsu:0x3f6152};
const Z_SHA = -2.1, Z_TORII = .1;                       // 社と鳥居の場所
const JIN = {};

/* ---- 字の札：抜き型（アルファは 0 か 255 に切る）---- */
function moji(text, h, color, {vertical = true, weight = 800, gap = 1.04} = {}){
  const S = 128, n = [...text].length, c = document.createElement('canvas'); c.width = vertical ? S : S*n; c.height = vertical ? Math.round(S*(1 + (n - 1)*gap)) : S;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = `${weight} ${S*.92}px Miku`; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...text].forEach((ch, i)=>g.fillText(ch, vertical ? S/2 : S*(i + .5), vertical ? S/2 + i*S*gap : S/2));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const H = vertical ? h : h/n, W = vertical ? h*c.width/c.height : h;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, vertical ? H : h*c.height/c.width), nuru(new THREE.MeshLambertMaterial({color, alphaMap:null, map:t, alphaTest:.5}))); m.castShadow = false; m.receiveShadow = true; return m;
}
/* ---- 紙垂：段々に折れた白い紙 ---- */
function shide(s = 1, dir = 1){
  const f = [], w = .026*s, h = .030*s; for (let i = 0; i < 4; i++){ const x = i*.0125*s*dir, y = -i*h*.9, z = (i%2 ? .004 : -.002)*s; f.push([[x - w/2, y, z], [x + w/2, y - h*.16, z], [x + w/2, y - h*1.16, z + .003*s], [x - w/2, y - h, z + .003*s]]); }
  return polys(f.concat(f.map(q=>q.slice().reverse())));
}
/* ---- 二本縒りの縄 ---- */
function nawa(kit, cv, r, turns, colors, {n = 90, ends = .35} = {}){
  const m = colors.length;
  colors.forEach((col, q)=>{ const pts = [], fr = cv.computeFrenetFrames(n, false);
    for (let i = 0; i <= n; i++){ const t = i/n, p = cv.getPointAt(t), a = t*turns*TAU + q/m*TAU, k = lerp(ends, 1, Math.pow(Math.sin(t*Math.PI), .6)); const T = fr.tangents[i], u = v3(0, 1, 0).cross(T); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const v = T.clone().cross(u); pts.push(p.addScaledVector(u, Math.cos(a)*r*.62*k).addScaledVector(v, Math.sin(a)*r*.62*k)); }
    kit.add(tube(new THREE.CatmullRomCurve3(pts), t=>r*.66*lerp(ends, 1, Math.pow(Math.sin(t*Math.PI), .6)), {n:n*1, k:5}), col, null, .03); });
}

function buildJinja(){
  const g = new THREE.Group(); scene.add(g);
  /* 地面 */
  const gd = new THREE.PlaneGeometry(34, 30, 68, 60); gd.rotateX(-Math.PI/2); { const P = gd.attributes.position; for (let i = 0; i < P.count; i++){ const x = P.getX(i), z = P.getZ(i), far = sstep(.7, 2.4, Math.abs(x)); P.setY(i, -.022 + far*(.10*Math.sin(x*.9 + z*.5) + .06*Math.sin(z*1.3 - x*.4) + .05)); } gd.computeVertexNormals(); }
  const ground = new THREE.Mesh(gd, lam(0x99a2c0, {snow:1, patch:.7, mott:.22})); ground.receiveShadow = true; g.add(ground);
  /* 参道：大きさのちがう敷石 */
  const path = new Kit(); let z = 3.9, r = 0;
  while (z > Z_SHA + .52){ const d = .235 + hash(r*9)*.11, W = 1.02, n = 2 + (hash(r*9 + 1) > .45), cut = [-W/2]; for (let i = 1; i < n; i++) cut.push(-W/2 + W*(i/n + (hash(r*9 + 2 + i) - .5)*.16)); cut.push(W/2);
    for (let i = 0; i < n; i++){ const w = cut[i + 1] - cut[i] - .016, tone = hash(r*17 + i*5); path.add(cbox(w, .05, d - .016, .010), tone > .66 ? 0x9aa0b8 : tone > .33 ? 0x8b92ad : 0xa6aabf, at((cut[i] + cut[i + 1])/2, -.025 - hash(r + i*3)*.004, z - d/2, 0, (hash(r*3 + i) - .5)*.03, 0), .06); }
    z -= d; r++; }
  path.mesh({snow:.85, patch:1, mott:.2}, g);
  /* 参道の両わきの雪だまり */
  const mound = new Kit(); for (let i = 0; i < 26; i++) for (const s of [-1, 1]){ const zz = 3.9 - i*.25, q = i*2 + (s > 0); if (zz > Z_TORII - .16 && zz < Z_TORII + .42) continue; mound.add(lump(1, q*1.3, .10, 2), 0xe2e7f5, at(s*(.66 + hash(q)*.07), -.035, zz + hash(q + 7)*.1, 0, hash(q + 3)*3, 0, v3(.16 + hash(q + 1)*.05, .058 + hash(q + 2)*.045, .20))); }
  mound.mesh({mott:.08, grain:.08}, g);

  /* 鳥居 */
  const T = new THREE.Group(); T.position.z = Z_TORII; g.add(T); const t = new Kit(), X = .47, H = 1.06;
  for (const s of [-1, 1]){ const tilt = s*.035; t.cyl(.040, .049, H, 14, C.shu, at(s*(X - .018), H/2, 0, 0, 0, tilt)); t.cyl(.057, .061, .085, 14, C.kuro, at(s*X, .0425, 0)); t.cyl(.055, .080, .022, 14, C.ishiD, at(s*X, .010, 0)); }
  t.add(beam(1.17, .066, .046, {n:2}), C.shu, at(0, .800, 0)); for (const s of [-1, 1]) t.box(.022, .034, .055, C.shuD, at(s*(X + .035), .847, 0));   // 貫と楔
  const sori = L=>x=>.075*Math.pow(Math.abs(x)/L, 2.7);
  t.add(beam(1.27, .058, .086, {dy:sori(.72), slant:.012}), C.shu, at(0, 1.040, 0)); t.add(beam(1.40, .050, .100, {dy:sori(.72), slant:.020}), C.kuro, at(0, 1.094, 0));
  t.mesh({snow:1, ao:.5, mott:.16}, T);
  const tc = new Kit(); tc.add(sheet([[-.056, 0], [0, .010], [.056, 0]], 1.40, .020, {n:16, up:u=>.075*Math.pow(Math.abs(u)*.70/.72, 2.7), rag:.018}), 0xeef1fa, at(0, 1.119, 0)); tc.mesh({mott:.05, grain:.06}, T);   // 笠木の雪
  const gaku = new Kit(); gaku.box(.150, .205, .022, C.kin, at(0, .925, .046, .10)); gaku.box(.126, .181, .026, C.kuro, at(0, .925, .046, .10)); const gakuG = JIN.gaku = new THREE.Group(); T.add(gakuG); gaku.mesh({snow:.6}, gakuG);
  const gm = moji(FUMI.title, .165, 0xf0c969); gm.position.set(0, .9235, .0608); gm.rotation.x = .10; gakuG.add(gm);
  const sk = new Kit(); nawa(sk, curve([-.46, .775, .050], [-.24, .700, .062], [0, .672, .066], [.24, .700, .062], [.46, .775, .050]), .023, 11, [C.wara, 0xcfb277]); sk.mesh({ao:0}, T);
  JIN.shide = [];
  const hang = (par, x, y, z, s, d)=>{ const m = new THREE.Mesh(shide(s, d), lam(0xffffff, {grain:.06, mott:.04})); m.position.set(x, y, z); m.castShadow = true; m.userData.ph = x*5 + z; par.add(m); JIN.shide.push(m); };
  [[-.29, .705], [-.10, .668], [.10, .668], [.29, .705]].forEach(([x, y], i)=>hang(T, x, y, .072, 1.35, i%2 ? 1 : -1));

  /* 社 */
  const S = new THREE.Group(); S.position.z = Z_SHA; g.add(S); const k = new Kit();
  k.box(1.30, .10, 1.14, C.ishiD, at(0, .02, .02), .018); k.box(1.06, .07, .92, C.ishi, at(0, .10, .0), .014);
  for (const x of [-.36, 0, .36]) for (const zz of [-.30, .34]) k.box(.045, .08, .045, C.kiD, at(x, .165, zz));                       // 縁の束
  k.box(.94, .026, .80, C.ki, at(0, .208, .04)); for (let i = 0; i < 9; i++) k.box(.098, .006, .80, i%2 ? C.kiL : C.ki, at(-.42 + i*.105, .2215, .04), .002, .07);   // 縁板
  k.box(.40, .060, .10, C.kiD, at(0, .160, .485)); k.box(.40, .052, .10, C.kiD, at(0, .0915, .565));                                      // 階
  for (const s of [-1, 1]){ k.box(.030, .15, .030, C.shu, at(s*.445, .295, .415)); k.box(.036, .020, .036, C.kin, at(s*.445, .378, .415)); k.box(.022, .15, .022, C.shu, at(s*.445, .295, -.33)); for (const y of [.265, .335]) k.box(.016, .014, .74, C.shu, at(s*.445, y, .045)); for (const y of [.265, .335]) k.box(.17, .014, .016, C.shu, at(s*.355, y, .415)); k.box(.022, .13, .022, C.shu, at(s*.268, .285, .415)); }   // 高欄
  const Y0 = .222, Y1 = .665, zF = .14, zB = -.30;
  for (const s of [-1, 1]) for (const zz of [zF, zB]) k.box(.046, Y1 - Y0, .046, C.shu, at(s*.265, (Y0 + Y1)/2, zz));
  for (const zz of [zF, zB]){ k.box(.60, .040, .052, C.shu, at(0, Y1 - .019, zz)); k.box(.56, .030, .050, C.shu, at(0, Y0 + .014, zz)); } for (const s of [-1, 1]){ k.box(.056, .036, .46, C.shu, at(s*.265, Y1 - .0205, (zF + zB)/2)); k.box(.018, Y1 - Y0 - .012, .42, 0xf2e6cf, at(s*.262, (Y0 + Y1)/2, (zF + zB)/2)); k.box(.030, .022, .424, C.shu, at(s*.262, .44, (zF + zB)/2)); }   // 横木は、壁の内と外の両方に同じだけ出す（面をそろえると、ちらつく）
  k.box(.52, Y1 - Y0 - .012, .018, 0xf2e6cf, at(0, (Y0 + Y1)/2, zB)); for (const s of [-1, 1]) k.box(.075, Y1 - Y0 - .012, .018, 0xf2e6cf, at(s*.206, (Y0 + Y1)/2, zF - .004));
  k.box(.36, .034, .040, C.ki, at(0, .585, zF)); k.box(.357, .080, .016, C.kiL, at(0, .628, zF - .004)); for (const s of [-1, 1]) k.box(.030, .36, .042, C.ki, at(s*.166, .405, zF)); k.box(.33, .02, .042, C.ki, at(0, .236, zF));   // 戸の枠
  for (const s of [-1, 1]){ k.box(.040, .62, .040, C.shu, at(s*.375, .43, .655)); k.box(.092, .085, .092, C.ishiD, at(s*.375, .0325, .655), .010); k.box(.066, .100, .066, C.ishi, at(s*.375, .112, .655)); k.box(.030, .034, .54, C.shu, at(s*.375, .700, .40, .10)); }   // 向拝の柱。礎石は、石の壇の外なので、地面から立てる
  k.add(beam(.92, .046, .046, {n:8, dy:x=>.016*Math.pow(Math.abs(x)/.46, 2)}), C.shu, at(0, .742, .655)); for (const s of [-1, 1]) k.box(.05, .02, .05, C.kin, at(s*.375, .772, .655));
  for (const s of [-1, 1]) k.add(polys([[[s*.262, .66, zF + .02], [s*.262, .66, zB - .02], [s*.262, 1.02, -.06]]].map(f=>s > 0 ? f : f.slice().reverse())), 0xf2e6cf);   // 妻の壁
  k.mesh({snow:1, ao:.55, mott:.16}, S);
  /* 屋根：棟から前へ長く、ゆるく反る */
  const prof = [[-.50, .735], [-.40, .785], [-.28, .865], [-.16, .965], [-.06, 1.060], [.03, .985], [.14, .900], [.27, .835], [.42, .790], [.58, .765], [.76, .755]], up = u=>.055*Math.pow(Math.abs(u), 3.2);
  const y = new Kit(); y.add(sheet(prof, 1.20, .034, {n:14, up}), C.yane); y.add(sheet(prof.map(([a, b])=>[a*.985, b - .020]), 1.12, .020, {n:14, up}), C.shuD);
  for (const s of [-1, 1]) y.add(sheet(prof.map(([a, b])=>[a, b - .034]), .026, .062, {n:1}), C.kiL, at(s*.585, .052, 0));   // 破風
  y.box(1.14, .058, .070, C.kuro, at(0, 1.112, -.055), .012); for (let i = 0; i < 5; i++) y.cyl(.021, .021, .135, 10, C.kiL, at(-.40 + i*.20, 1.158, -.055, Math.PI/2, 0, 0));   // 棟・鰹木
  for (const s of [-1, 1]) for (const d of [-1, 1]) y.box(.020, .27, .026, C.kiL, at(s*.565 + d*.0008, 1.200, -.055 + d*.052, d*.62, 0, 0));   // 千木
  y.mesh({snow:.5, mott:.2}, S);
  const ys = new Kit(); ys.add(sheet(prof.slice(5).map(([a, b])=>[a - .012, b + .034]), 1.17, .036, {n:16, up, rag:.045}), 0xeef1fa); ys.add(sheet(prof.slice(0, 4).map(([a, b])=>[a + .01, b + .034]), 1.17, .036, {n:16, up, rag:.03}), 0xeef1fa); ys.add(sheet([[-.092, 1.137], [-.055, 1.147], [-.018, 1.137]], 1.12, .016, {n:12, rag:.02}), 0xeef1fa); ys.mesh({mott:.05, grain:.06}, S);
  /* しめ縄 */
  const sn = new Kit(); nawa(sn, curve([-.37, .700, .690], [-.20, .655, .702], [0, .640, .706], [.20, .655, .702], [.37, .700, .690]), .026, 8, [C.wara, 0xcfb277]); sn.mesh({}, S);
  [[-.27, .660], [-.13, .628], [.13, .628], [.27, .660]].forEach(([x, yy], i)=>hang(S, x, yy, .712, 1.15, i%2 ? 1 : -1));
  /* 中：灯りと、くじの入った三方 */
  const inn = new Kit(); inn.box(.50, .404, .010, 0x7a3f2c, at(0, .442, zB + .030)); inn.box(.50, .012, .40, 0x8a4f35, at(0, .232, -.08)); inn.box(.17, .012, .11, C.kiL, at(0, .318, -.10)); inn.box(.11, .075, .075, C.kiL, at(0, .275, -.10)); for (let i = 0; i < 7; i++) inn.box(.030, .010, .078, C.kami, at(-.060 + i*.020, .331 + (i%2)*.006, -.10 + (hash(i) - .5)*.02, 0, (hash(i + 3) - .5)*.5, 0), .001); inn.mesh({}, S);
  const lamp = new THREE.PointLight(0xffb060, 0, 1.5, 1.6); lamp.position.set(0, .46, .02); S.add(lamp); JIN.lamp = lamp;
  /* 戸：両開き。上は障子の格子で、中の灯りが透ける */
  JIN.doors = [-1, 1].map(s=>{ const p = new THREE.Group(); p.position.set(s*.150, .247, zF + .004); S.add(p); const d = new Kit(), W = .146, Hh = .318, cx = -s*W/2, bar = (w, h, x, yy)=>d.box(w, h, w > h ? .0128 : .014, C.ki, at(cx + x, yy, 0), .002);
    bar(.016, Hh, -W/2 + .008, Hh/2); bar(.016, Hh, W/2 - .008, Hh/2); bar(W, .016, 0, .008); bar(W, .016, 0, Hh - .008); bar(W, .014, 0, .118); d.box(W - .02, .10, .006, C.kiL, at(cx, .064, 0), .001); for (const x of [-.022, .022]) d.box(.005, .19, .008, C.kiD, at(cx + x, .215, .002), .001); for (const yy of [.165, .215, .262]) d.box(W - .02, .005, .008, C.kiD, at(cx, yy, .002), .001);
    d.box(.012, .024, .010, C.kin, at(cx - s*(W/2 - .012)*1, .150, .010), .002); d.mesh({}, p);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(W - .02, .19, .003), new THREE.MeshLambertMaterial({color:0xf7e2b8, emissive:0xd08a3c, emissiveIntensity:.85})); sh.position.set(cx, .215, -.003); p.add(sh); p.userData.s = s; return p; });
  /* 戸の開き k に合わせて灯りをつける。naka(1) は社の中から見る間：灯りを戸の外へ出し、手前のくじが白く飛ばないようにする。fuku は、返事の時に灯りがふくらむ分 */
  JIN.fuku = 0; let uchi = 0; JIN.open = k=>{ for (const p of JIN.doors) p.rotation.y = p.userData.s*k*1.95; lamp.intensity = k*(uchi ? .40 + JIN.fuku*.95 : .75); }; JIN.naka = v=>{ uchi = v; lamp.position.set(0, v ? .62 : .46, v ? .56 : .02); lamp.distance = v ? 2.6 : 1.5; JIN.open(JIN.k || 0); }; JIN.open(0);
  /* 鈴と鈴緒：動きは 26_himo.js */
  const R = new THREE.Group(); R.position.set(0, .728, .640); S.add(R); const b = new Kit();
  b.add(new THREE.SphereGeometry(.043, 18, 12), C.kin, at(0, -.046, 0)); b.add(new THREE.TorusGeometry(.0435, .0045, 6, 22), 0xb98a3c, at(0, -.046, 0, Math.PI/2)); b.box(.050, .010, .02, 0x4a3524, at(0, -.080, .030), .002); b.cyl(.010, .010, .02, 8, 0xb98a3c, at(0, -.002, 0)); b.mesh({mott:.3}, R);
  const ro = new Kit(); nawa(ro, new THREE.CatmullRomCurve3([v3(0, -.085, 0), v3(0, -.17, .001), v3(0, -.26, -.001), v3(0, -.345, 0)]), .020, 5, [0xc9463a, 0xf4ecdc, 0xf4ecdc], {n:44, ends:.9}); ro.cyl(.024, .027, .030, 10, C.kin, at(0, -.350, 0)); ro.cyl(.022, .036, .055, 10, 0xc9463a, at(0, -.388, 0)); HIMO.build(S, R, ro.geo(), lam(0xffffff, {}, {vertexColors:true}));
  onTick(()=>{ for (const m of JIN.shide) m.rotation.set(Math.sin(CLK.t*1.3 + m.userData.ph)*.10, Math.sin(CLK.t*.9 + m.userData.ph*1.7)*.16, 0); });
  /* 賽銭箱 */
  const B = new THREE.Group(); B.position.set(0, 0, Z_SHA + .80); g.add(B); const bx = new Kit(); bx.box(.40, .125, .185, C.ki, at(0, .078, 0), .006); bx.box(.44, .022, .225, C.kiD, at(0, .150, 0)); bx.box(.43, .026, .215, C.kiD, at(0, .014, 0)); for (let i = 0; i < 6; i++) bx.box(.40, .010, .016, C.kiL, at(0, .166, -.078 + i*.031), .002, .1); bx.box(.375, .002, .0118, 0x1d1216, at(0, .1615, -.0005), .0004, 0); for (const s of [-1, 1]) bx.box(.026, .024, .222, C.ki, at(s*.202, .168, 0)); for (const s of [-1, 1]) for (const yy of [.036, .120]) bx.box(.030, .020, .008, C.kin, at(s*.182, yy, .094), .002); bx.mesh({ao:.4, snow:.25}, B);
  const bm = moji('賽銭', .19, 0x4b3029, {vertical:false}); bm.position.set(0, .078, .0938); B.add(bm);

  /* 灯籠 */
  const lan = new Kit(), glow = new Kit(); for (const s of [-1, 1]){ const x = s*.74, zz = Z_SHA + .98, L = (h, r0, r1, yy, col, ry = Math.PI/6)=>lan.cyl(r0, r1, h, 6, col, at(x, yy, zz, 0, ry, 0));
    L(.07, .135, .155, .035, C.ishiD); L(.05, .10, .13, .095, C.ishi); L(.30, .050, .058, .27, C.ishi); L(.05, .125, .075, .445, C.ishi); L(.03, .125, .125, .485, C.ishiD); L(.125, .078, .085, .562, C.ishiD); L(.040, .185, .165, .645, C.ishi); L(.075, .060, .180, .702, C.ishi); L(.04, .030, .050, .760, C.ishiD); lan.add(lump(.036, 3, .05, 1), C.ishi, at(x, .80, zz));
    for (let i = 0; i < 6; i++){ const a = i*TAU/6 + Math.PI/6 + Math.PI/6; glow.box(.050, .072, .004, 0xffd08a, at(x + Math.sin(a)*.0745, .562, zz + Math.cos(a)*.0745, 0, a, 0), .001, 0); } }
  lan.mesh({snow:1, ao:.5, mott:.3}, g); const gl = new THREE.Mesh(glow.geo(), new THREE.MeshBasicMaterial({color:0xffc27a})); g.add(gl);
  JIN.hi = []; for (const s of [-1, 1]){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0xffa552, opacity:.34, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending})); sp.position.set(s*.74, .562, Z_SHA + 1.08); sp.scale.setScalar(.62); g.add(sp); JIN.hi.push(sp.material); }

  /* 門松。三本の竹は、芯どうしを 6.1cm 離して並べる（太さ 5.6cm。節の輪も触れない）。手前ほど低くして、前から見て三つの切り口が欠けず、重ならない */
  const TAKE = {r:.028, n:22, kiri:1.5, L:[[-.0305, -.0236, .335], [.0305, -.0236, .270], [0, .0292, .180]]};      // kiri：切り口の傾き。L：x・z・高さ
  const soto = a=>Math.max(.050, ...TAKE.L.map(([x, z])=>{ const d = x*Math.sin(a) - z*Math.cos(a), q = TAKE.r*TAKE.r - d*d; return q > 0 ? x*Math.cos(a) + z*Math.sin(a) + Math.sqrt(q) : 0; }));      // その向きで、竹の束がどこまであるか。松葉と実は、この外に置く
  for (const s of [-1, 1]){ const m = new Kit(), O = (x, yy, zz)=>at(x, yy, zz);
    m.cyl(.078, .084, .125, 16, C.wara, O(0, .062, 0)); for (const yy of [.030, .098]) m.add(new THREE.TorusGeometry(.083, .0075, 6, 20), yy > .05 ? 0xc9463a : C.waraD, at(0, yy, 0, Math.PI/2));
    for (const [x, zz, h] of TAKE.L){ const {r, n, kiri} = TAKE, f = [], cut = q=>h - Math.sin(q)*r*kiri; for (let j = 0; j < n; j++){ const a = j/n*TAU, b2 = (j + 1)/n*TAU, P = (q, yy)=>[Math.cos(q)*r, yy, Math.sin(q)*r]; f.push([P(a, 0), P(a, cut(a)), P(b2, cut(b2)), P(b2, 0)]); } const top = []; for (let j = n; j > 0; j--){ const a = j/n*TAU; top.push([Math.cos(a)*r, cut(a) + .0005, Math.sin(a)*r]); }
      m.add(polys(f), C.take, at(x, .10, zz, 0, s*.25, 0), .08); m.add(polys([top]), C.takeL, at(x, .10, zz, 0, s*.25, 0)); m.add(new THREE.TorusGeometry(r, .0032, 5, 22), 0xb9c98a, at(x, .10 + h*.42, zz, Math.PI/2)); }
    for (let i = 0; i < 34; i++){ const a = i*2.4, l = .085 + hash(i + 9)*.05, tl = .50 + hash(i)*.55, rr = soto(a) + .004; m.add(new THREE.ConeGeometry(.0075, l, 4).translate(0, l/2, 0), i%3 ? C.matsu : 0x567a5c, at(Math.cos(a)*rr, .122, Math.sin(a)*rr, Math.sin(a)*tl, 0, -Math.cos(a)*tl), .1); }
    for (const a of [.55, 1.62, 2.62]) for (let i = 0; i < 3; i++){ const rr = soto(a) + .0125, k = [-.0107, .0107, 0][i]; m.add(new THREE.IcosahedronGeometry(.0105, 1), 0xd23f38, O(Math.cos(a)*rr - Math.sin(a)*k, i < 2 ? .135 : .1535, Math.sin(a)*rr + Math.cos(a)*k)); }      // 南天。三つずつ
    const o = m.mesh({snow:.8, mott:.12}, g); o.position.set(s*.635, -.01, Z_TORII + .13); o.rotation.y = -s*.2; }
  return g;
}

/* ---- 森：杉。奥は霞に溶ける ---- */
function buildMori(){
  const k = new Kit(); k.cyl(.035, .055, .5, 6, 0x5b4750, at(0, .25, 0));
  for (let i = 0; i < 6; i++){ const y = .36 + i*.255, r = .43*Math.pow(1 - i/6.6, .85) + .03, g = new THREE.ConeGeometry(r, .46 - i*.026, 9, 1), P = g.attributes.position; for (let j = 0; j < P.count; j++){ if (P.getY(j) < 0){ const a = Math.atan2(P.getZ(j), P.getX(j)); const q = 1 + .16*Math.sin(a*3 + i*2.1) + .09*Math.sin(a*5 + i); P.setX(j, P.getX(j)*q); P.setZ(j, P.getZ(j)*q); P.setY(j, P.getY(j) - .035*Math.sin(a*4 + i*1.3)); } } g.computeVertexNormals(); const hh = .46 - i*.026, lo = new THREE.Color(0xffffff), fr = new THREE.Color(0xb9cbe6).multiplyScalar(2.6), q = new THREE.Color(); k.add(g, (px, py)=>q.copy(lo).lerp(fr, Math.pow(clamp(.5 - py/hh), 2.4)*.62), at(0, y, 0, 0, i*.7, 0)); }
  const geo = k.geo(), list = [];
  for (let r = 0; r < 7; r++) for (let i = -9; i <= 9; i++){ const q = r*40 + i + 20, x = i*.86 + (hash(q) - .5)*.55 + (r%2)*.43, z = -3.55 - r*.72 + (hash(q + 500) - .5)*.5; if (r === 0 && Math.abs(x) < .75) continue; const dip = 1 - .20*Math.exp(-Math.pow((x + .15)/1.25, 2)); list.push([x, z, (1.28 + hash(q + 900)*.42 + r*.055)*dip, q]); }
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++){ const q = 3000 + i + s*100; list.push([s*(2.35 + hash(q)*2.6), -2.9 + i*.42 + hash(q + 1)*.3, 1.15 + hash(q + 2)*.55, q]); }
  const m = new THREE.InstancedMesh(geo, lam(0xffffff, {mott:.3, grain:.18}, {vertexColors:true}), list.length), c = new THREE.Color();
  list.forEach(([x, z, h, q], i)=>{ m.setMatrixAt(i, at(x, -.03, z, 0, hash(q + 7)*6, (hash(q + 8) - .5)*.05, v3(h*(.86 + hash(q + 9)*.3), h, h*(.86 + hash(q + 10)*.3)))); m.setColorAt(i, c.set(0x3d5a78).offsetHSL((hash(q + 11) - .5)*.05, 0, (hash(q + 12) - .5)*.07)); });
  m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; scene.add(m); return m;
}
