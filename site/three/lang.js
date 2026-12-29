const ja=document.documentElement.lang==='ja';
const strings={
  'Japanese mahjong':'日本麻雀', 'Tile finishes':'3D麻雀牌',
  'Characters':'萬子','Circles':'筒子','Bamboo':'索子','Honors':'字牌','Red fives':'赤五','Dotted':'ポッチ付き',
  'Dotted red fives':'ポッチ付きの赤五','East':'東','Select a tile':'牌を選択','All tiles':'一覧',
  'Choose from all 40 tiles':'全40種から牌を選択','Previous tile':'前の牌','Next tile':'次の牌',
  'Flat':'フラット','Baked':'焼き込み','Normal map':'法線マップ','Engraved':'彫りあり',
  'Solid ink':'単色の絵柄','Fixed shading':'固定の陰影','Live shading':'光に応じた陰影','Real grooves':'立体的な溝',
  'White dragon has a blank face.':'白は無地です。',
  'Synchronized model comparison':'4種類の仕上げを比較','Loading models…':'読み込み中…',
  'View controls':'表示設定','View':'角度','Front':'正面','Angle':'斜め','Tilt':'傾斜','Back':'背面',
  'Material':'材質','Color':'カラー','Clay':'単色','Wireframe':'ワイヤー','Show triangles and counts':'三角形と面数を表示',
  'Light':'光源','Light direction':'光源の向き','Move light':'光源を動かす','Pause light':'光源を止める',
  'Zoom in':'拡大','Zoom out':'縮小','Reset':'リセット','Reset view, light and material':'角度、光源、材質をリセット',
  'Drag to rotate':'ドラッグで回転','Pinch or scroll to zoom':'ピンチかスクロールで拡大縮小',
  'Shift + drag to pan':'Shift＋ドラッグで移動','All four models move together':'4つのモデルは連動します',
  'Drag or use arrow keys to rotate all four tiles. Use plus and minus to zoom.':'ドラッグか矢印キーで回転、＋と−で拡大縮小。',
  'Could not load the models.':'モデルを読み込めませんでした。','Try again':'再試行',
  'Use a browser with WebGL 2 to rotate the tiles. You can still download each GLB above.':
    '牌を回転させるにはWebGL 2に対応したブラウザーが必要です。上のボタンからGLBを保存できます。'
};
const tr=label=>ja&&Object.hasOwn(strings,label)?strings[label]:label;
if(ja){
  document.title='3D麻雀牌 · 4種類の仕上げ';
  const main=document.querySelector('main');
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const n=walker.currentNode,label=n.nodeValue.trim();
    if(tr(label)!==label)n.nodeValue=n.nodeValue.replace(label,tr(label));
  }
  for(const item of main.querySelectorAll('[title],[aria-label]')){
    for(const name of ['title','aria-label'])if(item.hasAttribute(name)){
      const s=item.dataset.tile?item.dataset.jp+' · '+item.dataset.tile:tr(item.getAttribute(name));
      item.setAttribute(name,s);
    }
  }
}
