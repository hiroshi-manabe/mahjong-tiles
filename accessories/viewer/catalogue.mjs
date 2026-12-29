import {existsSync} from 'node:fs';

export function catalogue(assets){
  const groups=[];
  function group(name, id){
    const items=[];
    groups.push({name,id,items});
    return (svg,title,jp,short,model=svg,side=0)=>items.push({svg,title,jp,short,model,side});
  }
  for(const name of ['Ivory','Color']){
    const item=group(name,name.toLowerCase());
    for(const value of [10000,5000,1000,500,100]){
      if(value===500&&name==='Ivory')continue;
      const digits=value.toLocaleString('en-US');
      item('stick-'+name.toLowerCase()+'-'+value,digits+' points · '+name.toLowerCase(),'点棒',digits);
    }
    if(name==='Color'&&existsSync(assets+'/models/stick-black.glb'))
      item('stick-black','Negative balance','箱下点棒','Black');
  }
  const die=group('Dice','dice');
  for(let i=1;i<=6;i++)die('die-'+i,'Die · '+i,'サイコロ',String(i),'die',i);
  const chip=group('Chips','chips');
  for(const color of ['red','yellow','green','blue','white'])
     chip('chip-'+color,'Chip · '+color,'チップ',color);
  const dealer=group('Dealer','dealer');
  dealer('dealer-east','Dealer · East','起家','East','dealer');
  dealer('dealer-south','Dealer · South','起家','South','dealer',-1);
  const bird=group('Yakitori','bird');
  bird('yakitori','Yakitori · front','焼き鳥','Front');
  bird('yakitori-back','Yakitori · back','焼き鳥','Back','yakitori',-1);
  return groups;
}
