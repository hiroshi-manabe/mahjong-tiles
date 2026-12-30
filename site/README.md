# Online viewers, hand editor and scene editor

[Gallery](https://hiroshi-manabe.github.io/mahjong-tiles/?lang=en) · [日本語](https://hiroshi-manabe.github.io/mahjong-tiles/?lang=ja)

Run the following from the root of the repository with Node.js 24 and npm. Python is only used here as a local web server.

```sh
npm ci
npm --prefix 3d/viewer ci
npm run build:site
python3 -m http.server --bind 127.0.0.1 --directory _site 8000
```

Open [the local gallery](http://127.0.0.1:8000/). The build replaces `_site/` and uses the committed SVGs and GLBs directly. To change artwork, regenerate the corresponding assets before building the site. The offline viewers in GitHub Releases work independently.

The [Pages workflow](../.github/workflows/pages.yml) builds the site on pushes to `main` and publishes only `_site/`. The repository must have GitHub Actions selected as its Pages source. The build uses relative asset URLs so that project subdirectories work locally and on Pages.

## Sharing a selection

Copy the address after selecting a tile or accessory. For example, [a dotted red five](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?tile=0p-dotted) opens in four 3D finishes and [the framed White Dragon](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?tile=5z-frame) opens alongside its SVG. The language switch preserves the selected piece. The gallery follows the browser language until a visitor chooses English or Japanese.

## Image gallery and scene editor

The [image gallery](https://hiroshi-manabe.github.io/mahjong-tiles/gallery/?lang=en) lists 23 original PNGs. Select a category to link directly to it, or choose an image to preview it at a larger size. Use the left and right arrow keys to browse the current category. For transparent images, the backdrop switch affects only the preview.

The homepage features four images. The gallery, homepage and [scene editor](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en) use the same [catalog](scenes/catalog.mjs). Each editable layout has its own URL, e.g. `scenes/?scene=dora`.

| Gallery section | Editable scene IDs |
| --- | --- |
| At the table | `dora`, `riichi`, `scatter`, `river`, `win`, `portrait` |
| Backgrounds and frames | `headline`, `frame`, `foreground`, `background`, `overlay`, `vertical` |
| Cutouts | `dragons`, `winds`, `reds`, `dice`, `sticks`, `chips` |
| Hands & table layouts | `puzzle`, `pairs`, `orphans` |

The tile mosaic and seamless pattern are direct downloads. Both overlays, all six cutouts and the two winning examples keep their transparent backgrounds on export.

In scenes with discards, the buttons above the tray select a river, the foreground hand or the dora indicator when available. Shuffling mixes visible discards only. In **Hand and Four Rivers** (`puzzle`), each river has nine fixed positions. **Enter tiles** replaces the 14-tile hand and leaves all four rivers and the indicator unchanged.

Select a tile in the image or tray. Toggle **Face down** to hide or reveal its face without changing its rotation. Loose face-down tiles in `scatter`, `background`, `headline` and `frame` each have a preset face. You can also choose a replacement directly to reveal the new face. Shuffling leaves hidden tiles in place. Entering a complete hand or choosing a preset in `win` and `foreground` changes the faces but keeps the same positions hidden.

Choose yellow, blue, green, sky blue or black under **Back color**. All tiles in that scene share the same color, including the fixed walls and visible side bands. The tray and face-down button show your choice. Undo and redo include color changes. Reset restores the original yellow scene.

Use **Tile 180°** to rotate the selected tile. Each position keeps its orientation when you replace a tile. The eye hides the outline. Switching languages preserves edits. **Original PNG** always downloads the unedited scene.

The editor saves tile choices, rotations, face-down positions, back color, selection, outline visibility and up to 150 history entries per scene in this browser’s local storage. Reloading restores both undo and redo. Reopening the editor resumes the last scene unless the URL names a specific one. Reset applies to the current scene and can be undone.

Clearing site data removes saved edits. If the browser blocks storage or runs out of space, the editor warns you and you can keep editing and exporting.

### Share or preview an arrangement

The expand button next to the eye temporarily fits the image to the browser window. Click, tap or press Esc to resume editing. Preview leaves the address, selection and history untouched.

Use **Share** to copy a snapshot of the current scene or open it in a new tab. Each link includes tile choices, rotations, face-down positions and back color. It omits selection, outline and history. Both links encode concealed faces, so use a PNG for quizzes where those faces must stay secret.

- An [editor link](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win#v1=EQECAw4iIiIjIyMkJCQO) opens an independent copy. Edits update the fragment in that tab and survive reload. The original link still opens the original snapshot. **Import into my editor** saves the displayed arrangement to the corresponding personal scene. Undo restores the prior arrangement.
- An [image-only link](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?scene=win&view=image#v1=EQECAw4iIiIjIyMkJCQO) shows the fitted canvas without controls or outlines. It can be embedded in an iframe. Use the PNG download for a standalone image file.

The editor decodes the `#v1=` fragment locally without uploading the arrangement. Version 1 uses URL-safe base64, with one byte for the layout and back color followed by a byte per tile in ascending physical slot ID order. The low six bits select the tile, bit 6 stores rotation and bit 7 stores face-down status. Keep the tables in [links.js](scenes/links.js) stable for existing links. Run `node --test site/scenes/links.test.mjs` to check the example URLs and round trips across all editable layouts.

### Rendering

The [original PNGs](../scenes/) and WebP gallery previews are also available under `scenes/` on Pages. The [editor](scenes/) loads the selected PNG, its blank surfaces, tile backs and visibility masks, plus one shared texture atlas. The data in `scenes/data/` records the visible tile positions and surface projections. A mask assigns each visible surface to one tile, and the renderer projects new artwork onto it with depth-dependent blur. A second mask blends in the reversed tiles, including the colored band along each side. Its red and green channels hold tile IDs and its blue channel gives the second tile’s weight where edges overlap.

Each `*-resin.webp` stacks charcoal references for the original and reversed poses. For `riichi`, `portrait` and `dora`, these use the projected material boundaries and estimated illumination. The alpha channel marks the visible back material. The renderer compares yellow and charcoal in linear light to estimate the illumination for the other three colors while retaining reflections. Selecting yellow restores the original pixel values. Changes to the camera or tile placement require new masks, projections and matching renders.

## Hand mode

On the [gallery homepage](https://hiroshi-manabe.github.io/mahjong-tiles/?lang=en#hand-editor), **Build a hand** resumes your saved hand. Choose **Flat** or **3D** to open an editable copy of the pictured example in that view. **View example** opens the 3D version.

The previews and their links use the same hand in [template.mjs](template.mjs). To refresh the two WebP files after changing the example or its rendering, run `node site/art/hand.mjs` with Playwright and Chromium installed. The Pages build uses the committed previews.

Open the [hand editor](https://hiroshi-manabe.github.io/mahjong-tiles/hand/?lang=en) from the main navigation. Start with an example, or choose **Clear** to start an empty row. The editor shows 13 concealed positions and a separate draw. Each declared group, including a kan, takes three positions. With four groups, the row has room for one tile and the draw.

Choose tiles to fill the highlighted position. After the concealed row fills, the next tile goes in the draw position. Once both are full, select a tile to replace it. Drag tiles or whole melds to reorder them.

**Separate draw** is on by default. Turn it off to close the gap. You can then move the draw through the row or use **Sort** to include it with the other tiles. Turn the option back on to put the same draw at the right. The editor remembers its position in the joined row.

Choose **Tsumo** or **Ron** to show a winning hand. The draw becomes the winning tile, set apart between the concealed row and the melds. Select a different tile and choose **Set as winning tile** to swap them. Sorting keeps the winning tile separate. **In play** restores the previous spacing and insertion point.

Choose **Dora indicators** and pick up to five tiles in reveal order. Enter each tile as shown on the wall. Select an indicator to change, move or remove it. By default, the indicators have a label beside the hand. They do not count toward the hand limit.

In **Flat** and **3D**, **Show dead wall** places the indicators in a seven-stack diagram above the hand. The two stacks on the left hold the four rinshan tiles. Every indicator after the first removes one replacement tile, starting with the top of the leftmost stack. The number of revealed indicators accounts for kans by any player. The diagram omits tiles moved from the live wall to replenish the dead wall. You can select the next face-down tile to add an indicator. **Tile backs** controls the color of face-down tiles in the dead wall and closed kans.

For a riichi win, turn on **Show ura-dora**. The upper row shows dora indicators and the lower row shows the corresponding ura indicators, including kan ura. **Ura** fills the next available slot. Select a specific lower tile to change it or remove its face. An unfilled slot shows the tile back. Moving or removing an upper indicator carries its lower partner with it. In **Flat** and **3D**, **Show dead wall** moves both layers from beside the hand to above it. The riichi stick remains independent.

**Enter tiles** accepts strings such as `234m067p8s + 8s`. Use `m`, `p`, `s` and `z` for characters, circles, bamboo and honors. The honors run from east through north, then white, green and red. Use `0` for a red five and `0*` for a dotted red five. A plus separates the draw. One extra tile entered inline also becomes the draw. The entry leaves melds, the river and the riichi stick unchanged.

The meld buttons show suggested groups. Select a tile in the row to prioritize it. New groups reuse matching tiles and fill any missing positions within the limit. Choices that would overflow are disabled. Selecting **Added kan** can upgrade a matching pon in place, even with four declared groups. Review the proposed changes and confirm to apply them in a single undo step.

Select an existing meld to edit its tiles or change the direction of the call. Click a five in the meld preview to cycle through its finishes. **Riichi stick** shows a 1,000-point stick above the hand. Rotating a visible river moves the stick above the discards. To show a declaration tile, select a discard in the river and choose **Sideways**. These controls work independently. Partial rows, seven pairs and thirteen orphans use the same editor. It checks capacity and leaves scoring and other rule checks to the author.

**Flat** shows tile faces. **3D** uses the engraved models rendered at fixed camera elevations of 22° for the standing hand and draw, and 65° for a revealed winning hand, melds, indicators and discards. The browser loads the poses needed for the current diagram. To rebuild the [3D sprites](hand/art3d/) from the models, use `python3 site/hand/render.py` with Blender 5.2 on the path and Pillow with WebP support.

Under **Rivers**, choose **One** for a river above the hand or **Four** for a river on each side. In **Flat** and **3D**, four rivers surround the dora indicators. **Rotate river 180°** turns a single river and keeps its input in discard order. When switching to four rivers, an upright river belongs to you and a rotated one to the player across from you. Switch back to **One** to return to the original river.

**Realistic** is available only with **Four**. It shows the whole felt table from a fixed 41° angle, with indicators on the right, and exports a 2880 × 2000 PNG. Switching to **One** or **None** returns the view to **3D**.

The browser draws the tiles over a [pre-rendered backdrop](hand/table/cloth.webp). The normal Pages build only needs Node.js and the npm dependencies above. To regenerate the backdrop with Blender 5.2, run `blender -b --factory-startup --python-exit-code 1 -P site/hand/table/render.py` from the repository root.

Choose a seat or its **+** slot, then pick tiles in discard order. Each river holds up to four rows of six. **Enter discards** edits the selected river as text. To try an example with uneven discard counts, choose **Fill all four** when all four rivers are empty. Each seat has an independent riichi stick. Select a discard to turn it **Sideways**, darken it with **Tsumogiri** or hatch it with **Called**. All three marks follow a tile when you move it. Adding a meld leaves the river unchanged. Select the seat again to resume adding tiles.

In **Four**, tap an opponent’s concealed tiles or choose a seat under **Melds**. Each seat accepts up to four groups, including chi, pon, open kan, added kan and closed kan. The dialog shows each group from the caller’s perspective. **Called from** uses the seat names on the table. Tap an existing meld to change or delete it. Drag to reorder groups within one seat.

**Show opponents’ hands** displays 13, 10, 7, 4 or 1 tile backs per seat according to the number of groups. These tiles have no assigned faces. Hiding the backs keeps the groups in place beside the rivers. To regenerate just the standing and rotated backs in all five colors, run `python3 site/hand/render.py --opponents`.

Hidden rivers and opponents’ melds remain in local history when you leave **Four**. The PNG and links created with **Share** omit hidden information. Realistic links use `#hand7=`, which sets bit 5 of the display flags in the `#hand6=` format and requires four visible rivers. The `#hand6=` format adds the concealed hand setting, three lists of melds and optional masks for called discards. Older `#hand5=` tables keep their compact layout. Those links store seat flags, three additional rivers and one six-bit mask per row for tsumogiri.

The PNG and the image-only preview omit empty hand positions and selection outlines. The `#hand4=` format stores the win method and paired indicators. Hiding ura-dora preserves the lower row in local history and omits its values from links created with **Share**. Ordinary `#hand3=` links save the draw position, spacing, indicators and wall setting. Older `#hand1=` and `#hand2=` links open with a separate draw and no indicators. Add `view=image` to the query to show only the diagram. Anyone with the link can identify the draw and the concealed tiles in a closed kan. A shared hand opens separately from the saved hand until you choose **Import**.

Run `node --test site/hand/*.test.mjs` to check the layouts, notation and links. Run `node site/hand/build.mjs` for just the editor, or pass an output directory to create a standalone `index.html` with embedded artwork.

## Implementation

- [2D](two/) uses small PNG thumbnails made at build time and loads the selected pair of SVGs at full resolution.
- [3D](three/) reuses the offline renderer, requesting four models for the selected tile.
- [Accessories and Mahjong Solitaire](extras/) share a Three.js bundle. Each viewer loads a single selected GLB.
- [Gallery artwork](art/) includes three WebP previews rendered from the supplied meshes. To regenerate them with Blender 5.2, run `blender -b --factory-startup --python-exit-code 1 -P site/art/render.py -- all`. The 2D preview is built directly from the SVGs.

The [MIT License](../LICENSE) covers the project. Each 3D viewer also includes the Three.js license.
