// 鳥みくじを1枚の HTML にまとめる：node tools/build.mjs [--url 公開先の URL]（年のフォルダの中で）
//   src/index.html の <!--@js--> に src/js/*.js を名前の順でつなげて入れ、{{…}} を素材に置き換える。出力は年のフォルダの index.html（単体で動く。通信なし）。
//   年はフォルダの名前（西暦四桁）で決まり、記録の名前と公開先の URL に入る。フォルダを写して次の年を作っても、前の年と混ざらない。
//   いちばん新しい年の build は、リポジトリの直下の index.html（その年へ送る入口）も書く。
//   SNS の札（OGP）は、公開先の ogp.jpg（node tools/ogp.mjs で撮る）を指す。公開先は GitHub Pages の URL。ほかへ置く時は --url。
// 直すのは src/ の中だけ。index.html は手で編集しない。鳥（assets/bird/ と 04_bird_v2.js・wears.json）は birds の写しなので birds で直す。
// src/js/00_tools.js で関数 ToriMikuji が開き、99_boot.js の最後の } で閉じる。ファイルは全部その中身（04_bird_v2.js だけは birds の写しのままで、中に入れても動く）。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { slim } from './glb.mjs';
import { chars } from './chars.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src'), rd = (...p)=>fs.readFileSync(path.join(root, ...p)), b64 = b=>b.toString('base64');
const nen = path.basename(root); if (!/^\d{4}$/.test(nen)) throw new Error('フォルダの名前は西暦四桁：' + nen);
const urlAt = process.argv.indexOf('--url'), url = (urlAt > 0 ? process.argv[urlAt + 1] : `https://mikookame.github.io/torimikuji/${nen}/`).replace(/\/?$/, '/');

const have = new Set(rd('assets/font/chars.txt').toString('utf8')), lack = [...chars(root)].filter(c=>!have.has(c));
if (lack.length) throw new Error('書体に無い字がある：' + lack.join('') + '　先に node tools/font.mjs');

