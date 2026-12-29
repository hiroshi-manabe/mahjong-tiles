import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {catalogue} from '../../accessories/viewer/catalogue.mjs';
import {tiles,formats} from '../../solitaire/viewer/catalogue.mjs';

const pages=['accessories','solitaire'];

function metadata(root,page){
  const folder=join(root,page);
  function asset(file){
    if(!existsSync(join(folder,file)))throw Error('Missing '+page+'/'+file);
    return '../assets/'+page+'/'+file;
  }
  if(page==='accessories'){
    const {objects}=JSON.parse(read(join(folder,'manifest.json'),'utf8'));
    const groups=catalogue(folder);
    for(const group of groups)for(const item of group.items){
      const model=objects[item.model];
      item.src=asset('svg/'+item.svg+'.svg');
      item.modelURL=asset(model.glb);
      item.size=model.sizeMm;
    }
    return groups;
  }
  const manifest=JSON.parse(read(join(folder,'3d/manifest.json'),'utf8'));
  return tiles.map(([id,jp,name])=>({
    id,jp,name,
    files:Object.fromEntries(formats.map(dir=>[dir,asset(dir+'/'+id+'.svg')])),
    models:Object.fromEntries(Object.entries(manifest.tiles[id].models)
      .map(([finish,model])=>[finish,asset('3d/'+model.file)]))
  }));
}

export async function build({root,out}){
  // Reuse the renderer and controls from the offline viewers. The hosted
  // module supplies URLs instead of base64 payloads and is shared across pages.
  const viewer=join(root,'3d/viewer');
  const require=createRequire(join(viewer,'package.json'));
  const esbuild=require('esbuild');
  const styles=read(join(root,'site/extras/web.css'),'utf8');
  const license=read(join(root,'LICENSE'),'utf8')+'\nThree.js\n'+read(join(viewer,'node_modules/three/LICENSE'),'utf8');
  const entries={},templates={};
  for(const page of pages){
    const dir=join(root,page,'viewer');
    const html=read(join(dir,'page.html'),'utf8')
      .replace('<!--LICENSE-->',()=>'<!--\n'+license+'-->')
      .replace('/*ART*/',()=>JSON.stringify(metadata(root,page)))
      .replace(/<!--(?:FILES|MODELS)-->/,'')
      .replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
        const local=css.replace(/(^|[{},])(\s*)(header|footer|svg|button|input|a|canvas|h1|h2|p)(?=[ :,.[{])/gm,
          '$1$2:where(main) $3');
        return '<style>'+local+'\n'+styles+'\n</style>';
      });
    const explicitHead=html.includes('<head>') ? html :
      html.replace('<meta charset=', '<head>\n<meta charset=').replace('<body>','</head>\n<body>');
    mkdirSync(join(out,page),{recursive:true});
    templates[page]=explicitHead;
    entries[page+'/viewer']=join(dir,'client.js');
  }
  const three=join(viewer,'node_modules/three');
  const result=await esbuild.build({
    absWorkingDir:root,entryPoints:entries,outdir:out,
    inject:[join(root,'site/extras/web.js')],metafile:true,
    alias:{'three/addons':join(three,'examples/jsm'),three:join(three,'build/three.module.js')},
    bundle:true,minify:true,splitting:true,format:'esm',target:'es2020',
    entryNames:'[dir]/[name]-[hash]',chunkNames:'extras/[name]-[hash]',legalComments:'inline'
  });
  for(const page of pages){
    const path=Object.keys(result.metafile.outputs).find(p=>p.includes('/'+page+'/viewer-'));
    if(!path)throw Error('No viewer generated for '+page);
    const html=templates[page].replace('<script>/*CLIENT*/</script>',
      '<script type="module" src="./'+path.split('/').pop()+'"></script>');
    write(join(out,page,'index.html'),html);
  }
}
