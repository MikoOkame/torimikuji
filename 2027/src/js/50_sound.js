/* =====================================================================
   効果音：鈴・賽銭・戸・紙・足音。全部ここで合成する。曲は 51_fu.js（譜面）と 52_kyoku.js、鳥の声は 53_koe.js
   ===================================================================== */
const SND = (()=>{
  let ac = null, bus, out, rev, white, n = 0; const h = ()=>hash(n++*7 + 3);
  function init(){
    if (ac){ if (ac.state !== 'running') ac.resume().catch(()=>{}); out.gain.setTargetAtTime(SAVE.snd ? 2 : 0, ac.currentTime, .015); KYOKU.onoff(SAVE.snd); KOE.onoff(SAVE.snd); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
    const c = ac.createDynamicsCompressor(), up = ac.createGain(); c.threshold.value = -6; c.knee.value = 12; c.ratio.value = 3; c.attack.value = .01; c.release.value = .25; up.gain.value = 1.15; bus = c; out = ac.createGain(); out.gain.value = 2.0; out.connect(c); c.connect(up); up.connect(ac.destination);
    const N = ac.sampleRate; white = ac.createBuffer(1, N*2, N); { const d = white.getChannelData(0), r = mulberry(11); for (let i = 0; i < d.length; i++) d[i] = r()*2 - 1; }
    const ir = ac.createBuffer(2, Math.round(N*1.1), N); for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch), r = mulberry(21 + ch); let lp = 0; for (let i = 0; i < d.length; i++){ const t = i/N; lp += (r()*2 - 1 - lp)*lerp(.65, .12, Math.min(1, t/.8)); d[i] = lp*Math.exp(-t*5.2)*.5; } }   // 雪の境内：短く、こもった響き
    rev = ac.createGain(); const hp = ac.createBiquadFilter(), cv = ac.createConvolver(); hp.type = 'highpass'; hp.frequency.value = 300; cv.buffer = ir; rev.connect(hp); hp.connect(cv); cv.connect(out); ac.resume().catch(()=>{}); KYOKU.onoff(SAVE.snd); KOE.onoff(SAVE.snd);
  }
  const ok = ()=>ac && SAVE.snd && ac.state === 'running';
  // 音量は、作った時に 0 にしておく。1 のまま始めると、出だしの一標本だけ雑音が素通しになって「チッ」と鳴る（足音で時々鳴っていた）
  function put(src, chain, t, dur, g, a, send, pan){
    const e = ac.createGain(), s = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; e.gain.value = 0; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setTargetAtTime(0, t + a, (dur - a)/4.6); s.gain.value = send;
    const all = [src, ...chain, e, p, s]; for (let i = 0; i < all.length - 3; i++) all[i].connect(all[i + 1]); e.connect(p); p.connect(out); p.connect(s); s.connect(rev); src.start(t, src.buffer ? h()*1.5 : undefined); src.stop(t + dur + .02); src.onended = ()=>{ for (const q of all) q.disconnect(); };
  }
  const noise = (t, dur, f, {type = 'bandpass', q = 1, g = .2, a = .002, f1 = 0, send = .15, pan = 0} = {})=>{ const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = white; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur); put(s, [b], t, dur, g, a, send, pan); };
  const tone = (t, dur, f, {type = 'sine', g = .1, a = .002, f1 = 0, send = .2, pan = 0} = {})=>{ const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); put(o, [], t, dur, g, a, send, pan); };
  /* 真鍮の五円玉：穴のある薄い円板。高い倍音が、ずれて鳴る */
  const kin = (t, g, k = 1)=>{ [[3480, .42, 1], [5210, .50, .8], [7930, .34, .55], [10900, .20, .34]].forEach(([f, d, m])=>tone(t, d*(.8 + h()*.3), f*k*(1 + (h() - .5)*.012), {g:g*m, a:.001, send:.28})); noise(t, .012, 6200, {q:.8, g:g*1.1, a:.0008}); };
  const ki = (t, g)=>{ noise(t, .070, 520*(.9 + h()*.2), {q:2.2, g:.30*g, send:.22}); tone(t, .085, 205*(.95 + h()*.1), {g:.16*g, f1:150, send:.2}); };      // 木に当たる
  const F = {
    init, get ac(){ return ac; }, get out(){ return out; }, get bus(){ return bus; }, get rev(){ return rev; },
    /* 足音：小さな爪が、雪と石に触れるだけ。片足ずつ二つ、短く高く。低い音は入れない（重く聞こえる） */
    step(s = 1, k = 1){ if (!ok()) return; const t = ac.currentTime, u = 1/Math.sqrt(s), g = .036*k; noise(t, .014, 5200*u*(.92 + h()*.16), {q:.8, g, a:.001, send:.04}); noise(t + .024 + h()*.010, .012, 6100*u, {q:.9, g:g*.55, a:.001, send:.03}); noise(t, .034, 1500*u, {q:.6, g:g*.45, a:.004, send:.06}); },
    coin(k){ if (!ok()) return; const t = ac.currentTime + .01; if (k === 0){ kin(t, .020, 1); kin(t + .16, .012, 1.02); } else kin(t, k === 2 ? .013 : .030, k === 2 ? .97 : 1.01); },
    /* 賽銭：桟に当たる（i 0 が最初）・桟の上を転がる・箱の底に落ちて、先に入っていた銭に当たる */
    kon(i = 0){ if (!ok()) return; const t = ac.currentTime, g = i ? .5 : 1; ki(t, g); kin(t, .046*g, .985 + i*.02); },
    koro(sec){ if (!ok()) return; const t = ac.currentTime; noise(t, sec, 2300, {q:1.6, g:.048, a:.06, send:.2}); let d = .02, j = 0; while (d < sec*.86){ const k = 1 - d/sec; noise(t + d, .020, 1500 + (j%2)*380, {q:3, g:.120*k + .029, send:.18}); tone(t + d, .11, 3480*(1 + (j%2 ? .012 : 0)), {g:.0155*k + .005, a:.001, send:.3}); d += .058 + .055*(1 - k); j++; } for (let i = 0; i < 6; i++) tone(t + sec*(.80 + i*.032), .09, 3480 + (i%2)*90, {g:.016, a:.001, send:.3}); },
    ochiru(){ if (!ok()) return; const t = ac.currentTime + .10; ki(t, .55); kin(t + .01, .050, .90); kin(t + .075, .030, 1.06); kin(t + .16, .020, .97); kin(t + .29, .010, 1.02); },
    /* 拍手：翼の先がそろって当たる、軽く乾いた「ぱんっ」。低い音は入れない（金槌に聞こえる） */
    hakushu(s = 1){ if (!ok()) return; const t = ac.currentTime, u = 1/Math.sqrt(s); for (const [d, f, g] of [[0, 2300, .17], [.007, 1900, .24], [.013, 2600, .18]]) noise(t + d, .012, f*u, {q:1.1, g, a:.002, send:.30}); noise(t + .017, .060, 1750*u, {q:1.2, g:.37, a:.003, send:.42}); noise(t + .019, .035, 3900*u, {q:.9, g:.13, a:.003, send:.30}); },
    /* 返事：澄んだ鈴が一つ。長く残る */
    rin(){ if (!ok()) return; const t = ac.currentTime + .02; [[1174.7, 2.8, 1], [1760, 2.3, .55], [2349.3, 1.9, .42], [3520, 1.2, .22], [4698.6, .8, .12]].forEach(([f, d, m], i)=>{ tone(t, d, f, {g:.050*m, a:.004, send:.55, pan:-.12}); tone(t, d*.9, f*1.0025, {g:.034*m, a:.004, send:.55, pan:.12}); }); for (let i = 0; i < 9; i++) tone(t + .10 + i*.085, .34, 3520*[1, 1.122, 1.335, 1.498][i*3%4], {g:.0075*(1 - i/11), a:.002, send:.6, pan:(i%3 - 1)*.4}); },
    toku(on){ KYOKU.toku(on); },
    /* お祝いの音。fusa：ふくらんだ体が、下の頭に乗る　pop：つぼみが開く　kaze：花を運ぶ風　kasha：写真機　kiri：日の出の光 */
    fusa(s = 1, k = 1){ if (!ok()) return; const t = ac.currentTime, u = 1/Math.sqrt(s); noise(t, .10, 520*u, {type:'lowpass', q:.5, g:.26*k, a:.006, send:.12}); tone(t, .12, 190*u, {g:.085*k, f1:112*u, a:.004, send:.10}); noise(t + .01, .05, 2400*u, {q:.7, g:.030*k, a:.006, send:.10}); },
    pop(i = 0, k = 1){ if (!ok()) return; const t = ac.currentTime, f = [587.3, 784, 880, 1174.7, 1568][i%5]; tone(t, .055, f*1.6, {g:.052*k, f1:f*2.4, a:.003, send:.30, pan:(h() - .5)*.7}); noise(t, .020, 4200, {q:.8, g:.036*k, a:.002, send:.20}); },
    kaze(sec = 3, k = 1){ if (!ok()) return; const t = ac.currentTime; noise(t, sec, 420, {q:.7, g:.150*k, a:sec*.42, f1:1250, send:.25, pan:-.35}); noise(t + sec*.12, sec*.9, 900, {q:.8, g:.070*k, a:sec*.40, f1:2300, send:.30, pan:.40}); },
    kasha(){ if (!ok()) return; const t = ac.currentTime; noise(t, .018, 3600, {q:1.0, g:.32, a:.001, send:.10}); tone(t, .030, 930, {g:.05, f1:520, a:.001, send:.08}); noise(t + .085, .026, 2300, {q:1.1, g:.26, a:.001, send:.12}); tone(t + .085, .040, 610, {g:.045, f1:360, a:.001, send:.10}); },
    kiri(){ if (!ok()) return; const t = ac.currentTime + .02; [[1174.7, 3.4, 1], [1760, 3.0, .6], [2349.3, 2.6, .40], [3520, 1.8, .18]].forEach(([f, d, m], i)=>{ tone(t, d, f, {g:.034*m, a:.45, send:.7, pan:-.2}); tone(t, d, f*1.003, {g:.026*m, a:.55, send:.7, pan:.2}); }); },
    /* 鈴：大きな本坪鈴。中の玉が何度も当たって、がらがら鳴る */
    suzu(i = 0){ if (!ok()) return; const t = ac.currentTime + .03; let d = 0; for (let j = 0; j < 11; j++){ const g = .052*Math.pow(1 - j/12, .7)*(.6 + h()*.6), w = 1 + (h() - .5)*.02; [[612, .30, 1], [1043, .34, .9], [1585, .26, .75], [2390, .20, .55], [3560, .12, .35]].forEach(([f, l, m])=>tone(t + d, l*(.7 + h()*.5), f*w, {g:g*m, a:.0015, send:.34, pan:(h() - .5)*.3})); noise(t + d, .022, 2900, {q:.9, g:g*1.5, send:.25}); d += .038 + h()*.040 + (j > 7 ? .035 : 0); } },
    /* 戸：木のきしみ → 当たる音 */
    to(open, sec = .5){ if (!ok()) return; const t = ac.currentTime, n = Math.round(sec*20) + 4; for (let j = 0; j < n; j++){ const q = j/n, d = sec*.86*q + h()*.012; noise(t + d, .034, (open ? 560 + 330*q + 60*Math.sin(j*1.7) : 900 - 300*q), {q:7, g:.17*Math.sin((j + .5)/n*Math.PI), send:.24}); } for (const d of [sec*.93, sec*.93 + .035]){ noise(t + d, .055, 380, {q:1.6, g:.20, send:.25}); tone(t + d, .070, 172, {g:.10, f1:120, send:.2}); } },
    /* くじをひらく：紙が広がる「カサッ」が続き、その上に折り目の「パリッ」が不揃いに乗る。[いつ, 高さ, 大きさ, 長さ] は手で決めてある。音程は付けない */
    hiraku(sec = 1){ if (!ok()) return; const t = ac.currentTime; for (const [d, l, f, f1, g] of [[.04, .34, 2600, 4200, .060], [.30, .30, 4300, 2900, .050], [.52, .44, 3000, 4600, .055]]) noise(t + d*sec, l*sec, f, {q:.6, f1, g, a:l*sec*.35, send:.14});
      for (const [d, f, g, l] of [[.07, 3900, .15, .018], [.10, 2700, .09, .024], [.19, 4600, .07, .012], [.27, 3300, .17, .020], [.29, 5200, .10, .014], [.36, 2900, .06, .016], [.47, 4100, .13, .018], [.52, 3000, .07, .022], [.55, 4900, .11, .012], [.66, 3500, .18, .022], [.69, 2600, .08, .026], [.78, 4400, .08, .012], [.87, 3200, .12, .020], [.90, 4700, .06, .014]]) noise(t + d*sec, l, f, {q:.8, g, a:.0015, send:.14}); },
    /* 紙。0：抜き取る　1：引っぱる　3：裏返す　4：結ぶ　5：つつく */
    kami(k){ if (!ok()) return; const t = ac.currentTime, gr = (d, l, f, g, q = .7)=>noise(t + d, l, f*(.85 + h()*.3), {q, g, a:.003, send:.12});
      if (k === 0) for (let j = 0; j < 6; j++) gr(j*.034 + h()*.014, .040, 3300 + j*320, .075 + h()*.04); else if (k === 1) for (let j = 0; j < 3; j++) gr(j*.030, .034, 2700 + j*500, .085);
      else if (k === 3){ noise(t, .21, 1300, {q:.9, g:.16, a:.05, f1:5200, send:.18}); gr(.19, .035, 3600, .24, .8); }
      else if (k === 4){ noise(t, .16, 2100, {q:1.3, g:.13, a:.03, f1:4300, send:.14}); for (let j = 0; j < 4; j++) gr(.17 + j*.038, .030, 3000 + j*300, .10); } else { gr(0, .018, 1900, .34, 1.4); tone(t, .035, 720, {g:.09, f1:380, send:.12}); } },
  };
  document.addEventListener('visibilitychange', ()=>{ if (!ac) return; document.hidden ? ac.suspend().catch(()=>{}) : ac.resume().catch(()=>{}); });
  return F;
})();
