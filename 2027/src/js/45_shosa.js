/* =====================================================================
   所作の部品：五羽の台本（48_tori.js）は、これを組み合わせて書く
   ===================================================================== */
const MARK = v3(0, 0, 1.30), ROPE = HIMO.TOP.z, KUJI_Z = Z_SHA - .10;         // 受け渡しの場所・鈴緒・社の中のくじ
const coin = makeCoin(), kuji = new Kuji(), KS = .5, CR = .040;               // KS：くわえている時の、くじの大きさ。CR：硬貨の半径
const Y_HAKO = .172, Y_EN = .2245, Y_NAKA = .239, REACH = .111;               // 足を置く高さ（箱の桟・縁・社の中）と、くちばしの届く長さ（× 鳥の大きさ）

/* 鳥が立つ所 */
const POS = {
  mae:  (s, x = 0)=>v3(x, 0, Z_SHA + .945 + REACH*s),                         // 賽銭箱の前
  ogamu:(s, x = 0)=>v3(x, 0, Z_SHA + 1.09 + REACH*s),                         // 一歩下がって、拝む所
  hako: (s, x = 0)=>v3(x, Y_HAKO, ROPE + .030 + REACH*s),                     // 箱の上。くちばしの先が鈴緒に触れる
  yoko: (s, x = .162)=>v3(x, Y_EN, ROPE - .10),                               // 縁の上、鈴緒の脇
  en:   (s, x = 0)=>v3(x, Y_EN, Z_SHA + .34),                                 // 縁の上、戸の前
  naka: s=>v3(0, Y_NAKA, KUJI_Z + .075 + REACH*s),                            // 社の中。くちばしがくじに届く
};
// 条件がそろうまで待つ
const MATSU = [], made = f=>new Promise(r=>{ MATSU.push([f, r]); });
onTick(()=>{ for (let i = MATSU.length; i--;) if (MATSU[i][0]()){ const [, r] = MATSU.splice(i, 1)[0]; r(); } });

/* =====================================================================
   くわえた物。口は開かないので、縁をくちばしの下の面に当てて下げる。歩けば揺れ、胸に当たれば胸に沿って前へ開く
   ===================================================================== */
const HOLD = {mode:null, a:null, b:null, k:1, p0:v3(), q0:new QT(), s0:1, coin:null, ck:1, cp:v3(), cq:new QT()};
const _a = v3(), _b = v3(), _d = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new M4(), _h = v3(), UP = v3(0, 1, 0);
class Tare {
  constructor(size, half, len, c, yure){ Object.assign(this, {size, half, len, c, yure, h:v3(), f:v3(), o:v3(), vel:v3(), q:new QT(), d:v3()}); this.reset(); }   // size 縁から下の端まで、half 厚みの半分、len 重さの場所、c 止まりやすさ、yure 揺れやすさ
  reset(){ this.a = this.v = this.r = this.w = 0; this.on = false; }
  // 縁の場所 h・前 f・横 x が決まったあとで、揺れを進め、下向き d と向き q を出す。lo は、当たらずに済む一番小さい開き
  swing(dt, lo, x){
    const {h, f} = this; let af = 0, as = 0; if (dt > 0){ _h.copy(h).sub(this.o).divideScalar(dt); if (this.on){ af = clamp((_h.dot(f) - this.vel.dot(f))/dt, -30, 30)*this.yure; as = clamp((_h.dot(x) - this.vel.dot(x))/dt, -30, 30)*this.yure; } this.vel.copy(_h); } this.o.copy(h); if (!this.on){ this.vel.set(0, 0, 0); this.a = Math.max(0, lo); this.on = true; }
    for (let n = Math.max(1, Math.round(dt*120)), e = dt/n; n--;){ this.v += (-(12*Math.sin(this.a) + af*Math.cos(this.a))/this.len - this.c*this.v)*e; this.a += this.v*e; this.w += ((-12*Math.sin(this.r) + as)/this.len - this.c*1.4*this.w)*e; this.r = clamp(this.r + this.w*e, -.45, .45); if (this.a < lo){ this.a = lo; if (this.v < 0) this.v *= -.2; } if (this.a > 1.3){ this.a = 1.3; this.v = 0; } }
    const c = Math.cos(this.a), s = Math.sin(this.a); _y.crossVectors(f, x).normalize(); _z.copy(f).multiplyScalar(c).addScaledVector(_y, s); _y.multiplyScalar(c).addScaledVector(f, -s); this.q.setFromRotationMatrix(_m.makeBasis(x, _y, _z)); if (this.r) this.q.multiply(_q.setFromAxisAngle(_h.set(0, 0, 1), this.r)); this.d.set(0, -1, 0).applyQuaternion(this.q);
  }
}
// くちばしの向き（水平）。真下を向いている間は、体の向き
function muki(b, o){ b.tip.getWorldPosition(o).sub(b.head.getWorldPosition(_h)); o.y = 0; const l = o.length(); return l < .035*b.s ? o.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)) : o.divideScalar(l); }
// 胸と床に当たらない、一番小さい開き。x は横の向き、c は物の真ん中、w は半幅（硬貨は丸いので、深さで変わる）
function hiraki(T, b, h, f, x, c = h, w = 0){
  let lo = -.5; for (const [bone, pts] of b.mune) for (const m of pts){ _h.copy(m).applyMatrix4(bone.matrixWorld); const q = Math.abs(_h.dot(x) - c.dot(x)); _h.sub(h); const y = -_h.y, z = _h.dot(f), l = Math.hypot(y, z); if (y < .001 || l > T.size + .010) continue; if (q > (w || Math.sqrt(Math.max(0, CR*CR - (l - CR)*(l - CR)))) + .006) continue; lo = Math.max(lo, Math.atan2(z, y) + Math.asin(Math.min(1, (T.half + .0024)/l))); }
  const y = h.y - b.floor - .004; if (y < T.size) lo = Math.max(lo, Math.acos(clamp(y/T.size, .05, 1))); return Math.min(lo, 1.3);
}
const TC = new Tare(CR*2, .0031, .055, 2.2, .34), TK = new Tare(PH/SEG*KS, .0033, .030, 9, .16);

