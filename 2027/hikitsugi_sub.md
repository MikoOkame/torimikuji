# 引き継ぎ：鳥の声のサブハーモニクス（Sub）

2026-12-31。「鳥の声」（`MikoOkame/torinokoe`）に、音色のつまみ Sub が増えた。**鳥みくじの `src/js/53_koe.js` はまだこれを読まない。** Sub を使った声を置いても誤りは出ず、Sub 無しの音で鳴る。このファイルのほかは、何も変えていない。

## やること

1. `src/js/53_koe.js` に下の差分を入れる。
2. N が Sub を使って作った声を `src/data/koe/` に置く（置き方は `README.md` の「声」）。
3. `node 2027/tools/build.mjs` → `node 2027/tools/e2e.mjs`。
4. `node 2027/tools/hakaru.mjs oto` で、声と曲の大きさの差を見る。音の波はいちばん大きい所をそろえてから鳴らすが、Sub を上げると波の形が変わるので、聞こえる大きさは変わりうる。
5. 済んだら `README.md` の「声」に Sub のことを一行足し、このファイルを消す。

今入っている `suzume.json` は Sub を使っていない。差分だけ入れても、音は変わらない。

## Sub とは

- 保存の名前は `voices[].sh`（0〜100、声ごと）。無い時は 0。0 なら前と同じ音。
- 声の振動を、一回ごとに強・弱と揺らす。揺らす速さは線の高さのちょうど半分で、線の動きにも、`ji`（細かい震え）にも付いていく。サイン波なら、線の 1/2 倍（1 オクターブ下）と 1.5 倍の音が足される。
- 大きさ：25 で元の音の 1/4、50 で半分、100 で元の音と同じ。
- きっかけ：N が、本物の鳥にある「オクターブ違いの音が同時に鳴っているようなノイズっぽい音」が `nz`（かすれ）では砂嵐のようになって出ない、と気づいた。その正体がサブハーモニクスだというのは Claude の推測で、元の音では確かめていない。似ているかの判定は N。

## 差分（`2027/src/js/53_koe.js`）

リポジトリの直下で `git apply` できる。当たらなければ、`HAJIME` に `sh:0` を足し、`hon` の中を下のとおりに直す。

```diff
diff --git a/2027/src/js/53_koe.js b/2027/src/js/53_koe.js
index 5785811..5c4d5a0 100644
--- a/2027/src/js/53_koe.js
+++ b/2027/src/js/53_koe.js
@@ -9,3 +9,3 @@ const KOE = (()=>{
   /* ---- torinokoe の形を読む ---- */
-  const HAJIME = {wv:'sine', hb:[1], hm:20, vol:100, mute:false, ru:0, rr:180, ji:0, nz:0, db:0}, HAJIME_E = {at:6, dc:80, su:100, rl:30};
+  const HAJIME = {wv:'sine', hb:[1], hm:20, vol:100, mute:false, ru:0, rr:180, ji:0, nz:0, db:0, sh:0}, HAJIME_E = {at:6, dc:80, su:100, rl:30};
   function yomu(o){
@@ -38,3 +38,5 @@ const KOE = (()=>{
       let m = 0; for (const v of f) m += Math.log2(v); lw += owari(s) - at(s); ls += m/f.length*(owari(s) - at(s));                                     // 声の真ん中の高さ。線の長さで重みを付けた平均
-      const G = v=>{ const g = oc.createGain(); g.gain.value = v; return g; }, g = G(0), hon = (cent, seed)=>{ const q = oc.createOscillator(), h = G(o.db > 0 ? .5 : 1); q.setPeriodicWave(W[s.v || 0]); q.frequency.setValueCurveAtTime(f, t0, dur); if (o.ji > 0 || cent) q.detune.setValueCurveAtTime(furue(dur, o.ji, seed).map(x=>x + cent), t0, dur); q.connect(h).connect(g); q.start(t0); q.stop(end); };
+      const G = v=>{ const g = oc.createGain(); g.gain.value = v; return g; }, g = G(0), hon = (cent, seed)=>{ const q = oc.createOscillator(), h = G(o.db > 0 ? .5 : 1), yure = o.ji > 0 || cent ? furue(dur, o.ji, seed).map(x=>x + cent) : null; let z = q; q.setPeriodicWave(W[s.v || 0]); q.frequency.setValueCurveAtTime(f, t0, dur); if (yure) q.detune.setValueCurveAtTime(yure, t0, dur);
+        if (o.sh > 0){ const k = o.sh/50, e = 1/Math.sqrt(1 + k*k/2), v = oc.createOscillator(), vg = G(k*e), am = G(e); v.frequency.setValueCurveAtTime(f.map(x=>x/2), t0, dur); if (yure) v.detune.setValueCurveAtTime(yure, t0, dur); v.connect(vg).connect(am.gain); q.connect(am); z = am; v.start(t0); v.stop(end); }      // sh：サブハーモニクス。一回ごとに強・弱と揺らす。速さは線の高さのちょうど半分
+        z.connect(h).connect(g); q.start(t0); q.stop(end); };
       g.gain.setValueCurveAtTime(ga, t0, dur); hon(0, 1); if (o.db > 0) hon(o.db, 2); let out = g;                                                        // db：少しずらした二本目の声
```

気を付ける所：

- 揺らす側（`v`）には、鳴らす側（`q`）と**同じ** `yure` を渡す。別の震えにすると半分の高さからずれて、濁り方が変わる。
- `db`（二本目の声）にも、その声自身の高さで掛ける。`hon` の中に入れてあるのはそのため。
- `ref`（和音に合わせる時の、声の真ん中の高さ）は線の高さのままでいい。

## 確かめたこと・確かめていないこと

- 差分を入れた `53_koe.js` の `tsukuru` と、torinokoe の `build()` の波を、Chromium で比べた。`suzume.json` と `komadori.json` で、Sub 0・40・100 のどれも差は 0（torinokoe の Reverb と、両方の `nz` は切った。`nz` は乱数の列が違うので、もともと一致しない）。
- Sub 0 では、今の `53_koe.js` とも差は 0（torinokoe の `voices/` の五つ）。
- ゲームに入れて鳴らすこと、build・e2e、曲と合わせた時の聞こえ方、iPhone の実機は、どれもまだ。

元の実装は torinokoe の `index.html` の `build()` の中の `sub()`、説明は同じリポジトリの `docs/handoff.md`。
