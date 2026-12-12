# Japanese Mahjong Tiles

[日本語](README.ja.md)

Editable SVG artwork for Japanese riichi mahjong. The set includes all 34 standard faces and one red five for each suit.

![The complete engraved tile set](set.png)

## Choose a finish

| Folder | Artwork |
| --- | --- |
| [flat](flat/) | Full tiles with flat, solid-color markings |
| [engraved](engraved/) | Full tiles with fixed lighting that suggests recessed grooves |
| [faces](faces/) | The shared markings on transparent backgrounds |
| [alternate](alternate/) | A fully joined 七筒 in the same three formats |

The two finishes share the same outlines and a `0 0 120 160` viewBox. Open [index.html](index.html) in a browser to compare finishes offline and save individual SVGs. The engraving uses SVG paths and filters.

## File names

Use ranks `1` through `9` with `m` (characters), `p` (circles), or `s` (bamboo). Rank `0` indicates a red five. The honor tiles run from `1z.svg` through `7z.svg` in the order 東 南 西 北 白 發 中.

## Design

The artwork was drawn as original SVG geometry. A range of standard physical and digital tile sets informed the proportions, spacing, and familiar motifs. The drawings were constructed independently from those references.

## Build

```sh
npm ci
npm run build
node src/check.mjs
```

The build regenerates the SVGs, offline viewer, and PNG previews from [src](src/).