/* ---- 一羽・二羽・引きずる ---- */
function kuwae(b, sec = 0){ kuji.set(1); kuji.flip = Math.PI; kuji.g.visible = true; scene.attach(kuji.g); TK.reset(); Object.assign(HOLD, {mode:'one', a:b, k:sec ? 0 : 1, s0:kuji.g.scale.y}); HOLD.p0.copy(kuji.g.position); HOLD.q0.copy(kuji.g.quaternion); if (sec) tween(sec, k=>{ HOLD.k = k; }); }
function futari(a, b, sec = .40){ TK.reset(); Object.assign(HOLD, {mode:'two', a, b, k:0, s0:kuji.g.scale.y}); HOLD.p0.copy(kuji.g.position); HOLD.q0.copy(kuji.g.quaternion); return tween(sec, k=>{ HOLD.k = k; }); }   // 二羽が両端を持つ
const HS = .80;                                           // 引きずる時の、紙の大きさ
function hiki(b, fold = .60){ HOLD.mode = 'drag'; HOLD.a = b; HOLD.end = null; kuji.flip = 0; kuji.set(fold); kuji.g.visible = true; scene.attach(kuji.g); kuji.g.scale.setScalar(HS); }   // 大きすぎて引きずる
// 足もとの高さ：社の中・縁・階・賽銭箱・地面
const yuka = (x, z)=>{ const q = z - Z_SHA, w = Math.abs(x); return q < .14 && w < .25 ? .238 : q < .442 && w < .47 ? .2245 : q < .535 && w < .20 ? .190 : q < .615 && w < .20 ? .1175 : q > .687 && q < .913 && w < .222 ? .176 : q < .592 && w < .65 ? .070 : 0; };
function hanasu(){ HOLD.mode = null; scene.attach(kuji.g); if (kuji.flip < 1){ kuji.g.quaternion.multiply(new QT().setFromAxisAngle(_y.set(0, 1, 0), Math.PI)); kuji.flip = Math.PI; } }   // 見た目はそのままで、裏向きの数え方にそろえる
onTick(dt=>{
  const g = kuji.g;
  if (HOLD.coin){ const b = HOLD.coin; b.kuchi.getWorldPosition(TC.h); muki(b, TC.f); _x.set(TC.f.z, 0, -TC.f.x); TC.swing(dt, hiraki(TC, b, TC.h, TC.f, _x), _x); _a.copy(TC.h).addScaledVector(TC.d, CR); coin.position.lerpVectors(HOLD.cp, _a, HOLD.ck); coin.quaternion.slerpQuaternions(HOLD.cq, TC.q, HOLD.ck); }
  if (HOLD.mode === 'one'){ const b = HOLD.a; TK.size = PH/SEG*KS; b.kuchi.getWorldPosition(TK.h); muki(b, TK.f); _x.set(TK.f.z, 0, -TK.f.x); TK.swing(dt, hiraki(TK, b, TK.h, TK.f, _x, TK.h, PW*KS/2), _x); _a.copy(TK.h).addScaledVector(TK.d, TK.size/2); if (HOLD.k < 1){ g.position.lerpVectors(HOLD.p0, _a, HOLD.k); g.quaternion.slerpQuaternions(HOLD.q0, TK.q, HOLD.k); g.scale.setScalar(lerp(HOLD.s0, KS, HOLD.k)); } else { g.position.copy(_a); g.quaternion.copy(TK.q); g.scale.setScalar(KS); } }
  else if (HOLD.mode === 'two'){                                              // 両端のくちばしの間に張る
    let {a, b} = HOLD; a.kuchi.getWorldPosition(_a); b.kuchi.getWorldPosition(_b); _z.set(Math.sin(a.yaw) + Math.sin(b.yaw), 0, Math.cos(a.yaw) + Math.cos(b.yaw)).normalize(); _x.subVectors(_b, _a); if (_x.x*_z.z - _x.z*_z.x < 0){ _x.negate(); } const L = Math.max(.02, _x.length()); _x.divideScalar(L); const de = q=>{ muki(q, _y); return lerp(.017, .002, clamp(Math.abs(_y.dot(_x))*1.7)); }, da = de(a), db = de(b), sgn = _d.subVectors(_b, _a).dot(_x) < 0 ? -1 : 1, s = clamp((L + da + db)/PW, KS, 1.25);
    TK.size = PH/SEG*s; TK.h.addVectors(_a, _b).multiplyScalar(.5).addScaledVector(_x, (db - da)/2*sgn); TK.f.crossVectors(_x, UP).normalize(); const X = _x.clone(), lo = Math.max(hiraki(TK, a, _a, TK.f, X, TK.h, PW*s/2), hiraki(TK, b, _b, TK.f, X, TK.h, PW*s/2)); TK.swing(dt, lo, X); TK.r = 0; _a.copy(TK.h).addScaledVector(TK.d, TK.size/2); const k = HOLD.k; g.position.lerpVectors(HOLD.p0, _a, k).addScaledVector(TK.f, Math.sin(k*Math.PI)*.035); g.quaternion.slerpQuaternions(HOLD.q0, TK.q, k); g.scale.setScalar(lerp(HOLD.s0, s, k));
  } else if (HOLD.mode === 'drag'){                                           // 前の端はくちばし、後ろの端は床
    /* 後ろの端は、引かれた方へついてくる。段の角より下へは入れない */
    const len = Math.cos((1.6 + 87*kuji.fold)*DEG)*PH*HS, b = HOLD.a, e = HOLD.end || (HOLD.end = {x:Math.sin(b.yaw), z:Math.cos(b.yaw), y:-9, p:null}); b.kuchi.getWorldPosition(_a);
    if (e.p){ e.x = e.p.x - _a.x; e.z = e.p.z - _a.z; const l = Math.hypot(e.x, e.z) || 1; e.x /= l; e.z /= l; const c = e.x*Math.sin(b.yaw) + e.z*Math.cos(b.yaw); if (c < .35){ e.x = damp(e.x, Math.sin(b.yaw), 9, dt); e.z = damp(e.z, Math.cos(b.yaw), 9, dt); const m = Math.hypot(e.x, e.z) || 1; e.x /= m; e.z /= m; } }
    let lo = -9; const r0 = Math.sqrt(Math.max(.0004, len*len - Math.pow(Math.min(len*.96, _a.y - (e.y > -8 ? e.y : b.floor)), 2))); for (let i = 1; i <= 14; i++){ const t = i/14; lo = Math.max(lo, _a.y + (Math.max(...[-1, 0, 1].map(q=>yuka(_a.x + e.x*r0*t + e.z*q*PW*HS*.45, _a.z + e.z*r0*t - e.x*q*PW*HS*.45))) + .010 - _a.y)/t); }
    e.v = e.y < -8 ? 0 : Math.min(3, (e.v || 0) + 9*dt); e.y = e.y < -8 ? lo : Math.max(lo, e.y - e.v*dt); if (e.y <= lo) e.v = 0; const h = clamp(_a.y - e.y, -len*.7, len*.96), run = Math.sqrt(len*len - h*h), f = Math.atan2(e.x, e.z); _b.set(_a.x + e.x*run, _a.y - h, _a.z + e.z*run); e.p = _b.clone();
    _y.subVectors(_a, _b).normalize(); _x.set(Math.cos(f), 0, -Math.sin(f)); _z.crossVectors(_x, _y).normalize(); _m.makeBasis(_x, _y, _z); g.quaternion.setFromRotationMatrix(_m); g.position.addVectors(_a, _b).multiplyScalar(.5);
  }
  HIMO.tick(dt);
});

