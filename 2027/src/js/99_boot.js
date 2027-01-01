/* =====================================================================
   毎フレームと起動
   ===================================================================== */
// いまのカメラと舞台で一枚描く
function paint(aspect){
  camApply(aspect); kakageru(); sky.position.copy(camera.position); snowfall.u.uO.value.copy(camera.position).addScaledVector(camera.getWorldDirection(_p), 2.6); snowfall.u.uH.value = renderer.domElement.height;
  aimKey(_r.set(CAM.at.x, Math.min(CAM.at.y, .9), CAM.at.z - .7)); renderer.render(scene, camera);
}
function frame(dt, draw = true){ const d = dt*CLK.speed; tickClock(d); for (const f of ticks) f(d); if (draw) paint(); else { camApply(); kakageru(); } }
/* 重い端末では、画素の細かさを二段まで落とす。落としても速くならない時（省電力で 30 コマに抑えられているなど）は、戻してやめる */
const omosa = {v:[], sum:0, prev:0, done:false};
function hakaru(ms){
  if (omosa.done || Q.has('dpr')) return; omosa.sum += ms; if (omosa.v.push(ms) < 80 && (omosa.sum < 2600 || omosa.v.length < 9)) return;
  const a = omosa.v.sort((p, q)=>p - q)[omosa.v.length >> 1], set = v=>{ dpr = v; renderer.setPixelRatio(v); fit(); }; omosa.v = []; omosa.sum = 0;   // 真ん中の値で見る。一度きりの引っかかりには動じない
  if (omosa.prev && a > omosa.prev*.93){ omosa.done = true; set(Math.min(DPR, dpr + .4)); return; }
  omosa.prev = 0; if (a > 27 && dpr > 1.25){ omosa.prev = a; set(Math.max(1.2, dpr - .4)); }
}
const STEP = Q.has('step');
let DAY = today();
const saita = ()=>IWAI.mankai.saki(SAVE.sorotta && !!SAVE.iwai.mi && SAVE.iwai.k === 'mankai');       // 満開を見た日は、開き直しても咲いている
// 日付が変わったら、また引ける。枝の前で何かを押した時と、枝の前へ戻った時にも見る（0 時の直後に、きのうの札のまま演目を始めると、きょうのくじが無くて止まる）
function asa(){ if (document.hidden || STATE !== 'home' || today() === DAY) return; DAY = today(); for (const id of IDS) fuda(id, false); saita(); UI.home(true); }
async function boot(){
  KOE.shitaku();                                            // 待たない。間に合わなくても、鳴かないだけで始められる
  await Promise.race([new Promise(r=>setTimeout(r, 3000)), Promise.all(['500 40px Miku', '800 40px Miku'].map(f=>document.fonts.load(f, '鳥').catch(()=>{})))]);      // 返事が来なくても三秒で先へ進む（待ち続けると、読み込み中のまま止まる）
  await Promise.all([loadBirds(), loadKao(), loadLogo()]); buildJinja(); buildMori(); buildEda(); fit(); UI.init();
  for (const id of IDS){ const b = HOME[id] = hatch(id), P = EDA.perch[id]; b.air = true; b.set(P.p, P.yaw); }
  const log = SAVE.log; for (const r of log.slice(-EDA.slots.length)) if (r.tied) musubu(r); yokeru(); for (const id of IDS) fuda(id, false); saita();
  document.addEventListener('visibilitychange', ()=>{ if (!document.hidden && SAVE.hoka) location.reload(); else asa(); }); setInterval(asa, 1000);      // 別のタブで引いていたら、開き直して読む（こちらの古い記録で上書きしない）
  canvas.addEventListener('webglcontextlost', e=>{ e.preventDefault(); setTimeout(()=>{ if (renderer.getContext().isContextLost()) location.reload(); }, 3000); }); canvas.addEventListener('webglcontextrestored', ()=>location.reload());   // 描画が落ちたら開き直す（戻る合図が来ない時も、三秒で）。引いたくじは残っている
  ieHe(); frame(0); renderer.compile(scene, camera);
  // 読み込み中の画面は、三枚続けて描けてから消す（最初の一枚のあとにも一度詰まる。その前に消し始めると、消えかけで止まる）。消えたら中身も外す
  let mai = 3; const akeru = ()=>{ $('veil').classList.add('off'); setTimeout(()=>$('veil').replaceChildren(), 1000); setTimeout(KYOKU.shitaku, 900); }; if (STEP) akeru();
  let last = performance.now(); const loop = now=>{ requestAnimationFrame(loop); const ms = now - last; last = now; if (document.hidden) return; hakaru(ms); frame(Math.min(.05, ms/1000)); if (mai && !--mai) akeru(); };
  if (!STEP) requestAnimationFrame(loop);
}
window.__g = {SND, KYOKU, KOE, SUI, HIMO, UI, draw, drawKuji, drawUra, Kuji, kuji, coin, makeKnot, fly, UN, IDS, BIRDS, fit, today, Bird, hatch, tween, wait, scene, camera, renderer, CAM, GA, SHOT, CLK, birds, HOME, EDA, JIN, SAVE, SCRIPT, THREE, HOLD, POS, MARK, camSet, camGo, frame, paint, key, hemi, rim, v3, fromScreen, onScreen, erabu, touched, musubiHe, openPhoto, closePhoto, shoot, shootIwai, iwau, iwaiOwari, IWAI, erabuEnmoku, sugata, goon, yamaon, skyU, musubu, musubi, fuda, photoShot, kekkaShot, kuwae, camApply, hakaru,
  get state(){ return STATE; }, get mai(){ return MAI; }, get now(){ return NOW; }, get waiting(){ return !!TAP; },
  // 時計だけ進めて、最後の一枚だけ描く
  async step(sec, dt = 1/30){ const n = Math.max(1, Math.round(sec/dt)); for (let i = 1; i <= n; i++){ frame(dt, i === n); await new Promise(r=>{ const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }};
window.__ready = boot().then(()=>true, e=>{ console.error(e); $('veil').textContent = FUMI.error; throw e; });
}
