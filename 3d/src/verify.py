#!/usr/bin/env python3
"""Check the complete 3D tile set offline and optionally export the embedded PNGs."""
import argparse
import io
import json
from pathlib import Path
import struct
import subprocess
import sys
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from catalogue import DOTTED

ROOT = Path(__file__).resolve().parents[1]
CODES = {n + s for s in "mpsz" for n in ("1234567" if s == "z" else "1234567890")}
# Red-five marks use the same centers and 7-unit radius as the 2D set.
DOT_CENTERS = {"0m": (22, 29), "0p": (20, 79), "0s": (60, 140)}
CODES.update(f"{code}-dotted" for code in DOT_CENTERS)
FINISHES = ("textured", "baked", "normal", "engraved")
SIZE = np.array([21, 28, 16])
WIDTH, HEIGHT = 960, 1280
IVORY = [255, 250, 240]
RESIN_GAIN = np.array([.84, .864, .923])
RESIN_IVORY = ((np.array(IVORY) / 255 + .055) / 1.055) ** 2.4 * RESIN_GAIN
RESIN_RGB = np.rint(255 * (1.055 * RESIN_IVORY ** (1 / 2.4) - .055))
INK = {"Indigo", "Vermilion", "Emerald", "Burgundy"}


def check(ok, message):
    if not ok:
        raise ValueError(message)


def shoulder_mask():
    # Reserve one texel of plain ivory before the front begins to roll off.
    y, x = np.ogrid[:HEIGHT, :WIDTH]
    radius = 21 * (.112 - .06)
    dx = np.maximum(0, abs((x + .5) / WIDTH - .5) * 21 - (10.5 - 21 * .06 - radius))
    dy = np.maximum(0, abs((y + .5) / HEIGHT - .5) * 28 - (14 - 21 * .08 - radius))
    return np.hypot(dx, dy) >= radius - 21 / WIDTH


SHOULDER = shoulder_mask()


class GLB:
    """Reader for the single-mesh, indexed GLBs shipped with this collection."""

    def __init__(self, path):
        raw = path.read_bytes()
        magic, version, length, n, tag = struct.unpack_from("<4sIII4s", raw)
        check((magic, version, length, tag) == (b"glTF", 2, len(raw), b"JSON") and
              n % 4 == 0, "bad GLB header")
        doc = self.doc = json.loads(raw[20:20 + n])
        size, tag = struct.unpack_from("<I4s", raw, 20 + n)
        self.data = memoryview(raw)[28 + n:]
        check(tag == b"BIN\0" and size == len(self.data) and size % 4 == 0, "bad BIN chunk")
        check(len(doc["buffers"]) == 1 and "uri" not in doc["buffers"][0] and
              0 <= size - doc["buffers"][0]["byteLength"] <= 3, "invalid or external buffer")
        check(doc["asset"]["version"] == "2.0" and len(doc["meshes"]) == 1 and
              len(doc["nodes"]) == len(doc["scenes"]) == 1 and doc.get("scene", 0) == 0 and
              doc["scenes"][0]["nodes"] == [0] and doc["nodes"][0]["mesh"] == 0 and
              set(doc["nodes"][0]) <= {"name", "mesh"} and doc["nodes"][0]["name"] == path.stem,
              "expected a single untransformed tile")

    def view(self, index):
        view = self.doc["bufferViews"][index]
        start = view.get("byteOffset", 0)
        end = start + view["byteLength"]
        check(view["buffer"] == 0 and 0 <= start < end <= self.doc["buffers"][0]["byteLength"],
              "invalid buffer view")
        return self.data[start:end]

    def array(self, index, semantic):
        a = self.doc["accessors"][index]
        view = self.doc["bufferViews"][a["bufferView"]]
        dtype = np.dtype({5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]])
        width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        expected = {"indices": 1, "POSITION": 3, "NORMAL": 3, "TEXCOORD_0": 2, "TANGENT": 4}
        check("sparse" not in a and a["count"] > 0 and
              (width in (3, 4) if semantic == "COLOR_0" else width == expected[semantic]),
              "wrong format for " + semantic)
        stride = view.get("byteStride", width * dtype.itemsize)
        values = np.ndarray((a["count"], width), dtype=dtype, buffer=self.view(a["bufferView"]),
                            offset=a.get("byteOffset", 0), strides=(stride, dtype.itemsize))
        check(np.isfinite(values).all(), "non-finite " + semantic)
        if semantic == "indices":
            check(dtype.kind == "u" and not a.get("normalized"), "invalid indices")
            return values.ravel().astype(np.int64)
        if semantic == "COLOR_0" and dtype.kind == "u":
            check(a.get("normalized"), "unnormalized color")
            values = values / np.iinfo(dtype).max
        else:
            check(dtype.kind == "f" and not a.get("normalized"), "expected floating-point " + semantic)
        if semantic == "POSITION":
            check(np.array_equal(values.min(axis=0), a["min"]) and
                  np.array_equal(values.max(axis=0), a["max"]), "incorrect position bounds")
        return values