/* =====================================================================
   五円玉
   ===================================================================== */
const COIN_AT = s=>v3(0, .066 + .02*s, MARK.z + .20);
async function coinCome(s){
  const to = COIN_AT(s), a = fromScreen(0, -1.25, camera.position.distanceTo(to)); HOLD.coin = null; scene.attach(coin); coin.scale.setScalar(1); coin.position.copy(a); coin.visible = true; coin.userData.idle = 0; SND.coin(0);
  await tween(1.05, k=>{ coin.position.lerpVectors(a, to, k); coin.rotation.set(0, (1 - k)*6.6, 0); }, easeOut); coin.userData.idle = 1;
}
onTick(()=>{ if (coin.userData.idle){ coin.rotation.y = Math.sin(CLK.t*1.5)*.34; coin.position.y += Math.cos(CLK.t*2.1)*.00016; } });
// 首を下げて、縁をくちばしに当て、持ち上げる
async function tsumamu(b, {down = -.50, sec = .30, ma = .20, up = .12} = {}){
  b.face(down, 0, 0, 13); await wait(ma); coin.userData.idle = 0; HOLD.cp.copy(coin.position); HOLD.cq.copy(coin.quaternion); HOLD.ck = 0; TC.reset(); HOLD.coin = b; const T = tween(sec, k=>{ HOLD.ck = k; }); await wait(sec*.6); SND.coin(1); b.face(up, 0, 0, 7); await T;
}
// 仲間に放る：弧を描いて回り、相手（b）のくちばしに収まる。相手の胸に当たらない向きは、くわえた時と同じ計算で出す
async function uketoru(b, {sec = .46, up = .13, mae = .085} = {}){
  const a = coin.position.clone(), q = coin.quaternion.clone(), to = v3(); coin.userData.idle = 0; HOLD.cp.copy(a); HOLD.cq.copy(q); HOLD.ck = 0; TC.reset(); HOLD.coin = b;
  await tween(sec, (_, k)=>{ const s = Math.max(0, Math.sin(k*Math.PI)); b.kuchi.getWorldPosition(to).y -= CR; HOLD.cp.lerpVectors(a, to, k); HOLD.cp.y += s*up; HOLD.cp.z += Math.pow(s, .55)*mae; HOLD.cq.copy(q).slerp(_q.identity(), sstep(0, .20, k)).multiply(_q.setFromAxisAngle(_h.set(1, 0, 0), sstep(.20, .76, k)*TAU)); HOLD.ck = sstep(.74, 1, k); }); SND.coin(1);
}
/* 賽銭：放る → 桟で跳ねる → 立って転がる → すき間に落ちる。mita は、硬貨を目で追う鳥たち */
const SEN = {y:.1712 + CR, z:Z_SHA + .7995, saki:.0155}, YOKO = new QT().setFromAxisAngle(v3(0, 1, 0), Math.PI), JIKU = {x:v3(1, 0, 0), z:v3(0, 0, 1)};
const tateru = (x, y, z, phi, tilt = 0)=>{ coin.position.set(x, y + CR*(Math.cos(tilt) - 1), z + CR*Math.sin(tilt)); coin.quaternion.setFromAxisAngle(JIKU.x, tilt).multiply(_q.setFromAxisAngle(JIKU.z, phi)).multiply(YOKO); };
async function nageru(b, {hi = .24, sec = .74, x0 = .070, hane = [[.062, .32, -.030], [.020, .18, -.016]], x1 = -.052, koro = 1.05, mawaru = 2, mita = [b], ato = .5, tame = .38} = {}){
  if (tame){ b.face(-.46, 0, 0, 8); await wait(tame); b.face(.44, 0, 0, 26); await wait(.10); } HOLD.coin = null; const a = coin.position.clone(), q = coin.quaternion.clone(), e = v3(x0, SEN.y, SEN.z + (hane.length || koro ? SEN.saki : 0)); b.ashioto(.7); for (const m of mita) m.ou(()=>coin.position, 11);
  await tween(sec, (_, k)=>{ const s = clamp((k - .10)/.90)*mawaru*TAU; tateru(lerp(a.x, e.x, k), lerp(a.y, e.y, k) + 4*hi*k*(1 - k), lerp(a.z, e.z, 1 - Math.pow(1 - k, 2.6)), 0, 0);      // 先に前へ出してから回す（すぐ上げると、顔を通る）
    coin.quaternion.premultiply(_q.setFromAxisAngle(JIKU.x, -s)); if (k < .16) coin.quaternion.slerp(q, 1 - k/.16); });
  let x = x0, phi = 0; if (hane.length || koro) SND.kon(0); for (const [h, t, dx] of hane){ const x2 = x; await tween(t, (_, k)=>{ x = x2 + dx*k; phi = -(x - x0)/CR; tateru(x, SEN.y + 4*h*k*(1 - k), e.z, phi, Math.sin(k*Math.PI)*h*3); }); SND.kon(1); }
  const x2 = x; if (koro){ SND.koro(koro/CLK.speed); await tween(koro, (_, k)=>{ x = lerp(x2, x1, 1 - (1 - k)*(1 - k)); phi = -(x - x0)/CR; const w = sstep(.45, .9, k)*(1 - sstep(.92, 1, k)); tateru(x, SEN.y, SEN.z + SEN.saki*(1 - sstep(.62, 1, k)), phi, Math.sin(k*26)*.085*w); }); }
  await tween(.22, (_, k)=>tateru(x, SEN.y - (CR*2 + .012)*k*k, SEN.z, phi)); coin.visible = false; SND.ochiru(); await wait(ato); for (const m of mita) m.ou(null, 6);
}

