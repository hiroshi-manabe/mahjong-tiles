# 麻雀牌のSVGと3Dモデル

[English](README.md) · [SVG一式](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-svg.zip) · [3Dモデル](3d/README.ja.md) · [ダウンロード一覧](https://github.com/hiroshi-manabe/mahjong-tiles/releases/tag/v1.4.0)

**[ブラウザーで見る](https://hiroshi-manabe.github.io/mahjong-tiles/?lang=ja)** · [2D麻雀牌](https://hiroshi-manabe.github.io/mahjong-tiles/2d/?lang=ja) · [3D麻雀牌](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?lang=ja) · [麻雀用品](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=ja) · [上海用の追加牌](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=ja) · [素材ギャラリー](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja) · [麻雀素材エディター](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja) · [手牌エディター](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja)

日本のリーチ麻雀向けの牌を、編集可能なSVGと3Dモデルで用意しました。基本の34種に加え、萬子・筒子・索子の赤五を収録しています。[麻雀用品](accessories/README.ja.md)と[上海用の追加牌](solitaire/README.ja.md)も同じ縮尺で使えます。

この牌を使った四人打ちリーチ麻雀ゲーム「[月影麻雀](https://github.com/hiroshi-manabe/tsukikage-mahjong)」を[ブラウザで遊べます](https://hiroshi-manabe.github.io/tsukikage-mahjong/)。

![彫りあり版の全牌一覧](set.png)

## 手牌エディター

[手牌エディターを開く](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja) · [副露と河のある立体表示の例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand2=AboHCBCDTPQbAWVXEkkkHMLeIgKVRcGZMDS)

手牌や副露を **平面** と **立体** で表示できます。**「ツモ牌を離す」** をオフにすると、並び順を保ったまま隙間が詰まり、**「理牌」** でツモ牌も一緒に並べ替えられます。オンに戻すと、元のツモ牌が右端に戻ります。

**「ツモ和了」** または **「ロン和了」** を選ぶと、和了牌が手牌の右端に離れて表示され、「ツモ」「ロン」の印が付きます。「立体」と「写実」では手牌も倒した状態になります。**「通常」** に戻すと、元のツモ牌の位置に戻ります。[副露のあるロン和了の例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand4=AboHCBCDTPQbAWVXEkkkBAAABNCA)

牌の選択欄で **「ドラ表示牌」** を選び、めくった順に5枚まで追加できます。[初期表示の例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand3=BOoNABCDFGHMNVWZZZPMLeIgKVRcGZMDSJBN)では、手牌の右にドラ表示牌の四筒があり、ツモった五筒が手牌の中に並んでいます。

「平面」と「立体」では **「王牌を表示」** をオンにすると、手牌の上に王牌が現れ、左から3列目がドラ表示牌になります。槓ドラ表示牌を追加するたびに右隣の牌がめくれ、左端の嶺上牌が1枚ずつ減ります。[槓の前](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJBN)と[1回槓した後](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJCNY)を見比べられます。**「牌の背色」** は王牌と暗槓に共通です。

リーチ和了の図では **「裏ドラを表示」** をオンにし、**「裏ドラ」** で下段の表示牌を選びます。槓ドラの下には槓裏の表示牌が入ります。リーチ棒の表示とは独立しています。暗槓のあるツモ和了を[表示牌だけの図](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand4=BgoKBBCDNTPZabgMUUUUBAAACNaFCfB)と[王牌付きの図](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand4=BgoKBBCDNTPZabgMUUUURAAACNaFCfB)で見比べられます。

**「河」** で **「一家」** または **「四家」** を選びます。捨て牌は1行6枚で、各家に最大24枚まで並べられます。[四家の河と対面のリーチがある作例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand5=KRoNABCDEFGLMNTOZaDJAeIgKVRcGZABNAAFEBJAfAShcLFiHSCJIchKIUjMDLCEKAgUHiSAjahMIJ)では、自家・下家・対面・上家のボタンか、各家の河の **「＋」** を押すと、その河に牌を追加できます。**「河を入力」** で各家の捨て牌をまとめて入力することもできます。

[下家が中をポンし、上家が四索をチーした作例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand6=KRoNABCDEFGLMNTOZaDJAeIkKVRcGZABNAA1EBJAfAShcLFiHSCJIchKIXjMDLCEKAgUHiSAjahMIJBDkkkABAXWYEAAAQAAA)を開いてみてください。**「四家」** では、他家の手牌を押すか、**「副露・暗槓」** で下家・対面・上家を選ぶと、その人の面子を追加できます。手牌は13枚から面子1組につき3枚ずつ減ります。**「他家の手牌を表示」** をオフにすると、他家の副露と暗槓だけを残せます。

捨て牌を選んで **「横向き」** を押すとリーチ宣言牌になり、**「ツモ切り」** を押すと牌が暗くなります。**「鳴かれた牌」** で斜線を付けられます。河の印は面子の編集とは独立しています。**「リーチ棒」** は各家ごとに表示できます。「一家」で河を180°回転すると、リーチ棒も河の上に移ります。「四家」に切り替えると、回転した河は対面に、回転していない河は自家に置かれます。非表示にした河とそれに伴って隠れた他家の面子はブラウザーに残り、保存するPNGと「共有」で作るリンクからは除かれます。

**「河」** を **「四家」** にすると、**「写実」** を選んで俯角41°の固定視点から卓全体を見渡せます。[三家が副露し、対面がリーチした作例](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=ja#hand7=KRoKBEFGLMNTOZaACBDyIAeIKVRcGZABNAAVAAJAfAShcLFiHAAIHchKIjMDLAAJAgUiSAjahMAABDkkkABAXWY)では、下家側の山にドラ表示牌の四筒が見えます。緑の卓全体を2880 × 2000ピクセルのPNGで保存できます。「一家」か「なし」に切り替えると「立体」に戻ります。

「平面」と「立体」では、背景を透明・緑の卓・白から選んでPNGで保存できます。編集用リンクと画像表示用リンクには、手牌に混ぜたツモ牌や暗槓の伏せ牌の情報も含まれます。どの牌かを隠したいときはPNGをお使いください。

## 麻雀の画像素材

[**素材ギャラリーで全23点を見る**](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja)

ギャラリーで画像を選ぶと、原寸のPNGを読み込んで拡大表示します。透過素材は暗い背景でも確認できます。背景の市松模様は保存されません。

| [卓上風景](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja#table) | [背景・フレーム](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja#backgrounds) | [透過カット](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja#cutouts) | [牌姿・局面](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=ja#examples) |
| --- | --- | --- | --- |
| [![ドラ表示牌のアップ](scenes/dora.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=dora) | [![牌の総柄](scenes/mosaic.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/mosaic.png) | [![三元牌](scenes/dragons.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=dragons) | [![手牌と四家の河](scenes/puzzle.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=puzzle) |
| リーチの一打、ドラ表示牌、縦長の卓上など6点 | 縦横の透過フレーム、繰り返せる総柄など8点 | 三元牌、風牌、赤五三種、牌と小物など6点 | 手牌と四家の河、七対子、国士無双の3点 |

全23点のPNGをダウンロードできます。牌の総柄とシームレス背景を除く21点は「編集」から牌を差し替えられます。「手牌と四家の河」では、手牌14枚、四家の捨て牌（各9枚）、ドラ表示牌1枚をそれぞれ差し替えられます。「手牌を入力」で手牌だけをまとめて変更できます。

エディターで画像かその下の一覧から牌を選ぶと、差し替えや180°回転ができます。**「裏向き」** で表と裏を切り替えられます。最初から裏向きで散らばっている牌も、選んで「裏向き」を解除すると表になります。編集した画像はPNGで保存できます。

**「牌の背色」** では黄・青・緑・水色・黒の5色から選べます。固定の牌山も含め、すべての牌の裏面と側面の帯が同じ色に変わります。

編集内容は素材ごとにブラウザーに自動保存されます。再読み込みしても、同じブラウザーで[エディター](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja)を開き直しても、選択中の牌や操作履歴を含めて続きから編集できます。**「初期状態に戻す」** は表示中の素材にだけ適用されます。

目のアイコンの隣にある **「画像表示」** で、編集中の画像だけを表示できます。クリック、タップ、または Esc キーで編集に戻ります。**「共有」** からは、現在の配置を開く2種類のリンクをコピーできます。青い背の牌で作った大三元の例を、[編集用リンク](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win#v1=EQECAw4iIiIjIyMkJCQO) と [画像表示用リンク](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win&view=image#v1=EQECAw4iIiIjIyMkJCQO) でお試しください。

共有された場面は、**「自分の編集に取り込む」** を押すまで自分の保存内容に影響しません。どちらのリンクにも裏向きの牌の絵柄が含まれます。絵柄を伏せたまま出題したい場合は、PNGで共有してください。

### 牌山のある素材の例

| [散らばった牌](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=scatter) | [捨て牌](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=river) | [卓上の手牌](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=win) |
| --- | --- | --- |
| [![緑の卓上で牌山の周りに散らばった牌](scenes/scatter.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=scatter) | [![サイコロを囲む4人の捨て牌](scenes/river.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=river) | [![国士無双の手牌と横向きの中](scenes/win.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=win) |
| 表向き39枚と裏向き4枚 | 捨て牌28枚と手前の手牌10枚 | 手牌13枚とツモ牌1枚 |
| [PNG · 1920 × 1272](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/scatter.png) | [PNG · 1920 × 1115](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/river.png) | [PNG · 1920 × 1280](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/win.png) |

### 牌山のない素材の例

| [ばらまき](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=background) | [タイトル用](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=headline) | [囲み枠](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=frame) | [立てた手牌](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=foreground) |
| --- | --- | --- | --- |
| [![緑の卓上に散らばった牌とサイコロ2個](scenes/background.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=background) | [![右側に寄せた牌とサイコロ、点棒](scenes/headline.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=headline) | [![四辺を牌で囲んだ緑の卓上](scenes/frame.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=frame) | [![画面下に並ぶ国士無双の手牌とツモ牌の東](scenes/foreground.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=ja&scene=foreground) |
| スライド全面の背景に | 左側にタイトルを配置 | 中央に図や解説を配置 | 手牌の上に問題文を配置 |
| [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/background.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/headline.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/frame.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/foreground.png) |

「卓上の手牌」と「立てた手牌」では、手牌をまとめて入力したり、用意された手牌の例から選んだりできます。

## 3Dモデル

全40種で、象牙色の樹脂の光沢と、少し艶の強い黄背を揃えました。絵柄の仕上げはフラット、陰影の焼き込み、法線マップ、実際に溝を彫ったモデルの4種類です。[3Dビューアー](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-viewer.zip) では、牌を回したり光の向きを変えたりしながら、4種類を並べて比較できます。GLBは牌ごとにテクスチャを内蔵し、Blender版は仕上げごとにシーンを分けています。

[GLB全160点](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-glb.zip) · [Blender版](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles.blend) · [テクスチャ一式](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-textures.zip) · [3Dモデルの仕様と全牌一覧](3d/README.ja.md)

![東・五筒・一索・五萬の3Dモデル。各行の左からフラット、焼き込み、法線マップ、彫りあり](3d/finishes.png)

赤五萬・赤五筒・赤五索には、4種類の仕上げすべてにポッチあり・なしの両方があります。3Dビューアーでは **Dotted** の行から選べます。[ポッチ付きのGLB全12点だけをダウンロード](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-dotted.zip)することもできます。

![彫りありの赤五萬・赤五筒・赤五索。左がポッチなし、右がポッチあり](3d/dotted.png)

## 麻雀用品と上海用の追加牌

| [麻雀用品](accessories/README.ja.md) | [上海用の追加牌](solitaire/README.ja.md) |
| --- | --- |
| [![点棒、サイコロ、起家マーク、焼き鳥マーク、チップ](accessories/overview.png)](accessories/README.ja.md) | [![四君子、季節牌、四隅に飾りを入れた白板](solitaire/3d/engraved.png)](solitaire/README.ja.md) |
| 白とカラーの点棒、サイコロ、起家マーク、焼き鳥マーク、チップ | 四君子と季節牌を各4種、青い飾り枠の白板を1種 |
| [麻雀用品一式](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-accessories.zip) · SVG 25点、GLB 18点 | [追加牌一式](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-solitaire.zip) · SVG 63点、GLB 36点 |

どちらのZIPにもBlenderファイルとオフラインビューアーが入っています。展開後、`index.html` をブラウザーで開くと、SVGと3Dモデルを並べて確認できます。

上海用の144枚を組むには、基本34種を4枚ずつ用意し、無地の白4枚を枠付きの白板に差し替えてから、花牌8種を1枚ずつ加えます。

## SVGの向きと仕上げ

どのタイプでも、絵柄をベタ塗りで描いた「彫りなし」と、溝の内側の陰影や反射をSVGのパスとフィルターで描いた「彫りあり」を選べます。

| タイプ | 彫りなし | 彫りあり | 裏面 | SVG の viewBox |
| --- | --- | --- | --- | --- |
| 標準 | [一覧](flat/) | [一覧](engraved/) | — | `0 0 120 160` |
| 立てた牌 | [一覧](upright/flat/) | [一覧](upright/engraved/) | [SVG](upright/back.svg) | `0 0 120 160` |
| 倒した牌 | [一覧](laid/flat/) | [一覧](laid/engraved/) | [SVG](laid/back.svg) | `0 0 120 180` |

![光沢のある牌の表と裏。上段は立てた牌、下段は倒した牌](views.png)

光沢版は、3Dモデルに合わせて象牙色の樹脂と黄背の質感を表現しました。絵柄に光がかからないよう、角の丸みに沿って細いハイライトを入れています。光の映り込みもSVGに描き込んであるので、牌を回転すると一緒に回ります。

光沢のある牌のうち、上段は手牌のように立てた状態、下段は卓上に倒した状態です。倒した牌は、絵柄のある面を奥行きに合わせて縮め、手前に見える側面に陰影を付けています。並べて使うときは、横幅をそろえてそれぞれの縦横比を保ってください。

全牌のプレビューもあります。立てた牌は [彫りなし](upright/flat.png)・[彫りあり](upright/engraved.png)、倒した牌は [彫りなし](laid/flat.png)・[彫りあり](laid/engraved.png) をご覧ください。

## SVG版の赤ドラのポッチ

![左がポッチなし、右がポッチありの赤五萬・赤五筒・赤五索](dotted/preview.png)

左は通常の赤五、右は色だけに頼らず見分けられるようにした [ポッチ付きの赤五](dotted/) です。絵柄と重ならないよう、赤五萬は「五」の左上、赤五筒は中央の丸の左、赤五索は下段の索の間に小さな赤い点を入れました。

`0m.svg`、`0p.svg`、`0s.svg` のパスの先頭に `dotted/` を付けると、同じ向き・仕上げのポッチ付きに切り替えられます。たとえば、[upright/engraved/0p.svg](upright/engraved/0p.svg) に対応するのは [dotted/upright/engraved/0p.svg](dotted/upright/engraved/0p.svg) です。[背景が透明な絵柄](dotted/faces/) もあります。

## SVGのオフラインビューアー

[SVG一式をダウンロード](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-svg.zip) して展開し、[index.html](index.html) をブラウザーで開いてください。牌の向きを選び、**Dot on red fives** でポッチの有無を切り替えられます。彫りの有無も見比べながら、牌ごとにSVGを保存できます。

## ファイル名

数牌は数字の `1`〜`9` に、萬子なら `m`、筒子なら `p`、索子なら `s` を付けます。赤五は数字が `0` です。字牌の `1z.svg`〜`7z.svg` は、東・南・西・北・白・發・中の順です。

[faces/](faces/) には背景が透明な絵柄のみのSVGを収録しています。[alternate/](alternate/) には、斜めの3つの丸と下の4つがつながった七筒を、標準の彫りなし・彫りあり・絵柄のみの3形式で収録しています。

## デザイン

標準的な実物の麻雀牌やデジタル版を幅広く参照し、丸の大きさや間隔、伝統的な絵柄の特徴を検討しました。参照元の図案を写すことはせず、SVGの図形として一から描いています。

フラット版では、すべての赤を中と同じ `#9C292E` に揃えています。彫り版では、小さなポッチから幅の広い筆画まで正面から見たときに同じ赤に見えるよう、陰影を重ねる前の[下地の色](src/reds.mjs)を絵柄ごとに調整しています。

## ビルド

```sh
npm ci
npm run build
node src/check.mjs
```

[src](src/) のデータから、SVG、オフラインビューアー、プレビュー用PNGを再生成できます。3Dモデルとビューアーの作り方は [3D版の説明](3d/README.ja.md) にまとめています。

[オンラインビューアーのビルドと公開](site/README.md)

## ライセンス

牌の画像（SVG・PNG）、GLBモデル、Blenderのシーン、ビューアー、ソースコード、ドキュメントは [MITライセンス](LICENSE) で公開しています。商用・非商用を問わず、利用・改変・再配布が可能です。複製物や実質的な部分を配布する際は、[LICENSE](LICENSE) に記載の著作権表示と許諾文を添えてください。
