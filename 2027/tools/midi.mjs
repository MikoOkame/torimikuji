// 譜面（src/js/51_fu.js）から MIDI を書き出す：node omikuji/tools/midi.mjs → omikuji/bgm/tori-mikuji.mid
// 音の頭と長さは譜面のまま。格子（四分音符 480、十六分 120、三十二分 60）にぴったり乗る。強さも譜面の数字。乱数も揺らしも入れない
// 楽器ごとに一トラック。すくい上げる音（譜面の ^）は、音の高さを曲げずに、しるし（キューポイント）だけ付ける
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), { FU, fuyomi } = new Function(fs.readFileSync(path.join(HERE, '../src/js/51_fu.js'), 'utf8') + ';return {FU, fuyomi}')();
const PPQ = 480, S = PPQ/4, bars = FU.dan.reduce((a, d)=>a + d[1], 0), END = bars*16*S;
/* [譜面の名, トラック名, チャンネル, GM の音色] */
const TR = [['koto', 'Koto (melody)', 0, 107], ['koto2', 'Koto (accomp)', 1, 107], ['fue', 'Fue', 2, 77], ['sho', 'Sho (pad)', 3, 20], ['soko', '17-gen (bass)', 4, 107], ['tsuzumi', 'Tsuzumi (C4 pon / G4 ta)', 5, 116], ['taiko', 'Taiko', 6, 116], ['suzu', 'Suzu', 7, 112]];
const vlq = n=>{ const b = [n & 127]; while (n >>= 7) b.unshift((n & 127) | 128); return b; }, u32 = n=>[n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], str = s=>[...Buffer.from(s, 'ascii')], meta = (k, d)=>[255, k, ...vlq(d.length), ...d];
// [時刻, 並び, バイト列]。同じ時刻では、音を切るのが先、鳴らすのが後
function chunk(ev){ ev.sort((a, b)=>a[0] - b[0] || a[1] - b[1]); let t = 0; const out = []; for (const [at, , b] of [...ev, [END, 9, meta(47, [])]]){ if (!Number.isInteger(at)) throw new Error('格子から外れた音 ' + at); out.push(...vlq(at - t), ...b); t = at; } return [...str('MTrk'), ...u32(out.length), ...out]; }
const us = Math.round(60e6/FU.bpm); let bar = 0;
const head = [[0, 0, meta(3, str('Tori-Mikuji'))], [0, 1, meta(81, [us >> 16 & 255, us >> 8 & 255, us & 255])], [0, 1, meta(88, [4, 2, 24, 8])], ...FU.dan.map(([, n], i)=>{ const at = bar*16*S; bar += n; return [at, 2, meta(6, str(['Intro', 'A', 'B', 'C (miyako-bushi)', 'D', 'Outro'][i]))]; })];
let notes = 0; const tracks = TR.map(([k, name, ch, pg])=>{ const ev = [[0, 0, meta(3, str(name))], [0, 1, [192 | ch, pg]]]; for (const [t, ms, d, v, up] of fuyomi(FU[k])){ if (up) ev.push([t*S, 2, meta(7, str('scoop'))]); for (const m of ms){ ev.push([t*S, 4, [144 | ch, m, v]], [(t + d)*S, 3, [128 | ch, m, 0]]); notes++; } } return chunk(ev); });
const out = path.join(HERE, '../bgm/tori-mikuji.mid'); fs.mkdirSync(path.dirname(out), {recursive:true}); fs.writeFileSync(out, Buffer.from([...str('MThd'), ...u32(6), 0, 1, 0, TR.length + 1, PPQ >> 8, PPQ & 255, ...chunk(head), ...tracks.flat()]));
console.log(`bgm/tori-mikuji.mid：${FU.bpm} 拍/分・${bars} 小節・${TR.length} トラック・${notes} 音（${(fs.statSync(out).size/1024).toFixed(1)} KB）`);