/* =====================================================================
   鈴・礼と拍手・戸・返事
   ===================================================================== */
// 屋根の雪が、鈴の響きで落ちる
const yukiOchi = (n = 5)=>{ for (let i = 0; i < n; i++) wait(.10 + hash(i + CLK.t*7)*.35).then(()=>fly.burst('yuki', v3(lerp(-.46, .46, (i + hash(i*3 + CLK.t*11))/n), .772, Z_SHA + .775), 4, {wide:.05})); };
// くちばしで鈴緒を取り、体ごと引く。n 回
async function narasu(b, n = 2, {chikara = 1, ma = .50} = {}){
  b.face(.06, 0, 0, 9); await wait(.16); HIMO.grab(b); await wait(.26);
  for (let i = 0; i < n; i++){
    b.face(.34, 0, 0, 10); await wait(.26); b.face(-.62*chikara, 0, 0, 20); b.play('hop', {loop:false, fade:.06, speed:1.25}); await wait(.10); SND.suzu(i); yukiOchi(i ? 3 : 5); await wait(ma);
  }
  b.face(.10, 0, 0, 8); await wait(.12); HIMO.release(.35); b.play('idle', {fade:.2}); b.face(.38, 0, 0, 6); await wait(.42); b.face();
}
// 礼：つつく動きを、深い所で止めて戻す。d は深さ（動きの中の秒。.36 で会釈、.54 で深い礼）
async function ojigi(b, {d = .54, down = .46, hold = .26, up = .50, eye = 'shut'} = {}){
  const a = b.play('peck', {loop:false, fade:.18, speed:0}), e0 = b.eye; if (eye) wait(down*.55).then(()=>{ b.eye = eye; }); await tween(down, k=>{ a.time = d*k; }); await wait(hold); if (eye) b.eye = e0; await tween(up, k=>{ a.time = d*(1 - k); }); if (b.cur === 'peck') b.play('idle', {fade:.18});
}
/* 拍手：翼の先を前へ回して合わせる。HIRAKU 開いた形、AWASE 合わせた形。隣に鳥がいる側の翼（te.waki）は、体の脇から前へ出し、SEMAKU だけ開く */
const HIRAKU = [30, 2, 4, 10], SEMAKU = [5, -18, 3, 10], AWASE = [0, -50, 2, 8], hira = b=>b.te.map(t=>t.waki ? SEMAKU : HIRAKU);
const tonari = (b, l, r)=>{ b.te[0].waki = l; b.te[1].waki = r; };          // 隣に鳥がいるのは、左か、右か
// p は両方の翼の形。[左, 右] と分けてもいい
const te = (b, p, sec, k = 1, ease = smooth, which = [0, 1])=>{ const f = which.map(i=>{ const t = b.te[i], e = p[0].length ? p[i] : p; return [t, t.k < .01 ? e.slice() : t.p.slice(), t.k, e]; }); return tween(sec, q=>{ for (const [t, p0, k0, e] of f){ t.k = lerp(k0, k, q); t.p = p0.map((v, j)=>lerp(v, e[j], q)); } }, ease); };
const kamae = (b, sec = .36, which)=>te(b, hira(b), sec, 1, smooth, which);
async function utsu(b, {open = .20, shut = .085, oto = 1, which} = {}){ await te(b, hira(b), open, 1, smooth, which); await te(b, AWASE, shut, 1, t=>t*t, which); if (oto) SND.hakushu(b.s*oto); }
const orosu = (b, sec = .42, which = [0, 1])=>te(b, hira(b), sec, 0, smooth, which);
// 二礼二拍手一礼。一羽ずつ呼ぶ（連れの分は、少しずらして一緒に）。cut は、拍手の前に呼ぶ（カメラの切り替え）
async function nirei(b, {rei = {}, saigo = {}, ma = .12, uchi = .30, cut = null} = {}){
  await ojigi(b, rei); await wait(ma); await ojigi(b, rei); await wait(ma + .06); if (cut) cut(); await kamae(b); await te(b, AWASE, .22); await wait(.10); await utsu(b); await wait(uchi); await utsu(b); await wait(uchi + .14); await orosu(b); await wait(.05); await ojigi(b, Object.assign({d:.58, down:.60, hold:.62, up:.62}, saigo));
}
/* 二羽が並んで打つ：広げるのは外側の翼だけ。内側の翼は胸の前で待つ（内側を広げると、隣の鳥を突き抜ける。N、2026-12-31）。i は外側の翼（0 左、1 右） */
const HIROGE = [88, 60, 45, 70];
async function nirehane(b, i){
  const soto = [i], ake = [0, 1].map(j=>j === i ? HIROGE : AWASE); tonari(b, i !== 0, i !== 1);
  await te(b, ake, .42); await te(b, AWASE, .24, 1, smooth, soto); await wait(.14);
  for (let n = 0; n < 2; n++){ await te(b, HIROGE, .24, 1, smooth, soto); await wait(.05); await te(b, AWASE, .09, 1, t=>t*t, soto); if (!i) SND.hakushu(b.s*1.1); await wait(.32); }
  await wait(.10); await te(b, ake, .44, 0); tonari(b, false, false);
}
async function tobira(k = 1, sec = 1.05){ SND.to(k, sec/CLK.speed); const a = JIN.k || 0; await tween(sec, q=>{ JIN.k = lerp(a, k, q); JIN.open(JIN.k); }); }
// 明るさ。社の中にいる間だけ暗くし、戸が開くにつれて目が慣れる
const HIKARI = [[hemi, hemi.intensity], [key, key.intensity], [rim, rim.intensity]], akarusa = k=>{ for (const [l, v] of HIKARI) l.intensity = v*k; };
/* 箱ごし：戸の前から、箱の向こうの鳥を見る */
function hakogoshi({w = .205, x = .150, y = .372, tx = .012, ty = .150, tz = 1.04, yori = .05, sec = 5, fov = 46, oy = -.10} = {}){ const to = v3(tx, ty, Z_SHA + tz), p = v3(x, y, Z_SHA + .245); camCut({p, to, w, fov, oy}, {p:p.clone().lerp(to, yori), to, w, fov, oy}, sec); }
/* 鈴緒を引く所：手すりと柱の間から、横顔を撮る。引かれた縄・揺れる鈴・灯籠が一枚に入る */
// x を負にすると、反対側（向かって左）から撮る
function yokokara({x = .44, y = .34, z = .47, ty = .44, tz = .72, w = .16, sec = 5, yori = .05, fov = 63} = {}){ const to = v3(0, ty, Z_SHA + tz), p = v3(x, y, Z_SHA + z); camCut({p, to, w, fov}, {p:p.clone().lerp(to, yori), to, w, fov}, sec); }
/* 社の中から：戸が開くと、外に鳥がいる。三方の上を越えて、戸の外まで寄る */
async function uchikara({w = .225, x = .122, y = .400, ty = .165, tz = 1.14, z = .300, fov = 50, sec = 3.0, oy = -.135} = {}){
  JIN.naka(1); akarusa(.34); camCut({p:v3(.012, .400, Z_SHA - .232), to:v3(0, .265, Z_SHA + 1.05), w:0, fov:58, oy:-.06}, {p:v3(x, y, Z_SHA + z), to:v3(0, ty, Z_SHA + tz), w, fov, oy}, sec); SND.toku(true); await wait(.30); tween(1.5, k=>akarusa(lerp(.34, 1, k))); await tobira(1, 1.15);
}
/* 拍手と最後の礼：賽銭箱の手前まで出て、鳥を足もとまで入れる。z は鳥の立つ所（社から） */
function temae(z = 1.20, {x = .13, y = .285, d = .48, ty = .125, w = .165, fov = 45, sec = 6, yori = .07} = {}){ const to = v3(0, ty, Z_SHA + z), p = v3(x, y, Z_SHA + z - d); camCut({p, to, w, fov}, {p:p.clone().lerp(to, yori), to, w, fov}, sec); }
/* 返事：奥の灯りがふくらみ、金の紙がこぼれる。鳥たちは顔を上げる */
async function henji(c){
  SND.rin(); SND.toku(false); for (const b of minna(c)){ b.play('idle'); b.face(.34, 0, 0, 5); } for (let i = 0; i < 4; i++) wait(i*.16).then(()=>fly.burst('kin', v3(lerp(-.12, .12, hash(i + 4)), .50 - i*.02, Z_SHA + .66), 8, {wide:.15, vz:.55, up:.10, size:.62}));
  await tween(1.25, (_, k)=>{ JIN.fuku = Math.sin(k*Math.PI); JIN.open(JIN.k); }); JIN.fuku = 0; JIN.open(JIN.k); await wait(.12); for (const b of minna(c)) b.face();
}
const soto = ()=>{ camBack(-1); JIN.naka(0); akarusa(1); };                   // 外の絵に戻る。くじを引き終わるまで、社の前から動かない

