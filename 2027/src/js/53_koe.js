/* =====================================================================
   鳥の声：N が「鳥の声」（torinokoe）で作った声を、音にして鳴らす。元は src/data/koe/<鳥>.json
   作り方も鳴らし方も、羽結びと同じ計算（recPrime・callRec）。線ごとに発振器を一本立て、線のとおりの高さで鳴らす。鳴く時は、声の真ん中の高さが、
   いま笙の鳴らしている和音のいちばん近い音に来るように、声をまるごと早回し・遅回しにする。だから曲と濁らない
   Sub（sh）だけは、羽結びにまだ無い（2026-12-31）。torinokoe の build() に合わせた
   声のある鳥だけが鳴く。くちばしは動かさない（口パクはモデルにまだ無い）
   ===================================================================== */
const KOE = (()=>{
  const CHUN = .25197;      // どの鳥の声も、いちばん大きい所を、スズメの声のこの大きさにそろえる
  const SR = 48000, R = {}, OTO = .048, OKURI = .30, ss = x=>smooth(clamp(x)), kiroku = []; let bus = null;      // OTO：大きさ。羽結びで、曲と声の大きさの差を測って合わせた（README の「声」）
  /* ---- torinokoe の形を読む ---- */
  const HAJIME = {wv:'sine', hb:[1], hm:20, vol:100, mute:false, ru:0, rr:180, ji:0, nz:0, db:0, sh:0}, HAJIME_E = {at:6, dc:80, su:100, rl:30};
  function yomu(o){
    const aru = q=>Object.fromEntries(Object.entries(q).filter(([, v])=>v !== null && v !== undefined)), L = Array.isArray(o.voices) && o.voices.length ? o.voices : [{wv:o.wave, hb:o.hb, hm:o.par && o.par.hm, env:o.env}];      // 後ろは、道具の初めの形（声が一種類）
    const V = [0, 1, 2, 3].map(i=>{ const q = aru(L[i] || {}); return {...HAJIME, ...q, E:{...HAJIME_E, ...(q.E || q.env)}}; }); return {V, S:o.strokes.filter(s=>s.p && s.p.length && !V[s.v || 0].mute)};
  }
  /* 波の形 */
  function nami(oc, o){
    const re = new Float32Array(32), im = new Float32Array(32), w = o.wv, h = o.hm/100*.8; if (w === 'custom'){ for (let n = 1; n <= 16; n++) im[n] = o.hb[n - 1] || 0; return oc.createPeriodicWave(re, im); }
    for (let n = 1; n < 32; n++){ if (w === 'sine') im[n] = n === 1 ? 1 : 0; else if (w === 'tri') im[n] = n%2 ? (((n - 1)/2)%2 ? -1 : 1)/(n*n) : 0; else if (w === 'square') im[n] = n%2 ? 1/n : 0; else if (w === 'saw') im[n] = 1/n; else re[n] = Math.sin(n*Math.PI*.25)/n; }
    im[2] += h; im[3] += h*.5; im[4] += h*.25; return oc.createPeriodicWave(re, im);
  }
  /* 線の点を通る、高さの曲線（高さの対数の上で、行き過ぎない） */
  function takasa(p, dur){
    const n = Math.max(8, Math.ceil(dur*2000)), o = new Float32Array(n), m = p.length, t0 = p[0][0]; if (m === 1) return o.fill(p[0][1]);
    const x = p.map(q=>q[0]), y = p.map(q=>Math.log(q[1])), d = [], k = new Array(m).fill(0); for (let i = 0; i < m - 1; i++) d[i] = (y[i + 1] - y[i])/Math.max(1e-6, x[i + 1] - x[i]);
    k[0] = d[0]; k[m - 1] = d[m - 2]; for (let i = 1; i < m - 1; i++) k[i] = d[i - 1]*d[i] <= 0 ? 0 : (d[i - 1] + d[i])/2;
    for (let i = 0; i < m - 1; i++){ if (d[i] === 0){ k[i] = k[i + 1] = 0; continue; } const a = k[i]/d[i], b = k[i + 1]/d[i], h = a*a + b*b; if (h > 9){ const c = 3/Math.sqrt(h); k[i] = c*a*d[i]; k[i + 1] = c*b*d[i]; } }
    for (let i = 0, j = 0; i < n; i++){ const t = t0 + dur*i/(n - 1); while (j < m - 2 && x[j + 1] < t) j++; const h = x[j + 1] - x[j], u = h > 0 ? clamp((t - x[j])/h) : 0, u2 = u*u, u3 = u2*u; o[i] = Math.exp((2*u3 - 3*u2 + 1)*y[j] + (u3 - 2*u2 + u)*h*k[j] + (3*u2 - 2*u3)*y[j + 1] + (u3 - u2)*h*k[j + 1]); }
    return o;
  }
  /* 濁り：高さの細かい震え（セント） */
  function furue(dur, amt, seed){ const n = Math.max(16, Math.ceil(dur*1000)), o = new Float32Array(n); let v = 0, w = 0, q = seed*9301 + 49297; for (let i = 0; i < n; i++){ q = (q*16807)%2147483647; w += (q/2147483647*2 - 1 - w)*.25; v += (w - v)*.25; o[i] = v*amt*2.2; } return o; }
  /* ---- 一声を、音の波にする ---- */
  async function tsukuru(src){
    const {V, S} = yomu(src), at = s=>s.p[0][0], owari = s=>s.p[s.p.length - 1][0], t00 = Math.min(...S.map(at)), oc = new OfflineAudioContext(1, Math.ceil((Math.max(...S.map(owari)) + .06 - t00)*SR), SR), W = V.map(o=>nami(oc, o)); let lw = 0, ls = 0;
    for (const s of S){
      const o = V[s.v || 0], E = o.E, t0 = at(s) - t00, dur = Math.max(.02, owari(s) - at(s)), a = Math.min(E.at/1000, dur/2), r = Math.min(E.rl/1000, dur - a), dc = Math.max(.005, E.dc/1000), su = E.su/100, te = dur - r, lv = t=>t < a ? ss(t/a) : t < a + dc ? 1 + (su - 1)*ss((t - a)/dc) : su, n = Math.max(16, Math.ceil(dur*8000)), ga = new Float32Array(n), f = takasa(s.p, dur), end = t0 + dur + .01;
      for (let i = 0; i < n; i++){ const t = dur*i/(n - 1); ga[i] = .5*o.vol/100*(t > te ? lv(te)*(1 - ss((t - te)/Math.max(1e-4, r))) : lv(t)); }
      let m = 0; for (const v of f) m += Math.log2(v); lw += owari(s) - at(s); ls += m/f.length*(owari(s) - at(s));                                     // 声の真ん中の高さ。線の長さで重みを付けた平均
      const G = v=>{ const g = oc.createGain(); g.gain.value = v; return g; }, g = G(0), hon = (cent, seed)=>{ const q = oc.createOscillator(), h = G(o.db > 0 ? .5 : 1), yure = o.ji > 0 || cent ? furue(dur, o.ji, seed).map(x=>x + cent) : null; let z = q; q.setPeriodicWave(W[s.v || 0]); q.frequency.setValueCurveAtTime(f, t0, dur); if (yure) q.detune.setValueCurveAtTime(yure, t0, dur);
        if (o.sh > 0){ const k = o.sh/50, e = 1/Math.sqrt(1 + k*k/2), v = oc.createOscillator(), vg = G(k*e), am = G(e); v.frequency.setValueCurveAtTime(f.map(x=>x/2), t0, dur); if (yure) v.detune.setValueCurveAtTime(yure, t0, dur); v.connect(vg).connect(am.gain); q.connect(am); z = am; v.start(t0); v.stop(end); }      // sh：サブハーモニクス。一回ごとに強・弱と揺らす。速さは線の高さのちょうど半分。震え（ji）は、鳴らす側と同じ物を渡す（別の震えだと半分からずれて、濁り方が変わる）
        z.connect(h).connect(g); q.start(t0); q.stop(end); };
      g.gain.setValueCurveAtTime(ga, t0, dur); hon(0, 1); if (o.db > 0) hon(o.db, 2); let out = g;                                                        // db：少しずらした二本目の声
      if (o.ru > 0){ const k = o.ru/100, am = G(1 - k/2), lf = oc.createOscillator(), lg = G(k/2); lf.frequency.value = o.rr || 180; lf.connect(lg).connect(am.gain); g.connect(am); out = am; lf.start(t0); lf.stop(end); }      // ru：大きさの速い震え
      out.connect(oc.destination);
      if (o.nz > 0){ const q = oc.createBufferSource(), b = oc.createBuffer(1, SR*2, SR), d = b.getChannelData(0), rr = mulberry(31), bp = oc.createBiquadFilter(), ng = G(0); for (let i = 0; i < d.length; i++) d[i] = rr()*2 - 1; q.buffer = b; q.loop = true; bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueCurveAtTime(f, t0, dur); ng.gain.setValueCurveAtTime(ga.map(x=>x*o.nz/100*4), t0, dur); q.connect(bp).connect(ng).connect(oc.destination); q.start(t0, (t0*.37)%1.5); q.stop(end); }      // nz：高さに付いてくる、かすれ
    }
    const buf = await oc.startRendering(), d = buf.getChannelData(0); let mx = 0; for (const x of d) mx = Math.max(mx, Math.abs(x)); if (!mx) throw new Error('音が無い'); for (let i = 0; i < d.length; i++) d[i] *= .89/mx;
    let oo = 0; for (let i = 0; i < d.length; i += 800){ let n = 0; for (let j = i; j < Math.min(d.length, i + 2400); j++) n += d[j]*d[j]; oo = Math.max(oo, n/2400); }      // いちばん大きい 0.05 秒の大きさ
    return {buf, oo:Math.sqrt(oo), len:buf.duration, ref:69 + 12*(ls/Math.max(1e-6, lw) - Math.log2(440))};
  }
  // 開いた時に、全部作っておく。初めて触れた時の返事に間に合わせる
  const shitaku = ()=>Promise.all(Object.entries(DATA.koe).map(([id, o])=>tsukuru(o).then(r=>{ R[id] = r; }, e=>console.error('声を作れない：' + id, e))));
  function onoff(v){ const ac = SND.ac; if (!ac) return; if (!bus){ const s = ac.createGain(); bus = ac.createGain(); s.gain.value = OKURI; bus.connect(SND.out); bus.connect(s); s.connect(SND.rev); } bus.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .015); }

  /* ---- 鳴く。vol 1 が、羽結びでいう、すぐそばの一羽 ---- */
  function naku(b, vol = 1, mada = true){
    const r = R[b.id], ac = SND.ac; if (!r || !bus || !SAVE.snd) return;
    if (ac.state !== 'running'){ if (mada){ const t = performance.now(); ac.resume().then(()=>{ if (performance.now() - t < 700) naku(b, vol, false); }, ()=>{}); } return; }      // 初めて触れた時は、音が動きだすのを少しだけ待つ
    const t = ac.currentTime + .005; if (t < (b.koeAto || 0)) return;                                   // 自分の前の声が終わるまでは鳴かない
    const s = KYOKU.waon().map(m=>((m - r.ref)%12 + 18)%12 - 6).reduce((a, c)=>Math.abs(c) < Math.abs(a) ? c : a), rate = Math.pow(2, (s + (1 - b.s/b.def.s)*4)/12);      // 連れは、体の大きさのちがう分だけ、高さがずれる（四分の一音まで）
    const o = onScreen(b.pos), x = o.x/VIEW.w, y = o.y/VIEW.h, mieru = o.z < 1 && x > -.1 && x < 1.1 && y > -.1 && y < 1.1;      // 画面に映っていない鳥の声は、遠くで小さく聞こえる
    const q = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); q.buffer = r.buf; q.playbackRate.value = rate; g.gain.value = OTO*vol*clamp(CHUN/r.oo, .4, 2.5)*(mieru ? 1 : .35); if (p.pan) p.pan.value = mieru ? clamp(x*2 - 1, -1, 1)*.5 : 0;
    q.connect(g); g.connect(p); p.connect(bus); q.onended = ()=>{ for (const n of [q, g, p]) n.disconnect(); }; q.start(t); b.koeAto = t + r.len/rate + .25; kiroku.push([b.id, b === HOME[b.id], t, r.len/rate, s]);
  }
  return {R, tsukuru, shitaku, onoff, naku, kiroku};                    // kiroku：鳴いた記録（確かめる道具が読む）[鳥, 枝の鳥か（連れでないか）, 時刻, 長さ, 動かした半音]
})();
// 何羽かで鳴き交わす。ずらす秒は手で決めてある
const ZURE = [0, .21, .50], nakikawasu = (L, vol = 1, live = ()=>true)=>L.forEach((b, i)=>wait(ZURE[i]).then(()=>{ if (live()) b.naku(vol); }));
