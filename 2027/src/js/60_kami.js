/* =====================================================================
   くじの紙面（1000 × 2000）。画面のくじも、共有する画像も、同じ絵を使う
   ===================================================================== */
const INK = '#33262b', SHU = '#b8392a', SHU2 = '#c4452f', KAMI = '#fbf5e6', AI = '#3b4468';
/* ---- 縦書き。棒と括弧は寝かせ、句読点と小さい字は右上へ寄せる ---- */
function tate(x, text, cx, y, size, {gap = 1.08, color = INK, weight = 500} = {}){
  x.fillStyle = color; x.font = `${weight} ${size}px Miku`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const ch of text){ const cy = y + size*gap/2;
    if ('ー…「」（）〜―'.includes(ch)){ x.save(); x.translate(cx, cy); x.rotate(Math.PI/2); if (ch === 'ー') x.scale(1, -1); x.fillText(ch, 0, 0); x.restore(); }
    else if ('、。'.includes(ch)) x.fillText(ch, cx + size*.62, cy - size*.60);
    else if ('ぁぃぅぇぉっゃゅょァィゥェォッャュョ'.includes(ch)) x.fillText(ch, cx + size*.10, cy - size*.08);
    else x.fillText(ch, cx, cy);
    y += ch === '　' ? size*gap*.6 : size*gap; }
  return y;
}
// 一列 max 字までで折る。句点・読点の後ろを優先し、行の頭に句読点や小さい字を置かない
function oru(text, max){
  const out = []; for (const part of text.split('／')){ let s = part; while ([...s].length > max){ const a = [...s]; let cut = max; for (let i = max; i > max*.45; i--) if ('。、'.includes(a[i - 1])){ cut = i; break; } while (cut < a.length && '。、ーっゃゅょッャュョ」'.includes(a[cut]) && cut <= max) cut++; out.push(a.slice(0, cut).join('')); s = a.slice(cut).join('').trim(); } if (s) out.push(s); }
  return out;
}
function washi(x, W, H, seed, base = KAMI){
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++){ const a = hash(seed + i*3)*TAU, l = 14 + hash(seed + i*3 + 1)*60, px = hash(seed + i*7)*W, py = hash(seed + i*7 + 2)*H; x.strokeStyle = i%3 ? '#f5eddb' : '#fffaf0'; x.lineWidth = 1 + hash(i + seed)*2; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a)*l*.5 + 6, py + Math.sin(a)*l*.5, px + Math.cos(a)*l, py + Math.sin(a)*l); x.stroke(); }
}
/* ---- 足跡の印 ---- */
function ashiato(x, cx, cy, r, col, rot = 0){ x.save(); x.translate(cx, cy); x.rotate(rot); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = r*.20; for (const a of [-.62, 0, .62]){ x.beginPath(); x.moveTo(0, r*.18); x.quadraticCurveTo(Math.sin(a)*r*.6, -Math.cos(a)*r*.35, Math.sin(a)*r*1.0, -Math.cos(a)*r*.86); x.stroke(); } x.beginPath(); x.moveTo(0, r*.18); x.lineTo(0, r*.78); x.stroke(); x.restore(); }
/* ---- 運勢の字（N の筆、2026-12-31）。ji_ は花や鳥の飾りごと、ko_ は字だけの小さい版。白地に黒の透けない絵を型にして、下の色と混ぜた画素を直接書く（半透明の画素を通さない） ---- */
const JI = {大吉:'daikichi', 中吉:'chukichi', 小吉:'shokichi', 吉:'kichi', 末吉:'suekichi', 凶:'kyou'}, JI_H = {大吉:655, 中吉:712, 小吉:712, 吉:716, 末吉:712, 凶:524}, rgb = c=>[1, 3, 5].map(i=>parseInt(c.slice(i, i + 2), 16));
function somu(e, w, h, color, sita){           // 型 e を w × h で、sita（下の画素か、一色）に color で刷った絵
  const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d', {willReadFrequently:true}); y.imageSmoothingQuality = 'high'; y.fillStyle = '#ffffff'; y.fillRect(0, 0, w, h); y.drawImage(e, 0, 0, w, h);
  const d = y.getImageData(0, 0, w, h), q = d.data, [R, G, B] = rgb(color), s = typeof sita === 'string' ? rgb(sita) : sita.data, one = typeof sita === 'string';
  for (let i = 0; i < q.length; i += 4){ const k = q[i]/255, o = one ? 0 : i; q[i] = R + (s[o] - R)*k; q[i + 1] = G + (s[o + 1] - G)*k; q[i + 2] = B + (s[o + 2] - B)*k; q[i + 3] = 255; }
  y.putImageData(d, 0, 0); return c;
}
function daiji(x, name, cx, cy, color){ const e = kaoE['ji_' + JI[name]], h = JI_H[name], w = Math.round(e.width*h/e.height), X = Math.round(cx - w/2), Y = Math.round(cy - h/2); x.drawImage(somu(e, w, h, color, x.getImageData(X, Y, w, h)), X, Y); }
// 字だけを、一色の地の上に。cy は真ん中、W × H に収める
function koji(x, name, cx, cy, W, H, color, ji){ const e = kaoE['ko_' + JI[name]], k = Math.min(W/e.width, H/e.height), w = Math.round(e.width*k), h = Math.round(e.height*k); x.drawImage(somu(e, w, h, color, ji), cx - w/2, cy - h/2); }