/* =====================================================================
   道
   ===================================================================== */
const ikuMichi = (b, o = {})=>b.go(POS.mae(b.s, o.x || 0), Object.assign({yaw:Math.PI}, o));                                       // 受け渡しの所から、社の前まで
const kaeriMichi = (b, x = 0, o = {})=>b.go(v3(x, 0, MARK.z + (o.z || 0)), Object.assign({yaw:0}, o));
const susumi = (b, k)=>made(()=>b.pos.z <= lerp(MARK.z, POS.mae(b.s).z, k));                                                       // 道の k まで来るのを待つ
async function agaru(b, sec = .48, x = 0){ await b.hop(POS.hako(b.s, x), {sec, yaw:Math.PI, big:true}); b.play('idle'); }          // 箱の上へ
const sagaru = async (b, sec = .50, x = 0)=>{ await b.hop(POS.ogamu(b.s, x), {sec, yaw:Math.PI, big:true}); b.play('idle'); };       // 前を向いたまま、拝む所へ下りる
// 拝む所 → 箱 → 鈴緒の脇 → 戸の前 → 中
async function hairu(b, sec = .40, x = 0){ await b.hop(v3(.10, Y_HAKO, Z_SHA + .80), {sec:sec*1.15, yaw:Math.PI - .15, big:true}); await b.hop(POS.yoko(b.s), {sec, yaw:Math.PI + .35}); await b.hop(POS.en(b.s, x), {sec, yaw:Math.PI}); b.play('idle'); }
// くじを一枚、くちばしで引き抜いて、戸の前まで下がる
async function toru(b, sec = 1){ await b.hop(POS.naka(b.s), {sec:.36*sec}); b.play('peck', {loop:false, fade:.10, speed:1.35/sec}); await wait(.40*sec); SND.kami(0); await wait(.18*sec); kuwae(b); await wait(.28*sec); b.play('idle', {fade:.2}); await wait(.16*sec); await b.hop(POS.en(b.s), {sec:.38*sec}); b.play('idle'); }
// 振り向いて、くじを見せる
async function miseru(b, ma = .55, yaw = .50){ await b.turn(yaw, .42); b.face(.12, 0, 0, 6); await wait(ma); b.face(); }
// 戸の前 → 鈴緒の脇 → 箱 → 地面
async function oriru(b, sec = .42, x = .10, simeru = true){ await b.hop(POS.yoko(b.s), {sec, yaw:.30}); await b.hop(v3(x, Y_HAKO, Z_SHA + .81), {sec, yaw:0}); if (simeru) tobira(0, 1.0); await b.hop(v3(x*.7, 0, Z_SHA + .94 + .25*b.s), {sec:sec*1.2, yaw:0, big:true}); b.play('idle'); }

