# Japanese mahjong accessories

[日本語](README.ja.md) · **[View online](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=en)** · [Download the complete set with viewer and Blender scene](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-accessories.zip) · [File index](manifest.json)

![Accessories beside 28 mm East and Five Circles tiles](overview.png)

Unzip `mahjong-accessories.zip` and open `index.html` in a browser with WebGL 2. The offline viewer shows each editable SVG beside its 3D model. Use **Front** to line up the two views, **Angle** to see the thickness, or **Clay** to inspect the recessed marks. The [controls guide](viewer/README.md) covers the keyboard and touch gestures.

| Object | Dimensions in mm | Options |
| --- | --- | --- |
| Scoring sticks | 66 × 7 × 3 | Ivory in 100, 1,000, 5,000 and 10,000. The colored set adds a green 500. The black stick is an optional negative balance marker. |
| Die | 12 × 12 × 12 | Six illustrated faces and one rounded model. Use two instances for a pair. |
| Starting dealer marker | 55 × 25 × 6 | East and South are on opposite faces. Turn the plaque over around Y. |
| Yakitori marker | 30 × 25 × 5 | Chicken and hand-drawn lettering on one face, plain orange on the other. Use one per player. |
| Chips | Ø26 × 2.4 | Unnumbered red, yellow, blue, green and white chips with raised rims on both faces. |

The scoring sticks have gently curved faces. Each face drops 0.12 mm from the centerline to the start of the rounded edge. The recessed dots follow the curve on both sides. Select a blue 1,000-point stick in the viewer and move **Light** to see the reflection travel across the face.

The [25 SVG faces](svg/) have transparent backgrounds and physical dimensions in millimetres. In the [18 GLBs](models/), units are metres with a centered origin, +Y up and +Z toward the front. Each object includes its own materials. The [manifest](manifest.json) lists filenames, dimensions, triangle counts and die face directions. Duplicate an object to use more copies.

The ZIP includes `accessories.blend`, a Blender 5.2 scene with a camera, lights, green felt and two 28 mm reference tiles. The scene shows both sides of each marker, two instances of the die and a pair of each chip at actual scale.

## Rebuild

The files above are ready to use. To recreate the SVGs, GLBs, manifest and offline viewer from this folder, use Python 3.13 and Node.js.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r src/requirements.txt
.venv/bin/python src/build.py
npm --prefix viewer ci
npm --prefix viewer run build
```

To recreate the Blender scene and overview, run the command below in the `accessories/` folder of a [v1.4.0 checkout](https://github.com/hiroshi-manabe/mahjong-tiles/tree/v1.4.0). If you are working from the standalone ZIP, first set `MAHJONG_REPO` to the absolute path of that checkout. The script reads `3d/src/studio.py`, `3d/models/1z-engraved.glb` and `3d/models/5p-engraved.glb` from the repository. The finished Blender file opens independently.

```sh
blender -b --factory-startup --python-exit-code 1 -P src/table.py -- build
```

The artwork, models and scripts are under the [MIT License](LICENSE). The offline viewer includes the Three.js MIT license.
