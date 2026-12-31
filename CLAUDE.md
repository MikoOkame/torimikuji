# 作業の決まり（torimikuji）

正月のおみくじ「鳥みくじ -ToriMikuji-」。年ごとにフォルダを分ける（N、2026-12-31）。口調などは N の個人設定に従う。

## 公開のリポジトリ

- **入れた時点で、誰でも見られる。** N の指示がなければ、作りかけも含めて `main` に commit・push する（上書きの push はしない）。N の原画（非公開の birds にある 2048px の皮・`original/`）は入れない（Claude の判断）。
- 作った AI の名前は `README.md` の表に書く。ゲーム内には出さない（N、2026-12-31）。画面・画像のほか、書き出す HTML の注記にも入れない。

## 年のフォルダ

- 年ごとに丸ごと独立させる。共有のフォルダを作らない。**出し終えた年は、N が頼んだ時だけ直す。**
- 次の年の始め方は `README.md`。
- 直すのは年のフォルダの `src/`。`index.html`（年のフォルダも直下も）は `tools/build.mjs` が書き出すので、手で直さない。
- 直したら `node <年>/tools/build.mjs` → `node <年>/tools/e2e.mjs`。終わったら、書き出した HTML をファイルを送る道具でチャットに出す。

## 画面の文

- コードを書く・直す前に、`MikoOkame/gamedev-notes` の `ui/ui_text_without_ai_smell.md` を読む。画面に出る文は、その型に当たらないように書く。読めなければ、作業の前に N に言う。
- 画面・くじ・共有の文は全部 `src/data/fumi.json`。

## 鳥

- モデル・皮・目・部位・大きさの元は `MikoOkame/birds`（非公開）。`assets/bird/`・`src/js/04_bird_v2.js`・`src/data/wears.json` は写しなので、ここで直さない。birds で直して `tools/send.py` で写す。
- 羽結びの鳥とも、夢の鳥（yume）とも別物。名前・番号・皮を混ぜない。
- くちばしは開かない（口パクはモデルにまだ無い）。`struggle` は鷹に捕まった時の動きなので使わない（N、2026-12-31）。

## iPhone の虹色の点々（N、2026-11-17）

- 半透明の絵（光の暈・霧・影など）を、canvas の描画（`createRadialGradient`・`globalAlpha`・`drawImage` など）で作らない。iPhone で透明に近い画素の色が崩れ、虹色の点々になる。`ImageData` に画素を直接書き、RGB は一色に固定してアルファだけ変える。three.js では `premultiplyAlpha = false`。
- iPhone 実機で確かめていなければ、そう書いて渡す。

## 曲（N）

- ヒューマナイズの乱数処理は禁止。強さと長さは手書き。MIDI は格子にぴったり合わせ、DAW で直しやすい形で書き出す。
