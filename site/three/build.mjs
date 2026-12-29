// Share the offline camera, controls and artwork. Only the selected four files
// are fetched on the web, so the catalogue can open on a mobile connection.
import {readFileSync as read, mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const local = name => read(new URL(name,import.meta.url),'utf8');

function picker(root){
  const {tiles}=JSON.parse(read(join(root,'3d/manifest.json'),'utf8'));
  const rows=['Characters','Circles','Bamboo','Honors','Red fives','Dotted'];
  const honors=['East','South','West','North','White dragon','Green dragon','Red dragon'];
  const ranks=['Red five','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
  function button(id){
    const title=tiles[id].name;
    const [digit,suit]=id;
    const rank=Number(digit), plural=rank===1||suit==='s'?'':'s';
    const name=rank===0&&id.endsWith('-dotted')?'Dotted red five':ranks[rank];
    const label=suit==='z'?honors[rank-1]:name+' '+({s:'bamboo',m:'character',p:'circle'})[suit]+plural;
    const svg=read(join(root,'3d/artwork',id+'.svg')).toString('base64');
    const tip=title+' · '+label+' · '+id;
    return `<button type="button" data-tile="${id}" data-jp="${title}" data-name="${label}"
      aria-pressed="${id==='1z'}" title="${tip}" aria-label="${tip}" tabindex="${id==='1z'?0:-1}">
      <img draggable="false" alt="" src="data:image/svg+xml;base64,${svg}"></button>`;
  }
  return rows.map((label,i)=>{
    const ids=i<4?Array.from({length:i===3?7:9},(_,j)=>(j+1)+'mpsz'[i]):
      ['0m','0p','0s'].map(x=>i===4?x:x+'-dotted');
    return `<div class="family${i>=4?' red':''}" role="group" aria-label="${i===5?'Dotted red fives':label}">
      <span>${label}</span><div class="row">${ids.map(button).join('')}</div></div>`;
  }).join('\n');
}

export async function build({root,out}){
  const base=join(root,'3d/viewer'), target=join(out,'3d');
  mkdirSync(target,{recursive:true});
  const {build:bundle}=createRequire(join(base,'package.json'))('esbuild');
  const source=read(join(base,'client.js'),'utf8');
  // Reuse the renderer and input handling without shipping embedded GLBs or
  // modifying the offline viewer. Fail at build time if its boundaries change.
  const begin=source.indexOf('async function unpack(id)');
  const end=source.indexOf('function changeModels()');
  const start=source.lastIndexOf('\ntileControls();');
  if(begin<0||end<=begin||start<=end)throw Error('Check offline viewer interface');
  const code=[
    local('lang.js'),
    source.slice(0,begin).replace("document.querySelector('canvas')","document.querySelector('main canvas')"),
    local('select.js'),
    source.slice(end,start)
      .replace("+' tris'","+(ja?' 面':' tris')")
      .replace("on?'Pause light':'Move light'","on?tr('Pause light'):tr('Move light')"),
    local('start.js')
  ].join('\n');
  const result=await bundle({stdin:{contents:code,resolveDir:base},bundle:true,format:'iife',
    minify:true,target:'es2020',write:false,legalComments:'inline'});
  const script=result.outputFiles[0].contents;
  const key=createHash('sha256').update(script).digest('hex').slice(0,12);
  const file='viewer-'+key+'.js';
  writeFileSync(join(target,file),script);
  const license=read(join(root,'LICENSE'),'utf8')+'\nThree.js\n'+read(join(base,'node_modules/three/LICENSE'),'utf8');
  const page=read(join(base,'page.html'),'utf8')
    .replace('<html lang="en">','<html lang="en">\n<head>')
    .replace('<!--THREE-->',()=>'<!--\n'+license+'-->')
    .replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
      // Keep the viewer rules for its own header, links and inputs local.
      const scoped=css.replace(/(^|[{},])(\s*)(header|button|input|a|canvas)(?=[ :,.[{])/gm,
        '$1$2:where(main) $3');
      return '<style>'+scoped+'\n'+local('web.css')+'</style>\n</head>\n<body>';
    })
    .replace('<!--TILES-->',()=>picker(root))
    .replace('<!--MODELS-->','')
    .replace('<script>/*CLIENT*/</script>',`<script src="./${file}"></script>\n</body>`);
  writeFileSync(join(target,'index.html'),page);
}
