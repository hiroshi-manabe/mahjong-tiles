# 麻雀牌の3Dモデル

[English](README.md) · **[ブラウザーで見る](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?lang=ja)** · [SVG版](../README.ja.md) · [ダウンロード一覧](https://github.com/hiroshi-manabe/mahjong-tiles/releases/tag/v1.4.0)

日本のリーチ麻雀で使う基本の34種と赤五萬・赤五筒・赤五索を、4種類の仕上げで用意しました。牌の地はどれも光沢のある象牙色の樹脂で、黄色い背には少し強めの艶を持たせています。寸法は幅21 mm、高さ28 mm、厚さ16 mmです。[GLBファイル](models/) は1点につき牌1枚で、必要なマテリアルとテクスチャを内蔵しています。白は無地です。[青い飾り枠の白板](../solitaire/3d/models/5z-frame-engraved.glb)は[上海用の追加牌](../solitaire/README.ja.md)に収録しています。赤五はポッチあり・なしの両方を収録しています。

[GLB全160点](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-glb.zip) · [3Dビューアー](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-viewer.zip) · [Blender版](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles.blend) · [PNGテクスチャ一式](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-textures.zip)

![東・五筒・一索・五萬。左からフラット、焼き込み、法線マップ、彫りあり](finishes.png)

## 仕上げを選ぶ

| 全牌一覧 | 五筒のGLB | 特徴 |
| --- | --- | --- |
| [フラット](textured.png) | [5p-textured.glb](models/5p-textured.glb) | 平らな面に絵柄をベタ塗りし、絵柄の光沢を周囲の樹脂よりも抑えています。 |
| [焼き込み](baked.png) | [5p-baked.glb](models/5p-baked.glb) | SVG版の彫りの陰影と反射をテクスチャに描き込んでいます。牌全体の明るさは照明に応じて変わります。 |
| [法線マップ](normal.png) | [5p-normal.glb](models/5p-normal.glb) | 牌面は平らなまま、光の向きに応じて溝の反射が動きます。 |
| [彫りあり](engraved.png) | [5p-engraved.glb](models/5p-engraved.glb) | 実際に溝を彫った形状です。斜めから見ると、溝の縁が底を隠したり、影を落としたりします。 |

**3Dビューアー**のZIPを展開し、WebGL 2対応のブラウザーで `index.html` を開いてください。ドラッグで4枚を同時に回転でき、**Light** で光の向きを変えられます。**Clay** で形状だけを、**Wireframe** で三角形の分割と枚数を確認できます。各列の **GLB** ボタンで、その牌を個別に保存できます。

**Blender版**は Blender 5.2 LTS で作成しました。シーンを切り替えると、仕上げごとに40種の牌が並びます。牌は1枚ずつ独立したオブジェクトで、各シーンに牌名のラベル、カメラ、照明を設置しています。テクスチャはファイルに同梱しています。

## ポッチ付きの赤五

![彫りありの赤五萬・赤五筒・赤五索。左がポッチなし、右がポッチあり](dotted.png)

4種類の仕上げすべてで、ポッチの位置と大きさを [2D版](../dotted/faces/) に揃えました。彫りあり版では、直径2.45 mm、深さ約0.50 mmの丸いくぼみを彫っています。ビューアーでは **Red fives** のすぐ下にある **Dotted** の行から、角度を保ったまま切り替えられます。

上のGLB一式に加え、[ポッチ付きの12点だけ](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-dotted.zip)でもダウンロードできます。従来のファイル名はポッチなしのままです。たとえば、彫りありの赤五筒は [0p-engraved.glb](models/0p-engraved.glb) と [0p-dotted-engraved.glb](models/0p-dotted-engraved.glb) から選べます。ファイル一覧では、ポッチ付きの3種にだけ `dotted` を `true` に設定しています。

## ファイル名と仕様

| コード | 牌 |
| --- | --- |
| `1m`〜`9m`、`0m` | 一萬〜九萬、赤五萬 |
| `1p`〜`9p`、`0p` | 一筒〜九筒、赤五筒 |
| `1s`〜`9s`、`0s` | 一索〜九索、赤五索 |
| `1z`〜`7z` | 東 南 西 北 白 發 中 |
| `0m-dotted`、`0p-dotted`、`0s-dotted` | ポッチ付きの赤五萬・赤五筒・赤五索 |

GLBの長さの単位はメートルです。原点は牌の中心で、正面から見て右が +X、絵柄の上が +Y、手前が +Z です。同じ牌を複数並べる場合は、インスタンスとして再利用できます。

フラット・焼き込み・法線マップの3種類は、三角形1,438枚の共通の形状とUVを使っています。彫りありは白の10,206枚から九筒の165,096枚まで、絵柄によって異なります。[ファイル一覧](manifest.json) に牌ごとの三角形数を記載しています。

## 樹脂の質感とテクスチャ

[樹脂の設定](src/resin.json) では屈折率を1.57、表面の粗さを象牙色の部分で0.177、黄色い背で0.164としています。反射を再現するには、`KHR_materials_ior` と `KHR_materials_specular` の両方に対応したレンダラーをお使いください。フラット・焼き込み・法線マップでは鏡面反射色のマップを使って樹脂と絵柄の光沢を分け、彫りありでは絵柄に個別のマテリアルと頂点カラーを使っています。

読み込み時には頂点カラー、法線、UV、接線を保持してください。テクスチャ一式にはGLBから取り出した960 × 1280ピクセルのPNGを439枚収録しています。`baseColor` と `specularColor` はsRGB、`normal` と `metallicRoughness` はリニアで読み込みます。法線マップは接線空間の +Y 形式です。粗さは緑、金属度は青のチャンネルに入っています。彫りありのカラーマップは象牙色の地の陰影にのみ使います。マテリアルのベースカラー係数をリニア空間で乗算してください。

![Blenderでレンダリングした彫りあり版の全40種](engraved.png)

## 絵柄と光の当たり方

角の丸みに絵柄がかからないよう、三筒・六筒・七筒・八筒は [2D版の絵柄](../faces/) から位置や大きさをわずかに調整しています。4種類とも同じ [3D用の絵柄](artwork/) を使っています。筒子の外輪の深さは絵柄によって異なります。赤はビューアーの正面表示で光を −15° にしたときの中を基準に揃えています。光源や見る角度によって反射や色の印象は変わります。

## ビルドとライセンス

配布ファイルはそのまま利用できます。SVGからモデルを再生成する場合や、ビューアーとBlender版を作り直す場合は、[ビルド手順](README.md#rebuild) をご覧ください。

モデル、絵柄、Blenderのシーン、ソースコードは [MITライセンス](LICENSE) で公開しています。ビューアーには Three.js のライセンスも含まれています。