def connected(a, b, count):
    graph = csr_matrix((np.ones(len(a), dtype=np.uint8), (a, b)), shape=(count, count))
    return connected_components(graph, directed=False, return_labels=False)


def check_solid(parts):
    # Weld identical positions across UV, normal and material seams.
    positions = np.vstack([p for p, _ in parts])
    offsets = np.cumsum([0] + [len(p) for p, _ in parts])
    indices = np.concatenate([i + off for (_, i), off in zip(parts, offsets)])
    points, remap = np.unique(positions, axis=0, return_inverse=True)
    vertices = len(points)
    a = remap.ravel()[indices]
    successor = np.roll(np.arange(len(a)).reshape(-1, 3), -1, axis=1).ravel()
    b = a[successor]
    forward = a * vertices + b
    backward = b * vertices + a
    order = forward.argsort()
    reverse = backward.argsort()
    check(np.all(np.diff(forward[order]) > 0) and
          np.array_equal(forward[order], backward[reverse]), "open, duplicate or misoriented edge")
    check(vertices - len(a) // 2 + len(a) // 3 == 2 and connected(a, b, vertices) == 1,
          "expected one connected genus-zero tile")
    # Crossing an edge then turning to the next corner must give one fan per vertex.
    check(connected(order, successor[reverse], len(a)) == vertices, "split vertex fan")
    check(np.allclose(points.min(axis=0), -SIZE / 2, atol=1e-5, rtol=0) and
          np.allclose(points.max(axis=0), SIZE / 2, atol=1e-5, rtol=0), "unexpected size or origin")
    x, y, z = points[a].reshape(-1, 3, 3).transpose(1, 0, 2)
    cross = np.cross(y - x, z - x)
    check(np.all(np.linalg.norm(cross, axis=1) > 1e-12), "degenerate triangle")
    volume = np.sum(x * cross) / 6
    check(.9 * SIZE.prod() < volume < SIZE.prod(), "incorrect winding or volume")
    return len(a) // 3


def check_geometry(glb, path, code, finish):
    doc = glb.doc
    engraved = finish == "engraved"
    marked = code != "5z"
    target = "Ivory" if engraved else path.stem
    materials = {}
    parts, ink = [], []
    for prim in doc["meshes"][0]["primitives"]:
        material = doc["materials"][prim["material"]]
        name = material["name"]
        check(name not in materials and prim.get("mode", 4) == 4, "duplicate or non-triangle primitive")
        materials[name] = material
        pbr = material["pbrMetallicRoughness"]
        check(pbr["metallicFactor"] == 0 and 0 < pbr["roughnessFactor"] <= 1 and
              material.get("alphaMode", "OPAQUE") == "OPAQUE", "invalid PBR material")
        attrs = {key: glb.array(i, key) for key, i in prim["attributes"].items()}
        pos = attrs["POSITION"].astype(float) * 1000
        normal = attrs["NORMAL"]
        idx = glb.array(prim["indices"], "indices")
        check(all(len(a) == len(pos) for a in attrs.values()) and len(idx) % 3 == 0 and
              idx.max() < len(pos), "invalid attribute length or index")
        check(np.allclose(np.linalg.norm(normal, axis=1), 1, atol=.001), "non-unit normals")
        parts.append((pos, idx))
        mapped = name == target and (marked or not engraved)
        check(("TEXCOORD_0" in attrs) == mapped and
              ("TANGENT" in attrs) == (mapped and finish == "normal"), "UV or tangent mismatch")
        if mapped:
            uv = .5 + pos[:, :2] / [21, -28]
            check(np.allclose(attrs["TEXCOORD_0"], uv, atol=2e-6, rtol=0), "incorrect UV projection")
            if not engraved:
                check(np.allclose(pos[:, 2], 8) and np.allclose(normal, [0, 0, 1]), "non-flat face")
            if finish == "normal":
                check(np.all(attrs["TANGENT"] == [1, 0, 0, 1]), "wrong tangent basis")
        if "COLOR_0" in attrs:
            color = attrs["COLOR_0"]
            check(name in INK and color.min() >= 0 and color.max() <= 1 and
                  (color.shape[1] == 3 or np.all(color[:, 3] == 1)), "invalid ink color")
        if name in INK:
            ink.append(pos)
    expected = {"Apricot", "Ivory", target}
    pigments = set(materials) - expected
    check(len(materials) == len(doc["materials"]) and expected <= materials.keys() and
          pigments <= INK and bool(pigments) == (engraved and marked), "wrong material set")
    if ink:
        if code.startswith("0"):
            check(pigments == {"Vermilion"}, "incorrect red five")
        xyz = np.vstack(ink)
        check(.5 < 8 - xyz[:, 2].min() < .8 and np.isclose(xyz[:, 2].max(), 8), "incorrect cut depth")
        if code[:2] in DOT_CENTERS:
            cx, cy = DOT_CENTERS[code[:2]]
            center = np.array([cx - 60, 80 - cy]) * (21 / 120)
            distance = np.linalg.norm(xyz[:, :2] - center, axis=1)
            local = xyz[distance < 1.3]
            check(bool(len(local)) == (code in DOTTED), "unexpected or missing dot")
            if code in DOTTED:
                check(distance.min() < .001 and abs(distance[distance < 1.3].max() - 1.225) < .001
                      and .49 < 8 - local[:, 2].min() < .51, "incorrect red dot geometry")
        if code[1] == "p":
            for side in (-1, 1):
                y = side * xyz[:, 1]
                depth = 8 - xyz[y >= y.max() - .55, 2].min()
                check(.36 < depth < .47, "incorrect circle rim depth")
    return materials, target, check_solid(parts)


