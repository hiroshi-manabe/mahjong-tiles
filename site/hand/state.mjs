// Keep the hand1 tables stable. Each tile occupies one URL-safe character.
const hsAlphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const hsCodes=[
  ...['m','p','s'].flatMap(s=>Array.from('1234567890',n=>n+s)),
  ...Array.from('1234567',n=>n+'z'),'0m-dotted','0p-dotted','0s-dotted',null
];
const hsBacks=['yellow','blue','green','sky','black'];
const hsBackgrounds=['transparent','felt','white'];
const hsTypes=['chi','pon','daiminkan','kakan','ankan'];
const hsSources=['left','across','right'];
const hsWins=['normal','tsumo','ron'];
const hsSize=type=>type==='chi'||type==='pon'?3:4;
const hsFields=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)
  &&Object.keys(v).length===keys.length&&keys.every(key=>Object.hasOwn(v,key));
const hsTiles=(a,max)=>Array.isArray(a)&&a.length<=max
  &&Array.from(a).every(k=>k!==null&&hsCodes.includes(k));
const hsLegacy=['hand','draw','melds','riichi','back','bg'];
const hsRiver=[...hsLegacy,'view','river','riverVisible','riverRotated','riverRiichi'];
const hsDisplay=[...hsRiver,'separateDraw','drawIndex','indicators','indicatorWall'];
const hsWin=[...hsDisplay,'win','uraVisible','ura'];
const hsTable=[...hsWin,'fourRivers','tsumogiri','otherRivers'];
const hsCurrent=[...hsTable,'showOpponents','opponentMelds','called'];
const hsSeat=['river','riverRiichi','riichi','tsumogiri'];
const hsMarkedSeat=[...hsSeat,'called'];
export const riverLimit=24;
export const indicatorLimit=5;

// Upgrade validated hand1 and hand2 snapshots when opening them in the editor.
export function withHandDefaults(v){
  return v==null?null:{view:'flat',river:[],riverVisible:false,riverRotated:false,riverRiichi:null,
    separateDraw:true,drawIndex:null,indicators:[],indicatorWall:false,...v};
}

// Older links and saved hands open in the regular, in-play view.
export function withWinDefaults(v){
  return v==null?null:{win:'normal',uraVisible:false,ura:[],...withHandDefaults(v)};
}

export function emptyRiver(){
  return {river:[],riverRiichi:null,riichi:false,tsumogiri:[]};
}

export function withRiverDefaults(v){
  return v==null?null:{fourRivers:false,tsumogiri:[],otherRivers:Array.from({length:3},emptyRiver),
    ...withWinDefaults(v)};
}

// Existing four-river diagrams keep their compact layout. Starting a
// table from any other hand shows the three concealed hands by default.
const hsDefaultOpponents=v=>!v.fourRivers;
export function withOpponentDefaults(v){
  const hand=withRiverDefaults(v);
  if(!hand)return null;
  return {showOpponents:hsDefaultOpponents(hand),opponentMelds:[[],[],[]],called:[],...hand,
    otherRivers:hand.otherRivers.map(r=>({called:[],...r}))};
}

// A rotated single river does not change which player owns a meld.
export function meldsAt(v,seat){
  return seat===0?v.melds:v.opponentMelds?.[seat-1]??[];
}

// Keep the original river on the hand so switching back to one river
// restores it. Its 180° rotation determines which end of the table it owns.
export function riverAt(v,seat){
  if(seat===1||seat===3)return v.otherRivers[seat-1];
  if(seat===0||seat===2)return seat===(v.riverRotated?2:0)?v:v.otherRivers[1];
}

function hsValidDiscards(v){
  return hsTiles(v.river,riverLimit)
    &&(v.riverRiichi===null||(Number.isInteger(v.riverRiichi)&&v.riverRiichi>=0&&v.riverRiichi<v.river.length));
}

function hsValidRiver(v){
  const real=v.view==='real'&&v.riverVisible===true&&v.fourRivers===true;
  return (v.view==='flat'||v.view==='3d'||real)&&hsValidDiscards(v)
    &&typeof v.riverVisible==='boolean'&&typeof v.riverRotated==='boolean';
}

function hsValidMarks(r,marks){
  return Array.isArray(marks)&&marks.length<=r.river.length
    &&Array.from(marks).every((n,i,a)=>Number.isInteger(n)&&n>=0&&n<r.river.length&&(!i||n>a[i-1]));
}

