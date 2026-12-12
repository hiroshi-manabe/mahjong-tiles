// Small five-lobed pips, in a 100-unit diameter. The outer groove and
// the inner ring are separated by ivory all the way round the flower.
const navy='#152E3C', red='#B3262E';
function circle(r) {
  return `M-${r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 -${r} 0Z`;
}
function polar(i,x,y) {
  const a=Math.PI*2*i/5, c=Math.cos(a), s=Math.sin(a);
  return [x*c-y*s,x*s+y*c].map(q=>+q.toFixed(4)).join(' ');
}
const five=[0,1,2,3,4];
const petals='M'+polar(0,-9.138,-12.577)+five.map(i=>{
  const p=(x,y)=>polar(i,x,y);
  return `C${p(-7.73,-13.5)} ${p(-10.1,-14.55)} ${p(-10.1,-20.4)}C${p(-10.1,-26.03)} ${p(-5.72,-30.5)} ${p(0,-30.5)}C${p(5.72,-30.5)} ${p(10.1,-26.03)} ${p(10.1,-20.4)}C${p(10.1,-14.55)} ${p(7.73,-13.5)} ${polar(i+1,-9.138,-12.577)}`;
}).join('')+'Z';
const dots=five.map(i=>{
  const [x,y]=polar(i,0,-20.4).split(' ');
  return `<circle cx="${x}" cy="${y}" r="4.55"/>`;
}).join('');
export function pip(color=navy, rim=navy, inner=40.7,field=35.65){
  return `<g data-master="plum" fill="${color}" fill-rule="evenodd">
    <path data-part="rim" fill="${rim}" d="${circle(50)+circle(inner)}"/>
    <path data-part="flower" d="${circle(field)+petals}"/>
    <circle r="10.35"/>${dots}
  </g>`;
}
