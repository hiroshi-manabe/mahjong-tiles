import {height} from './views.mjs';
import {raster} from './cut.mjs';

function row(tiles, view, y, center, width, pitch) {
  const h = width * height(view) / 120;
  return tiles.map((svg, i) => {
    const x = center - width/2 + (i - (tiles.length-1)/2) * pitch;
    const png = Buffer.from(raster(svg, width/60).asPng()).toString('base64');
    return `<image x="${x}" y="${y}" width="${width}" height="${h}" href="data:image/png;base64,${png}"/>`;
  }).join('\n');
}

function sheet(width, height, content) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#19473e"/>
    ${content}
  </svg>`;
  return raster(svg, 1).asPng();
}

export function previews(write, rows, views, dottedViews) {
  const sample = ['6p','1z','5z','back'];
  write('views.png',sheet(960,684,Object.entries(views).map(([view,set], i) =>
    row(sample.map(code => set[code].cut),view,30+309*i,480,210,228)
  ).join('\n')));

  for (const [view,set] of Object.entries(views)) {
    for (const [name,finish] of [['flat','flat'],['engraved','cut']]) {
      const grid = rows.map((codes,i) => {
        const tiles = codes.map(code => set[code][finish]);
        if (i === 3) tiles.push(set.back.flat,set.back.flat,set.back.flat);
        return row(tiles,view,30+i*(height(view)+12),660,120,126);
      });
      write(view+'/'+name+'.png',sheet(1320, 4*height(view)+96, grid.join('\n')));
    }
  }
  const fives = set => ['0m','0p','0s'].map(code => set[code].cut);
  write('dotted/preview.png',sheet(1080,352,[views.upright,dottedViews.upright].map((set,i) => {
    const trio = fives(set);
    return row(trio,'upright',26,273+i*534,150,161) + row(trio,'upright',260,273+i*534,48,49);
  }).join('\n')));
}
