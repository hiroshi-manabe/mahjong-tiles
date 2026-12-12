const uprightHeight = 160;
const projectedHeight = 142;
const sideHeight = 38;
const backThickness = 8;
const scale = projectedHeight / uprightHeight;
export const height = view => view === 'upright' ? uprightHeight : projectedHeight + sideHeight;

function linear(id, stops, horizontal = false) {
  return `<linearGradient id="${id}" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">
      ${stops.map(([offset, color, alpha = 1]) =>
        `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`
      ).join('\n      ')}
    </linearGradient>`;
}

// The same material and edge lighting are used in both views. The hand
// shows the full 120 × 160 plane. Its front has no side or coloured foot.
function plane(id, back, laid) {
  const fill = back ? [
    [0,'#e1a369'], [.009,'#ffe1b5'], [.038,'#fac688'], [.15,'#f7c07e'],
    [.75,'#f5bd7c'], [.957,'#f4ba7b'], [.987,'#f9c486'], [1,'#e2a36c']
  ] : [
    [0,'#d1c9bb'], [.009,'#fffefa'], [.048,'#faf9f5'], [.17,'#f4f2eb'],
    [.46,'#f0ede5'], [.78,'#ebe7de'], [.947,'#e3e0d9'], [.987,'#dedbd5'],
    [1,laid ? '#d9d5ce' : '#c1bbb1']
  ];
  return `<defs>
    ${linear('surface-'+id, fill)}
    ${linear('bevel-'+id, [
      [0,'#61493c',.24], [.012,'#fff',.26], [.025,'#fff',.52], [.055,'#fff',.27],
      [.16,'#fff',.075], [.37,'#fff',0], [.90,'#594034',0], [.973,'#584134',.04],
      [.99,'#fff',.18], [1,'#523c34',.25]
    ], true)}
    <linearGradient id="rim-${id}" gradientUnits="userSpaceOnUse" x1="1" y1="1" x2="55" y2="66">
      <stop stop-color="#fff" stop-opacity=".95"/>
      <stop offset=".42" stop-color="#fff" stop-opacity=".46"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g data-layer="polished-body">
    <rect x="1" y="1" width="118" height="158" rx="6.5" fill="url(#surface-${id})"/>
    <rect x="1" y="1" width="118" height="158" rx="6.5" fill="url(#bevel-${id})"/>
    <rect x="2.65" y="2.65" width="114.7" height="154.7" rx="5"
      fill="none" stroke="url(#rim-${id})" stroke-width="1.15"/>
  </g>`;
}

// The front-facing wall of a tile resting on the table. Turning the tile
// over swaps the two materials and keeps their thicknesses unchanged.
function side(id, back) {
  const h = projectedHeight + sideHeight - 1;
  const top = h - sideHeight;
  const seam = back ? top + backThickness : h - backThickness;
  const wall = back ? [
    [top-6,'#edaf72'], [top,'#e19b66'], [top+2,'#cd855c'], [seam-1,'#a26b54'],
    [seam,'#945f49'], [seam,'#89776a'], [seam+3,'#a39c93'], [seam+8,'#aaa7a0'],
    [h-4,'#aba8a3'], [h-1,'#b7b1aa'], [h,'#79746d']
  ] : [
    [top-6,'#e4dfd7'], [top,'#dbd7d0'], [top+4,'#ccc8c2'], [top+11,'#b5b3ae'],
    [seam-7,'#a5a39e'], [seam-1,'#b0a79d'], [seam,'#b6a699'],
    [seam,'#b28f76'], [seam+2,'#9e7761'], [h-2,'#846457'], [h,'#674c43']
  ];
  const start = wall[0][0];
  const turn = h - start - 6.5;
  const outline = `M1 0H119V${turn}a6.5 6.5 0 0 1-6.5 6.5H7.5A6.5 6.5 0 0 1 1 ${turn}Z`;
  return `<defs>
    ${linear('wall-'+id, wall.map(([y,c]) => [(y-start)/(h-start),c]))}
    ${linear('edge-'+id, [
      [0,'#483728',.31], [.024,'#fffcf4',.16], [.065,'#fffcf4',.44],
      [.15,'#fffaf4',.29], [.34,'#fffaf4',.08], [.58,'#342526',.035],
      [.85,'#342526',0], [.96,'#ffefe5',.14], [1,'#513632',.32]
    ], true)}
  </defs>
  <g data-layer="side" transform="translate(0 ${start})">
    <path d="${outline}" fill="url(#wall-${id})"/>
    <path d="${outline}" fill="url(#edge-${id})"/>
  </g>`;
}

// Each frame is a small template shared between the build and offline viewer.
function frame(view, back) {
  const id = view + '-' + (back ? 'back' : '{code}');
  const laid = view === 'laid';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 120 ${height(view)}" role="img">
  <title>${back ? 'Apricot tile back' : '{label}'}</title>
  ${laid ? side(id, back)+'\n  ' : ''}<g data-layer="plane"${laid ? ` transform="scale(1 ${scale})"` : ''}>
  ${plane(id, back, laid)}${back ? '' : '{art}'}
  </g>
</svg>\n`;
}

export const frames = Object.fromEntries(['upright','laid'].map(view =>
  [view, {face:frame(view,false),back:frame(view,true)}]
));

// This function also runs in the offline viewer. Store the intricate paths
// for each design once, then place them on each of the two glossy bodies.
export function glossy(frames, artwork, includeBack = true) {
  const views = {};
  for (const [view, frame] of Object.entries(frames)) {
    const set = views[view] = {};
    for (const [code, {label,flat,cut}] of Object.entries(artwork)) {
      const face = frame.face.replaceAll('{code}',code).replace('{label}',label);
      const wrap = svg => {
        const art = svg.match(/<g data-layer="body">[\s\S]*?<\/g>([\s\S]*)<\/svg>/)[1];
        return face.replace('{art}', () => art.replace(/[ \t]+$/gm,''));
      };
      set[code] = {label,flat:wrap(flat),cut:wrap(cut)};
    }
    if (includeBack) set.back = {label:'裏面',flat:frame.back,cut:frame.back};
  }
  return views;
}
