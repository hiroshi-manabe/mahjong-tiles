# Japanese Mahjong Tiles

[日本語](README.ja.md) · [SVG download](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-svg.zip) · [3D models](3d/) · [All downloads](https://github.com/hiroshi-manabe/mahjong-tiles/releases/tag/v1.4.0)

**[View online](https://hiroshi-manabe.github.io/mahjong-tiles/?lang=en)** · [2D tiles](https://hiroshi-manabe.github.io/mahjong-tiles/2d/?lang=en) · [3D tiles](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?lang=en) · [Accessories](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=en) · [Mahjong Solitaire](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=en) · [Image gallery](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en) · [Scene editor](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en) · [Hand editor](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en)

Editable SVGs and 3D models for Japanese riichi mahjong. The set includes all 34 standard faces and one red five for each suit. [Table accessories](accessories/) and [Mahjong Solitaire tiles](solitaire/) use the same scale.

See these tiles in [Tsukikage Mahjong](https://github.com/hiroshi-manabe/tsukikage-mahjong), a single-player riichi game you can [play in your browser](https://hiroshi-manabe.github.io/tsukikage-mahjong/).

![The complete engraved tile set](set.png)

## Hand editor

[Open the hand editor](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en) · [Try a 3D hand with two calls and a rotated river](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand2=AboHCBCDTPQbAWVXEkkkHMLeIgKVRcGZMDS)

Build a hand in **Flat** or **3D**. Turn off **Separate draw** to close the gap without rearranging the tiles. **Sort** then includes the draw. Turn the option back on to return that tile to the right.

Choose **Tsumo** or **Ron** to set the winning tile apart on the right and label it. In **3D** and **Realistic**, the hand lies face-up alongside the melds. **In play** restores the draw's previous position. [Try a ron win with two calls](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand4=AboHCBCDTPQbAWVXEkkkBAAABNCA).

Choose **Dora indicators** above the tile palette and select up to five tiles in reveal order. The [default view](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand3=BOoNABCDFGHMNVWZZZPMLeIgKVRcGZMDSJBN) shows the four of circles as the indicator beside the hand, with the five of circles sorted into the hand.

In **Flat** and **3D**, turn on **Show dead wall** to place the indicators above the hand. The first indicator starts in the third stack from the left. Each additional indicator reveals the next tile to the right and removes one rinshan tile from the left. Compare the dead wall [before a kan](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJBN) and [after one kan](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJCNY). **Tile backs** sets the color for the dead wall and closed kans.

For a riichi win, turn on **Show ura-dora** and use **Ura** to fill the lower row. Each dora indicator, including every kan indicator, has a matching ura slot. The riichi stick is a separate option. Compare a tsumo win with a closed kan using [just the indicators](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand4=BgoKBBCDNTPZabgMUUUUBAAACNaFCfB) or [the dead wall diagram](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand4=BgoKBBCDNTPZabgMUUUURAAACNaFCfB).

Under **Rivers**, choose **One** or **Four**. Each player can have up to 24 discards in rows of six. In [this four-player example](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand5=KRoNABCDEFGLMNTOZaDJAeIgKVRcGZABNAAFEBJAfAShcLFiHSCJIchKIUjMDLCEKAgUHiSAjahMIJ), the player across from you has declared riichi. Choose a seat or tap **+** in its river to add tiles. **Enter discards** accepts a whole river in discard order.

Try [a table with a red dragon pon on the right and a bamboo chi on the left](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand6=KRoNABCDEFGLMNTOZaDJAeIkKVRcGZABNAA1EBJAfAShcLFiHSCJIchKIXjMDLCEKAgUHiSAjahMIJBDkkkABAXWYEAAAQAAA). In **Four**, tap an opponent’s concealed tiles or choose their seat under **Melds** to add a group. Each opponent starts with 13 concealed tiles and has three fewer per meld, including kans. Turn off **Show opponents’ hands** to keep just their melds beside the rivers.

Select a discard and choose **Sideways** to mark a riichi declaration, **Tsumogiri** to darken a tile discarded immediately after drawing it, or **Called** to add diagonal lines. These marks are independent of the melds. Each seat has its own **Riichi stick**. In **One**, rotating the river 180° moves the stick above it. Switching to **Four** places that river across from you if rotated, or in front of you if upright. Hidden rivers and hidden opponents’ melds stay in your browser and are omitted from PNGs and links created with **Share**.

With **Rivers** set to **Four**, choose **Realistic** to see the whole table from a fixed 41° angle. In [this example with three calls and a riichi declaration](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en#hand7=KRoKBEFGLMNTOZaACBDyIAeIKVRcGZABNAAVAAJAfAShcLFiHAAIHchKIjMDLAAJAgUiSAjahMAABDkkkABAXWY), the dora indicator is the four of circles in the wall on the right. **Save PNG** captures the felt table at 2880 × 2000 pixels. Switching to **One** or **None** returns you to **3D**.

In **Flat** and **3D**, you can save a PNG with a transparent, felt or white background. Editor and image-only links encode the draw and the hidden tiles in closed kans. Use a PNG to keep that information private.

## Mahjong scenes

[**Browse all 23 images**](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en)

Open an image to preview the full-resolution PNG. For transparent images you can switch to a dark background. The preview backdrop stays out of the file.

| [At the table](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en#table) | [Backgrounds and frames](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en#backgrounds) | [Cutouts](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en#cutouts) | [Hands & table layouts](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en#examples) |
| --- | --- | --- | --- |
| [![Dora close-up](scenes/dora.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=dora) | [![Tile mosaic](scenes/mosaic.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/mosaic.png) | [![Three dragons](scenes/dragons.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=dragons) | [![Hand and Four Rivers](scenes/puzzle.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=puzzle) |
| Six views including riichi, dora and a portrait scene | Eight backgrounds including two transparent overlays and a seamless pattern | Six groups of tiles with dragons, winds, red fives and accessories | Hand and Four Rivers, Seven Pairs and Thirteen Orphans |

Download any of the 23 PNGs. **Edit** opens the 21 scenes with replaceable tiles. The tile mosaic and seamless pattern are download-only. **Hand and Four Rivers** has a 14-tile hand, nine discards per player and one dora indicator. You can replace any of these tiles individually or use **Enter tiles** to replace just the hand in one step.

In the editor, select a tile in the image or tray. Toggle **Face down** to hide or reveal it, including loose tiles that start face down. You can replace the selected tile, rotate it by 180°, and save the result as a PNG.

Choose yellow, blue, green, sky blue or black under **Back color**. The color applies to all backs and side bands in the scene, including the fixed tile walls.

The editor saves each scene automatically in this browser. Reload the page or reopen the [editor](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en) to resume with your edits, selection and undo history intact. **Reset** restores the current scene.

Use the expand icon beside the eye to preview the image. Click, tap or press Esc to return. **Share** gives you two links to the current arrangement. Try this Big Three Dragons hand with blue backs in the [editor](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win#v1=EQECAw4iIiIjIyMkJCQO) or [as an image](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win&view=image#v1=EQECAw4iIiIjIyMkJCQO).

Shared edits stay separate until you choose **Import into my editor**. Both links include the identities of face-down tiles. To keep those secret, share a PNG.

### Examples with a tile wall

| [Scattered tiles](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=scatter) | [Discards](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=river) | [Hand on the table](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=win) |
| --- | --- | --- |
| [![Tiles scattered around a wall on green felt](scenes/scatter.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=scatter) | [![Four players’ discards around the dice](scenes/river.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=river) | [![A Thirteen Orphans hand with a sideways Red Dragon](scenes/win.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=win) |
| 39 face-up and 4 face-down tiles | 28 discards and 10 foreground tiles | 13 tiles and the winning draw |
| [PNG · 1920 × 1272](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/scatter.png) | [PNG · 1920 × 1115](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/river.png) | [PNG · 1920 × 1280](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/win.png) |

### Examples without a tile wall

| [All-over scatter](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=background) | [Title space](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=headline) | [Open frame](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=frame) | [Standing hand](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=foreground) |
| --- | --- | --- | --- |
| [![Loose tiles and two dice on green felt](scenes/background.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=background) | [![Tiles, dice and scoring sticks on the right](scenes/headline.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=headline) | [![Tiles around the edges of the table](scenes/frame.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=frame) | [![Thirteen Orphans with East drawn on the right](scenes/foreground.webp)](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en&scene=foreground) |
| Full-slide background | Space on the left for a title | Open center for a diagram | Room above the hand for a question |
| [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/background.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/headline.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/frame.png) | [PNG · 1920 × 1080](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/foreground.png) |

In both **Hand on the table** and **Standing hand**, you can enter a complete hand or choose a preset.

## 3D tiles

All 40 models in each finish share a polished ivory-colored resin body and a honey-yellow back. Choose Flat, Baked, Normal map or Engraved for the markings. Drag the tiles in the [offline 3D viewer](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-viewer.zip) to compare how their markings catch the light. The GLBs include their textures, and the Blender file has one scene per finish.

[160 GLBs](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-glb.zip) · [Blender file](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles.blend) · [PNG textures](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-textures.zip) · [3D guide and catalogues](3d/README.md)

![East, five circles, one bamboo and five characters in four 3D finishes](3d/finishes.png)

The three red fives come with or without a dot in all four finishes. Choose **Dotted** in the 3D viewer or [download just the 12 dotted GLBs](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-3d-dotted.zip).

![Engraved red fives without dots on the left and with dots on the right](3d/dotted.png)

## Table accessories and Mahjong Solitaire

| [Table accessories](accessories/) | [Mahjong Solitaire tiles](solitaire/) |
| --- | --- |
| [![Scoring sticks, dice, markers and chips](accessories/overview.png)](accessories/) | [![Flowers, seasons and the framed White Dragon](solitaire/3d/engraved.png)](solitaire/) |
| Ivory and colored scoring sticks, a die, starting dealer and yakitori markers, and chips | Four flowers, four seasons and a White Dragon with an ornamental blue frame |
| [Download accessories](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-accessories.zip) · 25 SVGs and 18 GLBs | [Download extra tiles](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-solitaire.zip) · 63 SVGs and 36 GLBs |

Each ZIP includes a Blender file and an offline viewer. Unzip it and open `index.html` in a browser to compare the SVGs with the 3D models.

For a 144-tile solitaire layout, take four copies of each of the 34 standard faces, replace the four blank White Dragons with framed ones and add one of each flower and season.

## SVG views and finishes

Each view comes with flat or engraved markings. The engraved version uses SVG paths and filters to suggest recessed grooves under a fixed light.

| View | Flat | Engraved | Back | SVG viewBox |
| --- | --- | --- | --- | --- |
| Classic | [SVGs](flat/) | [SVGs](engraved/) | — | `0 0 120 160` |
| Upright | [SVGs](upright/flat/) | [SVGs](upright/engraved/) | [SVG](upright/back.svg) | `0 0 120 160` |
| Laid down | [SVGs](laid/flat/) | [SVGs](laid/engraved/) | [SVG](laid/back.svg) | `0 0 120 180` |

![Glossy tiles and backs, upright above and laid down below](views.png)

Both glossy views echo the polished ivory resin and honey-yellow backs of the 3D models. Thin highlights follow the rounded edges, leaving the markings clear. The reflections are part of the SVG and rotate with the tile.

The top row shows glossy upright tiles. In the bottom row the tile lies on the table, with its face foreshortened and its shaded side visible. Display the two views at equal widths and preserve their aspect ratios.

Full previews of the glossy sets are available for [upright flat](upright/flat.png), [upright engraved](upright/engraved.png), [laid-down flat](laid/flat.png) and [laid-down engraved](laid/engraved.png).

## Optional dot on red fives in SVG

![Red fives without dots on the left and with dots on the right](dotted/preview.png)

The default red fives are on the left. The [dotted versions](dotted/) on the right add a small mark in the open space beside 五, to the left of the central circle, or between the lower bamboo stems. The dot makes it possible to identify red fives by shape alone.

For `0m.svg`, `0p.svg` and `0s.svg`, prefix the usual path with `dotted/`. For example, [upright/engraved/0p.svg](upright/engraved/0p.svg) becomes [dotted/upright/engraved/0p.svg](dotted/upright/engraved/0p.svg). The same convention works for [transparent markings](dotted/faces/).

## Offline SVG viewer

[Download the SVG set](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-tiles-svg.zip), unzip it and open [index.html](index.html) in a browser. Choose a view, toggle **Dot on red fives**, compare finishes and save individual SVGs.

## File names

Use ranks `1` through `9` with `m` (characters), `p` (circles), or `s` (bamboo). Rank `0` indicates a red five. The honor tiles run from `1z.svg` through `7z.svg` in the order 東 南 西 北 白 發 中.

[faces/](faces/) contains the original markings on transparent backgrounds. [alternate/](alternate/) contains a fully joined 七筒 in classic flat, engraved and transparent versions.

## Design

The artwork was drawn as original SVG geometry. A range of standard physical and digital tile sets informed the proportions, spacing, and familiar motifs. The drawings were constructed independently from those references.

The flat SVGs use the red of 中 (`#9C292E`) throughout. In the engraved SVGs, [the paint beneath the highlights and shadows](src/reds.mjs) varies with the shape so that a small dot and a broad brushstroke look the same red when viewed head-on.

## Build

```sh
npm ci
npm run build
node src/check.mjs
```

The build regenerates the SVGs, offline viewer, and PNG previews from [src](src/). See the [3D build instructions](3d/README.md#rebuild) for the models, Blender scenes and WebGL viewer.

[Build and publish the online viewers](site/README.md)

## License

The [MIT License](LICENSE) covers the SVGs, PNGs, GLB models, Blender scenes, viewer code and documentation. You may use, modify, and redistribute them, including in commercial projects. Include the copyright and permission notices from [LICENSE](LICENSE) when distributing copies or substantial portions of the work.
