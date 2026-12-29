# 上海用の追加牌

[English](README.md) · **[ブラウザーで見る](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=ja)** · [追加牌一式をダウンロード（ビューアー・Blender版付き）](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-solitaire.zip) · [3Dの見本](3d/engraved.png) · [3Dファイル一覧](3d/manifest.json)

[日本麻雀の基本セット](https://github.com/hiroshi-manabe/mahjong-tiles)と組み合わせて使える花牌8種と、青い二重枠の四隅に飾りを入れた白板です。下の画像では、大きさと色を比べられるように、基本セットの發と中を白板の両隣に置きました。

![四君子、季節牌、發・白板・中](preview.png)

ZIPを展開し、`index.html` をWebGL 2対応のブラウザーで開くと、SVGと3Dモデルを並べて確認できます。牌をドラッグして回転させたり、光の向きを変えたりできます。

## 144枚の組み方

基本34種を各4枚ずつ用意し、無地の白（`5z`）4枚を[枠付きの白板](upright/engraved/5z-frame.svg)（`5z-frame`）に差し替えます。次の8種を各1枚加えると144枚になります。

| 番号 | 四君子・赤字 | 季節牌・青字 |
| --- | --- | --- |
| 1 | `1f` 梅 | `1t` 春・橋と燕 |
| 2 | `2f` 蘭 | `2t` 夏・蓮とトンボ |
| 3 | `3f` 菊 | `3t` 秋・紅葉と夕日 |
| 4 | `4f` 竹 | `4t` 冬・雪山と塔 |

上海では一般に、四君子同士、季節牌同士なら、それぞれ絵柄が違ってもペアにできます。色以外でも区別しやすいように、季節牌の下には共通の波紋を入れました。

## 収録ファイル

- [図柄のみ](faces/)のSVGは背景が透明です。絵、漢字、数字はすべてパスで描いてあります。
- 従来版の[彫りなし](flat/)・[彫りあり](engraved/)と、光沢のある[立てた牌](upright/)は120 × 160、[倒した牌](laid/)は側面を含めて120 × 180です。裏面は基本セットのものを使えます。
- [3Dモデル](3d/models/)は基本セットと同じ21 × 28 × 16 mmです。Flat、Baked、Normal、Engravedの4種類があり、Engravedでは実際に溝を彫っています。ZIP内の `3d/solitaire.blend` ではシーンを切り替えて4種類を確認できます。
- [再生成の手順](BUILD.md) · [MITライセンス](LICENSE)