/* ---- 鳥の絵（N、2026-12-31）。種類ではなく、運勢で表情を分ける。白地に墨色の、透けない絵なので、乗算で紙に刷り込む（半透明の画素を通さない） ---- */
const KAO = {大吉:'daikichi', 中吉:'nikkori', 小吉:'nikkori', 吉:'sumashi', 末吉:'sumashi', 凶:'kyo'}, KAO_TORI = {suzume:{大吉:'sanba', 中吉:'sanba_futsu', 小吉:'sanba_futsu', 吉:'sanba_futsu', 末吉:'sanba_futsu'}, shimaenaga:{大吉:'shippo', 中吉:'yuki', 小吉:'yuki', 吉:'yuki', 末吉:'yuki'}, mejiro:{中吉:'wakaba', 小吉:'wakaba', 吉:'wakaba', 末吉:'wakaba'}}, KAO_ORI = {sanba:30, sanba_futsu:30}, KAO_S = {sanba_futsu:.58, sanba:.60, wakaba:.575, yuki:.58, shippo:.595, daikichi:.535, nikkori:.60, sumashi:.60, kyo:.545}, kaoE = {};
const loadKao = ()=>Promise.all(Object.keys(DATA.kao).map(async k=>{ kaoE[k] = await loadImg('data:image/png;base64,' + DATA.kao[k]); }));
// KAO_ORI：下が開いている絵は、下げて、朱い線の上に乗せる
function kaoSuru(x, id, name, cx, y){ const k = (KAO_TORI[id] || {})[name] || KAO[name], e = kaoE[k], w = Math.round(e.width*KAO_S[k]), h = Math.round(e.height*KAO_S[k]); x.save(); x.globalCompositeOperation = 'multiply'; x.imageSmoothingQuality = 'high'; x.drawImage(e, Math.round(cx - w/2), Math.round(y - h) + (KAO_ORI[k] || 0), w, h); x.restore(); }

