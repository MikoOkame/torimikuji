/* =====================================================================
   画面の文とボタン
   ===================================================================== */
const UI = (()=>{
  const B = FUMI.button, coarse = matchMedia('(pointer:coarse)').matches, hits = {};
  const off = (el, v)=>el.classList.toggle('off', v);
  function init(){
    $('title').textContent = FUMI.title; const r = document.createElement('small'); r.textContent = FUMI.roma; $('title').append(r); r.lang = 'en';
    for (const id of IDS){ const b = document.createElement('button'); b.setAttribute('aria-label', BIRDS[id].name); b.onclick = ()=>erabu(id); $('hits').append(b); hits[id] = b; }
    $('touch').onclick = touched; $('bTie').onclick = ()=>{ SND.init(); musubiHe(); }; $('bImg').onclick = openPhoto; $('bImg').textContent = B.image; $('bClose').textContent = B.close; $('bClose').onclick = closePhoto; $('hold').textContent = B.hold; $('hold').hidden = !coarse;
    const snd = ()=>{ $('snd').textContent = `${B.sound} ${SAVE.snd ? 'ON' : 'OFF'}`; $('snd').setAttribute('aria-pressed', !!SAVE.snd); }; $('snd').onclick = ()=>{ SAVE.snd = SAVE.snd ? 0 : 1; SND.init(); snd(); if (SAVE.snd) setTimeout(()=>SND.coin(1), 60); }; snd();
    const mizu = ()=>{ $('mizu').textContent = `${B.mizu} ${SAVE.mizu ? 'ON' : 'OFF'}`; $('mizu').setAttribute('aria-pressed', !!SAVE.mizu); }; $('mizu').hidden = !SUISAI.can; $('mizu').onclick = ()=>{ SAVE.mizu = SAVE.mizu ? 0 : 1; SUISAI.set(SAVE.mizu); mizu(); }; mizu(); SUISAI.set(SAVE.mizu, true);
    addEventListener('pointerdown', ()=>SND.init(), {passive:true}); for (const e of ['gesturestart', 'contextmenu']) document.addEventListener(e, v=>{ if (v.target.id !== 'shot') v.preventDefault(); });
  }
  const say = t=>{ if (t) $('say').textContent = t; off($('say'), !t); };
  function home(on){ onoff(true); off($('title'), !on); off($('hits'), !on); $('touch').hidden = on; say(on ? (IDS.every(id=>SAVE.of(id)) ? FUMI.say.done : FUMI.say.pick) : null); if (on) layout(); }
  const onoff = on=>off($('sw'), !on);
  function acts(on, c){ $('touch').hidden = on; if (on) $('bTie').textContent = c.again && c.rec.tied ? B.again : B.tie; off($('acts'), !on); }
  function photo(url){
    $('photo').hidden = !url; if (!url){ $('shot').removeAttribute('src'); return; } $('shot').src = url; $('shot').alt = PHOTO.text;
    let can = false; try { can = coarse && PHOTO.file && navigator.canShare && navigator.canShare({files:[PHOTO.file]}); } catch (e) {} $('bShare').textContent = can ? B.share : B.save; $('bShare').onclick = can ? kyoyu : hozon;
  }
  // 鳥と名札に、見えないボタンを重ねる
  function place(){ camApply(); for (const id of IDS){ const P = EDA.perch[id], s = BIRDS[id].s, a = onScreen(P.p.clone().add(v3(0, .27*s, 0))), t = EDA.tags[id], b = onScreen(t.position.clone().add(v3(0, t.userData.bottom - .01, 0))), w = Math.max(56, Math.abs(onScreen(P.p.clone().add(v3(.13*s, 0, 0))).x - a.x)*2), e = hits[id].style; e.left = a.x + 'px'; e.top = (a.y + b.y)/2 + 'px'; e.width = w + 'px'; e.height = Math.max(56, b.y - a.y) + 'px'; } }
  return {init, say, home, acts, photo, place, onoff};
})();
function layout(){
  if (!EDA.g) return; if (STATE === 'home'){ camSet(SHOT.home); UI.place(); }
  else if ((STATE === 'result' || STATE === 'photo') && NOW && kuji.fold < .01){ const {cam, ga} = kekkaShot(NOW); CAM.tw = null; camSet(cam); Object.assign(GA, ga); }
}
