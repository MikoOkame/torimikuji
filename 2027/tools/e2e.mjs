// 通しの確かめ：node tools/e2e.mjs（先に build.mjs。playwright が要る）
//   実際の画面を押して、五羽を引く → 画像 → 結ぶ → もう一度見る → 開き直す → 次の日。途中で閉じた時、出る割合、音の切り替えも見る。時計は ?step=1 で手送りする。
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
  const go = async q=>{ await page.goto(HTML + '?step=1&dpr=1&' + q); await page.waitForFunction(()=>window.__ready, null, {timeout:20000}); await page.evaluate(()=>window.__ready); };
  const step = s=>page.evaluate(s=>__g.step(s), s), st = ()=>page.evaluate(()=>({s:__g.state, wait:__g.waiting, acts:!document.getElementById('acts').classList.contains('off'), say:document.getElementById('say').classList.contains('off') ? '' : document.getElementById('say').textContent, log:__g.SAVE.log.length, musubi:__g.musubi.size, tie:document.getElementById('bTie').textContent, birds:__g.birds.length}));
  // 鳥を、画面の上の場所で押す
  const tori = async id=>{ const p = await page.evaluate(id=>{ const b = __g.HOME[id], q = __g.onScreen(b.pos.clone().add(__g.v3(0, .14*b.s, 0))); return [q.x, q.y]; }, id); await page.touchscreen.tap(...p); };
  const tap = ()=>page.touchscreen.tap(size.width/2, size.height*.62), until = async (f, max = 52, dt = 1.2, each = null)=>{ for (let i = 0; i < max; i++){ const s = await st(); if (f(s)) return s; if (each) await each(s); await step(dt); } throw new Error('進まない：' + JSON.stringify(await st())); };
  const push = id=>page.evaluate(id=>document.getElementById(id).click(), id);
  // 下の端の ©：出ているか、画面からはみ出さず、文やボタンと重ならないか
  const sita = ()=>page.evaluate(()=>{ const on = i=>!document.getElementById(i).classList.contains('off'), el = document.getElementById('cr'), g = document.createRange(); g.selectNodeContents(el); const c = g.getBoundingClientRect(); return {on:on('cr'), text:el.textContent, ok:c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight && ['say', 'acts'].filter(on).every(i=>document.getElementById(i).getBoundingClientRect().bottom <= c.top)}; });
  return {page, err, go, step, st, tori, tap, until, push, sita, ctx};
}

