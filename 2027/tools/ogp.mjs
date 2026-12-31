// SNS の札の絵 ogp.jpg（1200×630）を、できあがった HTML から撮る：node tools/ogp.mjs（先に build.mjs。playwright が要る）
//   五羽が社の前に並び、真ん中のヤマガラがくじをくわえている。翼がどれも重ならない並び（メジロは、隣のいる側をたたむ）。皮や舞台を替えたら撮り直す
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await browser.newPage({viewport:{width:1200, height:630}, deviceScaleFactor:1}), err = [];
page.on('pageerror', e=>err.push(String(e))); await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '?step=1&dpr=2&reset&day=2027-01-01'); await page.waitForFunction(()=>window.__ready); await page.evaluate(()=>window.__ready);
await page.addStyleTag({content:'#say,#cr,#snd,#hits{display:none!important} #title{top:44px!important;right:66px!important;font-size:104px!important}'});
await page.evaluate(async ()=>{
  const g = window.__g, V = g.v3, A = [['suzume', -.411, 1.22, .30, 'idle', .06], ['uso', -.191, 1.10, .16, 'idle', .04], ['yamagara', .010, 1.30, .05, 'idle', 0], ['shimaenaga', .205, 1.18, -.30, 'idle', .10], ['mejiro', .375, 1.25, -.34, 'sing', 0]];
  for (const [id, x, z, yaw, clip, up] of A){ const b = g.HOME[id]; b.free = false; b.air = false; b.set(V(x, 0, z), yaw); b.play(clip, {fade:0}); b.face(up, 0, 0, 30); b.eye = 'open'; }
  g.HOME.mejiro.tojiru(false, true); g.HOME.uso.eye = 'cool'; g.HOME.mejiro.eye = 'smile'; const u = g.kuji.tex[1]; g.drawUra(u.image); u.needsUpdate = true; g.kuji.kakusu(true); g.kuwae(g.HOME.yamagara, .62);
  g.EDA.g.visible = false; g.camSet({at:V(.075, .215, 1.24), w:1.27, h:.60, yaw:-.05, el:.055, oy:-.10, ox:0}); g.CAM.sway = 0; await g.step(.9);
});
await page.screenshot({path:path.join(root, 'ogp.jpg'), type:'jpeg', quality:90}); await browser.close();
console.log(err.length ? err.join('\n') : 'ogp.jpg を撮った'); process.exit(err.length ? 1 : 0);
