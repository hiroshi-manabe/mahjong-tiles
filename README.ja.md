# 麻雀牌 SVG

[English](README.md)

日本のリーチ麻雀向けの牌を、編集可能なSVGで描いたセットです。基本の34種に加え、萬子・筒子・索子の赤五を収録しています。

この牌を使った四人打ちリーチ麻雀ゲーム「[月影麻雀](https://github.com/hiroshi-manabe/tsukikage-mahjong)」を[ブラウザで遊べます](https://hiroshi-manabe.github.io/tsukikage-mahjong/)。

![彫りあり版の全牌一覧](set.png)

## 牌の向きと仕上げ

どのタイプでも、絵柄をベタ塗りで描いた「彫りなし」と、溝の内側の陰影や反射をSVGのパスとフィルターで描いた「彫りあり」を選べます。

| タイプ | 彫りなし | 彫りあり | 裏面 | SVG の viewBox |
| --- | --- | --- | --- | --- |
| 標準 | [一覧](flat/) | [一覧](engraved/) | — | `0 0 120 160` |
| 立てた牌 | [一覧](upright/flat/) | [一覧](upright/engraved/) | [SVG](upright/back.svg) | `0 0 120 160` |
| 倒した牌 | [一覧](laid/flat/) | [一覧](laid/engraved/) | [SVG](laid/back.svg) | `0 0 120 180` |

![光沢のある牌の表と裏。上段は立てた牌、下段は倒した牌](views.png)

光沢のある牌のうち、上段は手牌のように立てた状態、下段は卓上に倒した状態です。倒した牌は、絵柄のある面を奥行きに合わせて縮め、手前に見える側面に陰影を付けています。並べて使うときは、横幅をそろえてそれぞれの縦横比を保ってください。

全牌のプレビューもあります。立てた牌は [彫りなし](upright/flat.png)・[彫りあり](upright/engraved.png)、倒した牌は [彫りなし](laid/flat.png)・[彫りあり](laid/engraved.png) をご覧ください。

## 赤ドラのポッチ

![左がポッチなし、右がポッチありの赤五萬・赤五筒・赤五索](dotted/preview.png)

左は通常の赤五、右は色だけに頼らず見分けられるようにした [ポッチ付きの赤五](dotted/) です。絵柄と重ならないよう、赤五萬は「五」の左上、赤五筒は中央の丸の左、赤五索は下段の索の間に小さな赤い点を入れました。

`0m.svg`、`0p.svg`、`0s.svg` のパスの先頭に `dotted/` を付けると、同じ向き・仕上げのポッチ付きに切り替えられます。たとえば、[upright/engraved/0p.svg](upright/engraved/0p.svg) に対応するのは [dotted/upright/engraved/0p.svg](dotted/upright/engraved/0p.svg) です。[背景が透明な絵柄](dotted/faces/) もあります。

## オフラインビューアー

[ZIPをダウンロード](https://github.com/hiroshi-manabe/mahjong-tiles/archive/refs/heads/main.zip) して展開し、[index.html](index.html) をブラウザーで開いてください。牌の向きを選び、**Dot on red fives** でポッチの有無を切り替えられます。彫りの有無も見比べながら、牌ごとにSVGを保存できます。

## ファイル名

数牌は数字の `1`〜`9` に、萬子なら `m`、筒子なら `p`、索子なら `s` を付けます。赤五は数字が `0` です。字牌の `1z.svg`〜`7z.svg` は、東・南・西・北・白・發・中の順です。

[faces/](faces/) には背景が透明な絵柄のみのSVGを収録しています。[alternate/](alternate/) には、斜めの3つの丸と下の4つがつながった七筒を、標準の彫りなし・彫りあり・絵柄のみの3形式で収録しています。

## デザイン

標準的な実物の麻雀牌やデジタル版を幅広く参照し、丸の大きさや間隔、伝統的な絵柄の特徴を検討しました。参照元の図案を写すことはせず、SVGの図形として一から描いています。

## ビルド

```sh
npm ci
npm run build
node src/check.mjs
```

[src](src/) のデータから、SVG、オフラインビューアー、プレビュー用PNGを再生成できます。

## ライセンス

牌の画像（SVG・PNG）、オフラインビューアー、ソースコード、ドキュメントは [MITライセンス](LICENSE) で公開しています。商用・非商用を問わず、利用・改変・再配布が可能です。複製物や実質的な部分を配布する際は、[LICENSE](LICENSE) に記載の著作権表示と許諾文を添えてください。
