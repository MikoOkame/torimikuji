function ToriMikuji(DATA){
'use strict';
const $ = id=>document.getElementById(id);
const V3 = THREE.Vector3, QT = THREE.Quaternion, M4 = THREE.Matrix4, FUMI = DATA.fumi;
const Q = new URLSearchParams(location.search);          // 確かめ用。README の「確認用」
const TAU = Math.PI*2, DEG = Math.PI/180;
const clamp = (x, a = 0, b = 1)=>Math.min(b, Math.max(a, x));
const lerp = (a, b, t)=>a + (b - a)*t;
const smooth = t=>t*t*(3 - 2*t);
const sstep = (a, b, x)=>smooth(clamp((x - a)/(b - a)));
const damp = (cur, to, k, dt)=>lerp(cur, to, 1 - Math.exp(-k*dt));
const easeOut = t=>1 - (1 - t)*(1 - t)*(1 - t);
const back = t=>{ const s = 1.6, u = t - 1; return u*u*((s + 1)*u + s) + 1; };   // 少し行きすぎて戻る
const v3 = (x = 0, y = 0, z = 0)=>new V3(x, y, z);
function mulberry(seed){ let a = seed >>> 0; return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
const hash = i=>{ const x = Math.imul((i | 0) + 0x9E37, 0x85EBCA6B) >>> 0; return ((Math.imul(x ^ x >>> 13, 0xC2B2AE35) ^ x >>> 16) >>> 0)/4294967296; };

/* ---- 時計。演技は全部これで進む。早送りは CLK.speed（70_nagare.js が HAYA と場面から決める） ---- */
const CLK = {t:0, get speed(){ return hayai() ? 3.2 : 1; }, jobs:[]};
const tween = (dur, fn, ease = smooth)=>new Promise(res=>{ if (dur <= 0){ fn && fn(1); res(); return; } CLK.jobs.push({t0:CLK.t, dur, fn, ease, res}); });
const wait = s=>tween(s, null);
function tickClock(dt){
  CLK.t += dt;
  for (const j of CLK.jobs.slice()){ const k = clamp((CLK.t - j.t0)/j.dur); if (j.fn) j.fn(j.ease(k), k); if (k >= 1){ CLK.jobs.splice(CLK.jobs.indexOf(j), 1); j.res(); } }
}
const ticks = [];                                         // 毎フレーム呼ぶもの
const onTick = f=>{ ticks.push(f); };
