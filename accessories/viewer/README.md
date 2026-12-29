# Accessory viewer

[Open the Accessories viewer online](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=en) · [日本語版](https://hiroshi-manabe.github.io/mahjong-tiles/accessories/?lang=ja)

Download the [accessory ZIP](https://github.com/hiroshi-manabe/mahjong-tiles/releases/download/v1.4.0/mahjong-accessories.zip), unzip it and open `index.html` in a current browser. The file contains the SVGs, the GLBs, the renderer and both MIT licenses. No network access is needed.

- Choose an accessory in the rack. The top row of scoring sticks is ivory and the lower row is color coded. Black is an optional negative balance stick.
- On a small screen, open **All items**. The arrows next to the name move through the entire collection. In the rack, arrow keys move between choices and Home or End goes to the first or last item.
- **Front** faces the selected artwork toward the camera. **Angle** reveals the edges. **Back** shows the opposite side. Each of the six die faces and each side of a marker has a separate SVG. The corresponding GLB always contains the whole object.
- Drag to rotate. Pinch or scroll to zoom. Shift-drag or drag with the right mouse button to pan. When the canvas has focus, arrow keys rotate, + and − zoom, and Home resets the view. Double-clicking also resets the view.
- **Clay** shows the shape under neutral lighting. **Wireframe** reveals the triangles. Use **Light** to inspect reflections or play a continuous light sweep.
- The **SVG** and **GLB** links download the original files. These also work without WebGL 2.

The artwork and model use the same scale in the front view at 100%. Each accessory is fitted to the window individually. Dimensions under the viewer are in millimetres.

## Rebuild

After generating the `svg/` and `models/` directories, run these commands in the viewer directory with Node.js and npm installed.

```sh
npm ci
npm run build
```

The output is the standalone file `../index.html`.
