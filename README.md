# Japanese Mahjong Tiles

[日本語](README.ja.md)

Editable SVG artwork for Japanese riichi mahjong. The set includes all 34 standard faces and one red five for each suit.

See these tiles in [Tsukikage Mahjong](https://github.com/hiroshi-manabe/tsukikage-mahjong), a single-player riichi game you can [play in your browser](https://hiroshi-manabe.github.io/tsukikage-mahjong/).

![The complete engraved tile set](set.png)

## Views and finishes

Each view comes with flat or engraved markings. The engraved version uses SVG paths and filters to suggest recessed grooves under a fixed light.

| View | Flat | Engraved | Back | SVG viewBox |
| --- | --- | --- | --- | --- |
| Classic | [SVGs](flat/) | [SVGs](engraved/) | — | `0 0 120 160` |
| Upright | [SVGs](upright/flat/) | [SVGs](upright/engraved/) | [SVG](upright/back.svg) | `0 0 120 160` |
| Laid down | [SVGs](laid/flat/) | [SVGs](laid/engraved/) | [SVG](laid/back.svg) | `0 0 120 180` |

![Glossy tiles and backs, upright above and laid down below](views.png)

The top row shows glossy upright tiles. In the bottom row the tile lies on the table, with its face foreshortened and its shaded side visible. Display the two views at equal widths and preserve their aspect ratios.

Full previews of the glossy sets are available for [upright flat](upright/flat.png), [upright engraved](upright/engraved.png), [laid-down flat](laid/flat.png) and [laid-down engraved](laid/engraved.png).

## Optional dot on red fives

![Red fives without dots on the left and with dots on the right](dotted/preview.png)

The default red fives are on the left. The [dotted versions](dotted/) on the right add a small mark in the open space beside 五, to the left of the central circle, or between the lower bamboo stems. The dot makes it possible to identify red fives by shape alone.

For `0m.svg`, `0p.svg` and `0s.svg`, prefix the usual path with `dotted/`. For example, [upright/engraved/0p.svg](upright/engraved/0p.svg) becomes [dotted/upright/engraved/0p.svg](dotted/upright/engraved/0p.svg). The same convention works for [transparent markings](dotted/faces/).

## Offline viewer

[Download the repository](https://github.com/hiroshi-manabe/mahjong-tiles/archive/refs/heads/main.zip), unzip it and open [index.html](index.html) in a browser. Choose a view, toggle **Dot on red fives**, compare finishes and save individual SVGs.

## File names

Use ranks `1` through `9` with `m` (characters), `p` (circles), or `s` (bamboo). Rank `0` indicates a red five. The honor tiles run from `1z.svg` through `7z.svg` in the order 東 南 西 北 白 發 中.

[faces/](faces/) contains the original markings on transparent backgrounds. [alternate/](alternate/) contains a fully joined 七筒 in classic flat, engraved and transparent versions.

## Design

The artwork was drawn as original SVG geometry. A range of standard physical and digital tile sets informed the proportions, spacing, and familiar motifs. The drawings were constructed independently from those references.

## Build

```sh
npm ci
npm run build
node src/check.mjs
```

The build regenerates the SVGs, offline viewer, and PNG previews from [src](src/).

## License

The [MIT License](LICENSE) covers the tile artwork (SVGs and PNGs), offline viewer, source code, and documentation. You may use, modify, and redistribute them, including in commercial projects. Include the copyright and permission notices from [LICENSE](LICENSE) when distributing copies or substantial portions of the work.
