// 使う字だけの書体（Shippori Mincho B1、SIL OFL 1.1）を Google Fonts から取り、assets/font/ に置く：node omikuji/tools/font.mjs
//   使う字＝src/ に出てくる日本語の字全部＋かな全部＋ASCII。文を直して新しい漢字が増えた時に回す（増えていれば build.mjs が知らせる）
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chars } from './chars.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'assets', 'font');
const text = chars(root), UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const get = (url, enc)=>execFileSync('curl', ['-sSfL', '-A', UA, url], { encoding:enc, maxBuffer:1 << 26 });   // curl は環境のプロキシを通る
for (const w of [500, 800]){
  const css = get(`https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@${w}&text=${encodeURIComponent(text)}`, 'utf8');
  const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]);
  if (urls.length !== 1) throw new Error('書体の返事が思った形でない\n' + css.slice(0, 400));
  const b = get(urls[0], 'buffer'); fs.writeFileSync(path.join(dir, `ShipporiMinchoB1-${w}.woff2`), b); console.log(w, (b.length/1024).toFixed(0) + ' KB');
}
fs.writeFileSync(path.join(dir, 'chars.txt'), text); console.log(text.length + ' 字');
