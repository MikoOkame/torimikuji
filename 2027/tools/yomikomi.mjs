// 読み込み中の画面の鳥 assets/yomi/1〜8.webp を、ゲームのモデルから撮る：node tools/yomikomi.mjs（先に build.mjs。playwright と Pillow が要る）
//   やまが、くじをくわえて羽ばたく一巡りを八枚に割る。黒い地と白い地で一枚ずつ描き、差から透けぐあいを出す。皮やモデルを替えたら撮り直して、もう一度 build.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const W = 800, N = 8, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yomi-')), out = path.join(root, 'assets/yomi'); fs.mkdirSync(out, {recursive:true});
const browser = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await browser.newPage({viewport:{width:W, height:W}, deviceScaleFactor:1}), err = [];
page.on('pageerror', e=>err.push(String(e))); await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '?step=1&dpr=1&reset&day=2027-01-01'); await page.waitForFunction(()=>window.__ready); await page.evaluate(()=>window.__ready);
const sec = await page.evaluate(()=>{
  const g = window.__g, V = g.v3, b = g.HOME.yamagara; for (const id of g.IDS) g.HOME[id].free = false;
  b.air = true; b.floor = -9; b.set(V(0, 1, 0), .72); b.ue = 1; b.play('flying', {fade:0, speed:2.1}); b.face(0, 0, 0, 20); g.drawUra(g.kuji.tex[1].image); g.kuji.tex[1].needsUpdate = true; g.kuji.kakusu(true); g.kuwae(b); g.CAM.sway = 0;
  g.camSet({at:V(.01, 1.285, 0), w:1.02, h:0, yaw:0, el:.05, oy:0, ox:0}); const D = b.mix.clipAction([...b.acts].find(a=>a.getClip().name === 'flying').getClip()).getClip().duration/2.1;
  g.yomi = {b, D, tome:0}; for (let i = 0; i < 8*12; i++) g.frame(D/8, false);                        // 十二回羽ばたかせて、紙の揺れを落ち着かせる
  for (const o of [b.g, g.kuji.g]) o.traverse(c=>c.layers.set(5)); g.scene.traverse(c=>{ if (c.isLight) c.layers.enable(5); }); g.camera.layers.set(5);      // 鳥と紙と光だけを写す
  g.scene.background = null; return D;
});
for (let i = 0; i < N; i++){ const two = await page.evaluate(()=>{ const g = window.__g; g.camApply(); const r = [0x000000, 0xffffff].map(c=>{ g.renderer.setClearColor(c, 1); g.renderer.render(g.scene, g.camera); return g.renderer.domElement.toDataURL('image/png'); }); g.frame(g.yomi.D/8, false); return r; }); two.forEach((u, k)=>fs.writeFileSync(path.join(tmp, `${i}${'kw'[k]}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
await browser.close();
fs.writeFileSync(path.join(tmp, 'n.py'), `
import sys, numpy as np
from PIL import Image
T, O, N = sys.argv[1], sys.argv[2], int(sys.argv[3]); F = []
for i in range(N):
    k, w = (np.asarray(Image.open(f'{T}/{i}{c}.png').convert('RGB')).astype(float) for c in 'kw'); a = np.clip(1 - (w - k).mean(2)/255, 0, 1); a[a < .012] = 0
    F.append(np.dstack([np.clip(k/np.maximum(a, .02)[..., None], 0, 255), a*255]).round().astype('uint8'))
m = np.max([f[..., 3] for f in F], 0) > 0; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
print('鳥の入る枠', x0, y0, x1, y1, '　縁に触れていない' if min(x0, y0) > 0 and max(x1, y1) < m.shape[0] else '　× 切れている')
h = max(x1 - x0, y1 - y0) + 8; cx, cy = (x0 + x1)//2, (y0 + y1)//2
for i, f in enumerate(F): Image.fromarray(f).crop((cx - h//2, cy - h//2, cx - h//2 + h, cy - h//2 + h)).resize((440, 440), Image.LANCZOS).save(f'{O}/{i + 1}.webp', quality=82, method=6)
`);
console.log(execFileSync('python3', [path.join(tmp, 'n.py'), tmp, out, String(N)], {encoding:'utf8'}).trim()); fs.rmSync(tmp, {recursive:true});
console.log(err.length ? err.join('\n') : `八枚を撮った（一巡り ${sec.toFixed(2)} 秒、計 ${(fs.readdirSync(out).reduce((a, f)=>a + fs.statSync(path.join(out, f)).size, 0)/1024).toFixed(0)} KB）`); process.exit(err.length ? 1 : 0);
