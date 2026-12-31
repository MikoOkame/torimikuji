// README に載せる絵（docs/）を、できあがった HTML から撮り直す：node tools/docs.mjs [home uso gazo iwai]（先に build.mjs。playwright が要る。名前を渡すと、その絵だけ）
//   home 枝の前　uso ウソが直した結果　gazo スズメの渡す場面と画像　iwai お祝い四つの画像を横に並べた一枚。皮や舞台を替えたら撮り直す
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(root, 'docs'), KEY = 'tori-mikuji-' + path.basename(root), HI = path.basename(root) + '-01-01';
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], err = [], kaku = (n, url)=>fs.writeFileSync(path.join(OUT, n), Buffer.from(url.split(',')[1], 'base64'));
async function open(q, log = [], dpr = 2){                 // log は [日, 鳥, 運勢] のならび
  const b = await chromium.launch({args}), p = await (await b.newContext({viewport:{width:390, height:844}, deviceScaleFactor:1, hasTouch:true, isMobile:true})).newPage(); p.on('pageerror', e=>err.push(String(e)));
  await p.addInitScript(([k, log])=>{ localStorage.setItem(k, JSON.stringify({log:log.map(([day, b, un])=>({day, b, un, tied:1})), snd:1})); window.yy = ()=>new Promise(r=>{ const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }, [KEY, log]);
  await p.goto(pathToFileURL(path.join(root, 'index.html')).href + `?step=1&dpr=${dpr}&day=${HI}` + q); await p.waitForFunction(()=>window.__ready); await p.evaluate(()=>window.__ready); return [b, p, n=>p.waitForTimeout(700).then(()=>p.screenshot({path:path.join(OUT, n), type:'jpeg', quality:86}))];
}
// 引いて、結果まで進める。coin は、お賽銭を待つ所で撮る絵の名前
async function hiku(p, id, toru, coin){
  await p.evaluate(id=>{ __g.erabu(id); }, id);
  for (let i = 0; i < 120; i++){ const s = await p.evaluate(async ()=>{ for (let k = 0; k < 36 && !__g.waiting; k++){ __g.frame(1/30, false); await yy(); } if (__g.waiting || __g.state === 'result') __g.paint(); return {w:__g.waiting, s:__g.state, a:!document.getElementById('acts').classList.contains('off')}; }); if (s.w && s.s === 'coin' && coin){ await toru(coin); coin = null; } if (s.a) return; if (s.w) await p.evaluate(()=>__g.touched()); } throw new Error(id + ' が進まない');
}
const E = {
  async home(){ const y = (+HI.slice(0, 4) - 1) + '-12-31', [b, p, toru] = await open('', [[y, 'yamagara', 1], [y, 'mejiro', 3], [HI, 'suzume', 2], [HI, 'uso', 4]]); await p.evaluate(()=>__g.step(.8)); await toru('shot-home.jpg'); await b.close(); },
  async uso(){ const [b, p, toru] = await open('&un=' + encodeURIComponent('末吉')); await hiku(p, 'uso', toru); await p.evaluate(()=>__g.step(.5)); await toru('shot-uso.jpg'); await b.close(); },
  async gazo(){ const [b, p, toru] = await open('&un=' + encodeURIComponent('中吉')); await hiku(p, 'suzume', toru, 'shot-coin.jpg'); await p.evaluate(()=>__g.openPhoto()); kaku('gazo.jpg', await p.evaluate(()=>document.getElementById('shot').src)); await b.close(); },
  async iwai(){
    const L = {}, K = ['kagami', 'mankai', 'hinode', 'omairi'], toru = async k=>{ const [b, p] = await open('&iwai=' + k, ['yamagara', 'suzume', 'uso', 'shimaenaga', 'mejiro'].map((id, i)=>[HI, id, [1, 3, 5, 4, 2][i]]), 1); L[k] = await p.evaluate(async ()=>{ __g.iwau(); for (let i = 0; i < 1800 && __g.state !== 'iwai'; i++){ __g.frame(1/30, false); await yy(); } return __g.shootIwai().toDataURL('image/jpeg', .95); }); return b; };
    for (const q of [K.slice(0, 2), K.slice(2)]) for (const b of await Promise.all(q.map(toru))) await b.close();
    const [b, p] = await open('', [], 1); kaku('iwai.jpg', await p.evaluate(async l=>{ const W = 432, H = 540, G = 12, c = document.createElement('canvas'); c.width = W*4 + G*3; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, H); x.imageSmoothingQuality = 'high'; for (let i = 0; i < 4; i++){ const m = new Image(); m.src = l[i]; await m.decode(); x.drawImage(m, i*(W + G), 0, W, H); } return c.toDataURL('image/jpeg', .88); }, K.map(k=>L[k]))); await b.close();
  },
};
const na = process.argv.slice(2).filter(n=>E[n]); for (const g of na.length ? [na] : [['home', 'uso', 'gazo'], ['iwai']]) await Promise.all(g.map(n=>E[n]()));
console.log(err.length ? err.join('\n') : 'docs/ の絵を撮った'); process.exit(err.length ? 1 : 0);
