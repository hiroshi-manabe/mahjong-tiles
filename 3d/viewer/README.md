# Offline 3D tile comparison

[Open the 3D tiles viewer online](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?lang=en) · [日本語版](https://hiroshi-manabe.github.io/mahjong-tiles/3d/?lang=ja)

Open the standalone `index.html` from the release in a current browser with WebGL 2 and gzip decompression. The viewer starts on East (東) in Front view with the light at −15°. The file contains 40 thumbnails and all 160 GLBs. No server or internet connection is needed. The viewer unpacks the four models for the selected tile and releases the previous models as you switch.

Choose a tile from the rack or use the two arrows beside its name. On a narrow screen, open **All tiles**. The white dragon (白) has an intentionally blank face.

The **Dotted** row sits directly below **Red fives**. Select a red five and press ↓ to see the same suit with a dot, then ↑ to switch back. The view and lighting stay in place. Dotted downloads include `-dotted` in the filename, such as `0p-dotted-engraved.glb`.

All four finishes share a polished ivory-colored resin body and a honey-yellow back. Select **Angle** and move the **Light** slider to follow the reflections across the face and rounded edges.

| Finish | Markings |
| --- | --- |
| Flat | Solid ink on a smooth resin face. |
| Baked | Fixed groove highlights and shadows in a color texture. |
| Normal map | Apparent grooves respond to moving light on a flat surface. |
| Engraved | Real recesses in the mesh. Keep vertex colors enabled in other renderers. |

## Compare and download

- Drag one tile to rotate all four. Select **Front**, **Angle**, **Tilt** or **Back** for a preset view.
- In **Color**, press play beside **Light** or move the slider to compare highlights. Try the red fives.
- **Clay** removes the face textures and pigments, leaving only physical grooves visible.
- **Wireframe** shows each model’s triangles and the count above it. The three textured versions share a rounded body.
- Pinch or scroll to zoom. At higher magnification, hold Shift and drag to pan, or use two fingers.
- On the tile rack, arrow keys select a tile. With the model area focused, arrow keys rotate the models, + and − zoom, and Home resets the view. Double-clicking also resets the view.
- Each **GLB** link downloads the colored model with its original finish, even in Clay or Wireframe mode. Downloads remain available in browsers with gzip decompression if WebGL 2 is disabled.

When importing the GLBs elsewhere, use a renderer that supports `KHR_materials_ior` and `KHR_materials_specular` together. The latter keeps the ink and resin reflections distinct in the three texture-based finishes.

## Rebuild

Run these commands in this folder with Node.js and npm installed. The build reads [the models](../models/) and [original SVGs](../artwork/) and writes the standalone page one level up.

```sh
npm ci
npm run build
```

The HTML bundle includes the project and Three.js MIT licenses.