def check_resin(doc, materials, target, code, engraved):
    # The carved face gets its ivory tint from a factor on the original
    # texture. On the planar faces the tint is already in the color map.
    extensions = {"KHR_materials_ior"}
    if not engraved:
        extensions.add("KHR_materials_specular")
    check(set(doc.get("extensionsUsed", [])) == extensions, "wrong material extensions")
    ivory = RESIN_GAIN if engraved and code != "5z" else RESIN_IVORY
    expected = {"Apricot": ([.84, .432, .085], .164), "Ivory": (ivory, .177)}
    if not engraved:
        expected[target] = ([1, 1, 1], 1)
        spec = materials[target]["extensions"]["KHR_materials_specular"]
        check(set(spec) == {"specularColorTexture"}, "wrong paint reflectance settings")
    for name, (color, roughness) in expected.items():
        mat = materials[name]
        pbr = mat["pbrMetallicRoughness"]
        check(mat["extensions"]["KHR_materials_ior"]["ior"] == 1.57 and
              pbr["roughnessFactor"] == roughness and
              np.allclose(pbr["baseColorFactor"], [*color, 1], rtol=0, atol=1e-6),
              "wrong resin profile on " + name)


def check_maps(glb, materials, target, code, finish):
    doc = glb.doc
    check_resin(doc, materials, target, code, finish == "engraved")
    slots = set() if finish == "engraved" and code == "5z" else {"baseColor"}
    if finish != "engraved":
        slots.update(("metallicRoughness", "specularColor"))
    if finish == "normal":
        slots.add("normal")
    maps = {}
    sources = set()
    for name, material in materials.items():
        spec = material.get("extensions", {}).get("KHR_materials_specular", {})
        for group in (material, material["pbrMetallicRoughness"], spec):
            for key, link in group.items():
                if not key.endswith("Texture"):
                    continue
                slot = key[:-7]
                check(name == target and slot in slots and slot not in maps and
                      link.get("texCoord", 0) == 0 and not link.get("extensions"), "wrong map " + key)
                source = doc["textures"][link["index"]]["source"]
                sources.add(source)
                image = doc["images"][source]
                check("uri" not in image and image["mimeType"] == "image/png", "expected embedded PNG")
                payload = bytes(glb.view(image["bufferView"]))
                with Image.open(io.BytesIO(payload)) as im:
                    check(im.format == "PNG" and im.mode == "RGB" and payload[24] == 8 and
                          im.size == (WIDTH, HEIGHT), "incorrect map size or format")
                    rgb = np.asarray(im)
                if slot == "baseColor":
                    base = IVORY if finish == "engraved" else RESIN_RGB
                elif slot == "normal":
                    base = [128, 128, 255]
                    check(link.get("scale", 1) > 0 and rgb[:, :, 2].min() > 127, "bad normal map")
                elif slot == "specularColor":
                    base = [255, 255, 255]
                    # Encoded in sRGB. Full paint compensates for the 1.57
                    # resin IOR to retain a normal-incidence reflectance of 4%.
                    check(np.all(rgb == rgb[:, :, :1]) and rgb.min() == (255 if code == "5z" else 233),
                          "bad paint reflectance map")
                else:
                    base = [255, 45, 0]
                    check(rgb[:, :, 0].min() == 255 and rgb[:, :, 2].max() == 0 and
                          rgb[:, :, 1].min() == 45, "bad roughness map")
                check(np.all(rgb[SHOULDER] == base), "map spills onto shoulder: " + slot)
                check(np.all(rgb == base) == (code == "5z"), "incorrect blank map: " + slot)
                if code[:2] in DOT_CENTERS and finish != "engraved":
                    x, y = (8 * c for c in DOT_CENTERS[code[:2]])
                    patch = rgb[y - 32:y + 32, x - 32:x + 32].astype(int)
                    if slot == "baseColor":
                        red = patch[:, :, 0] > patch[:, :, 1] + 40
                        check((red.mean() > .9) == (code in DOTTED), "incorrect red dot color")
                    if slot == "normal":
                        check((patch[:, :, 2].min() < 245) == (code in DOTTED), "incorrect dot normals")
                maps[slot] = payload
    check(set(maps) == slots and len(doc.get("textures", [])) == len(slots) and
          sources == set(range(len(doc.get("images", [])))), "missing or unused maps")
    return maps


