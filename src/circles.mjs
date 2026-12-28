import {red} from './reds.mjs';
import {pip} from './pip.mjs';
import {draw,plans} from './joined.mjs';
export {pip};
const navy='#152E3C';

// Same placement on four and five. A two-unit gap between pips on 5p
// keeps the cluster tight without any accidental tangencies.
const row = (xs,y,d,color=navy)=>xs.map(x=>[x,y,d,color]);
const corners=[...row([35.5,84.5],36.5,47),...row([35.5,84.5],121.5,47)];
const layouts = {
  '3p':[[30,40,47],[60,79,47,red],[90,118,47]],
  '4p':corners,
  '5p':[...corners.slice(0,2),[60,79,47,red],...corners.slice(2)]
};
layouts['0p']=layouts['5p'];
export const circles={};
for (const [name,points] of Object.entries(layouts)) {
  const aka=name==='0p';
  circles[name]=points.map(([x,y,d,color],i)=>{
    const crest=aka ? pip(red,red) : pip(color);
    return `<g data-pip="${i+1}" transform="translate(${x} ${y}) scale(${d/100})">${crest}</g>`;
  }).join('\n');
}

for(const id of ['6p','7p','9p']) circles[id]=draw(plans[id]);
