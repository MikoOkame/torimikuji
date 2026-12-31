# 鳥みくじ -ToriMikuji-

正月のおみくじ。N の鳥に五円玉を渡すと、社まで行ってくじを引いてくる。年ごとに一つずつ作り、年の名前のフォルダに分ける（N、2026-12-31）。

| 年 | 遊ぶファイル | 出る鳥 | 作った人 |
|---|---|---|---|
| [2027](2027/README.md) | `2027/index.html` | ヤマガラ・スズメ・ウソ・シマエナガ・メジロ | N：企画、鳥のモデルと皮、見た目と動きの判断。Claude Opus 5.6（Claude Code）：コード、舞台のモデル、芝居、曲と効果音、文の下書き |

AI の名前はここに記録するだけで、ゲーム内には出さない（N、2026-12-31）。

## 置き方

- **年のフォルダは、それだけで完結させる。** コード・素材・three.js・書体・道具・書き出した HTML を、年ごとに全部持つ。二つの年で共有しない。翌年に何を直しても、前の年の版は動いたまま残る。
- 直下の `index.html` は、いちばん新しい年へ送るだけの入口。いちばん新しい年の build が書き出す。
- GitHub Pages で公開中。`https://mikookame.github.io/torimikuji/` が入口、`https://mikookame.github.io/torimikuji/2027/` が 2027 年の版（`.nojekyll` は、中身をそのまま出すための印）。

## 次の年を作る時

1. `cp -r 2027 2028`。引いたくじの記録の名前と、公開先の URL は、フォルダの名前から決まるので直さない。
2. `2028/src/data/fumi.json` の `credit` の年を直す（フォルダの年と違うと build が止まる）。
3. 鳥を入れるのは birds から：`python3 tools/send.py tori-mikuji --to <torimikuji>/2028`。五羽を入れ替えるなら、birds の `cast/` に新しい配役を作り、`games.json` に行を足す。皮の名前は `tex_bird_omikuji_NN_<id>.jpg` の形のまま。種類を替える時は、`src/js/` に直に書いてある id（`10_data.js`・`48_tori.js` など九つのファイル）と、`fumi.json` の一言も直す。build は黙って通るが、開くと止まる。
4. `node 2028/tools/build.mjs`。入口の行き先も 2028 に替わる。続けて `node 2028/tools/ogp.mjs`（SNS の札の絵）と `node 2028/tools/docs.mjs`（説明の絵）。撮り直さないと、去年の絵のまま。
5. この表に行を足し、`2028/README.md` を直す。
