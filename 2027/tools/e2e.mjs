// 通しの確かめ：node tools/e2e.mjs [mae ato tochu asu oto kagami mankai hinode omairi]（先に build.mjs。playwright が要る。名前を渡すと、その組だけ）
//   実際の画面を押して、五羽を引く → 画像 → 結ぶ → お祝い → もう一度見る → 開き直す → 次の日。途中で閉じた時、出る割合、音の切り替え、お祝いの四つの演目も見る。時計は ?step=1 で手送りする。
//   見るのは進み方で、絵ではない。箱の中の描画は遅いので、画素を減らして描く（dpr .5）。描く大きさを見る所だけ dpr 1
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), HTML = pathToFileURL(path.join(ROOT, 'index.html')).href, KEY = 'tori-mikuji-' + path.basename(ROOT);
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let bad = 0; const ok = (name, v, note = '')=>{ if (!v) bad++; console.log((v ? '○ ' : '× ') + name + (note !== '' ? '　' + note : '')); };

async function open(browser, size = {width:390, height:844}){
  const ctx = await browser.newContext({viewport:size, deviceScaleFactor:1, hasTouch:true, isMobile:true}), page = await ctx.newPage(), err = [];
  page.on('pageerror', e=>err.push(String(e.stack || e).slice(0, 400))); page.on('console', m=>{ if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) err.push(m.text().slice(0, 300)); });
  const go = async (q, dpr = .5)=>{ await page.goto(HTML + `?step=1&dpr=${dpr}&` + q); await page.waitForFunction(()=>window.__ready, null, {timeout:20000}); await page.evaluate(()=>window.__ready); };
  // 進める。遅いのは絵を描く所だけなので、待っている間は三回に一回だけ描く（着いた所は必ず描く）
  const step = (s, kaku = true)=>page.evaluate(async ([s, kaku])=>{ if (kaku) return __g.step(s); for (let i = Math.round(s*30); i > 0; i--){ __g.frame(1/30, false); await new Promise(r=>{ const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }, [s, kaku]), st = ()=>page.evaluate(()=>({s:__g.state, wait:__g.waiting, acts:!document.getElementById('acts').classList.contains('off'), say:document.getElementById('say').classList.contains('off') ? '' : document.getElementById('say').textContent, log:__g.SAVE.log.length, musubi:__g.musubi.size, tie:document.getElementById('bTie').textContent, birds:__g.birds.length, mou:document.getElementById('mou').classList.contains('off') ? '' : document.getElementById('mou').textContent}));
  // 鳥を、画面の上の場所で押す
  const tori = async id=>{ const p = await page.evaluate(id=>{ const b = __g.HOME[id], q = __g.onScreen(b.pos.clone().add(__g.v3(0, .14*b.s, 0))); return [q.x, q.y]; }, id); await page.touchscreen.tap(...p); };
  const tap = ()=>page.touchscreen.tap(size.width/2, size.height*.62), until = async (f, max = 52, dt = 1.2, each = null)=>{ for (let i = 0; i < max; i++){ const s = await st(); if (f(s)){ if (i) await page.evaluate(()=>__g.paint()); return s; } if (each) await each(s); await step(dt, i%3 === 2); } throw new Error('進まない：' + JSON.stringify(await st())); };
  // 画像を開いて、大きさを確かめて閉じる
  const gazo = async ()=>{ await push('bImg'); const r = await page.evaluate(async ()=>{ const i = document.getElementById('shot'); await i.decode(); return i.naturalWidth + '×' + i.naturalHeight; }); await push('bClose'); await step(.3); return r; };
  const push = id=>page.evaluate(id=>document.getElementById(id).click(), id);
  // 下の端の ©：出ているか、画面からはみ出さず、文やボタンと重ならないか
  const sita = ()=>page.evaluate(()=>{ const on = i=>!document.getElementById(i).classList.contains('off'), el = document.getElementById('cr'), g = document.createRange(); g.selectNodeContents(el); const c = g.getBoundingClientRect(); return {on:on('cr'), text:el.textContent, ok:c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight && ['say', 'acts'].filter(on).every(i=>document.getElementById(i).getBoundingClientRect().bottom <= c.top)}; });
  return {page, err, go, step, st, tori, tap, until, push, gazo, sita, ctx};
}

async function hiku(t, ids, n){                            // 続けて引く。画像はウソとスズメで見る。五羽目を結ぶと、枝の前へ戻らずに、お祝いが始まる
  for (const id of ids){
    await t.tori(id); let s = await t.st(); ok(id + ' を押すと始まる', s.s === 'trip', s.s); await t.until(s=>s.wait); s = await t.st(); ok(id + ' お賽銭を待つ', s.s === 'coin' && s.say === 'お賽銭', s.say);
    await t.tap(); await t.step(.1); const haya = ()=>t.page.evaluate(()=>[__g.CLK.speed, document.getElementById('haya').textContent, !document.getElementById('haya').classList.contains('off')].join()), osu = async ()=>t.page.touchscreen.tap(...await t.page.evaluate(()=>{ const r = document.getElementById('haya').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }));
    if (id === 'yamagara'){ ok('芝居の間は © が引っこむ', !(await t.sita()).on); await t.tap(); ok('画面に触れても、速くならない', await haya() === '1,早送り OFF,true', await haya()); await osu(); ok('早送りを押すと速くなる', await haya() === '3.2,早送り ON,true', await haya()); await osu(); ok('もう一度押すと等速', await haya() === '1,早送り OFF,true', await haya()); await osu(); } else if (id === ids[0] && await haya() !== '3.2,早送り ON,true') await osu(); else ok(id + '　早送りが続いている', await haya() === '3.2,早送り ON,true', await haya()); const me = new Set(); s = await t.until(s=>s.wait, 52, 1.2, async ()=>{ me.add(await t.page.evaluate(id=>__g.HOME[id].eye, id)); }); ok(id + ' 開くのを待つ', s.s === 'open' && s.say === 'ひらく', s.say); ok(id === 'shimaenaga' ? 'ゆきは、頑張る所でやられ目になる' : id + ' は、やられ目を使わない', me.has('yarare') === (id === 'shimaenaga'), [...me].filter(e=>e).join('・')); await t.tap(); await t.until(s=>s.acts); ok(id + '　結果では早送りが引っこみ、等速', await haya() === '1,早送り ON,false', await haya());
    if (id === 'uso' || id === 'suzume'){ const g = await t.gazo(); ok(id + ' 画像', g === '1080×1350', g); }
    await t.push('bTie'); n++; s = await t.until(s=>n < 5 ? s.s === 'home' : s.s === 'iwai'); ok(id + ' 枝に結んだ', s.log === n && s.musubi === n && s.birds === 5, `${s.log} 枚・結び目 ${s.musubi}・鳥 ${s.birds}`);
  }
}
const owari = async (t, name)=>{ ok(`誤りなし（${name}）`, !t.err.length, t.err.join(' / ')); await t.ctx.close(); };
const HI = '2027-01-01', IDS = ['yamagara', 'suzume', 'uso', 'shimaenaga', 'mejiro'], ENMOKU = ['kagami', 'mankai', 'hinode', 'omairi'], NA = {kagami:'鳥の鏡餅', mankai:'満開', hinode:'初日の出', omairi:'五羽参り'};
// 覚えておく物を、先に書いておいてから開く（書くのは、同じ所にある絵を開いた上で。ゲームを一度余分に開くと 4 秒かかる）。log は [鳥, 運勢, 結んだか] のならび
const oku = async (t, log, more = {}, q = 'day=' + HI)=>{ await t.page.goto(HTML.replace('index.html', 'ogp.jpg')); await t.page.evaluate(([k, d])=>localStorage.setItem(k, JSON.stringify(d)), [KEY, {log:log.map(([b, un, tied = 1])=>({day:HI, b, un, tied})), snd:1, ...more}]); await t.go(q); };
const iwai = t=>t.page.evaluate(()=>({...__g.SAVE.iwai})), kioku = t=>t.page.evaluate(k=>JSON.parse(localStorage.getItem(k)), KEY), sorou = IDS.map((b, un)=>[b, un]);
async function mae(browser){ const t = await open(browser); await t.go('reset&day=' + HI); await hiku(t, ['yamagara', 'suzume', 'uso'], 0); await owari(t, '前の三羽'); }
async function ato(browser){                               // 後の三羽（ウソは前と重ねて、隣り合う受け渡しを残す）→ お祝い → 見直し → 開き直し
  const t = await open(browser); await oku(t, [['yamagara', 1], ['suzume', 3]], {mita:['kagami', 'omairi', 'hinode']}); ok('前に引いた二羽が残っている', (await t.st()).musubi === 2);
  await hiku(t, ['uso', 'shimaenaga', 'mejiro'], 2); let w = await iwai(t); ok('五羽目を結ぶと、まだ見ていない演目が始まる', w.k === 'mankai' && w.mi === 1 && await t.page.evaluate(()=>__g.mai) === 'mankai', w.k); let s = await t.st(); ok('終わりの絵にボタンが出る', s.acts && s.tie === 'もどる', s.tie); ok('四つとも見たら、最後の一つだけを覚えて一巡りやり直す', (await kioku(t)).mita.join() === 'mankai');
  await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('五羽とも引いた後の文と、演目の札', s.say === '五羽とも、また明日。' && s.mou === '満開' && s.log === 5, s.say + '・' + s.mou);
  const pos = ()=>t.page.evaluate(()=>[...__g.musubi].map(([r, g])=>r.b + g.position.toArray().map(v=>v.toFixed(3))).sort().join()), p0 = await pos();
  await t.tori('mejiro'); s = await t.until(s=>s.acts); ok('もう一度押すと、同じくじが出る', s.log === 5 && s.tie === '結びなおす', s.tie); await t.push('bTie'); s = await t.until(s=>s.s !== 'trip' && s.s !== 'result'); ok('結びなおすと、同じ所に戻る（お祝いは、もう始まらない）', s.s === 'home' && await pos() === p0 && s.log === 5, s.s);
  await t.go('day=' + HI); s = await t.st(); ok('開き直しても残る', s.log === 5 && s.musubi === 5 && s.say === '五羽とも、また明日。' && s.mou === '満開'); await owari(t, '後の三羽');
}
/* お祝い：四つの演目。途中で閉じた後の、枝の前から始める。見終わったら、枝の前が元どおりか */
const oiwai = k=>async browser=>{
  const t = await open(browser); await oku(t, sorou, {iwai:{day:HI, k, mi:0}}); let s = await t.st(); ok(`${NA[k]}　見ないまま閉じても、札が残る`, s.s === 'home' && s.mou === NA[k] && !(await iwai(t)).mi, s.mou);
  const sugata = ()=>t.page.evaluate(()=>{ const g = __g, f = v=>+(v || 0).toFixed(3); return JSON.stringify([g.IDS.map(id=>{ const b = g.HOME[id]; return [id, ...b.pos.toArray().map(f), f(b.yaw), f(b.m.scale.x), f(b.m.rotation.x), f(b.m.rotation.z), b.rate, b.g.visible, b.free, ...b.te.map(q=>f(q.k))]; }), [g.hemi, g.key, g.rim].map(l=>[f(l.intensity), l.color.getHexString()]), g.scene.fog.color.getHexString(), ['uDai', 'uYo', 'uKin'].map(k=>f(g.skyU[k].value)), f(g.skyU.uSun.value.y), g.EDA.g.visible, f(g.JIN.k), f(g.CAM.d), g.CLK.speed, document.getElementById('waku').className, document.getElementById('maku').style.visibility === 'visible']); }), s0 = await sugata();
  await t.page.touchscreen.tap(...await t.page.evaluate(()=>{ const r = document.getElementById('mou').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; })); s = await t.st(); ok(`${NA[k]}　札を押すと始まる`, s.s === 'trip' && !s.mou, s.s); let n = 0; s = await t.until(s=>s.s === 'iwai', 40, 1.2, ()=>{ n++; }); const c = await t.sita(); ok(`${NA[k]}　絵になる`, s.acts && s.tie === 'もどる' && c.on && c.ok && n < 22, `${(n*1.2).toFixed(0)} 秒`); ok(`${NA[k]}　見た事を覚える`, (await kioku(t)).iwai.mi === 1 && (await kioku(t)).mita.join() === k);
  const hone = ()=>t.page.evaluate(()=>__g.IDS.map(id=>__g.HOME[id]).map(b=>[...b.pos.toArray(), ...b.head.quaternion.toArray(), ...b.tail.quaternion.toArray()].map(v=>v.toFixed(3)).join()).join('/')), h0 = await hone(), g = await t.gazo(); ok(`${NA[k]}　画像`, g === '1080×1350', g); if (k === 'omairi') ok('焼いた写真は、画像を開いて閉じても動かない', await hone() === h0);
  for (const [w, h] of [[320, 568], [844, 390]]){ await t.page.setViewportSize({width:w, height:h}); await t.page.waitForTimeout(200); await t.step(.1); const c = await t.sita(); ok(`${NA[k]}　${w}×${h} でも © とボタンが重ならない`, c.on && c.ok); } await t.page.setViewportSize({width:390, height:844}); await t.page.waitForTimeout(200);
  await t.push('bTie'); s = await t.until(s=>s.s === 'home'); await t.step(1.2); const s1 = await sugata(); ok(`${NA[k]}　枝の前が、始める前と同じに戻る`, s1 === s0 && s.mou === NA[k] && s.say === '五羽とも、また明日。', s1 === s0 ? '' : s0 + ' → ' + s1);
  await t.tori('yamagara'); s = await t.until(s=>s.acts); ok(`${NA[k]}　そのあとも、くじを見直せる`, s.s === 'result' && s.tie === '結びなおす', s.tie);
  if (k === 'mankai'){ const saku = ()=>t.page.evaluate(()=>{ __g.paint(); return __g.renderer.info.render.triangles; }); await t.go('day=' + HI); const a = await saku(); await t.go('day=2027-01-02'); const b = await saku(); ok('満開の日は、開き直しても咲いている。次の日は、もとの枝', a > b + 10000, `${a} / ${b}`); s = await t.st(); ok('次の日は、日付が変わって札も消える', !s.mou && s.say === 'だれに引いてもらう？', s.say); }
  await owari(t, NA[k]);
};
async function kirikae(browser){                           // 左上の「音」：押すと変わり、開き直しても残る
  const t = await open(browser), oto = ()=>t.page.evaluate(()=>[document.getElementById('snd').textContent, __g.SAVE.snd].join()), koe = ()=>t.page.evaluate(()=>__g.KOE.kiroku.length), osu = async ()=>{ await t.page.touchscreen.tap(...await t.page.evaluate(()=>{ const r = document.getElementById('snd').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; })); await t.step(.1); };
  await t.go('reset&day=2027-01-01'); ok('はじめは 音 ON', await oto() === '音 ON,1', await oto()); for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1600, 900]]){ await t.page.setViewportSize({width:w, height:h}); const c = await t.sita(); ok(`© が下の端に出る ${w}×${h}`, c.on && c.ok, c.text); } await t.page.setViewportSize({width:390, height:844}); await t.page.waitForTimeout(200); await osu(); ok('音を押すと OFF', await oto() === '音 OFF,0', await oto()); await t.go('day=2027-01-01'); ok('開き直しても残る（音）', await oto() === '音 OFF,0', await oto()); await t.page.waitForFunction(()=>__g.KOE.R.suzume); await t.tori('suzume'); await t.page.waitForTimeout(300); ok('OFF の間は、押しても返事が鳴らない', await koe() === 0, await koe());
  await osu(); ok('もう一度押すと ON', await oto() === '音 ON,1', await oto()); await t.until(s=>s.wait); ok('ON にすると、連れのスズメが鳴きながら来る', await koe() > 0, await koe() + ' 回');
  /* 初めて触れた時の返事。音が動きだすのと同時なので、間に合わないと鳴らない。声のない鳥は、黙ったまま誤りも出さない */
  await t.go('reset&day=2027-01-01'); await t.page.waitForFunction(()=>__g.KOE.R.suzume); await t.tori('suzume'); await t.page.waitForTimeout(500); ok('初めて触れた時も、スズメは返事をする', await koe() === 1, await koe() + ' 回'); await t.go('reset&day=2027-01-01'); const damari = await t.page.evaluate(async ()=>{ __g.SND.init(); await new Promise(r=>setTimeout(r, 200)); const L = __g.IDS.filter(k=>!__g.KOE.R[k]); for (const k of L) __g.HOME[k].naku(); return [L.length, __g.KOE.kiroku.length]; }); ok('声がまだの鳥は鳴かない', damari[1] === 0, damari[0] + ' 羽'); await owari(t, '音');
}
async function asu(browser){                               // 次の日
  const t = await open(browser); await oku(t, sorou, {}, 'day=2027-01-02');
  /* 演目の選び方：まだ見ていない物から。二百回選んで、偏りも見る */
  const e = await t.page.evaluate(k=>{ const n = {}; for (let i = 0; i < 400; i++){ const r = __g.erabuEnmoku(k); n[r] = (n[r] || 0) + 1; } return n; }, ['kagami']); ok('演目は、まだ見ていない三つから同じくらいずつ', !e.kagami && ['mankai', 'hinode', 'omairi'].every(k=>e[k] > 95), JSON.stringify(e));
  let s = await t.st(); ok('次の日は、また引ける', s.musubi === 5 && s.say === 'だれに引いてもらう？', s.say); await t.tori('yamagara'); await t.until(s=>s.wait); await t.tap(); await t.until(s=>s.wait && s.s === 'open'); await t.tap(); await t.until(s=>s.acts); await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('次の日の分が、隣に増える', s.musubi === 6 && s.log === 6, s.musubi); await owari(t, '次の日');
}
async function tochu(browser){                             // 渡したあとで閉じる・画面の大きさを変える・出る割合
  const t = await open(browser); await t.go('reset&day=2027-01-03', 1); await t.tori('uso'); await t.until(s=>s.wait); await t.tap(); await t.step(1); const un = await t.page.evaluate(()=>__g.SAVE.log[0].un);
  await t.go('day=2027-01-03', 1); let s = await t.st(); ok('渡したあとで閉じても、くじは残る', s.log === 1 && s.musubi === 0); await t.tori('uso'); s = await t.until(s=>s.acts); ok('結果でも © が出る', (c=>c.on && c.ok)(await t.sita())); ok('引き直しにならない', s.log === 1 && await t.page.evaluate(()=>__g.now.un) === un && s.tie === '枝に結ぶ', s.tie);
  await t.page.setViewportSize({width:844, height:390}); await t.page.waitForTimeout(300); await t.step(.2); const a = await t.page.evaluate(()=>({w:__g.renderer.domElement.width, h:__g.renderer.domElement.height, x:__g.GA.x})); ok('横にしても合わせ直す', a.w === 844 && a.h === 390 && a.x > 0, JSON.stringify(a)); ok('横の結果でも © が重ならない', (c=>c.on && c.ok)(await t.sita())); await t.page.setViewportSize({width:390, height:844}); await t.page.waitForTimeout(300);
  await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('あとからでも結べる', s.musubi === 1);
  const c = await t.page.evaluate(()=>{ const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 200000; i++) n[__g.draw()]++; return n.map((v, i)=>[__g.UN[i].name, __g.UN[i].p, v/2000]); }); ok('出る割合', c.every(([, p, v])=>Math.abs(p - v) < .5), c.map(([n, p, v])=>`${n} ${v.toFixed(1)}/${p}`).join('　'));
  const i = await t.page.evaluate(()=>{ __g.paint(); const r = __g.renderer.info.render; return [r.calls, r.triangles]; }); console.log(`　 描く回数 ${i[0]}・三角形 ${i[1]}`); ok('誤りなし（途中）', !t.err.length, t.err.join(' / ')); await t.ctx.close();
}
const KUMI = {ato, mae, omairi:oiwai('omairi'), mankai:oiwai('mankai'), hinode:oiwai('hinode'), kagami:oiwai('kagami'), tochu, asu, oto:kirikae}, na = process.argv.slice(2).filter(n=>KUMI[n]), nokori = na.length ? na : Object.keys(KUMI);
const t0 = Date.now(), run = async f=>{ const b = await chromium.launch({args}); try { await f(b); } catch (e){ bad++; console.log('× ' + e.message); } await b.close(); };
await Promise.all([0, 1, 2].map(async ()=>{ while (nokori.length) await run(KUMI[nokori.shift()]); }));         // 三つ同時に、長い組から
console.log(bad ? `だめな所 ${bad}` : '全部通った', `（${((Date.now() - t0)/1000).toFixed(0)} 秒）`); process.exit(bad ? 1 : 0);