async function hiku(t, ids, n){                            // 続けて引く。画像はウソとスズメで見る
  for (const id of ids){
    await t.tori(id); let s = await t.st(); ok(id + ' を押すと始まる', s.s === 'trip', s.s); await t.until(s=>s.wait); s = await t.st(); ok(id + ' お賽銭を待つ', s.s === 'coin' && s.say === 'お賽銭', s.say);
    await t.tap(); await t.step(.1); if (id === 'yamagara') ok('芝居の間は © が引っこむ', !(await t.sita()).on); await t.tap(); s = await t.until(s=>s.wait); ok(id + ' 開くのを待つ', s.s === 'open' && s.say === 'ひらく', s.say); await t.tap(); await t.until(s=>s.acts);
    if (id === 'uso' || id === 'suzume'){ await t.push('bImg'); const [w, h] = await t.page.evaluate(async ()=>{ const i = document.getElementById('shot'); await i.decode(); return [i.naturalWidth, i.naturalHeight]; }); ok(id + ' 画像', w === 1080 && h === 1350, w + '×' + h); await t.push('bClose'); await t.step(.3); }
    await t.push('bTie'); s = await t.until(s=>s.s === 'home'); n++; ok(id + ' 枝に結んだ', s.log === n && s.musubi === n && s.birds === 5, `${s.log} 枚・結び目 ${s.musubi}・鳥 ${s.birds}`);
  }
}
const owari = async (t, name)=>{ ok(`誤りなし（${name}）`, !t.err.length, t.err.join(' / ')); await t.ctx.close(); };
async function mae(browser){ const t = await open(browser); await t.go('reset&day=2027-01-01'); await hiku(t, ['yamagara', 'suzume', 'uso'], 0); await owari(t, '前の三羽'); }
async function ato(browser){                               // 後の三羽（ウソは前と重ねて、隣り合う受け渡しを残す）→ 見直し・開き直し・次の日
  const t = await open(browser); await t.go('reset&day=2027-01-01'); await t.page.evaluate(k=>localStorage.setItem(k, JSON.stringify({log:[{day:'2027-01-01', b:'yamagara', un:1, tied:1}, {day:'2027-01-01', b:'suzume', un:3, tied:1}], snd:1})), KEY); await t.go('day=2027-01-01'); ok('前に引いた二羽が残っている', (await t.st()).musubi === 2);
  await hiku(t, ['uso', 'shimaenaga', 'mejiro'], 2); ok('五羽とも引いた後の文', (await t.st()).say === '五羽とも、また明日。', (await t.st()).say);
  const pos = ()=>t.page.evaluate(()=>[...__g.musubi].map(([r, g])=>r.b + g.position.toArray().map(v=>v.toFixed(3))).sort().join()), p0 = await pos();
  await t.tori('mejiro'); let s = await t.until(s=>s.acts); ok('もう一度押すと、同じくじが出る', s.log === 5 && s.tie === '結びなおす', s.tie); await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('結びなおすと、同じ所に戻る', await pos() === p0 && s.log === 5);
  await t.go('day=2027-01-01'); s = await t.st(); ok('開き直しても残る', s.log === 5 && s.musubi === 5 && s.say === '五羽とも、また明日。'); await owari(t, '後の三羽');
}
async function kirikae(browser){                           // 左上の「音」：押すと変わり、開き直しても残る
  const t = await open(browser), oto = ()=>t.page.evaluate(()=>[document.getElementById('snd').textContent, __g.SAVE.snd].join()), osu = async ()=>{ await t.page.touchscreen.tap(...await t.page.evaluate(()=>{ const r = document.getElementById('snd').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; })); await t.step(.1); };
  await t.go('reset&day=2027-01-01'); ok('はじめは 音 ON', await oto() === '音 ON,1', await oto()); for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1600, 900]]){ await t.page.setViewportSize({width:w, height:h}); const c = await t.sita(); ok(`© が下の端に出る ${w}×${h}`, c.on && c.ok, c.text); } await t.page.setViewportSize({width:390, height:844}); await t.page.waitForTimeout(200); await osu(); ok('音を押すと OFF', await oto() === '音 OFF,0', await oto()); await t.go('day=2027-01-01'); ok('開き直しても残る（音）', await oto() === '音 OFF,0', await oto()); await osu(); ok('もう一度押すと ON', await oto() === '音 ON,1', await oto()); await owari(t, '音');
}
async function asu(browser){                               // 次の日
  const t = await open(browser); await t.go('reset&day=2027-01-01'); await t.page.evaluate(k=>localStorage.setItem(k, JSON.stringify({log:__g.IDS.map((b, un)=>({day:'2027-01-01', b, un, tied:1})), snd:1})), KEY);
  await t.go('day=2027-01-02'); let s = await t.st(); ok('次の日は、また引ける', s.musubi === 5 && s.say === 'だれに引いてもらう？', s.say); await t.tori('yamagara'); await t.until(s=>s.wait); await t.tap(); await t.until(s=>s.wait && s.s === 'open'); await t.tap(); await t.until(s=>s.acts); await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('次の日の分が、隣に増える', s.musubi === 6 && s.log === 6, s.musubi); await owari(t, '次の日');
}
async function tochu(browser){                             // 渡したあとで閉じる・画面の大きさを変える・出る割合
  const t = await open(browser); await t.go('reset&day=2027-01-03'); await t.tori('uso'); await t.until(s=>s.wait); await t.tap(); await t.step(1); const un = await t.page.evaluate(()=>__g.SAVE.log[0].un);
  await t.go('day=2027-01-03'); let s = await t.st(); ok('渡したあとで閉じても、くじは残る', s.log === 1 && s.musubi === 0); await t.tori('uso'); s = await t.until(s=>s.acts); ok('結果でも © が出る', (c=>c.on && c.ok)(await t.sita())); ok('引き直しにならない', s.log === 1 && await t.page.evaluate(()=>__g.now.un) === un && s.tie === '枝に結ぶ', s.tie);
  await t.page.setViewportSize({width:844, height:390}); await t.page.waitForTimeout(300); await t.step(.2); const a = await t.page.evaluate(()=>({w:__g.renderer.domElement.width, h:__g.renderer.domElement.height, x:__g.GA.x})); ok('横にしても合わせ直す', a.w === 844 && a.h === 390 && a.x > 0, JSON.stringify(a)); ok('横の結果でも © が重ならない', (c=>c.on && c.ok)(await t.sita())); await t.page.setViewportSize({width:390, height:844}); await t.page.waitForTimeout(300);
  await t.push('bTie'); s = await t.until(s=>s.s === 'home'); ok('あとからでも結べる', s.musubi === 1);
  const c = await t.page.evaluate(()=>{ const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 200000; i++) n[__g.draw()]++; return n.map((v, i)=>[__g.UN[i].name, __g.UN[i].p, v/2000]); }); ok('出る割合', c.every(([, p, v])=>Math.abs(p - v) < .5), c.map(([n, p, v])=>`${n} ${v.toFixed(1)}/${p}`).join('　'));
  const i = await t.page.evaluate(()=>{ __g.paint(); const r = __g.renderer.info.render; return [r.calls, r.triangles]; }); console.log(`　 描く回数 ${i[0]}・三角形 ${i[1]}`); ok('誤りなし（途中）', !t.err.length, t.err.join(' / ')); await t.ctx.close();
}
const t0 = Date.now(), run = async f=>{ const b = await chromium.launch({args}); try { await f(b); } catch (e){ bad++; console.log('× ' + e.message); } await b.close(); };
await Promise.all([run(mae), run(ato), run(async b=>{ await tochu(b); await asu(b); await kirikae(b); })]);         // 三つ同時に
console.log(bad ? `だめな所 ${bad}` : '全部通った', `（${((Date.now() - t0)/1000).toFixed(0)} 秒）`); process.exit(bad ? 1 : 0);
