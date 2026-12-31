// 画面に出るかもしれない字を集める：画面とくじの文（fumi.json）と、鳥の名前（wears.json）
import fs from 'node:fs';
import path from 'node:path';
export function chars(root){
  const set = new Set(); const add = s=>{ for (const c of s) if (c.codePointAt(0) >= 0x20) set.add(c); };
  for (let i = 0x20; i < 0x7f; i++) set.add(String.fromCharCode(i));
  for (let i = 0x3041; i <= 0x3096; i++) set.add(String.fromCharCode(i));
  for (let i = 0x30a1; i <= 0x30fc; i++) set.add(String.fromCharCode(i));
  add('、。「」『』（）・…―ー〜？！／〇一二三四五六七八九十百元年月日第番令和©　');
  const d = path.join(root, 'src'), fumi = JSON.parse(fs.readFileSync(path.join(d, 'data/fumi.json'), 'utf8')); delete fumi['読み方'];
  add(JSON.stringify(fumi).replaceAll('｜', '')); for (const w of Object.values(JSON.parse(fs.readFileSync(path.join(d, 'data/wears.json'), 'utf8')).wears)) add(w.name);
  return [...set].sort().join('');
}