/* ---- しぐさ ---- */
async function unazuku(b, n = 1, sec = .17){ for (let i = 0; i < n; i++){ b.face(-.42, b.look.ty, 0, 15); await wait(sec); b.face(.10, b.look.ty, 0, 12); await wait(sec); } b.face(0, 0, 0); }
const minna = c=>[c.b, ...c.mates];
// その場で高く跳ぶ
async function haneru(b, h = .10, sec = .46){ const y = b.pos.y; b.play('hop_big', {loop:false, fade:.04, speed:CLIP.hop_big.duration/sec}); await tween(sec, (_, k)=>{ b.g.position.y = y + Math.sin(k*Math.PI)*h; }); b.g.position.y = y; b.ashioto(); }
// 体を傾ける（p 前へ＋、r 横）。鳥の足もとが軸
const katamuku = (b, p, r = 0, sec = .2, ease = smooth)=>{ const m = b.m.rotation, p0 = m.x, r0 = m.z; return tween(sec, k=>{ m.x = lerp(p0, p, k); m.z = lerp(r0, r, k); }, ease); };
/* 鈴緒に飛びついて、ぶら下がる（ゆき）。鳥の場所は、縄が決める */
async function burasagaru(b, {s = .300, sec = 1.9, furi = 1.15} = {}){
  const p = b.pos.clone(); b.play('hop_big', {loop:false, fade:.04, speed:1.2}); b.face(.45, 0, 0, 14); const y1 = HIMO.TOP.y - s - .1888*b.s; await tween(.24, (_, k)=>{ b.g.position.y = lerp(p.y, y1, 1 - (1 - k)*(1 - k)); });
  HIMO.tsuru(b, s); b.eye = 'yarare'; b.play('flying', {fade:.12, speed:1.5}); katamuku(b, -.42, 0, .25); HIMO.push(.25, -furi); SND.suzu(0); yukiOchi(6); await wait(sec*.34); SND.suzu(1); yukiOchi(3); HIMO.push(-.3, -furi*.4); await wait(sec*.38); SND.suzu(2); await wait(sec*.28 - .12); b.play('idle', {fade:.12}); await wait(.12);
  HIMO.tsuru(null); const a = b.pos.clone(); b.eye = null; katamuku(b, 0, 0, .3); b.play('hop', {loop:false, fade:.06, speed:1.2}); await tween(.30, (_, k)=>b.g.position.set(lerp(a.x, p.x, k), lerp(a.y, p.y, k*k), lerp(a.z, p.z, k))); b.ashioto(1.4); b.face(0, 0, 0, 9); b.play('sit', {fade:.10});
}
/* 引きずってきた紙を放す。前の端が、床へ倒れる */
function oku(sec = .22){ hanasu(); SND.kami(1); const g = kuji.g, p = g.position.clone(), q = g.quaternion.clone(), y = v3(0, 1, 0).applyQuaternion(q); y.y = 0; y.normalize(); const x = v3(1, 0, 0).applyQuaternion(q); x.y = 0; x.normalize(); const e = new QT().setFromRotationMatrix(new M4().makeBasis(x, y, v3().crossVectors(x, y))), h = .030; return tween(sec, (_, k)=>{ const m = k*k*.055; g.position.set(p.x - y.x*m, lerp(p.y, h, k*k), p.z - y.z*m); g.quaternion.slerpQuaternions(q, e, k*k); }); }
/* 踏んばる：足をすべらせながら引く。紙は動かない */
async function funbaru(b, n = 3){ const e = b.eye; b.eye = 'yarare'; for (let i = 0; i < n; i++){ SND.kami(1); b.face(.10, 0, i%2 ? .22 : -.22, 16); await katamuku(b, -.30, i%2 ? .07 : -.07, .13, easeOut); await wait(.10); await katamuku(b, -.06, 0, .12); } katamuku(b, 0, 0, .12); b.eye = e; b.face(0, 0, 0, 10); }
