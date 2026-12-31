/* =====================================================================
   曲を鳴らす：譜面（51_fu.js）を、箏・笛・笙・十七絃・小鼓・太鼓・鈴で鳴らす。音はぜんぶここで合成する
   つなぎ方：楽器ごとの音量と左右 → dry（直接の音）→ master。残響は dry を通さず master へ戻す。だから dry だけ下げると、遠くで鳴っているように聞こえる（遠鳴り。社の中からの絵で使う）
   ===================================================================== */
const KYOKU = (()=>{
  const STEP = 60/FU.bpm/4, BAR = STEP*16, LOOP = FU.dan.reduce((a, d)=>a + d[1], 0)*BAR, DRY = .80, WET = .26, OTO = .62;
  /* [音量, 左右, 残響へ送る量] */
  const MIX = {koto:[.96, -.20, .42], koto2:[.60, .22, .36], fue:[.48, .06, .66], sho:[.50, 0, .55], soko:[.62, 0, .10], tsuzumi:[.50, .34, .50], taiko:[.56, -.12, .30], suzu:[.80, -.40, .60]};
  const EV = Object.keys(MIX).flatMap(p=>fuyomi(FU[p]).map(([t, m, d, v, up])=>({t:t*STEP, p, m, d:d*STEP, v:v/127, up}))).sort((a, b)=>a.t - b.t), SHO = EV.filter(e=>e.p === 'sho');
  const hz = m=>440*Math.pow(2, (m - 69)/12), takai = f=>f > 1400 ? 1400/f : 1;                 // 高い音ほど弱める（耳に刺さるため）

  /* ---- つなぐ ---- */
  function tsunagu(ac, dest){
    const G = v=>{ const g = ac.createGain(); g.gain.value = v; return g; }, x = {ac, m:G(OTO), dry:G(DRY), wet:G(WET), bus:{}, buf:new Map()}, hp = ac.createBiquadFilter(), cv = ac.createConvolver(), N = ac.sampleRate;
    hp.type = 'highpass'; hp.frequency.value = 300; hp.Q.value = .7; hp.connect(cv); cv.connect(x.wet); x.wet.connect(x.m); x.dry.connect(x.m); x.m.connect(dest);
    { const L = Math.floor(N*2.8), pre = Math.floor(N*.02), b = ac.createBuffer(2, L + pre, N); for (let ch = 0; ch < 2; ch++){ const d = b.getChannelData(ch), r = mulberry(71 + ch); let lp = 0, a1 = 0, a0 = 0; for (let i = 0; i < L; i++){ const e = Math.pow(1 - i/L, 2.6), n = r()*2 - 1, a = Math.exp(-TAU*(600 + 8400*Math.exp(-i/N*1.6))/N); lp = (1 - a)*n + a*lp; const v = lp*e; d[pre + i] = v; a1 += v*v; a0 += n*n*e*e; } const k = Math.sqrt(a0/a1); for (let i = pre; i < L + pre; i++) d[i] *= k; } cv.buffer = b; }   // 響き：消えていくほど暗くなる
    for (const [p, [vol, pan, send]] of Object.entries(MIX)){ const g = G(vol), s = G(send), n = ac.createStereoPanner ? ac.createStereoPanner() : G(1); if (n.pan) n.pan.value = pan; g.connect(n); n.connect(x.dry); n.connect(s); s.connect(hp); x.bus[p] = g; }
    const nami = a=>ac.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)); x.nFue = nami([0, 1, .26, .13, .05, .025]); x.nSho = nami([0, 1, .40, .28, .20, .12, .08, .05]);
    x.iki = ac.createBuffer(1, N*2, N); { const d = x.iki.getChannelData(0), r = mulberry(5); for (let i = 0; i < d.length; i++) d[i] = r()*2 - 1; } return x;
  }
  const katazuke = (o, all)=>{ o.onended = ()=>{ for (const q of all) q.disconnect(); }; };       // 鳴り終わったら、つないだ物を全部外す

  /* ---- 箏の一音：弦の長さの輪に、弾いた形の波を回し続ける（Karplus–Strong）。一周するたびに、高い音から減る ---- */
  const NAMI = new Map(), RATE = 32000;
  function tsuma(m){
    if (NAMI.has(m)) return NAMI.get(m); const N = RATE, f = hz(m), P = N/f, T1 = clamp(3.3 - (m - 50)*.052, 1.25, 3.3), n = Math.round(N*Math.min(3, T1*1.05)), out = new Float32Array(n), w0 = TAU*f/N, r = mulberry(m*31 + 7), K = Math.floor(Math.min(11000, N*.42)/f), beta = .082;
    // 弾いた形：竜角に近い所を爪で弾く。倍音は sin(πkβ)/k
    const L = Math.ceil(P) + 2, ex = new Float32Array(L); for (let k = 1; k <= K; k++){ const a = Math.sin(Math.PI*k*beta)/Math.pow(k, .80)*Math.exp(-k*f/11000); for (let i = 0; i < L; i++) ex[i] += a*Math.sin(w0*k*i); } let mx = 0; for (let i = 0; i < L; i++){ ex[i] += (r()*2 - 1)*.07; mx = Math.max(mx, Math.abs(ex[i])); } for (let i = 0; i < L; i++) ex[i] /= mx;
    for (const [amp, t1, th, cent] of [[.62, T1, 1.05, 0], [.60, T1*.30, .46, 1.6]]){              // 長く残る揺れと、すぐ消える揺れ
      const fr = f*Math.pow(2, cent/1200), D0 = N/fr, w = TAU*fr/N, g0 = Math.pow(10, -3/(fr*t1)), fh = Math.max(3400, fr*4), gh = Math.pow(10, -3/(fr*Math.min(th, t1*.8))), q2 = Math.pow(gh/g0, 2), c = Math.cos(TAU*Math.min(fh, N*.45)/N), q = 1 - q2, h = 1 - q2*c, a = q < 1e-6 ? 0 : (h - Math.sqrt(Math.max(0, h*h - q*q)))/q;
      const D = D0 - Math.atan2(a*Math.sin(w), 1 - a*Math.cos(w))/w, I = Math.floor(D - .5), F = D - I, ap = (1 - F)/(1 + F), line = new Float32Array(I); let p = 0, lp = 0, x1 = 0, y1 = 0;
      for (let i = 0; i < n; i++){ const v = (i < L - 2 ? ex[i] : 0) + line[p]; lp = (1 - a)*v*g0 + a*lp; const y = ap*(lp - y1) + x1; x1 = lp; y1 = y; line[p] = y; p = p + 1 === I ? 0 : p + 1; out[i] += v*amp; }
    }
    // 桐の胴：低い所と中ほどの響き。爪の当たる音
    const bi = (fc, Q, g)=>{ const w = TAU*fc/N, al = Math.sin(w)/(2*Q), a0 = 1 + al, b0 = al/a0, a1 = -2*Math.cos(w)/a0, a2 = (1 - al)/a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return v=>{ const y = b0*(v - x2) - a1*y1 - a2*y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y*g; }; }, R = [bi(235, 2.2, .30), bi(760, 1.3, .50), bi(1900, .9, .70)], C = bi(3300, .9, 1);
    let e = 0; const E = Math.round(N*.25); for (let i = 0; i < n; i++){ const t = i/N, k = i < 260 ? C((r()*2 - 1)*Math.exp(-t/.0013))*.9 : 0; let v = out[i]; v = v*.62 + R[0](v) + R[1](v) + R[2](v); v = (v + k)*Math.min(1, i/14); if (n - i < 1600) v *= (n - i)/1600; out[i] = v; if (i < E) e += v*v; }
    const s = .125/Math.sqrt(e/E); for (let i = 0; i < n; i++) out[i] *= s; NAMI.set(m, out); return out;
  }
  const mu = ac=>{ const g = ac.createGain(); g.gain.value = 0; return g; };      // 0 から始める音量。1 のまま始めると、出だしの一標本だけ素通しになる
  function koto(x, t, m, d, v, up, bus, dark = 1){
    const {ac} = x; if (!x.buf.has(m)){ const w = tsuma(m), b = ac.createBuffer(1, w.length, RATE); b.getChannelData(0).set(w); x.buf.set(m, b); } const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = mu(ac), off = t + d + .34; s.buffer = x.buf.get(m); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.value = (900 + 9800*v*v)*dark;
    g.gain.setValueAtTime(Math.pow(v, 1.35)*Math.sqrt(takai(hz(m))), t); g.gain.setTargetAtTime(0, off, .20); if (up){ const r = Math.pow(2, -2/12); s.playbackRate.setValueAtTime(r, t); s.playbackRate.setValueAtTime(r, t + .045); s.playbackRate.exponentialRampToValueAtTime(1, t + .125); }   // 押し手：弾いてから、左手で弦を押して一音上げる
    s.connect(lp); lp.connect(g); g.connect(bus); s.start(t); s.stop(off + 1.3); katazuke(s, [s, lp, g]);
  }

  /* ---- 笛：息の混じった柔らかい音。長い音は、あとから揺れる ---- */
  function fue(x, t, m, d, v, up, bus){
    const {ac} = x, f = hz(m), p = Math.pow(v, 1.5)*.36*takai(f), o = ac.createOscillator(), g = mu(ac), lp = ac.createBiquadFilter(), n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = mu(ac), end = t + d, all = [o, g, lp, n, bp, ng];
    o.setPeriodicWave(x.nFue); o.frequency.setValueAtTime(f*Math.pow(2, -(up ? 170 : 38)/1200), t); o.frequency.exponentialRampToValueAtTime(f, t + (up ? .13 : .055)); lp.type = 'lowpass'; lp.frequency.value = 1500 + 2600*v; lp.Q.value = .3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p*.82, t + .035); g.gain.linearRampToValueAtTime(p, t + Math.min(.13, d*.6)); g.gain.setTargetAtTime(p*.70, t + Math.min(.15, d*.7), Math.max(.35, d*.55)); g.gain.setTargetAtTime(0, end, .035);
    n.buffer = x.iki; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = f*1.5; bp.Q.value = .8; ng.gain.setValueAtTime(.42, t); ng.gain.setTargetAtTime(.10, t + .03, .05); n.connect(bp); bp.connect(ng); ng.connect(g);
    if (d > .55){ const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.0; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .30); lg.gain.linearRampToValueAtTime(15, t + Math.min(d, 1.0)); l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(end + .22); all.push(l, lg); }
    o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); n.start(t, (m*.37)%1.5); o.stop(end + .24); n.stop(end + .24); katazuke(o, all);
  }

  /* ---- 笙：竹の管の重なり。頭から聞こえて、息でふくらみ、引いていく ---- */
  function sho(x, t, m, d, v, up, bus){
    const {ac} = x, f = hz(m), p = v*.115*takai(f*1.6), g = mu(ac), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), end = t + d, all = [g, lp, hp]; lp.type = 'lowpass'; lp.frequency.value = 2100; lp.Q.value = .3; hp.type = 'highpass'; hp.frequency.value = 150; hp.Q.value = .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p*.55, t + .06); g.gain.linearRampToValueAtTime(p, t + d*.42); g.gain.linearRampToValueAtTime(p*.58, end); g.gain.setTargetAtTime(0, end, .12); let one = null;
    for (const [c, a] of [[-5, -.6], [0, 0], [5, .6]]){ const o = ac.createOscillator(), n = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); o.setPeriodicWave(x.nSho); o.frequency.value = f*Math.pow(2, c/1200); if (n.pan) n.pan.value = a; o.connect(n); n.connect(lp); o.start(t); o.stop(end + .65); all.push(o, n); one = one || o; }
    lp.connect(hp); hp.connect(g); g.connect(bus); katazuke(one, all);
  }

  /* ---- 打ち物 ---- */
  const tataku = (x, t, bus, f0, f1, glide, tau, p, type = 'sine')=>{ const {ac} = x, o = ac.createOscillator(), g = mu(ac); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + glide); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + .002); g.gain.setTargetAtTime(0, t + .004, tau); o.connect(g); g.connect(bus); o.start(t); o.stop(t + tau*7 + .03); katazuke(o, [o, g]); };
  const hajiku = (x, t, bus, fc, Q, tau, p)=>{ const {ac} = x, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = mu(ac); s.buffer = x.iki; b.type = 'bandpass'; b.frequency.value = fc; b.Q.value = Q; g.gain.setValueAtTime(p, t); g.gain.setTargetAtTime(0, t + .002, tau); s.connect(b); b.connect(g); g.connect(bus); s.start(t, (fc*.0007)%1.4); s.stop(t + tau*7 + .02); katazuke(s, [s, b, g]); };
  const tsuzumi = (x, t, m, d, v, up, bus)=>{ const p = Math.pow(v, 1.4); if (m === 60){ tataku(x, t, bus, 231, 293.7, .10, .115, p*.62); tataku(x, t, bus, 380, 462, .09, .050, p*.20); hajiku(x, t, bus, 1500, .8, .006, p*.40); } else { tataku(x, t, bus, 640, 600, .03, .026, p*.34); tataku(x, t, bus, 1010, 960, .03, .016, p*.15); hajiku(x, t, bus, 2600, .9, .005, p*.36); } };   // ポン：調べ緒を握って、音が上がる
  const taiko = (x, t, m, d, v, up, bus)=>{ const p = Math.pow(v, 1.4); tataku(x, t, bus, 118, 74, .07, .20, p*.95); tataku(x, t, bus, 206, 150, .05, .070, p*.30); hajiku(x, t, bus, 420, .7, .012, p*.42); };
  const suzu = (x, t, m, d, v, up, bus)=>{ const p = Math.pow(v, 1.4)*.17; for (const [dt, k] of [[0, 1], [.052, .55], [.101, .75], [.158, .42], [.224, .30]]) for (const [f, a] of [[3520, .8], [4310, 1], [5270, .8], [6590, .55]]) tataku(x, t + dt, bus, f, f*.998, .02, .055 + .02*a, p*k*a); };
  const HIKU = {koto:(x, t, m, d, v, up, b)=>koto(x, t, m, d, v, up, b), koto2:(x, t, m, d, v, up, b)=>koto(x, t, m, d, v, up, b, .72), soko:(x, t, m, d, v, up, b)=>koto(x, t, m, Math.max(.1, d - .30), v, up, b, .22), fue, sho, tsuzumi, taiko, suzu};
  const hiku = (x, e, t)=>{ const roll = e.p === 'koto' || e.p === 'koto2' ? .016 : 0; e.m.forEach((m, i)=>HIKU[e.p](x, t + i*roll, m, e.d, e.v, e.up, x.bus[e.p])); };          // 箏の重ねは、低い方から 16 ミリ秒ずつずらして掻く

  /* 箏の音は、一本ぶん作るのに十数ミリ秒かかる。使う順に、開いてから少しずつ作っておく（間に合わなかった音は、鳴らす時に作る） */
  const HON = [...new Set(EV.filter(e=>e.p === 'koto' || e.p === 'koto2' || e.p === 'soko').flatMap(e=>e.m))];
  function shitaku(){ const m = HON.find(m=>!NAMI.has(m)); if (m === undefined) return; tsuma(m); setTimeout(shitaku, 110); }

  /* ---- 進める：0.22 秒先までの音だけを予約する。どの道を通っても、次の番を必ず予約する ---- */
  let X = null, ban = 0, base = null, cur = 0, pos = 0, on = false, tooi = false;
  function susumu(id){
    if (id !== ban) return; setTimeout(()=>susumu(id), 25); const {ac} = X, now = ac.currentTime; if (ac.state !== 'running') return;
    if (base === null){ base = now + .10 - pos; cur = EV.findIndex(e=>e.t >= pos - 1e-6); if (cur < 0) cur = EV.length; }
    if (now - base > LOOP*1.5) base += Math.floor((now - base)/LOOP)*LOOP;                         // 長く止まっていた時は、回った分を飛ばす
    for (;;){ if (cur >= EV.length){ cur = 0; base += LOOP; } const e = EV[cur], t = base + e.t; if (t > now + .22) break; if (t > now - .04) hiku(X, e, Math.max(t, now + .004)); cur++; }
  }
  const oto = (tau, at = X.ac.currentTime)=>{ X.dry.gain.setTargetAtTime(on ? DRY*(tooi ? .24 : 1) : 0, at, tau); X.wet.gain.setTargetAtTime(on ? WET : 0, at, tau); };
  return {
    STEP, LOOP, EV, MIX, tsunagu, hiku, tsuma, shitaku,
    /* 音が OFF の間は、音符を予約しない（音量だけ下げると、残響が残る）。ON に戻すと、止めた小節の頭から */
    onoff(v){ if (!SND.ac || !!v === on) return; if (!X) X = tsunagu(SND.ac, SND.bus); on = !!v; ban++; if (on){ base = null; oto(.05); susumu(ban); } else { if (base !== null) pos = Math.floor((((X.ac.currentTime - base)%LOOP + LOOP)%LOOP)/BAR)*BAR; oto(.015); } },
    /* 遠鳴り：直接の音だけ下げて、響きを残す */
    toku(v){ tooi = !!v; if (X && on) oto(.35); },
    /* 曲の楽器で、いま一度だけ鳴らす。[楽器, 高さ（重ねる時は配列）, 何秒あと, 長さ（秒）, 強さ 1〜127] のならび */
    naru(L){ if (!X || !on || X.ac.state !== 'running') return; const t = X.ac.currentTime + .02; for (const [p, m, dt, d, v] of L) hiku(X, {p, m:[].concat(m), d, v:v/127, up:false}, t + dt); },
    get now(){ return base === null ? pos : X.ac.currentTime - base; },
    /* いま笙が鳴らしている和音（音の番号のならび）。切れ目では、その前の和音。鳥の声を合わせるのに使う */
    waon(){ const t = ((this.now%LOOP) + LOOP)%LOOP; let w = SHO[0]; for (const e of SHO){ if (e.t > t + 1e-6) break; w = e; } return w.m; },
  };
})();
