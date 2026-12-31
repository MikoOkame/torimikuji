// 宣伝動画（縦 1080×1920・30 コマ／秒）を撮る。先に build.mjs。playwright と ffmpeg が要る
//   node tools/douga.mjs toru 作業フォルダ [場面 …]     場面を一コマずつ撮る。一枚に三秒ほど掛かるので、裏で回す。場面の名前を渡すと、そこだけ撮り直す
//   node tools/douga.mjs oto 作業フォルダ               同じコマ割りで、効果音と声を鳴らす。曲は、頭から別に鳴らす
//   node tools/douga.mjs tsunagu 作業フォルダ 出力.mp4  撮った場面と音を、一本に繋ぐ
// 15 秒の割り振り：0〜2 題字とロゴ（まだ）｜2〜6 賽銭・鈴・くじを引きずる｜6〜9 くじが開く｜9〜13 ウソが凶を大吉に替える｜13〜15 五羽の写真とロゴ（まだ）
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), HI = path.basename(root) + '-01-01', N = 44100, KOMA = 30;
// at 動画の何秒から　a〜z 旅の何秒から何秒まで　sp 速さ。五羽が一場面ずつ出る
const BAMEN = [
  {na:'1_saisen', id:'suzume', un:'大吉', a:10.65, z:12.15, sp:1.1, at:2},
  {na:'2_suzu', id:'mejiro', un:'小吉', a:12.65, z:14.0, sp:1.1, at:2 + 41/30},
  {na:'3_hiku', id:'shimaenaga', un:'小吉', a:44.0, z:45.8, sp:1.3, at:4.6},
  {na:'4_hiraku', id:'yamagara', un:'中吉', a:33.0, z:36.0, sp:1, at:6},
  {na:'5_kaeru', id:'uso', un:'凶', a:41.0, z:46.0, sp:1.25, at:9},
];
const [nani, dir, ...q] = process.argv.slice(2); if (!['toru', 'oto', 'tsunagu'].includes(nani) || !dir){ console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 5).join('\n')); process.exit(1); }
const D = (...p)=>path.join(path.resolve(dir), ...p); for (const d of ['koma', 'oto']) fs.mkdirSync(D(d), {recursive:true});
const hiraku = async (b, un, dpr, init)=>{ const p = await b.newPage({viewport:{width:540, height:960}, deviceScaleFactor:1}); p.on('pageerror', e=>console.log('誤り ' + String(e))); if (init) await p.addInitScript(init); await p.goto(pathToFileURL(path.join(root, 'index.html')).href + `?step=1&reset&day=${HI}&dpr=${dpr}&un=` + encodeURIComponent(un)); await p.waitForFunction(()=>window.__ready); await p.evaluate(()=>window.__ready);
  await p.evaluate(()=>{ window.yy = ()=>new Promise(r=>{ const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); });
    // 旅を進める。a までは描かずに送り、a から z までは一コマずつ koma(何枚目) を呼ぶ。待つ所は、すぐ触れる
    window.susumeru = async ({id, a, z, sp}, koma, hajime)=>{ const g = __g; let T = 0, k = 0; g.erabu(id); while (T < z - 1e-6){ const naka = T >= a - 1e-6, dt = naka ? sp/30 : Math.min(1/30, a - T); if (naka && !k && hajime) hajime(); g.frame(dt, false); T += dt; await yy(); if (g.waiting) g.touched(); if (naka) await koma(k++, T); } return k; }; }); return p; };
const browser = ()=>chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

