# Japanese Mahjong Tiles in 3D

[日本語](README.ja.md) · [SVG artwork](../README.md) · [All downloads](https://github.com/hiroshi-manabe/mahjong-tiles/releases/tag/v1.1.0)

All 34 standard riichi tiles and three red fives share a polished ivory-colored resin body and a slightly glossier honey-yellow back. Choose one of four finishes for the markings. Each [GLB](models/) contains one 21 × 28 × 16 mm tile with its materials and textures. The white dragon is blank. The red fives have no dots.

[Download 148 GLBs](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.1.0/mahjong-tiles-3d-glb.zip) · [Offline 3D viewer](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.1.0/mahjong-tiles-3d-viewer.zip) · [Blender file](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.1.0/mahjong-tiles.blend) · [PNG textures](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.1.0/mahjong-tiles-3d-textures.zip)

![Four finishes on East, five circles, one bamboo and five characters](finishes.png)

## Choose a finish

| Full catalogue | Example GLB | How the face responds to light |
| --- | --- | --- |
| [Flat](textured.png) | [5p-textured.glb](models/5p-textured.glb) | Solid ink on a smooth face. The ink is more matte than the surrounding resin. |
| [Baked](baked.png) | [5p-baked.glb](models/5p-baked.glb) | The color map incorporates the shadows and highlights from the engraved SVG. The whole face brightens or darkens with the scene. |
| [Normal map](normal.png) | [5p-normal.glb](models/5p-normal.glb) | Highlights follow the light across the apparent grooves. The face remains planar. |
| [Engraved](engraved.png) | [5p-engraved.glb](models/5p-engraved.glb) | Actual recessed geometry casts shadows and hides parts of the grooves at low angles. |

Unzip the **offline viewer** and open `index.html` in a browser with WebGL 2. Drag to rotate all four tiles together. Play the light sweep, then switch on **Clay** to inspect the geometry or **Wireframe** to see triangle counts. Each GLB button saves the original model. [Viewer controls](viewer/README.md)

Open the **Blender file** in Blender 5.2 LTS. The scene selector switches between four complete sets. Each scene contains 37 separate objects for the tiles, captions, a camera and studio lighting. Textures are packed in the file.

## Model conventions

| Code | Tile |
| --- | --- |
| `1m`–`9m`, `0m` | Characters 一萬–九萬, red five 赤五萬 |
| `1p`–`9p`, `0p` | Circles 一筒–九筒, red five 赤五筒 |
| `1s`–`9s`, `0s` | Bamboo 一索–九索, red five 赤五索 |
| `1z`–`7z` | 東 南 西 北 白 發 中 |

GLB positions are in metres. The origin is at the center of the body, with +X to the right, +Y toward the top of the lettering and +Z out of the face. Reuse instances to deal multiple copies. The three texture-based finishes share a 1,438-triangle body and face UVs. Engraved models range from 10,206 triangles for 白 to 165,096 for 九筒. The [manifest](manifest.json) lists the file and measured count for each model.

## Resin and texture settings

The [resin settings](src/resin.json) use an index of refraction of 1.57. Roughness is 0.177 on the ivory and 0.164 on the back. For matching reflections, use a renderer that supports both `KHR_materials_ior` and `KHR_materials_specular`. Flat, Baked and Normal map use a specular color map to keep the ink and resin reflections distinct. Engraved uses separate materials and vertex colors for the paint.

Preserve vertex colors, normals, UVs and tangents on import. The texture archive contains 406 PNGs extracted from the GLBs at 960 × 1280 pixels each. Read `baseColor` and `specularColor` as sRGB. Read `normal` and `metallicRoughness` as linear data. Normals use tangent-space +Y. Roughness is in green and metallic in blue. On Engraved tiles, the color map shades only the ivory. Multiply it by the material’s linear base color factor.

![All 37 engraved models in Blender](engraved.png)

## Artwork and lighting

The [fitted SVGs](artwork/) keep the paint clear of the rounded shoulders. Four circle designs have small placement or scale adjustments from the [2D faces](../faces/). All four finishes follow the same boundaries. The rim profiles vary with the circles. The red pigments are calibrated against 中 under the viewer’s front lighting at −15°. Highlights and perceived colors change with the scene.

## Rebuild

The models are ready to use. To regenerate them from source, install Node.js and Python 3.13, then run the following from this directory. The 3D builder uses the fitted artwork and the engraving functions and SVGs in the parent project.

```sh
npm --prefix .. ci
python3 -m venv .venv
.venv/bin/python -m pip install -r src/requirements.txt
.venv/bin/python src/build.py
.venv/bin/python src/manifest.py
.venv/bin/python src/verify.py
npm --prefix viewer ci
npm --prefix viewer run build
```

Pass tile codes to build a subset, for example `.venv/bin/python src/build.py 1z 5p 0s`. Use `--output DIR` for a separate destination. To extract all maps, run `.venv/bin/python src/verify.py --extract textures` with a new or empty folder. The optional `--khronos` check uses the Node package `gltf-validator`.

For the Blender file and four catalogue images, run these commands in the same directory.

```sh
blender -b --factory-startup --python-exit-code 1 -P src/studio.py -- build
blender -b --factory-startup mahjong-tiles.blend --python-exit-code 1 -P src/check_scene.py
blender -b --factory-startup mahjong-tiles.blend --python-exit-code 1 -P src/render_previews.py
```

The models, artwork, Blender scenes and code are available under the [MIT License](LICENSE). The viewer includes the Three.js license.
