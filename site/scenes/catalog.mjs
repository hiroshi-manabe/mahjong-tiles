// Shared by the homepage, gallery and scene chooser. Start IDs refer to
// physical tiles, independent of the order in the editing tray.
export const sections=[
  {key:'table',en:'At the table',ja:'卓上風景',items:[
    {key:'dora',en:'Dora close-up',ja:'ドラ表示牌のアップ',count:10,start:6},
    {key:'riichi',en:'Declaring riichi',ja:'リーチの一打',count:27,start:23},
    {key:'scatter',en:'Scatter',ja:'散らばった牌',count:43,start:86},
    {key:'river',en:'Discards',ja:'捨て牌',count:38,start:20},
    {key:'win',en:'Hand on the table',ja:'卓上の手牌',count:14,start:14},
    {key:'portrait',en:'Table in portrait',ja:'縦長の卓上',count:40,start:29}
  ]},
  {key:'backgrounds',en:'Backgrounds & frames',ja:'背景・フレーム',items:[
    {key:'headline',en:'Title space',ja:'タイトル用',count:9,start:2},
    {key:'frame',en:'Open frame',ja:'囲み枠',count:18,start:4},
    {key:'foreground',en:'Standing hand',ja:'立てた手牌',count:14,start:14},
    {key:'background',en:'Scattered tiles',ja:'ばらまき',count:27,start:1},
    {key:'mosaic',en:'Tile mosaic',ja:'牌の総柄',size:[1920,1080]},
    {key:'repeat',en:'Seamless pattern',ja:'シームレス背景',size:[1600,1600]},
    {key:'overlay',en:'Landscape overlay',ja:'透過フレーム・横',count:8,start:1,alpha:true},
    {key:'vertical',en:'Portrait overlay',ja:'透過フレーム・縦',count:8,start:1,alpha:true}
  ]},
  {key:'cutouts',en:'Cutouts',ja:'透過カット',items:[
    {key:'dragons',en:'Three dragons',ja:'三元牌',count:3,start:2,alpha:true},
    {key:'winds',en:'Four winds',ja:'風牌',count:4,start:1,alpha:true},
    {key:'reds',en:'Red fives',ja:'赤五三種',count:3,start:2,alpha:true},
    {key:'dice',en:'Tiles and dice',ja:'牌とサイコロ',count:2,start:1,alpha:true},
    {key:'sticks',en:'Tiles and sticks',ja:'牌と点棒',count:3,start:2,alpha:true},
    {key:'chips',en:'Tiles and chips',ja:'牌とチップ',count:2,start:2,alpha:true}
  ]},
  {key:'examples',en:'Hands & table layouts',ja:'牌姿・局面',items:[
    {key:'puzzle',en:'Hand and Four Rivers',ja:'手牌と四家の河',count:51,start:14},
    {key:'pairs',en:'Seven Pairs',ja:'七対子',count:14,start:14,alpha:true},
    {key:'orphans',en:'Thirteen Orphans',ja:'国士無双',count:14,start:14,alpha:true}
  ]}
];
export const catalog=sections.flatMap(section=>section.items);
export const editable=catalog.filter(item=>item.count);
export const featured=['scatter','dora','dragons','headline'].map(id=>catalog.find(item=>item.key===id));