function hsValidMelds(groups){
  return Array.isArray(groups)&&groups.length<=4&&Array.from(groups).every(m=>
    hsFields(m,['type','from','tiles'])&&hsTypes.includes(m.type)&&hsSources.includes(m.from)
    &&hsTiles(m.tiles,4)&&m.tiles.length===hsSize(m.type));
}

function hsValidTable(v){
  const extended=Object.hasOwn(v,'opponentMelds');
  const marks=r=>hsValidMarks(r,r.tsumogiri)&&(!extended||hsValidMarks(r,r.called));
  return typeof v.fourRivers==='boolean'&&(!v.fourRivers||v.riverVisible)&&marks(v)
    &&Array.isArray(v.otherRivers)&&v.otherRivers.length===3
    &&Array.from(v.otherRivers).every(r=>hsFields(r,extended?hsMarkedSeat:hsSeat)
      &&typeof r.riichi==='boolean'&&hsValidDiscards(r)&&marks(r))
    &&(!extended||(typeof v.showOpponents==='boolean'&&Array.isArray(v.opponentMelds)
      &&v.opponentMelds.length===3&&Array.from(v.opponentMelds).every(hsValidMelds)));
}

// Keep the draw's insertion point when switching back to a separate draw.
function hsValidDisplay(v){
  return typeof v.separateDraw==='boolean'&&typeof v.indicatorWall==='boolean'
    &&hsTiles(v.indicators,indicatorLimit)
    &&(v.drawIndex===null||(v.draw!==null&&Number.isInteger(v.drawIndex)
      &&v.drawIndex>=0&&v.drawIndex<=v.hand.length));
}

// A lower indicator is paired by column. Null keeps the column unfilled
// when another lower tile has already been selected farther along the row.
function hsValidWin(v){
  return hsWins.includes(v.win)&&typeof v.uraVisible==='boolean'
    &&Array.isArray(v.ura)&&v.ura.length<=v.indicators.length
    &&Array.from(v.ura).every(code=>hsCodes.includes(code));
}

// A kan occupies three positions even though the illustration shows four tiles.
export function handLimit(meldCount){
  return Number.isInteger(meldCount)&&meldCount>=0&&meldCount<=4?13-3*meldCount:-1;
}

// Only text input and legacy links may supply the final tile inline.
// The editor and newly saved hands always keep the draw separate.
function hsFitRow(row,limit){
  if(row.hand.length<=limit)return row;
  if(row.hand.length!==limit+1||row.draw!==null||!row.hand.at(-1))return null;
  row.draw=row.hand.pop();
  return row;
}

// Enforce slot capacity while allowing partial hands and ambiguous shapes.
export function validHand(v){
  return (hsFields(v,hsLegacy)||hsFields(v,hsRiver)||hsFields(v,hsDisplay)||hsFields(v,hsWin)
    ||hsFields(v,hsTable)||hsFields(v,hsCurrent))
    &&hsValidMelds(v.melds)&&hsTiles(v.hand,handLimit(v.melds.length))
    &&hsCodes.includes(v.draw)
    &&(!Object.hasOwn(v,'river')||hsValidRiver(v))
    &&(!Object.hasOwn(v,'indicators')||hsValidDisplay(v))
    &&(!Object.hasOwn(v,'win')||hsValidWin(v))
    &&(!Object.hasOwn(v,'fourRivers')||hsValidTable(v))
    &&typeof v.riichi==='boolean'&&hsBacks.includes(v.back)&&hsBackgrounds.includes(v.bg);
}

