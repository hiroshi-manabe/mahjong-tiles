# 麻雀の小物

[English](README.md) · **[ブラウザーで見る](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=ja)** · [小物一式をダウンロード（ビューアー・Blender版付き）](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-accessories.zip) · [ファイル一覧](manifest.json)

![28 mm牌の東・五筒と並べた点棒、サイコロ、起家マーク、焼き鳥マーク、チップ](overview.png)

`mahjong-accessories.zip` を展開し、`index.html` を WebGL 2 対応のブラウザーで開くと、SVGと3Dモデルを並べて比較できます。**Front** で正面から、**Angle** で斜めから、**Back** で裏側から見られます。**Clay** では色を消して彫りや凹凸を確認できます。各欄の **SVG** と **GLB** から個別に保存できます。

| 小物 | 寸法（mm） | 内容 |
| --- | --- | --- |
| 点棒 | 66 × 7 × 3 | 白点棒は百・千・五千・一万の4種。カラー点棒は緑の五百点棒を加えた5種。箱下用の黒点棒は別に用意しました。 |
| サイコロ | 12 × 12 × 12 | 一の目が赤い六面体。SVGは各面を1枚ずつ、3Dは1個を収録しています。 |
| 起家マーク | 55 × 25 × 6 | 表が東、裏が南です。3DではY軸を中心に半回転させて裏返します。 |
| 焼き鳥マーク | 30 × 25 × 5 | 表には鶏と手描きの「やきとり」、裏は無地です。人数分を複製して使えます。 |
| チップ | 直径26、厚さ2.4 | 赤・黄・青・緑・白の5色。両面の縁に凹凸を付けました。 |

点棒は表裏ともに、幅方向の中央が縁の丸みの始まる位置よりも 0.12 mm 高くなるように仕上げました。点のくぼみもこの曲面に沿っています。ビューアーで青い千点棒を選んで **Light** を動かすと、光の帯が曲面を横切る様子を確認できます。

[SVG全25点](svg/) は背景が透明で、実寸をミリメートルで指定しています。[GLB全18点](models/) はメートル単位で、原点は各物体の中心、上が +Y、表が +Z です。[ファイル一覧](manifest.json) には、寸法、三角形数、サイコロの各面の向きも収録しています。

ZIPに収録した `accessories.blend` は、東と五筒の28 mm牌を大きさの目安として並べたシーンです。起家マークと焼き鳥マークは表と裏を並べ、サイコロは2個、チップは各色2枚ずつ置きました。照明とカメラも含め、このファイルだけで開けます。

## 再生成

SVG、GLB、ファイル一覧、オフラインビューアーを作り直すには、Python 3.13 と Node.js を用意し、このフォルダーで次のコマンドを実行してください。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r src/requirements.txt
.venv/bin/python src/build.py
npm --prefix viewer ci
npm --prefix viewer run build
```

Blender 5.2 のシーンと一覧画像を再生成する場合は、[リポジトリの v1.4.0](https://github.com/hiroshi-manabe/mahjong-tiles/tree/v1.4.0) を取得し、`accessories/` で次のコマンドを実行してください。小物一式のZIPから実行する場合は、取得したリポジトリのルートの絶対パスを環境変数 `MAHJONG_REPO` に指定してください。リポジトリ内の `3d/src/studio.py` と、`3d/models/` にある `1z-engraved.glb` と `5p-engraved.glb` を使用します。

```sh
blender -b --factory-startup --python-exit-code 1 -P src/table.py -- build
```

図柄、モデル、スクリプトには [MITライセンス](LICENSE) を適用しています。ビューアーには Three.js のライセンスも同梱しています。