def verify():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf8"))
    check(manifest["sizeMm"] == SIZE.tolist() and manifest["units"] == "metres" and
          manifest["front"] == "+Z" and manifest["up"] == "+Y", "wrong coordinate convention")
    tiles = manifest["tiles"]
    check(tiles.keys() == CODES, "incorrect manifest tile set")
    check({p.stem for p in (ROOT / "artwork").glob("*.svg")} == CODES, "incorrect SVG set")
    stems = {f"{code}-{finish}" for code in CODES for finish in FINISHES}
    check({p.stem for p in (ROOT / "models").glob("*.glb")} == stems, "incorrect GLB set")
    files, textures = [], {}
    triangles = 0
    for code, tile in tiles.items():
        svg = ET.parse(ROOT / "artwork" / (code + ".svg")).getroot()
        check(svg.get("viewBox") == "0 0 120 160" and svg.findtext("{*}title") == tile["name"] and
              tile["redFive"] is code.startswith("0") and tile["models"].keys() == set(FINISHES),
              code + " artwork or manifest mismatch")
        dots = svg.findall('.//{*}circle[@data-part="red-dot"]')
        check(tile.get("dotted", False) is (code in DOTTED) and len(dots) == int(code in DOTTED),
              code + " dot variant mismatch")
        if code in DOTTED:
            dot = dots[0]
            check(tuple(float(dot.get(k)) for k in ("cx", "cy", "r")) == (*DOT_CENTERS[DOTTED[code]], 7),
                  code + " dot location or radius changed")
        for finish in FINISHES:
            record = tile["models"][finish]
            path = ROOT / "models" / f"{code}-{finish}.glb"
            try:
                check(record["file"] == path.relative_to(ROOT).as_posix(), "incorrect manifest path")
                glb = GLB(path)
                materials, target, count = check_geometry(glb, path, code, finish)
                check(count == record["triangles"], "manifest triangle count mismatch")
                triangles += count
                for slot, data in check_maps(glb, materials, target, code, finish).items():
                    textures[f"{path.stem}-{slot}.png"] = data
                files.append(path)
            except Exception as exc:
                raise ValueError(f"{path.name}: {exc}") from exc
    print(f"Verified {len(tiles)} tiles, {len(files)} GLBs, {triangles:,} triangles, {len(textures)} PNGs.")
    return files, textures


KHRONOS = """
const fs = require('fs');
const validator = require('gltf-validator');
(async () => {
  let errors = 0, warnings = 0;
  for (const path of JSON.parse(fs.readFileSync(0, 'utf8'))) {
    const {issues} = await validator.validateBytes(new Uint8Array(fs.readFileSync(path)), {uri: path});
    if (issues.numErrors || issues.numWarnings) console.error(path, issues.messages.slice(0, 5));
    errors += issues.numErrors;
    warnings += issues.numWarnings;
  }
  console.log('Khronos glTF Validator:', errors, 'errors,', warnings, 'warnings');
  if (errors || warnings) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extract", type=Path, metavar="DIR",
                        help="write original <tile>-<finish>-<slot>.png files to a new or empty directory")
    parser.add_argument("--khronos", action="store_true",
                        help="also run the locally installed gltf-validator npm package via Node.js")
    args = parser.parse_args()
    if args.extract and args.extract.exists() and (not args.extract.is_dir() or any(args.extract.iterdir())):
        parser.error("extraction directory must be new or empty")
    files, textures = verify()
    if args.khronos:
        subprocess.run(["node", "-e", KHRONOS], input=json.dumps(list(map(str, files))),
                       text=True, check=True)
    if args.extract:
        args.extract.mkdir(parents=True, exist_ok=True)
        for name, data in textures.items():
            with (args.extract / name).open("xb") as out:
                out.write(data)
        print(f"Exported {len(textures)} PNGs to {args.extract}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError, struct.error, ET.ParseError,
            subprocess.CalledProcessError) as error:
        sys.exit(f"Validation failed: {error}")
