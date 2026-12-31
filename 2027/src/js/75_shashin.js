/* =====================================================================
   画像：1080 × 1350。くじが右、鳥が左。画面と同じ舞台を、画像用の構図で一枚だけ描く
   ===================================================================== */
const PHOTO = {W:1080, H:1350, url:null, file:null};
// 焼く紙。取れない端末では、舞台を動かす前にここでやめる
const shiro = ()=>{ const cv = document.createElement('canvas'); cv.width = PHOTO.W; cv.height = PHOTO.H; const x = cv.getContext('2d'); if (!x) throw new Error('canvas'); return [cv, x]; };
// 鳥の姿は、運勢ごとに決めた一瞬
const POSE = {大吉:['sing_hop', .62], 中吉:['sing', .70], 小吉:['idle', .5], 吉:['idle', .3], 末吉:['sit', 1.0], 凶:['idle', .3]};
function photoShot(c){
  const s = c.b.s, n = c.mates.length, w = n === 2 ? 1.10 : n === 1 ? .90 : c.id === 'shimaenaga' ? .575 : lerp(.545, .60*s, .6);      // w：画像の横幅に収まる広さ。小さい鳥は、寄って大きさの差を縮める
  return {cam:{at:v3(0, 0, MARK.z), w, h:0, yaw:0, el:.03, oy:-.335, ox:-.281}, ga:{x:.425, y:.05, h:.872, rate:.40, tilt:-.022}};
}
function shoot(c){
  const [cv, x] = shiro();
  const un = c.id === 'uso' ? DAIKICHI : c.un, name = UN[un].name, keep = {ga:Object.assign({}, GA), cam:Object.assign({}, CAM, {at:CAM.at.clone()})}, all = minna(c), n = all.length;
  const pose = all.map(b=>({b, p:b.pos.clone(), yaw:b.yaw, look:Object.assign({}, b.look), tj:b.tj.map(t=>t.k)}));
  /* 並べて、決めた姿にする */
  const ena = c.id === 'shimaenaga', X = n === 3 ? [.004, -.122, .128] : n === 2 ? [-.088, .088] : [ena ? .045 : 0], Yf = n === 3 ? [.150, 0, 0] : [0, 0], Zf = n === 3 ? [-.09, .03, .02] : [0, 0];   // 三羽は、真ん中が後ろで跳んでいる。前の二羽は、向かい合う側の翼をたたむ
  all.forEach((b, i)=>{ b.mix.stopAllAction(); b.acts.clear(); b.blend.clear(); const [clip, t] = n === 3 && !i ? ['hop_big', .20] : POSE[name], a = b.mix.clipAction(CLIP[clip]); a.reset(); a.setEffectiveWeight(1); a.timeScale = 1; a.play(); b.mix.setTime(t + i*.09); b.yomu(); const y = YOSU[name], f = y.f || [0, 0, 0]; b.set(v3(X[i], Yf[i] || 0, MARK.z + (Zf[i] || 0)), n === 1 ? (ena ? .80 : .24) : n === 2 ? [.16, .02][i] : [.05, .26, -.12][i]); Object.assign(b.look, {p:f[0], y:n === 1 ? (ena ? -.55 : -.10) : 0, r:f[2]*(i%2 ? -1 : 1), tp:f[0], ty:0, tr:0}); b.tj.forEach((t, j)=>{ t.k = n > 1 && (j ? X[i] > .05 : X[i] < -.05) ? 1 : 0; }); const eye = b.eye; b.eye = c.id === 'uso' ? 'cool' : (y.eye || 'open'); b.tick(0); b.eye = eye; });
  const yose = [...IDS.filter(id=>HOME[id] !== c.b).map(id=>HOME[id].g), ...IDS.map(id=>EDA.tags[id]), JIN.gaku]; for (const o of yose) o.visible = false;      // 上に切れて写るので、ほかの鳥と名札は隠す。鳥居の額は、左上のロゴと重なるので外す
  const {cam, ga} = photoShot(c); camSet(cam); CAM.sway = 0; Object.assign(GA, ga, {sway:0, k:1, on:true});
  renderer.setPixelRatio(1); renderer.setSize(PHOTO.W, PHOTO.H, false); camApply(PHOTO.W/PHOTO.H);
  const back = un === DAIKICHI ? fly.still('kin', i=>{ const d = CAM.d*lerp(.72, 1.35, hash(i*7 + 5)); return {p:fromScreen(lerp(-.97, -.02, hash(i*7 + 6)), lerp(-.42, .95, (i + hash(i*7 + 8))/26), d), s:CAM.d*.62}; }, 26) : null;   // 大吉の紙吹雪
  paint(PHOTO.W/PHOTO.H); if (back) back();
  x.drawImage(canvas, 0, 0); photoText(x);
  /* 元に戻す */
  for (const o of yose) o.visible = true;
  renderer.setPixelRatio(dpr); fit(); Object.assign(GA, keep.ga); const {at, ...rest} = keep.cam; CAM.at.copy(at); Object.assign(CAM, rest); for (const {b, p, yaw, look, tj} of pose){ b.set(p, yaw); Object.assign(b.look, look); b.tj.forEach((t, j)=>{ t.k = tj[j]; }); b.mix.stopAllAction(); b.yomu(); b.acts.clear(); b.blend.clear(); const y = YOSU[name]; b.play(y.clip, {fade:0}); }
  paint(); return cv;
}
// N のロゴ。地は敷かず、後ろの絵が透ける（N）。LOGO はタイトル、LOGO_FUTO は白い縁の太い物（画像。朱の鳥居に重なっても読める）
const LOGO = new Image(), LOGO_FUTO = new Image(), loadLogo = ()=>Promise.all([[LOGO, DATA.logo], [LOGO_FUTO, DATA.logoFuto]].map(([i, s])=>new Promise((r, e)=>{ i.onload = r; i.onerror = e; i.src = 'data:image/png;base64,' + s; })));
// 左上にロゴ、左下に ©
function photoText(x, L = 36, S = 236){
  x.imageSmoothingQuality = 'high'; x.drawImage(LOGO_FUTO, L, L, S, S); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = '#fffdf8'; x.fillStyle = '#352a44'; x.font = '800 26px Miku'; x.lineWidth = 8; x.strokeText(FUMI.credit, 44, PHOTO.H - 45); x.fillText(FUMI.credit, 44, PHOTO.H - 45);
}
const kotoba = c=>{ const t = c.id !== 'uso' ? FUMI.share.text : c.naosu ? FUMI.share.uso : FUMI.share.honto; return t.replace('{bird}', BIRDS[c.id].name).replace('{rank}', UN[c.un].name); };
function openPhoto(){
  const c = NOW, w = STATE === 'iwai' && MAI; if (!w && (!c || STATE !== 'result')) return; let cv; try { cv = w ? shootIwai() : shoot(c); } catch (e) { console.error(e); return; } STATE = 'photo'; const url = cv.toDataURL('image/jpeg', .93), bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  let file = null; try { file = new File([u8], `torimikuji-${w ? HARE.day + '-' + w : c.rec.day + '-' + c.id}.jpg`, {type:'image/jpeg'}); } catch (e) {} PHOTO.file = file; PHOTO.url = url; PHOTO.text = w ? enmokuBun() : kotoba(c); UI.photo(url);
}
function closePhoto(){ if (STATE !== 'photo') return; STATE = MAI ? 'iwai' : 'result'; UI.photo(null); }
async function kyoyu(){
  const d = {files:[PHOTO.file], text:PHOTO.text}; if (/^https?:$/.test(location.protocol)) d.text += '\n' + location.href.split(/[?#]/)[0];
  try { await navigator.share(d); } catch (e) { if (e && e.name !== 'AbortError' && e.name !== 'InvalidStateError') hozon(); }
}
function hozon(){ const a = document.createElement('a'); a.href = PHOTO.url; a.download = PHOTO.file ? PHOTO.file.name : 'torimikuji.jpg'; document.body.append(a); a.click(); a.remove(); }
