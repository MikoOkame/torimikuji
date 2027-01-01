/* =====================================================================
   画面の文とボタン
   ===================================================================== */
const UI = (()=>{
  const B = FUMI.button, coarse = matchMedia('(pointer:coarse)').matches, hits = {};
  const off = (el, v)=>el.classList.toggle('off', v);
  function init(){
    LOGO.alt = FUMI.title; $('title').append(LOGO); const r = document.createElement('small'); r.textContent = FUMI.roma; $('title').append(r); r.lang = 'en'; $('cr').textContent = FUMI.credit;
    for (const id of IDS){ const b = document.createElement('button'); b.setAttribute('aria-label', `${BIRDS[id].name}（${BIRDS[id].shu}）`); b.onclick = ()=>erabu(id); $('hits').append(b); hits[id] = b; }
    $('touch').onclick = touched; $('bTie').onclick = ()=>{ SND.init(); STATE === 'iwai' ? iwaiOwari() : musubiHe(); }; $('mou').onclick = ()=>{ SND.init(); asa(); if (STATE === 'home' && SAVE.sorotta) iwau(); }; $('bImg').onclick = openPhoto; $('bImg').textContent = B.image; $('bClose').textContent = B.close; $('bClose').onclick = closePhoto; $('hold').textContent = B.hold; $('hold').hidden = !coarse;
    const snd = ()=>{ $('snd').textContent = `${B.sound} ${SAVE.snd ? 'ON' : 'OFF'}`; $('snd').setAttribute('aria-pressed', !!SAVE.snd); }; $('snd').onclick = ()=>{ SAVE.snd = SAVE.snd ? 0 : 1; SND.init(); snd(); if (SAVE.snd) setTimeout(()=>SND.coin(1), 60); }; snd();
    $('haya').onclick = ()=>{ HAYA = !HAYA; haya(); };
    addEventListener('pointerdown', ()=>SND.init(), {passive:true}); for (const e of ['gesturestart', 'contextmenu']) document.addEventListener(e, v=>{ if (v.target.id !== 'shot') v.preventDefault(); });
  }
  const say = t=>{ if (t) $('say').textContent = t; off($('say'), !t); copy(); };
  const copy = ()=>off($('cr'), ['say', 'acts'].every(i=>$(i).classList.contains('off')));       // 下の端の ©。文かボタンの出ている画面に出し、鳥の芝居の間は引っこめる
  function home(on){ onoff(true); haya(); off($('title'), !on); off($('hits'), !on); $('touch').hidden = on; const all = on && SAVE.sorotta; say(on ? (all ? FUMI.say.done : FUMI.say.pick) : null); if (all) $('mou').textContent = enmokuMei(); off($('mou'), !all); if (on) layout(); }        // 五羽とも結んだ日は、きょうの演目の札が出て、もう一度見られる
  const haya = ()=>{ $('haya').textContent = `${B.fast} ${HAYA ? 'ON' : 'OFF'}`; $('haya').setAttribute('aria-pressed', HAYA); off($('haya'), !['trip', 'coin', 'open'].includes(STATE)); };      // 鳥の芝居の間だけ出す
  const onoff = on=>off($('snd'), !on);
  // c はくじ一回分。お祝いの終わりの絵では渡さない
  function acts(on, c){ $('touch').hidden = on; if (on){ $('bTie').textContent = !c ? B.close : c.again && c.rec.tied ? B.again : B.tie; $('acts').classList.toggle('naka', !c); } off($('acts'), !on); copy(); }
  function photo(url){
    $('photo').hidden = !url; if (!url){ $('shot').removeAttribute('src'); return; } $('shot').src = url; $('shot').alt = PHOTO.text;
    let can = false; try { can = coarse && PHOTO.file && navigator.canShare && navigator.canShare({files:[PHOTO.file]}); } catch (e) {} $('bShare').textContent = can ? B.share : B.save; $('bShare').onclick = can ? kyoyu : hozon;
  }
  // 鳥と名札に、見えないボタンを重ねる
  function place(){ camApply(); for (const id of IDS){ const P = EDA.perch[id], s = BIRDS[id].s, a = onScreen(P.p.clone().add(v3(0, .27*s, 0))), t = EDA.tags[id], b = onScreen(t.position.clone().add(v3(0, t.userData.bottom - .01, 0))), w = Math.max(56, Math.abs(onScreen(P.p.clone().add(v3(.13*s, 0, 0))).x - a.x)*2), e = hits[id].style; e.left = a.x + 'px'; e.top = (a.y + b.y)/2 + 'px'; e.width = w + 'px'; e.height = Math.max(56, b.y - a.y) + 'px'; } }
  return {init, say, home, acts, photo, place, onoff, haya};
})();
function layout(){
  if (!EDA.g) return; if (STATE === 'home'){ camSet(SHOT.home); UI.place(); }
  else if (MAI && (STATE === 'iwai' || STATE === 'photo')){ CAM.tw = null; camSet(IWAI[MAI].shot()); }
  else if ((STATE === 'result' || STATE === 'photo') && NOW && kuji.fold < .01){ const {cam, ga} = kekkaShot(NOW); CAM.tw = null; camSet(cam); Object.assign(GA, ga); }
}
