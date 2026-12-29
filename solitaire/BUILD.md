# Rebuilding the optional set

The viewer, SVGs, models and Blender file work on their own. To regenerate them, use a local checkout of [Japanese Mahjong Tiles v1.4.0](https://github.com/hiroshi-manabe/mahjong-tiles/tree/v1.4.0). The checkout supplies the ivory tile bodies, engraving code, shaders and studio rig. Use Python 3.13, Node.js and Blender 5.2.

Run these commands from the `solitaire` directory of the checkout. If you are working from the extension ZIP instead, set `MAHJONG_REPO` to the checkout path before running the commands.

```sh
export MAHJONG_REPO="${MAHJONG_REPO:-$(cd .. && pwd)}"
npm --prefix "$MAHJONG_REPO" ci
python3 -m venv .venv
.venv/bin/python -m pip install -r "$MAHJONG_REPO/3d/src/requirements.txt"
.venv/bin/python src/flowers.py
.venv/bin/python src/seasons.py
.venv/bin/python src/frame.py
node src/build.mjs
node src/check.mjs
node src/sheet.mjs
.venv/bin/python 3d/src/build_tiles.py
.venv/bin/python 3d/src/check_tiles.py --write
npm --prefix viewer ci
npm --prefix viewer run build
blender -b --factory-startup --python-exit-code 1 -P 3d/src/scene.py -- build
```

The 3D builder also accepts individual tile codes, for example `1f 2t 5z-frame`. Run the full check again after changing a model.
