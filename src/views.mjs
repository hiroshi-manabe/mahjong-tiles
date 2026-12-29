export const height = view => view === 'laid' ? 180 : 160;
const faceScale = 142 / 160;

// A fixed studio reflection for each of the two glossy SVG projections.
// All distances refer to the original 120-unit tile. Keep the 2D design
// in its own coordinate system, independent of the rounded body.
const round = v => +v.toFixed(4);
const warm = 'fff8f1', white='fffefa', cool='e7f0ff';

// Give each surface one continuous outline. The front and back of the
// laid tile share the same side profile, but their material order swaps.
function frame(view, back) {
  const laid = view === 'laid', h = height(view);
  const tag = view + '-' + (back ? 'back' : '{code}');
  const ref = key => 'url(#'+key+'-'+tag+')';
  const defs = [];
  function gradient(key, x, y, u, v, stops) {
    const from = x===u ? y : x, len = x===u ? v-y : u-x;
    const colors = stops.map(([at, color, op=1]) =>
      '<stop offset="'+round((at-from)/len)+'" stop-color="#'+color+'"'+
        (op===1 ? '' : ' stop-opacity="'+op+'"')+'/>');
    defs.push('<linearGradient id="'+key+'-'+tag+'" gradientUnits="userSpaceOnUse" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'">\n      '+colors.join('\n      ')+'\n    </linearGradient>');
    return ref(key);
  }
  function across(key, stops) {return gradient(key,0,0,120,0,stops)}
  function down(key, stops) {return gradient(key,0,0,0,h,stops)}
  const span=(name,fill)=>'<rect width="120" height="'+h+'" data-part="'+name+'" fill="'+fill+'"/>';
  const start = laid ? 3 : 1.2, end = laid ? 177 : 158.8;
  const radius = laid ? 11.9 : 13.2;
  function contour(y) {
    // Follow the projected 2.35 mm corner radius along the back seam.
    return 'M1 '+(start+radius)+' A13.2 '+radius+' 0 0 1 14.2 '+start+' H105.8 A13.2 '+radius+' 0 0 1 119 '+(start+radius)+
      ' V'+round(y-radius)+' A13.2 '+radius+' 0 0 1 105.8 '+y+' H14.2 A13.2 '+radius+' 0 0 1 1 '+round(y-radius)+' Z';
  }
  defs.push('<clipPath id="outline-'+tag+'"><path d="'+contour(end)+'"/></clipPath>');
  const shell=[];
  if (laid) {
    const front = back ? 152.5 : 168.9;
    const sole = down('bottom',back ? [
      [140,'b0aeac'],[161,'afadab'],[174,'aeacaa'],[175,'aaa9a7'],[176.4,'9b9998'],[177,'817e7d']
    ] : [
      [150,'b2802b'],[169,'af7e2a'],[174.2,'af7e2a'],[175.6,'ac7b29'],[176.5,'9c722b'],[177,'785925']
    ]);
    const flank=down('side',back ? [
      [125,'d69c36'],[140,'bd882e'],[146,'b17f2b'],[152.5,'b07f2b']
    ] : [
      [125,'dad8d5'],[140,'bcbab7'],[146,'b0afad'],[155,'afaeac'],[168.9,'aeadab']
    ]);
    const bends=across('side-turn',[
      [1,'413c32',.31],[1.75,'fff8e1',.045],[3.7,'fff7e8',.16],[6,'fff9e5',.065],
      [9,'48372c',.04],[11,'45362d',.035],[15,'45362d',0],
      [103,'f6f5ff',0],[108,'fffcff',.067],[114,'f9fbff',.025],
      [116,'223454',.08],[118.45,'242831',.22],[119,'172336',.33]
    ]);
    shell.push('<g data-layer="side">',span('underside',sole),
      '<path data-part="seam" d="'+contour(front)+'" fill="'+flank+'"/>',span('rounded-wall',bends),'</g>');
  }
  // The middle of the resin is nearly uniform in the orthographic
  // renders. Light from the studio panels is strongest on the rolls.
  const high = back ? (laid ? [
    [3,'b68539'],[3.6,'de9f3c'],[4.25,'ebac46'],[7.2,'edaf48']
  ] : [
    [1.2,'986d32'],[1.8,'c28a36'],[2.7,'dc9e3c'],[4,'e7a941'],[5.5,'ecae46'],[8,'eeaf48']
  ]) : (laid ? [
    [3,'aca9a5'],[3.6,'d6d4cd'],[4.4,'e6e4df'],[6.2,'edeae5']
  ] : [
    [1.2,'999793'],[1.65,'b8b6b0'],[2.3,'d2cfc9'],[3.8,'e4e1db'],[5.8,'ece9e4'],[8,'eeebe6']
  ]);
  const low = back ? (laid ? [
    [132,'ecae47'],[135,'e9ab42'],[137,'dfa440'],[140,'d49a37'],[142.5,'c89132'],
    [145,'b8852d'],[146.2,'b17f2b']
  ] : [
    [148,'ecae46'],[151,'ebac44'],[153,'e5a83e'],[155.8,'d89c38'],
    [157,'c99235'],[158.15,'b48235'],[158.8,'91662b']
  ]) : (laid ? [
    [132,'eceae5'],[135,'e8e6e2'],[137,'dfdeda'],[140,'d4d3d1'],[142.4,'cbc9c7'],
    [145,'b9b8b6'],[146.2,'b0afad']
  ] : [
    [148,'eceae5'],[151,'eae8e4'],[153,'e4e2df'],[156,'d2d0ce'],
    [157.2,'c7c6c4'],[158.2,'b1b0af'],[158.8,'8f8e8d']
  ]);
  const fill = down('resin',[...high,[16,back?'edae47':'edeae5'],[78,back?'edae47':'edeae5'],...low]);
  const shoulders=across('shoulder',[
    [1,'412f25',.32],[1.6,'69594c',.05],[2.4,'fff6d6',.04],[4.1,'fff8db',back ? .075:.12],
    [6,'fff7ea',.115],[9,'fff8e7',.018],[20,'fff8e7',0],
    [back?109:111,'493e32',0],[112,'695039',back ? .062:.01],[114,'594228',back ? .15:.045],
    [115.7,back?'442d12':'404658',back ? .235:.13],[117.3,back?'432a11':'394358',.26],
    [118.55,back?'33220a':'2c3543',.38],[119,back?'191300':'263447',.48]
  ]);
  // The projecting edge fades into the end wall along a rounded line.
  // Only this transition is softened, leaving the two-material seam sharp.
  if(laid) {
    defs.push('<filter id="soft-'+tag+'" x="-20%" width="140%" y="-30%" height="170%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.65"/></filter>');
    defs.push('<mask id="roll-'+tag+'" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="162"><path fill="white" filter="'+ref('soft')+'" d="M-10 -10H130V126Q120 128 116 136C112 143 110 145 102 146H18C10 145 8 143 4 136Q0 128 -10 126Z"/></mask>');
  }
  const plane=laid?'M0 0H120V159H0Z':contour(end);
  shell.push('<g data-layer="polished-body"'+(laid?' mask="'+ref('roll')+'"':'')+'>',
    '<path d="'+plane+'" fill="'+fill+'"/>',
    '<path d="'+plane+'" fill="'+shoulders+'"/>');
  // Soft narrow reflections with a bright center. The light bends with
  // each shoulder. No reflection crosses a painted stroke.
  const lines = [];
  const top=laid?(back?5.7:6.1):(back?6.3:6.6);
  const bottom=laid?138.5:153.1;
  const left=back?4.65:3.65;
  const taper=across('softbox',[
    [6,white,0],[10,white,.66],[17,white,1],[97,white,.98],[110,white,.78],[114,white,0]
  ]);
  const strip=down('strip',[
    [8,warm,0],[15,warm,.78],[52,warm,.9],[bottom-12,warm,1],[bottom-5,warm,.85],[bottom+1,warm,0]
  ]);
  function gleam(d,paint,width,power) {
    const profile=[[2.5,.095],[1.46,.22],[.8,.54]];
    lines.push('<g stroke="'+paint+'">'+profile.map(([w,o])=>
      '<path d="'+d+'" stroke-width="'+round(width*w)+'" opacity="'+round(power*o)+'"/>').join('')+'</g>');
  }
  gleam('M7.6 '+round(top+2.8)+' Q10 '+top+' 14.2 '+top+' H105.8 Q110 '+top+' 113 '+round(top+2.8),taper,back ? .62:.72,back ? .91:1.05);
  gleam('M'+round(left+1.4)+' 8 Q'+left+' 10.8 '+left+' 14 V'+(bottom-6)+' q0 3 .7 4.9',strip,back ? .83:1.07,1.02);
  if (laid) {
    const x=back?7.15:5.78;
    gleam('M'+round(x+1.1)+' 9.7 Q'+x+' 11 '+x+' 14.5 V128 Q'+x+' 130 '+round(x+.9)+' 132',strip,1.75,.92);
  } else {
    const x=back?113.25:115.25;
    gleam('M'+x+' 12 V144 Q'+x+' 148 '+round(x-1.6)+' 149.6','#'+cool,.84,back ? .49:.58);
  }
  gleam('M7.6 '+round(bottom-1.65)+' Q10.5 '+bottom+' 15 '+bottom+' H105 Q110 '+bottom+' 112 '+round(bottom-1.65),taper,laid?1.35:1,back ? .5:.67);
  gleam('M7.5 '+round(bottom+.45)+' Q10 '+round(bottom+2.4)+' 14.5 '+round(bottom+2.4)+' H105.5 Q110 '+round(bottom+2.4)+' 112.5 '+round(bottom+.45),taper,laid ? .91:.85,back ? .57:.88);
  const px=laid?112.6:(back?113.7:114.5);
  const py=laid?133.4:147.85;
  // Small curved catches from the two strip lights.
  gleam('M'+round(px-1.5)+' '+round(py+2.35)+' q1.7 -1.45 2.3 -3.6','#fafdff',back ? .64:.87,1.1);
  if(!laid)gleam('M7.8 12 Q8.1 10.5 9 9.7','#fff6e7',1.48,.8);
  shell.push('<g data-part="reflections" fill="none" stroke-linecap="round">',...lines,'</g>','</g>');
  // A subtle roll at the silhouette joins the two directional gradients.
  shell.push('<g fill="none" stroke="#372d1f"><path d="'+contour(end)+'" stroke-width="2.8" opacity=".038"/><path d="'+contour(end)+'" stroke-width="1.2" opacity=".066"/></g>');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 120 ${h}" role="img">
  <title>${back?'Honey-yellow tile back':'{label}'}</title>
  <defs>
    ${defs.join('\n    ')}
  </defs>
  <g clip-path="${ref('outline')}">
    ${shell.join('\n    ')}
  </g>${back?'':'\n  <g data-layer="plane"'+(laid?' transform="scale(1 '+faceScale+')"':'')+'>\n{art}\n  </g>'}
</svg>\n`;
}
export const frames=Object.fromEntries(['upright','laid'].map(view=>
  [view,{face:frame(view,false),back:frame(view,true)}]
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
