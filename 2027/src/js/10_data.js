/* =====================================================================
   五羽・運勢・使う動き
   ===================================================================== */
// モデルから残す動き（build.mjs がこの一覧を読んで、ほかを外す）
const CLIPS = ['idle', 'hop', 'hop_big', 'flying', 'landing', 'hover', 'peck', 'peer', 'sit', 'sing', 'sing_hop', 'stretch', 'preen', 'alert', 'walk'];            // struggle は鷹に捕まった時の動きなので使わない（N、2026-12-31）

// 番号の順。kari：皮が届くまで、羽結びのそらの皮にかける色
const BIRDS = {
  yamagara:   {kari:0xe3a274},
  suzume:     {kari:0xbf9170},
  uso:        {kari:0xc4aeb6},
  shimaenaga: {kari:0xffffff},
  mejiro:     {kari:0xc2cd84},
};
const IDS = Object.keys(BIRDS);
const MUON = new Set(['shimaenaga', 'mejiro']);              // 足音を鳴らさない鳥（N、2026-12-31）
IDS.forEach((id, i)=>{ const {name, shu, scale = 1, ...wears} = DATA.wears[id]; Object.assign(BIRDS[id], {id, i, name, shu, s:scale, wears, koe:{suzume:3, mejiro:2}[id] || 1, line:FUMI.hitokoto[id]}); });

// 運勢。p は百回あたりの回数（N と決めた、2026-12-30）
const UN = [['大吉', 20], ['中吉', 20], ['小吉', 20], ['吉', 20], ['末吉', 12], ['凶', 8]].map(([name, p], i)=>({name, p, i}));
const DAIKICHI = 0, KYO = 5;
function draw(){
  const f = UN.findIndex(u=>u.name === Q.get('un')); if (f >= 0) return f;
  let r = Math.random()*100; for (const u of UN){ r -= u.p; if (r < 0) return u.i; } return DAIKICHI;
}
// 五羽そろった日のお祝い（72_iwai.js）。mita は見た演目。まだ見ていない中から、同じ確からしさで選ぶ
const ENMOKU = ['kagami', 'mankai', 'hinode', 'omairi'], KIME = ENMOKU.includes(Q.get('iwai')) ? Q.get('iwai') : null;
const erabuEnmoku = mita=>{ const L = ENMOKU.filter(k=>!mita.includes(k)); return KIME || L[Math.floor(Math.random()*L.length)]; };
const banme = (id, un)=>BIRDS[id].i*UN.length + un + 1;    // 第〇番（鳥と運勢の組で決まる。三十まで）

/* ---- 数と日付を漢字にする ---- */
const KAN = '〇一二三四五六七八九';
const kanji = n=>n < 10 ? KAN[n] : n < 20 ? '十' + (n%10 ? KAN[n%10] : '') : KAN[Math.floor(n/10)] + '十' + (n%10 ? KAN[n%10] : '');
const today = ()=>{ const q = Q.get('day'), d = q ? new Date(q + 'T09:00:00') : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const wareki = day=>{ const [y, m, d] = day.split('-').map(Number), r = y - 2018; return `令和${r === 1 ? '元' : kanji(r)}年${kanji(m)}月${kanji(d)}日`; };