/* face：表。mae：ウソが替える前（一言は「……」）。naoshi：ウソが直した裏（元の運勢に二重線と訂正印） */
function drawKuji(cv, id, un, day, {mae = false, naoshi = null} = {}){
  const x = cv.getContext('2d', {willReadFrequently:true}), W = 1000, H = 2000, b = BIRDS[id], u = UN[un]; washi(x, W, H, b.i*77 + un*13 + (naoshi === null ? 0 : 500));
  const M = 46, P0 = 74, P1 = 850, red = un === DAIKICHI, blue = un === KYO, on = red ? '#fff3dc' : blue ? '#eceaf2' : INK, sub = red ? '#ffe2bf' : blue ? '#cfd1e4' : INK;
  x.strokeStyle = SHU; x.lineWidth = 5; x.strokeRect(M, M, W - M*2, H - M*2); x.lineWidth = 2; x.strokeRect(M + 14, M + 14, W - M*2 - 28, H - M*2 - 28);
  /* 上：運勢 */
  if (red || blue){ x.fillStyle = red ? SHU2 : AI; x.fillRect(P0, P0, W - P0*2, P1 - P0); for (let i = 0; i < 260; i++){ x.fillStyle = red ? (i%2 ? '#c94c35' : '#bd3f2a') : (i%2 ? '#414b71' : '#363e60'); x.fillRect(P0 + hash(i + un)*(W - P0*2 - 60), P0 + hash(i + 300)*(P1 - P0 - 3), 20 + hash(i + 80)*40, 2); } }
  else { x.fillStyle = SHU; x.fillRect(P0, P1 - 3, W - P0*2, 3); x.fillRect(P0, P1 - 12, W - P0*2, 1.5); }
  const cx = W/2; daiji(x, u.name, red ? cx + 15 : cx, (P0 + P1)/2, un > 0 && !blue ? SHU : on);
  const by = tate(x, `第${kanji(banme(id, naoshi === null ? un : naoshi))}番`, W - 116, P0 + 40, 50, {color:sub}); tate(x, `（${b.shu}）`, 116, tate(x, b.name, 116, P0 + 40, 50, {color:sub}) - 4, 40, {color:sub, gap:1.04});       // 名前と、鳥の種類（N、2026-12-31。木の札は名前だけ）
  /* ウソの訂正：元の運勢を二重線で消し、足跡の訂正印 */
  if (naoshi !== null && naoshi !== un){ const nm = UN[naoshi].name, n = [...nm].length, hh = n > 1 ? 196 : nm === '凶' ? 118 : 150, tx = W - 152, ty = by + 30; koji(x, nm, tx, ty + hh/2, 134, hh, '#f3b492', SHU2); x.strokeStyle = '#fff6e4'; x.lineWidth = 6; for (const d of [-8, 8]){ x.beginPath(); x.moveTo(tx + d, ty - 14); x.lineTo(tx + d, ty + hh + 14); x.stroke(); }
    x.fillStyle = '#fbf0dc'; x.beginPath(); x.arc(156, P1 - 122, 66, 0, TAU); x.fill(); x.strokeStyle = SHU; x.lineWidth = 5; x.beginPath(); x.arc(156, P1 - 122, 56, 0, TAU); x.stroke(); ashiato(x, 156, P1 - 120, 37, SHU, -.25); }
  /* 中：鳥の一言 */
  const line = mae ? b.line['まえ'] : b.line[UN[naoshi === null ? un : naoshi].name], dare = [], cols = line.split('／').flatMap((s, i)=>s.split('｜').flatMap(p=>oru(p, 9)).map(c=>{ dare.push(i); return c; })), Y = 1492, voices = b.koe > 1;   // 何羽かで話す時は、声ごとに一段ずつ下げる（dare：その行を話すのが何羽目か）
  const len = c=>[...c].length - ('。、'.includes(c[c.length - 1]) ? .55 : 0), room = Y - 62 - P1 - 56, step = voices ? .62 : 0, need = Math.max(...cols.map((c, i)=>len(c)*1.1 + dare[i]*step)), fs = Math.min(76, room/need), pitch = fs*1.56, x0 = 742 + (cols.length - 1)*pitch/2, top = P1 + 56 + (room - need*fs)*.36;
  cols.forEach((c, i)=>tate(x, c, x0 - i*pitch, top + dare[i]*step*fs, fs, {gap:1.1}));
  kaoSuru(x, id, u.name, 334, Y - 62);                        // 鳥は左下、言葉は右。鳥が話しているように見せる
  /* 下：願事・待人・失物 */
  x.fillStyle = SHU; x.fillRect(P0, Y - 32, W - P0*2, 2);
  const w = (W - P0*2)/3; for (const i of [1, 2]) x.fillRect(W - P0 - w*i, Y - 4, 1.5, 352);
  FUMI.kou.forEach((k, i)=>{ const c = W - P0 - w*(i + .5), ls = oru(FUMI.un[u.name][i], 8), n = ls.length + 1, p = 64, sx = c + (n - 1)*p/2; tate(x, k, sx, Y + 4, 48, {color:SHU, weight:800}); ls.forEach((l, j)=>tate(x, l, sx - (j + 1)*p, Y + 4, 46, {gap:1.05})); });
  /* 足もと */
  x.fillStyle = INK; x.font = '500 40px Miku'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(FUMI.title, P0 + 18, H - 96); x.textAlign = 'right'; x.fillText(wareki(day), W - P0 - 18, H - 96);
}
// 裏：足跡を散らした地紋。いちばん下の一折りは、畳んだ時に表へ出る所なので、題を刷る
function drawUra(cv){ const x = cv.getContext('2d', {willReadFrequently:true}); washi(x, 1000, 2000, 901); for (let r = 0; r < 13; r++) for (let i = 0; i < 6; i++) ashiato(x, 90 + i*165 + (r%2)*82, 90 + r*152, 30, '#ecc9b6', ((r + i)%2 ? .3 : -.3));
  const h = 2000/SEG, y = 2000 - h; x.fillStyle = KAMI; x.fillRect(0, y, 1000, h); x.strokeStyle = SHU; x.lineWidth = 5; x.strokeRect(20, y + 20, 960, h - 40); x.lineWidth = 2; x.strokeRect(32, y + 32, 936, h - 64);
  x.fillStyle = SHU; x.font = '800 104px Miku'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...FUMI.title].forEach((ch, i, a)=>x.fillText(ch, 500 + (i - (a.length - 1)/2)*128, y + h/2 + 2)); for (const s of [-1, 1]) ashiato(x, 500 + s*368, y + h/2 + 4, 46, SHU, s*.3); }