const jsDir = path.join(src, 'js');
// 行の途中の // のあとに命令が残っていないか（行をつなぐ直しで、続きの命令が注記に飲まれ、黙って動かなくなったことがある）
for (const f of fs.readdirSync(jsDir).filter(f=>f.endsWith('.js'))) fs.readFileSync(path.join(jsDir, f), 'utf8').split('\n').forEach((l, i)=>{ const m = l.match(/(?<![:'"\\])\/\/(.*)$/); if (m && /(await \w|const \w+ =|\);|;\s*\})/.test(m[1])) throw new Error(`${f} の ${i + 1} 行目：注記の中に命令がある「${m[1].trim().slice(0, 60)}」`); });
const js = fs.readdirSync(jsDir).filter(f=>f.endsWith('.js')).sort().map(f=>`/* ======== ${f} ======== */\n` + fs.readFileSync(path.join(jsDir, f), 'utf8')).join('\n');
try { new vm.Script(js, {filename:'js'}); }                                            // 文法だけ先に確かめて、どのファイルの何行目かを言う
catch (e){ const n = +((e.stack.match(/^js:(\d+)/) || [])[1] || 0), head = js.split('\n').slice(0, n), at = head.map(l=>/^\/\* ======== (\S+) ======== \*\/$/.test(l)).lastIndexOf(true); throw new Error(`文法の誤り：${e.message}（${at < 0 ? '場所は不明' : head[at].split(' ')[2] + ' の ' + (n - at - 1) + ' 行目'}）`); }

// 鳥：着ている部位と、コードに出てくる動きだけを残す
const fumi = JSON.parse(rd('src/data/fumi.json')), wears = JSON.parse(rd('src/data/wears.json')).wears; delete fumi['読み方']; if (!fumi.credit.includes(nen)) throw new Error(`© の年が、フォルダの年（${nen}）と違う：${fumi.credit}（src/data/fumi.json）`);
const PART = ['body', 'beak', 'foot', 'crest', 'key'], worn = new Set(['body_01', 'beak_01', 'foot_01', 'eye_01']);
for (const w of Object.values(wears)) for (const k of PART) if (w[k]) worn.add(k + '_' + String(w[k]).padStart(2, '0'));
const m = js.match(/const CLIPS = \[([^\]]+)\]/); if (!m) throw new Error('CLIPS の一覧が無い');
const clips = new Set([...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]));
const S = slim(rd('assets/bird/Bird_02.glb'), { mesh:n=>worn.has(n), clip:n=>clips.has(n) });
for (const w of worn) if (!S.names.includes(w)) throw new Error('モデルに無い部位：' + w);
for (const c of clips) if (!S.clips.includes(c)) throw new Error('モデルに無い動き：' + c);
const skin = {}, sd = path.join(root, 'assets/bird/skin');
if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd)){ const k = f.match(/^tex_bird_omikuji_\d+_([a-z]+)\.jpg$/); if (k) skin[k[1]] = b64(fs.readFileSync(path.join(sd, f))); }
const kari = Object.keys(wears).filter(k=>!skin[k]);

// 声：torinokoe から出した物を、src/data/koe/<鳥>.json か .txt に置く（中身は JSON でも、それを base64 にした物でもいい）
const koe = {}, kd = path.join(src, 'data/koe');
for (const f of fs.readdirSync(kd)){ const [, id] = f.match(/^([a-z]+)\.(?:json|txt)$/) || []; if (!wears[id]) throw new Error('src/data/koe/ に、五羽のどれでもない名前がある：' + f); if (koe[id]) throw new Error('声が二つある：' + id); const s = fs.readFileSync(path.join(kd, f), 'utf8').trim(), o = JSON.parse(s.startsWith('{') ? s : Buffer.from(s, 'base64').toString('utf8')); if (!Array.isArray(o.strokes) || !o.strokes.length) throw new Error('torinokoe の形ではない：' + f); koe[id] = o; }
const damari = Object.keys(wears).filter(k=>!koe[k]);

// くじの紙に刷る鳥：N の絵。名前は 60_kami.js の KAO と同じ
const kao = {}, ed = path.join(root, 'assets/kuji'); for (const f of fs.readdirSync(ed)) kao[f.replace(/\.png$/, '')] = b64(fs.readFileSync(path.join(ed, f)));

const DATA = `{nen:"${nen}",fumi:${JSON.stringify(fumi)},wears:${JSON.stringify(wears)},glb:"${b64(S.glb)}",eye:"${b64(rd('assets/bird/tex_bird_eye_01.png'))}",kari:${kari.length ? `"${b64(rd('assets/bird/kari.jpg'))}"` : 'null'},skin:${JSON.stringify(skin)},koe:${JSON.stringify(koe)},kao:${JSON.stringify(kao)},logo:"${b64(rd('assets/logo/logo.png'))}",logoFuto:"${b64(rd('assets/logo/logo_futo.png'))}"}`;
const ogp = `<meta property="og:type" content="website"><meta property="og:title" content="${fumi.title}"><meta property="og:description" content="${fumi.say.pick}"><meta property="og:url" content="${url}"><meta property="og:image" content="${url}ogp.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${fumi.iwai.omairi.name}"><meta property="og:locale" content="ja_JP"><meta name="description" content="${fumi.say.pick}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${url}">`;
// アイコン：N の絵（わかば）。タブとホーム画面で使う。d はページから見た、画像のある所
const icon = d=>`<link rel="icon" type="image/png" sizes="48x48" href="${d}icon-48.png"><link rel="icon" type="image/png" sizes="512x512" href="${d}icon-512.png"><link rel="apple-touch-icon" sizes="180x180" href="${d}icon-180.png"><meta name="apple-mobile-web-app-title" content="${fumi.title}">`;
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const put = (k, v)=>{ if (!html.includes(k)) throw new Error('src/index.html に ' + k + ' が無い'); html = html.replace(k, ()=>v); };
put('<!--@js-->', js); put('<!--@ogp-->', ogp + '\n' + icon('')); put('{{data}}', DATA); put('{{three}}', fs.readFileSync(path.join(root, 'vendor/three-bundle.js'), 'utf8'));
const yomi = fs.readdirSync(path.join(root, 'assets/yomi')).filter(f=>f.endsWith('.webp')).sort(); if (yomi.length !== 8) throw new Error('読み込み中の鳥が八枚ない：node tools/yomikomi.mjs');
put('{{yomi}}', yomi.map((f, i)=>`<img alt="" style="animation-delay:${(-.96 + i*.12).toFixed(2)}s" src="data:image/webp;base64,${b64(rd('assets/yomi', f))}">`).join('')); put('{{yomiBun}}', fumi.yomi); put('{{yominaosu}}', fumi.yominaosu);
put('{{font500}}', b64(rd('assets/font/ShipporiMinchoB1-500.woff2'))); put('{{font800}}', b64(rd('assets/font/ShipporiMinchoB1-800.woff2')));
fs.writeFileSync(path.join(root, 'index.html'), html);

// 入口：いちばん新しい年へ送るだけのページ。SNS の札は年の版と同じ
const newest = fs.readdirSync(path.join(root, '..')).filter(d=>/^\d{4}$/.test(d)).sort().pop() === nen;
if (newest) fs.writeFileSync(path.join(root, '../index.html'), `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#4a5788">
<title>${fumi.title}</title>
${ogp}
${icon(nen + '/')}
<meta http-equiv="refresh" content="0;url=${nen}/">
<!-- いちばん新しい年へ送る入口。${nen}/tools/build.mjs が書き出す。手で直さない -->
<style>html{background:#4a5788}a{color:#fff8ea}</style>
</head>
<body><a href="${nen}/">${fumi.title} ${nen}</a></body>
</html>
`);
console.log(`${nen}/index.html ${newest ? 'と、入口の index.html ' : ''}を作った（${(html.length/1024).toFixed(0)} KB。鳥 ${(S.glb.length/1024).toFixed(0)} KB）` + (kari.length ? `\n仮の姿の鳥：${kari.map(k=>wears[k].name).join('・')}（皮がまだ）` : '') + (damari.length ? `\n鳴かない鳥：${damari.map(k=>wears[k].name).join('・')}（声がまだ）` : ''));
