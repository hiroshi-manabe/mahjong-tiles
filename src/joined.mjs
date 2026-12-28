import {red} from './reds.mjs';
// Outer rim of a set of equal circles, joined wherever the discs intersect.
// Each junction has two short concave arcs tangent to both outside circles.
// Walking the rim also finds the central opening in a block of four.
import assert from 'node:assert/strict';
import {pip} from './pip.mjs';

const navy='#152E3C';
const tau=Math.PI*2;
const pos=([x,y])=> +x.toFixed(5)+' '+ +y.toFixed(5);
const wrap=a=>((a%tau)+tau)%tau;
const at=([x,y],r,a)=>pos([x+r*Math.cos(a),y+r*Math.sin(a)]);

export function draw({diameter,points,links},rounding=1.65) {
  const r=diameter/2, inner=.814*r;
  const neighbors=points.map(()=>[]);
  const connections=[];
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];
    for(let j=0;j<i;j++){
      const [u,v]=points[j], d=Math.hypot(u-x,v-y);
      if(d>=diameter) continue;
      assert.ok(d>2*inner,'Adjacent ivory openings must stay separate');
      const angle=Math.atan2(v-y,u-x);
      const half=Math.acos(d/(2*(r+rounding)));
      neighbors[i].push({other:j,angle:wrap(angle),half});
      neighbors[j].push({other:i,angle:wrap(angle+Math.PI),half});
      connections.push(''+(j+1)+(i+1));
    }
  }
  assert.deepEqual(connections.sort(),links.split(' ').sort());
  for(const list of neighbors)list.sort((a,b)=>a.angle-b.angle);
  const path=[];
  for(const [initial,list] of neighbors.entries()){
    for(const start of list){
      if(start.seen) continue;
      let i=initial, incoming=start;
      path.push('M'+at(points[i],r,incoming.angle+incoming.half));
      do {
        assert.ok(!incoming.seen);
        incoming.seen=true;
        const adjacent=neighbors[i];
        const next=adjacent[(adjacent.indexOf(incoming)+1)%adjacent.length];
        const sector=(adjacent.length===1?tau:wrap(next.angle-incoming.angle))-incoming.half-next.half;
        assert.ok(sector>0,'Room between adjacent joins');
        path.push('A'+r+' '+r+' 0 '+Number(sector>Math.PI)+' 1 '+at(points[i],r,next.angle-next.half));
        incoming=neighbors[next.other].find(e=>e.other===i);
        i=next.other;
        path.push('A'+rounding+' '+rounding+' 0 0 0 '+at(points[i],r,incoming.angle+incoming.half));
      } while(incoming!==start);
      path.push('Z');
    }
  }
  // Cut out each opening once so adjacent rims cannot paint across it.
  for(const [x,y] of points){
    const arc='A'+inner+' '+inner+' 0 1 0 ';
    const left=pos([x-inner,y]), right=pos([x+inner,y]);
    path.push('M'+left+arc+right+arc+left+'Z');
  }
  const rims='<path data-part="rims" fill="'+navy+'" fill-rule="evenodd" d="'+path.join('')+'"/>';
  const flowers=points.map(([x,y,color],i)=>{
    const flower=pip(color).replace(/<path data-part="rim"[^>]*\/>/,'');
    return '<g data-pip="'+(i+1)+'" transform="translate('+x+' '+y+') scale('+diameter/100+')">'+flower+'</g>';
  });
  return [rims,...flowers].join('\n');
}

// Match the 28 mm diagonal in A. Keep the red square and all diameters
// identical for the alternate, fully connected diagonal B.
const square=[90.75,127.75].flatMap(y=>[41.5,78.5].map(x=>[x,y,red]));
const sevenLinks='12 23 45 46 57 67';
export const plans={
  '6p':{
    diameter:41, links:'12 34 35 46 56',
    points:[30,86.5,125.5].flatMap(y=>[40.5,79.5].map(x=>[x,y,y===30?navy:red]))
  },
  '7p':{
    diameter:39, links:sevenLinks,
    points:[[26.5,27],[60,38.5],[93.5,50],...square]
  },
  '7p-linked':{
    diameter:39, links:sevenLinks+' 35',
    points:[[27.75,25.5],[60,41.75],[92.25,58],...square]
  },
  '9p':{
    diameter:35.75, links:'12 23 45 56 78 89',
    points:[30.5,78,125.5].flatMap(y=>[27.5,60,92.5].map(x=>[x,y,y===78?red:navy]))
  }
};