if (nani === 'toru'){
  const L = BAMEN.filter(s=>!q.length || q.includes(s.na)), b = await browser(); await Promise.all([0, 1].map(async ()=>{ for (let s; s = L.shift();){      // 二つ同時に
    fs.rmSync(D('koma', s.na), {recursive:true, force:true}); fs.mkdirSync(D('koma', s.na)); const p = await hiraku(b, s.un, 2); await p.exposeFunction('kaku', (k, u)=>fs.writeFileSync(D('koma', s.na, String(k).padStart(4, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64')));
    console.log(s.na, await p.evaluate(s=>susumeru(s, async k=>{ __g.paint(); await kaku(k, __g.renderer.domElement.toDataURL('image/jpeg', .95)); }), s) + ' 枚'); await p.close(); } })); await b.close();
}

if (nani === 'oto'){
  // 音の時計を手で進める。場面の外の音は鳴らさない
  const TOKEI = ()=>{ const O = window.OfflineAudioContext; window.__t = 0; class F extends O { get state(){ return 'running'; } resume(){ return Promise.resolve(); } suspend(){ return Promise.resolve(); } get currentTime(){ return window.__t; } } window.AudioContext = function(){ return window.__ac = new F(2, 44100*20, 44100); }; };
  const dasu = async ()=>{ const u = await __ac.startRendering(), n = u.length, o = new Float32Array(n*2), l = u.getChannelData(0), r = u.getChannelData(1); for (let i = 0; i < n; i++){ o[i*2] = l[i]; o[i*2 + 1] = r[i]; } const v = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < v.length; i += 32768) s += String.fromCharCode.apply(null, v.subarray(i, i + 32768)); return btoa(s); };
  const b = await browser(), KOE = fs.readdirSync(path.join(root, 'src/data/koe')).length, page = async un=>{ const p = await hiraku(b, un, .2, TOKEI); await p.waitForFunction(n=>Object.keys(__g.KOE.R).length === n, KOE); await p.evaluate(s=>{ window.dasu = eval(s); }, '(' + dasu + ')'); return p; }, kaku = (na, s)=>fs.writeFileSync(D('oto', na + '.f32'), Buffer.from(s, 'base64'));
  const p = await page('大吉'); kaku('kyoku', await p.evaluate(()=>{ const g = __g, S = g.SND, K = g.KYOKU, EV = K.EV.splice(0, K.EV.length, {t:1e6, p:'koto', m:[60], d:.1, v:0}); g.SAVE.snd = 1; S.init(); const x = K.tsunagu(S.ac, S.bus); for (const e of EV) if (e.t < 17) K.hiku(x, e, .02 + e.t); return dasu(); })); await p.close(); console.log('曲');
  for (const s of BAMEN){ const p = await page(s.un); const [u, L] = await p.evaluate(async s=>{ const g = __g, K = g.KYOKU, EV = K.EV.splice(0, K.EV.length, {t:1e6, p:'koto', m:[60], d:.1, v:0}), SHO = EV.filter(e=>e.p === 'sho'), L = []; g.SAVE.snd = 0; g.SND.init();
      K.waon = ()=>{ let w = SHO[0]; for (const e of SHO){ if (e.t > s.at + __t + 1e-6) break; w = e; } return w.m; };      // 声の高さは、動画のその時に鳴っている和音に合わせる
      for (const n of Object.keys(g.SND)) if (typeof g.SND[n] === 'function' && n !== 'init'){ const f = g.SND[n]; g.SND[n] = (...q)=>{ if (g.SAVE.snd) L.push((s.at + __t).toFixed(2) + ' ' + n); return f(...q); }; }
      await susumeru(s, (k, T)=>{ __t = (T + s.sp/30 - s.a)/s.sp; }, ()=>{ g.SAVE.snd = 1; g.SND.init(); }); return [await dasu(), L.concat(g.KOE.kiroku.map(q=>(s.at + q[2]).toFixed(2) + ' 声 ' + q[0]))]; }, s); kaku(s.na, u); console.log(s.na, L.join('・')); await p.close(); } await b.close();
}

if (nani === 'tsunagu'){
  const L = BAMEN.map(s=>({...s, f:fs.readdirSync(D('koma', s.na)).sort()})), T0 = L[0].at, E = L[L.length - 1], dur = E.at + E.f.length/KOMA - T0, yomu = n=>{ const u = fs.readFileSync(D('oto', n + '.f32')); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); }, M = new Float32Array(Math.round(dur*N)*2);
  L.forEach((s, i)=>{ const t = i + 1 < L.length ? L[i + 1].at : s.at + s.f.length/KOMA; if (Math.abs(s.at + s.f.length/KOMA - t) > .02) throw new Error(`${s.na}：${s.f.length} 枚で、次の場面（${t.toFixed(2)} 秒）と合わない`); });
  const K = yomu('kyoku'), s0 = Math.round((T0 + .02)*N)*2; for (let i = 0; i < M.length; i++) M[i] = K[s0 + i];
  // 場面の音は、次の場面に入ったら .45 秒で引っこめる
  L.forEach((s, i)=>{ const x = yomu(s.na), p = Math.round((s.at - T0)*N)*2, e = s.f.length/KOMA, f = i + 1 < L.length ? .45 : 1; for (let j = 0; j < x.length && p + j < M.length; j++){ const k = Math.max(0, Math.min(1, 1 - ((j >> 1)/N - e)/f)); M[p + j] += x[j]*k*k; } });
  let m = 1; for (const v of M) m = Math.max(m, Math.abs(v)/.98); fs.writeFileSync(D('mix.s16'), Buffer.from(Int16Array.from(M, v=>v/m*32767).buffer)); fs.writeFileSync(D('koma.txt'), L.flatMap(s=>s.f.map(f=>`file '${D('koma', s.na, f)}'\nduration ${1/KOMA}`)).join('\n') + '\n');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', D('koma.txt'), '-f', 's16le', '-ar', String(N), '-ac', '2', '-i', D('mix.s16'), '-vf', `fps=${KOMA},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-af', `afade=t=in:d=0.25,afade=t=out:st=${(dur - .6).toFixed(2)}:d=0.6,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=${N}`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', dur.toFixed(3), path.resolve(q[0])], {stdio:'inherit'}); console.log(`${q[0]}　${dur.toFixed(2)} 秒`);
}
