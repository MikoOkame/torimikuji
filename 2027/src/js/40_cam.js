/* =====================================================================
   カメラ：見る所・向き・収めたい幅と高さ。縦長でも横長でも、その範囲が入る距離まで引く
   ===================================================================== */
const FOV = 30, camera = new THREE.PerspectiveCamera(FOV, 1, .05, 90), TANV = Math.tan(FOV*DEG/2);
const CAM = {at:v3(0, 1, 0), w:1.3, h:2.4, yaw:0, el:.05, oy:0, ox:0, dist:0, sway:1, tw:null, fol:null, aspect:1};
const SHOT = {}, shotKeys = ['yaw', 'el', 'oy', 'ox'];
const shotD = (s, A = CAM.aspect)=>Math.max(s.h/2/TANV, s.w/2/(TANV*A));          // その範囲が収まる距離
function camSet(s){ CAM.at.copy(s.at); CAM.w = s.w || 0; CAM.h = s.h || 0; CAM.dist = 0; CAM.fol = null; for (const k of shotKeys) CAM[k] = s[k] || 0; }
// a と b の間の絵。距離どうしを混ぜる（幅と高さを別々に混ぜると、途中で寄りすぎる）
function camMix(a, da, b, db, k, kAt = k){ CAM.at.lerpVectors(a.at, b.at, kAt); for (const q of shotKeys) CAM[q] = lerp(a[q] || 0, b[q] || 0, k); CAM.dist = lerp(da, db, k); }
// 今の絵から s へ、ゆっくり移る。前の動きは打ち切る
function camGo(s, sec = 1.2, ease = smooth){
  const a = {at:CAM.at.clone()}, da = CAM.d || shotD(s); for (const k of shotKeys) a[k] = CAM[k]; const id = CAM.tw = {}; CAM.fol = null;
  return tween(sec, (k, t)=>{ if (CAM.tw !== id) return; if (t >= 1) camSet(s); else camMix(a, da, s, shotD(s), k); }, ease);
}
// 道の間は、鳥の進みに合わせて a（渡す所）と b（社の前）の間を動く。寄り道しても、画面から外れない
function camFollow(bird, a, b, z0, z1, lead = 0){ const p = ()=>clamp((z0 - bird.pos.z - lead)/(z0 - z1)); CAM.tw = null; CAM.fol = {p, a, b, k:p()}; }
onTick(dt=>{ const f = CAM.fol; if (!f) return; f.k = damp(f.k, f.p(), 7, dt); camMix(f.a, shotD(f.a), f.b, shotD(f.b), smooth(f.k), f.k); });
function camApply(aspect = CAM.aspect){
  camera.aspect = aspect; const d = CAM.dist || shotD(CAM, aspect), vh = d*TANV*2, sw = CAM.sway, t = CLK.t;
  const yaw = CAM.yaw + Math.sin(t*.23)*.012*sw, el = CAM.el + Math.sin(t*.31 + 1)*.006*sw, ce = Math.cos(el);
  camera.position.set(CAM.at.x + Math.sin(yaw)*ce*d, CAM.at.y + Math.sin(el)*d, CAM.at.z + Math.cos(yaw)*ce*d); camera.lookAt(CAM.at);
  camera.setViewOffset(1000*aspect, 1000, -CAM.ox*1000*aspect, CAM.oy*1000, 1000*aspect, 1000);          // 画面の中でずらす（oy 上へ＋、ox 右へ＋。画面の高さ・幅に対する割合）
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); CAM.d = d; CAM.vh = vh;
}
const onScreen = p=>{ const q = p.clone().project(camera); return {x:(q.x + 1)/2*VIEW.w, y:(1 - q.y)/2*VIEW.h, z:q.z}; };
// 画面の場所（-1〜1）と、カメラからの距離から、世界の点
const fromScreen = (x, y, dist)=>{ const p = v3(x, y, .5).unproject(camera).sub(camera.position).normalize(), f = camera.getWorldDirection(v3()); return camera.position.clone().addScaledVector(p, dist/p.dot(f)); };
let dpr = DPR; const VIEW = {w:1, h:1};                   // 画面に出ている canvas の大きさ（innerHeight は iPhone で上下の帯とずれるので使わない）
function fit(){ VIEW.w = canvas.clientWidth || innerWidth; VIEW.h = canvas.clientHeight || innerHeight; renderer.setSize(VIEW.w, VIEW.h, false); CAM.aspect = VIEW.w/VIEW.h; }
const refit = ()=>{ if (canvas.clientWidth !== VIEW.w || canvas.clientHeight !== VIEW.h){ fit(); layout(); } };
if (window.ResizeObserver) new ResizeObserver(refit).observe(canvas); else addEventListener('resize', refit);
