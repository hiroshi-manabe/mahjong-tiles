# Mahjong Solitaire tiles

[日本語](README.ja.md) · **[View online](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=en)** · [Download tiles, viewer and Blender file](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-solitaire.zip) · [3D preview](3d/engraved.png) · [3D manifest](3d/manifest.json)

Nine optional designs for [Japanese Mahjong Tiles](https://github.com/hiroshi-manabe/mahjong-tiles). The preview includes the original Green and Red Dragons for scale and color comparison.

![Four plants, four seasons and a blue-framed White Dragon between the Green and Red Dragons](preview.png)

Unzip `mahjong-solitaire.zip` and open `index.html` in a browser with WebGL 2. Select a tile to see its SVG and 3D model side by side. Drag to rotate it or move **Light** to inspect the grooves.

## Assembling a 144-tile layout

Use four copies of each of the 34 standard faces. Substitute [the framed White Dragon](upright/engraved/5z-frame.svg) (`5z-frame`) for the four blank `5z` tiles, then add one copy of each flower and season. The original blank tile remains available in the Japanese set.

| Number | Flower · red | Season · blue |
| --- | --- | --- |
| 1 | `1f` 梅 · Plum blossom | `1t` 春 · Spring, swallows over a bridge |
| 2 | `2f` 蘭 · Orchid | `2t` 夏 · Summer, dragonfly and lotus |
| 3 | `3f` 菊 · Chrysanthemum | `3t` 秋 · Autumn, maple and setting sun |
| 4 | `4f` 竹 · Bamboo | `4t` 冬 · Winter, snow and a pagoda |

In the common solitaire pairing rule, any two flowers match, as do any two seasons. The blue water strokes repeat across the four seasons so the groups are also distinguishable by shape. The framed White Dragon matches the other framed White Dragons.

## Files

- [Markings](faces/) contain only the painted shapes. The lettering, numbers and illustrations are editable paths with no font dependency.
- [Classic flat](flat/) and [classic engraved](engraved/) use the same 120 × 160 canvas as the [upright](upright/) tiles. The [laid-down](laid/) tiles include a side wall and use 120 × 180. Use the original set's backs.
- Each design comes in four [GLB models](3d/models/) measuring 21 × 28 × 16 mm. Flat (`textured`) uses solid ink, Baked includes fixed shading, Normal changes the lighting on a smooth face and Engraved has recessed geometry. The Blender file in the ZIP (`3d/solitaire.blend`) contains one scene per finish with all textures packed.
- [Viewer controls](viewer/README.md) · [Rebuild instructions](BUILD.md) · [MIT license](LICENSE)

The artwork was drawn independently using conventions found across physical and digital sets. All nine designs are optional and use their own filenames.
