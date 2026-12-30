/* =====================================================================
   所作の部品：五羽の台本（48_tori.js）は、これを組み合わせて書く
   ===================================================================== */
const MARK = v3(0, 0, 1.30), ROPE = Z_SHA + .640, KUJI_Z = Z_SHA - .10;       // 受け渡しの場所・鈴緒・社の中のくじ
const coin = makeCoin(), kuji = new Kuji(), KS = .5;                         // KS：くわえている時の、くじの大きさ

/* 鳥が立つ所は、くちばしの届く長さ（.111 × 大きさ）で決まる */
const POS = {
  mae: (s, x = 0)=>v3(x, 0, Z_SHA + .91 + .035 + .111*s),                    // 賽銭箱の前
  hako:(s, x = 0)=>v3(x, .176, ROPE + .111*s + .016),                        // 箱の上。くちばしが鈴緒に届く
  yoko:(s, x = .13)=>v3(x, .222, ROPE - .10),                                // 縁の上、鈴緒の脇
  en:  (s, x = 0)=>v3(x, .222, Z_SHA + .34),                                 // 縁の上、戸の前
  naka:s=>v3(0, .222, KUJI_Z + .07 + .111*s),                                // 社の中。くちばしがくじに届く
};

/* ---- 五円玉 ---- */
const COIN_AT = s=>v3(0, .066 + .02*s, MARK.z + .20);
async function coinCome(s){
  const to = COIN_AT(s), a = fromScreen(0, -1.25, camera.position.distanceTo(to)); scene.add(coin); coin.scale.setScalar(1); coin.position.copy(a); coin.visible = true; coin.userData.idle = 0; SND.coin(0);
  await tween(.75, k=>{ coin.position.lerpVectors(a, to, k); coin.rotation.set(0, (1 - k)*5.2, 0); }, easeOut); coin.userData.idle = 1;
}
onTick(()=>{ if (coin.userData.idle){ coin.rotation.y = Math.sin(CLK.t*1.5)*.34; coin.position.y += Math.cos(CLK.t*2.1)*.00016; } });
// くちばしに穴を通す
const HOOK = {p:v3(0, -.0055, -.012), q:new QT()};
async function hook(b, sec = .24){
  coin.userData.idle = 0; b.tip.attach(coin); const p = coin.position.clone(), q = coin.quaternion.clone(), s = coin.scale.x, u = 1/b.s, h = HOOK.p.clone().multiplyScalar(u);
  await tween(sec, k=>{ coin.position.lerpVectors(p, h, k); coin.quaternion.slerpQuaternions(q, HOOK.q, k); coin.scale.setScalar(lerp(s, u, k)); }); SND.coin(1);
}
// 放る：今いる所から to へ、弧を描いて回りながら
async function toss(to, {sec = .34, up = .10, spin = 9} = {}){
  coin.userData.idle = 0; scene.attach(coin); const a = coin.position.clone(), e = coin.rotation.clone(), s = coin.scale.x; await tween(sec, (_, k)=>{ coin.position.lerpVectors(a, to, k); coin.position.y += Math.sin(k*Math.PI)*up; coin.rotation.set(e.x + k*spin, e.y, e.z); coin.scale.setScalar(lerp(s, 1, k)); });
}
async function saisen(b){
  b.face(.45, 0, 0, 14); await wait(.16); b.face(-.35, 0, 0, 22); await toss(v3(0, .172, Z_SHA + .80), {sec:.36, up:.12}); coin.visible = false; SND.saisen(); await wait(.16); b.face();
}

/* ---- 鈴と戸 ---- */
async function suzu(b, n = 1, side = 1){
  for (let i = 0; i < n; i++){ b.face(.30, 0, 0, 14); await wait(.15); b.face(-.75, 0, 0, 20); JIN.swing.v -= 3.4; JIN.swing.w += 1.7*side*(i%2 ? -1 : 1); SND.suzu(i); await wait(.40); }
  b.face(.35, 0, 0, 8); await wait(.22); b.face();
}
async function tobira(k = 1, sec = .62){ SND.to(k); const a = JIN.k || 0; await tween(sec, q=>{ JIN.k = lerp(a, k, q); JIN.open(JIN.k); }); }

