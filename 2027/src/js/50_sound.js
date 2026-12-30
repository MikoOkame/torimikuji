/* =====================================================================
   音：鈴・賽銭・戸・紙・足音だけ。全部ここで合成する（音楽はない）
   ===================================================================== */
const SND = (()=>{
  let ac = null, out, rev, white, n = 0; const h = ()=>hash(n++*7 + 3);
  function init(){
    if (ac){ if (ac.state !== 'running') ac.resume().catch(()=>{}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
    const c = ac.createDynamicsCompressor(), up = ac.createGain(); c.threshold.value = -6; c.knee.value = 12; c.ratio.value = 3; c.attack.value = .01; c.release.value = .25; up.gain.value = 1.15; out = ac.createGain(); out.gain.value = 2.0; out.connect(c); c.connect(up); up.connect(ac.destination);
    const N = ac.sampleRate; white = ac.createBuffer(1, N*2, N); { const d = white.getChannelData(0), r = mulberry(11); for (let i = 0; i < d.length; i++) d[i] = r()*2 - 1; }
    const ir = ac.createBuffer(2, Math.round(N*1.1), N); for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch), r = mulberry(21 + ch); let lp = 0; for (let i = 0; i < d.length; i++){ const t = i/N; lp += (r()*2 - 1 - lp)*lerp(.65, .12, Math.min(1, t/.8)); d[i] = lp*Math.exp(-t*5.2)*.5; } }   // 雪の境内：短く、こもった響き
    rev = ac.createGain(); const hp = ac.createBiquadFilter(), cv = ac.createConvolver(); hp.type = 'highpass'; hp.frequency.value = 300; cv.buffer = ir; rev.connect(hp); hp.connect(cv); cv.connect(out); ac.resume().catch(()=>{});
  }
  const ok = ()=>ac && SAVE.snd && ac.state === 'running';
  function put(src, chain, t, dur, g, a, send, pan){
    const e = ac.createGain(), s = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setTargetAtTime(0, t + a, (dur - a)/4.6); s.gain.value = send;
    const all = [src, ...chain, e, p, s]; for (let i = 0; i < all.length - 3; i++) all[i].connect(all[i + 1]); e.connect(p); p.connect(out); p.connect(s); s.connect(rev); src.start(t, src.buffer ? h()*1.5 : undefined); src.stop(t + dur + .02); src.onended = ()=>{ for (const q of all) q.disconnect(); };
  }
  const noise = (t, dur, f, {type = 'bandpass', q = 1, g = .2, a = .002, f1 = 0, send = .15, pan = 0} = {})=>{ const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = white; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur); put(s, [b], t, dur, g, a, send, pan); };
  const tone = (t, dur, f, {type = 'sine', g = .1, a = .002, f1 = 0, send = .2, pan = 0} = {})=>{ const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); put(o, [], t, dur, g, a, send, pan); };
  /* 真鍮の五円玉：穴のある薄い円板。高い倍音が、ずれて鳴る */
  const kin = (t, g, k = 1)=>{ [[3480, .42, 1], [5210, .50, .8], [7930, .34, .55], [10900, .20, .34]].forEach(([f, d, m])=>tone(t, d*(.8 + h()*.3), f*k*(1 + (h() - .5)*.012), {g:g*m, a:.001, send:.28})); noise(t, .012, 6200, {q:.8, g:g*1.1, a:.0008}); };
  const F = {
    init,
    step(s = 1){ if (!ok()) return; const t = ac.currentTime, u = 1/Math.sqrt(s); noise(t, .055, 3400*u*(.88 + h()*.24), {q:.7, g:.062*s, send:.08}); noise(t + .018 + h()*.008, .040, 5200*u, {q:.9, g:.030*s, send:.05}); tone(t, .045, 168*u, {g:.050*s, f1:90, send:.04}); },
    coin(k){ if (!ok()) return; const t = ac.currentTime + .01; if (k === 0){ kin(t, .020, 1); kin(t + .16, .012, 1.02); } else kin(t, k === 2 ? .013 : .030, k === 2 ? .97 : 1.01); },
    saisen(){ if (!ok()) return; const t = ac.currentTime; const wood = (d, g)=>{ noise(t + d, .070, 520*(.9 + h()*.2), {q:2.2, g:.30*g, send:.22}); tone(t + d, .085, 205*(.95 + h()*.1), {g:.16*g, f1:150, send:.2}); }; wood(0, 1); kin(t, .050, .985); wood(.105, .5); kin(t + .105, .034, 1.01); wood(.180, .3); kin(t + .180, .022, .99); kin(t + .300, .012, 1.0); },
    /* 鈴：大きな本坪鈴。中の玉が何度も当たって、がらがら鳴る */
    suzu(i = 0){ if (!ok()) return; const t = ac.currentTime + .03; let d = 0; for (let j = 0; j < 11; j++){ const g = .052*Math.pow(1 - j/12, .7)*(.6 + h()*.6), w = 1 + (h() - .5)*.02; [[612, .30, 1], [1043, .34, .9], [1585, .26, .75], [2390, .20, .55], [3560, .12, .35]].forEach(([f, l, m])=>tone(t + d, l*(.7 + h()*.5), f*w, {g:g*m, a:.0015, send:.34, pan:(h() - .5)*.3})); noise(t + d, .022, 2900, {q:.9, g:g*1.5, send:.25}); d += .038 + h()*.040 + (j > 7 ? .035 : 0); } },
    /* 戸：木のきしみ → 当たる音 */
    to(open){ if (!ok()) return; const t = ac.currentTime; for (let j = 0; j < 13; j++){ const d = j*.030 + h()*.010; noise(t + d, .030, (open ? 610 + j*22 : 900 - j*20), {q:7, g:.20*Math.sin((j + .5)/13*Math.PI), send:.2}); } for (const d of [.44, .475]){ noise(t + d, .055, 380, {q:1.6, g:.20, send:.25}); tone(t + d, .070, 172, {g:.10, f1:120, send:.2}); } },
    /* 紙。0：抜き取る　1：引っぱる　2：ひらく（一折りごと）　3：裏返す　4：結ぶ　5：つつく */
    kami(k, i = 0){ if (!ok()) return; const t = ac.currentTime, gr = (d, l, f, g, q = .7)=>noise(t + d, l, f*(.85 + h()*.3), {q, g, a:.003, send:.12});
      if (k === 0) for (let j = 0; j < 6; j++) gr(j*.034 + h()*.014, .040, 3300 + j*320, .075 + h()*.04); else if (k === 1) for (let j = 0; j < 3; j++) gr(j*.030, .034, 2700 + j*500, .085);
      else if (k === 2){ gr(0, .030, 2300 + i*230, .20, .9); gr(.016, .055, 4700, .085); tone(t, .030, 310 + i*14, {g:.030, f1:180, send:.1}); } else if (k === 3){ noise(t, .21, 1300, {q:.9, g:.16, a:.05, f1:5200, send:.18}); gr(.19, .035, 3600, .24, .8); }
      else if (k === 4){ noise(t, .16, 2100, {q:1.3, g:.13, a:.03, f1:4300, send:.14}); for (let j = 0; j < 4; j++) gr(.17 + j*.038, .030, 3000 + j*300, .10); } else { gr(0, .018, 1900, .34, 1.4); tone(t, .035, 720, {g:.09, f1:380, send:.12}); } },
  };
  document.addEventListener('visibilitychange', ()=>{ if (!ac) return; document.hidden ? ac.suspend().catch(()=>{}) : ac.resume().catch(()=>{}); });
  return F;
})();