export function handFragment(v){
  if(!validHand(v))return null;
  // A hand5 table switched to the realistic view needs the three hand6
  // meld lists, even when all opponents' concealed tiles are hidden.
  const real=v.view==='real';
  if(real&&!v.opponentMelds)v=withOpponentDefaults(v);
  // All link formats reserve the third character for the former standalone
  // declaration tile. Leave it empty so the remaining offsets stay stable.
  const style=10*hsBackgrounds.indexOf(v.bg)+2*hsBacks.indexOf(v.back)+Number(v.riichi);
  const tile=k=>hsAlphabet[hsCodes.indexOf(k)];
  const meld=({type,from,tiles})=>hsAlphabet[3*hsTypes.indexOf(type)+hsSources.indexOf(from)]
    +tiles.map(tile).join('');
  let out=hsAlphabet[style]+tile(v.draw)+tile(null)
    +hsAlphabet[v.hand.length]+hsAlphabet[v.melds.length]+v.hand.map(tile).join('')+v.melds.map(meld).join('');
  if(!Object.hasOwn(v,'river'))return '#hand1='+out;
  // hand2 appends flags, discard count, one-based riichi position (0 for
  // none), and the discards in chronological order even when rotated.
  const flags=(real?32:v.view==='3d'?1:0)|(v.riverVisible?2:0)|(v.riverRotated?4:0)
    |(v.separateDraw===false?8:0)|(v.indicatorWall?16:0);
  const discards=r=>hsAlphabet[r.river.length]+hsAlphabet[r.riverRiichi===null?0:r.riverRiichi+1]
    +r.river.map(tile).join('');
  out+=hsAlphabet[flags]+discards(v);
  if(!Object.hasOwn(v,'indicators'))return '#hand2='+out;
  // hand3 adds joined draw and wall flags, one-based draw position (0 for default),
  // then an explicit count so truncated indicator lists fail validation.
  out+=hsAlphabet[v.drawIndex===null?0:v.drawIndex+1]
    +hsAlphabet[v.indicators.length]+v.indicators.map(tile).join('');
  const called=v.called?.length||v.otherRivers?.some(r=>r.called?.length);
  const extended=real||v.opponentMelds&&(v.showOpponents!==hsDefaultOpponents(v)
    ||v.opponentMelds.some(groups=>groups.length)||called);
  const table=extended||v.fourRivers||v.tsumogiri?.length||v.otherRivers?.some(r=>r.riichi||r.river.length);
  if(!Object.hasOwn(v,'win')||(!table&&v.win==='normal'&&!v.uraVisible&&!v.ura.length))return '#hand3='+out;
  // hand4 stores the winning method, visibility and paired lower indicators.
  // Hidden indicators survive in local history even after leaving a win view.
  const winFlags=hsWins.indexOf(v.win)|(v.uraVisible?4:0);
  out+=hsAlphabet[winFlags]+hsAlphabet[v.ura.length]+v.ura.map(tile).join('');
  if(!table)return '#hand4='+out;
  // hand5 adds the four-river toggle and the other three sticks. Each
  // six-tile row uses one character as a bit mask for its dark discards.
  function marks(r,key='tsumogiri'){
    const masks=Array(Math.ceil(r.river.length/6)).fill(0);
    for(const i of r[key])masks[Math.floor(i/6)]|=1<<(i%6);
    return masks.map(mask=>hsAlphabet[mask]).join('');
  }
  // hand6 uses the two remaining bits for concealed rows and called
  // discard masks. Meld lists follow in seat order (right, across, left).
  let tableFlags=v.otherRivers.reduce((f,r,i)=>f|(r.riichi?2<<i:0),Number(v.fourRivers));
  if(extended)tableFlags|=(v.showOpponents?16:0)|(called?32:0);
  out+=hsAlphabet[tableFlags]+marks(v);
  for(const r of v.otherRivers)out+=discards(r)+marks(r);
  if(!extended)return '#hand5='+out;
  for(const groups of v.opponentMelds)out+=hsAlphabet[groups.length]+groups.map(meld).join('');
  if(called)for(const r of [v,...v.otherRivers])out+=marks(r,'called');
  return (real?'#hand7=':'#hand6=')+out;
}