/* ---- くじ：くわえる・引きずる・二羽で持つ ---- */
const HOLD = {mode:null, a:null, b:null, sag:0, k:1};
function kuwae(b, scale = KS){                                                // 一羽が横にくわえる
  HOLD.mode = 'one'; HOLD.a = b; kuji.set(1); kuji.g.visible = true; b.tip.add(kuji.g); kuji.g.position.set(0, -.0165/b.s, -.013/b.s);   // 上の縁をくわえる。目を隠さない
  kuji.g.quaternion.identity(); kuji.g.scale.setScalar(scale/b.s); kuji.flip = Math.PI;
}
function futari(a, b){ HOLD.mode = 'two'; HOLD.a = a; HOLD.b = b; HOLD.sag = 0; scene.attach(kuji.g); }           // 二羽が両端を持つ
function hiki(b, fold = .60){ HOLD.mode = 'drag'; HOLD.a = b; kuji.flip = 0; kuji.set(fold); kuji.g.visible = true; scene.attach(kuji.g); kuji.g.scale.setScalar(1); }   // 大きすぎて引きずる
function hanasu(){ HOLD.mode = null; scene.attach(kuji.g); if (kuji.flip < 1){ kuji.g.quaternion.multiply(new QT().setFromAxisAngle(_y.set(0, 1, 0), Math.PI)); kuji.flip = Math.PI; } }   // 見た目はそのままで、裏向きの数え方にそろえる
const _a = v3(), _b = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new M4();
onTick(()=>{
  if (HOLD.mode === 'two'){                                                   // 両端のくちばしの間に張る
    HOLD.a.tip.getWorldPosition(_a); HOLD.b.tip.getWorldPosition(_b); if (_a.x > _b.x) [_a.x, _b.x, _a.y, _b.y, _a.z, _b.z] = [_b.x, _a.x, _b.y, _a.y, _b.z, _a.z];
    _x.subVectors(_b, _a); const L = Math.max(.02, _x.length()); _x.normalize(); _z.set(0, 0, 1).addScaledVector(_x, -_x.z).normalize(); _y.crossVectors(_z, _x); _m.makeBasis(_x, _y, _z); kuji.g.quaternion.setFromRotationMatrix(_m); kuji.g.position.addVectors(_a, _b).multiplyScalar(.5); kuji.g.position.y -= .026; kuji.g.position.z -= .012; kuji.g.scale.set(clamp((L + .05)/PW, .3, 1.25), KS*1.5, KS*1.5);
  } else if (HOLD.mode === 'drag'){                                           // 前の端はくちばし、後ろの端は床
    const len = Math.cos((1.6 + 87*kuji.fold)*DEG)*PH, b = HOLD.a; b.tip.getWorldPosition(_a); const h = Math.min(_a.y - b.floor - .006, len*.96), run = Math.sqrt(len*len - h*h), f = b.yaw; _b.set(_a.x + Math.sin(f)*run, _a.y - h, _a.z + Math.cos(f)*run);
    _y.subVectors(_a, _b).normalize(); _x.set(Math.cos(f), 0, -Math.sin(f)); _z.crossVectors(_x, _y).normalize(); _m.makeBasis(_x, _y, _z); kuji.g.quaternion.setFromRotationMatrix(_m); kuji.g.position.addVectors(_a, _b).multiplyScalar(.5); kuji.g.position.y += .006;
  }
});

/* ---- 道 ---- */
// 受け渡しの所から、社の前まで
const ikuMichi = (b, o = {})=>b.go(POS.mae(b.s, o.x || 0), Object.assign({yaw:Math.PI}, o));
// 箱に乗る → 鈴緒の脇 → 縁
async function agaru(b, sec = .36){ await b.hop(POS.hako(b.s), {sec, yaw:Math.PI, big:true}); b.play('idle'); }
async function enHe(b, sec = .30, x = 0){ await b.hop(POS.yoko(b.s), {sec, yaw:Math.PI + .5}); JIN.swing.w -= .5; await b.hop(POS.en(b.s, x), {sec, yaw:Math.PI}); b.play('idle'); }
// 縁 → 箱の上 → 地面
async function oriru(b, sec = .30, x = .06){ await b.hop(POS.yoko(b.s), {sec, yaw:.3}); JIN.swing.w += .5; await b.hop(POS.hako(b.s, x), {sec, yaw:0}); await b.hop(POS.mae(b.s, x), {sec:sec*1.1, yaw:0}); }
const kaeriMichi = (b, x = 0, o = {})=>b.go(v3(x, 0, MARK.z + (o.z || 0)), Object.assign({yaw:0}, o));

/* ---- 目つきと、しぐさ ---- */
async function unazuku(b, n = 1){ for (let i = 0; i < n; i++){ b.face(-.45, b.look.ty, 0, 18); await wait(.13); b.face(.10, b.look.ty, 0, 14); await wait(.13); } b.face(0, 0, 0); }
const minna = c=>[c.b, ...c.mates];
