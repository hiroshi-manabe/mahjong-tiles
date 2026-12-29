# Online viewers and scene editor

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

## Scene editor

Use the thumbnail menu in the [scene editor](https://hiroshi-manabe.github.io/mahjong-tiles/scenes/?lang=en) to switch between seven scenes. To open one directly, add a query to the editor URL.

| Layout | Scene queries |
| --- | --- |
| With a tile wall | `?scene=scatter`, `?scene=river`, `?scene=win` |
| Without a tile wall | `?scene=background`, `?scene=headline`, `?scene=frame`, `?scene=foreground` |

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

The editor decodes the `#v1=` fragment locally without uploading the arrangement. Version 1 uses URL-safe base64, with one byte for the layout and back color followed by a byte per tile in ascending physical slot ID order. The low six bits select the tile, bit 6 stores rotation and bit 7 stores face-down status. Keep the tables in [links.js](scenes/links.js) stable for existing links. Run `node --test site/scenes/links.test.mjs` to check the example URLs and round trips across the seven layouts.

### Rendering

The [original PNGs](../scenes/) and WebP gallery previews are also available under `scenes/` on Pages. The [editor](scenes/) loads the selected PNG, its blank surfaces, tile backs and visibility masks, plus one shared texture atlas. The data in `scenes/data/` comes from the original cameras and 3D tile placements. A mask assigns each visible surface to one tile, and the renderer projects new artwork onto it with depth-dependent blur. A second mask blends in a Blender render of the reversed tiles, including the colored band along each side. Its red and green channels hold tile IDs and its blue channel gives the second tile’s weight where edges overlap.

Each `*-resin.webp` stacks charcoal renders of the original and reversed poses. The alpha channel marks the visible back material. The renderer compares yellow and charcoal in linear light to estimate the illumination for the other three colors while retaining reflections. Selecting yellow restores the original pixel values. Changes to the camera or tile placement require new masks, projections and matching renders.

## Implementation

- [2D](two/) uses small PNG thumbnails made at build time and loads the selected pair of SVGs at full resolution.
- [3D](three/) reuses the offline renderer, requesting four models for the selected tile.
- [Accessories and Mahjong Solitaire](extras/) share a Three.js bundle. Each viewer loads a single selected GLB.
- [Gallery artwork](art/) includes three WebP previews rendered from the supplied meshes. To regenerate them with Blender 5.2, run `blender -b --factory-startup --python-exit-code 1 -P site/art/render.py -- all`. The 2D preview is built directly from the SVGs.

The [MIT License](../LICENSE) covers the project. Each 3D viewer also includes the Three.js license.