export function parseHandFragment(hash){
  // 162 hand5 characters plus three counts, twelve five-character
  // kans and sixteen six-bit masks for called discards.
  if(typeof hash!=='string'||!/^#hand[1-7]=[A-Za-z0-9_-]{5,241}$/.test(hash))return null;
  const version=Number(hash[5]),legacy=version===1;
  const data=Array.from(hash.slice(7),c=>hsAlphabet.indexOf(c));
  const [style,draw,oldDiscard,count,groups]=data;
  const limit=handLimit(groups);
  if(oldDiscard>=hsCodes.length||limit<0||count>limit+Number(legacy))return null;
  let pos=5;
  function take(n){
    const tiles=data.slice(pos,pos+n).map(i=>hsCodes[i]);
    pos+=n;
    return tiles;
  }
  function readMelds(n){
    if(n===undefined||n>4)return null;
    const melds=[];
    for(let i=0;i<n;i++){
      const tag=data[pos++],type=hsTypes[Math.floor(tag/3)],from=hsSources[tag%3];
      if(!type||pos+hsSize(type)>data.length)return null;
      melds.push({type,from,tiles:take(hsSize(type))});
    }
    return melds;
  }
  function readDiscards(r){
    if(pos+2>data.length)return false;
    const length=data[pos++],riichi=data[pos++];
    if(length>riverLimit||riichi>length||pos+length>data.length)return false;
    r.riverRiichi=riichi===0?null:riichi-1;
    r.river=take(length);
    return true;
  }
  function readMarks(r,key='tsumogiri'){
    r[key]=[];
    for(let start=0;start<r.river.length;start+=6){
      if(pos>=data.length)return false;
      const mask=data[pos++];
      for(let bit=0;bit<6;bit++)if(mask&(1<<bit))r[key].push(start+bit);
    }
    return true;
  }
  const v={hand:take(count),draw:hsCodes[draw],melds:readMelds(groups),riichi:!!(style%2),
    back:hsBacks[Math.floor(style/2)%5],bg:hsBackgrounds[Math.floor(style/10)]};
  if(!v.melds)return null;
  if(legacy){
    if(!hsFitRow(v,limit))return null;
  }else{
    const flags=data[pos++];
    // hand7 uses the last display bit for the realistic view. It cannot
    // also select the diagram's 3D view, and older links reserve this bit.
    if(version===7?(flags&33)!==32:flags>(version>=3?31:7))return null;
    if(!readDiscards(v))return null;
    v.view=flags&32?'real':flags&1?'3d':'flat';
    v.riverVisible=!!(flags&2);
    v.riverRotated=!!(flags&4);
    if(version>=3){
      if(pos+2>data.length)return null;
      const index=data[pos++],count=data[pos++];
      if(count>indicatorLimit)return null;
      v.separateDraw=!(flags&8);
      v.indicatorWall=!!(flags&16);
      v.drawIndex=index===0?null:index-1;
      v.indicators=take(count);
    }
    if(version>=4){
      if(pos+2>data.length)return null;
      const winFlags=data[pos++],length=data[pos++];
      if(winFlags>7||length>v.indicators.length)return null;
      v.win=hsWins[winFlags&3];
      v.uraVisible=!!(winFlags&4);
      v.ura=take(length);
    }
    if(version>=5){
      if(pos>=data.length)return null;
      const tableFlags=data[pos++];
      if((version===5&&tableFlags>15)||!readMarks(v))return null;
      v.fourRivers=!!(tableFlags&1);
      v.otherRivers=[];
      for(let i=0;i<3;i++){
        const r={riichi:!!(tableFlags&(2<<i))};
        if(!readDiscards(r)||!readMarks(r))return null;
        v.otherRivers.push(r);
      }
      if(version>=6){
        v.showOpponents=!!(tableFlags&16);
        v.opponentMelds=[];
        for(let i=0;i<3;i++){
          const melds=readMelds(data[pos++]);
          if(!melds)return null;
          v.opponentMelds.push(melds);
        }
        for(const r of [v,...v.otherRivers]){
          if(!(tableFlags&32))r.called=[];
          else if(!readMarks(r,'called'))return null;
        }
      }
    }
  }
  if(pos!==data.length)return null;
  return validHand(v)?v:null;
}

// Always write the separate draw explicitly, even for a full hand.
export function handNotation({hand,draw}){
  const rank=k=>k[0]+(k.endsWith('-dotted')?'*':'');
  let out='';
  for(const [i,k] of hand.entries()){
    out+=rank(k);
    if(k[1]!==hand[i+1]?.[1])out+=k[1];
  }
  if(draw)out+=(out?' + ':'+ ')+rank(draw)+draw[1];
  return out;
}

const hsNormalize=text=>text.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
function hsParseTiles(rest,max){
  if(rest.length>3*max)return null; // Each dotted five can take three characters.
  const out=[];
  while(rest.length){
    const group=rest.match(/^((?:0\*?|[1-9])+)([mpsz])/);
    if(!group)return null;
    for(const n of group[1].match(/0\*?|[1-9]/g)){
      const code=n[0]+group[2]+(n==='0*'?'-dotted':'');
      if(!hsCodes.includes(code)||out.length>=max)return null;
      out.push(code);
    }
    rest=rest.slice(group[0].length);
  }
  return out;
}

export function parseRiverNotation(text){
  return typeof text==='string'?hsParseTiles(hsNormalize(text),riverLimit):null;
}

export function parseNotation(text,meldCount=0){
  const limit=handLimit(meldCount);
  if(typeof text!=='string'||limit<0)return null;
  const normalized=hsNormalize(text);
  if(normalized.length>3*(limit+1)+1)return null;
  const blocks=normalized.split('+');
  if(blocks.length>2)return null;
  const hand=hsParseTiles(blocks[0],limit+1);
  const draw=hsParseTiles(blocks[1]??'',1);
  if(!hand||!draw||(blocks.length===2&&!draw.length))return null;
  return hsFitRow({hand,draw:draw[0]??null},limit);
}
