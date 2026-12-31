// SNS の札の絵 ogp.jpg（1200×630）を、できあがった HTML から撮る：node tools/ogp.mjs（先に build.mjs。playwright が要る）
//   五羽参りの集合写真（77_omairi.js の sha）を横長に撮り、白いふちを付ける（N、2026-12-31）。カードではゆきの目を開けておく。カメラは五羽の正面に置いたまま、絵だけを左へずらして題字の場所を空ける（N）。皮や舞台を替えたら撮り直す
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await browser.newPage({viewport:{width:1200, height:630}, deviceScaleFactor:1}), err = [];
page.on('pageerror', e=>err.push(String(e))); await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '?step=1&dpr=2&reset&day=2027-01-01'); await page.waitForFunction(()=>window.__ready); await page.evaluate(()=>window.__ready);
await page.addStyleTag({content:'#say,#cr,#snd,#hits{display:none!important} #title{top:52px!important;right:56px!important;width:400px!important} #title small{font-size:32px!important} body::after{content:"";position:fixed;inset:0;border:18px solid #fffdf8;z-index:99;pointer-events:none}'});
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/logo/logo_futo.png'), 'base64');      // 森と門松に重なるので、白い縁の太いロゴにする
await page.evaluate(async logo=>{
  const i = document.querySelector('#title img'); i.src = logo; await i.decode();
  const g = window.__g, V = g.v3; g.EDA.g.visible = false; for (const id of g.IDS){ g.HOME[id].free = false; g.HOME[id].air = false; }
  const {mae} = g.IWAI.omairi.sha(); g.HOME.shimaenaga.eye = 'open'; g.HOME.shimaenaga.tick(0);
  g.camSet({at:V(0, .30, g.MARK.z), w:1.20, h:0, yaw:0, el:.04, oy:.13, ox:-.125}); g.CAM.sway = 0; g.camApply(); const ato = mae(); g.paint(); if (ato) ato();
}, logo);
await page.screenshot({path:path.join(root, 'ogp.jpg'), type:'jpeg', quality:90}); await browser.close();
console.log(err.length ? err.join('\n') : 'ogp.jpg を撮った'); process.exit(err.length ? 1 : 0);
