# Offline tile viewer

[Open the Mahjong Solitaire viewer online](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=en) · [日本語版](https://hiroshi-manabe.github.io/mahjong-tiles/solitaire/?lang=ja)

Open `../index.html` in a recent browser. The page embeds all nine tiles, the SVG artwork, the GLBs, and the Three.js renderer. The 3D preview uses WebGL 2 and native gzip decompression. No server is needed.

- Select a tile in the gallery or use the previous and next buttons. Arrow keys move the selection when the gallery has focus.
- The controls above the gallery switch the SVG view and the appearance of the markings. **SVG** saves the current view. **Markings** saves only the transparent artwork.
- **3D finish** changes the selected model. **GLB** saves the model with its materials and textures.
- Drag to rotate, scroll or pinch to zoom, or hold Shift while dragging to pan. Use **Light** to move the highlights across the tile. With the 3D preview focused, the arrow keys rotate, + and − zoom, and Home resets the view.

## Build

Run the following in this directory after generating the SVGs and GLBs.

```sh
npm ci
npm run build
```

The builder reads the parent directory and writes `../index.html`. To bundle another asset tree, pass the path to the tree and an optional output filename to `node build.mjs`. Relative paths are resolved from this directory.
