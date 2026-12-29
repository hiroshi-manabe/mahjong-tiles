(()=>{
 const $=selector=>document.querySelector(selector);
 const ja=document.documentElement.lang==='ja';
 if(ja)document.title='麻雀素材ギャラリー · 麻雀牌';
 $('.filters').ariaLabel=ja?'素材の種類':'Categories';
 const filters=[...document.querySelectorAll('[data-filter]')];
 const sections=[...document.querySelectorAll('[data-section]')];
 const dialog=$('dialog'),viewer=$('.viewer'),large=$('#large'),surface=$('.surface');
 let list,index;
 function select(){
   const key=location.hash.slice(1);
   const filter=filters.find(a=>a.dataset.filter===key)||filters[0];
   for(const link of filters){
     if(link===filter)link.setAttribute('aria-current','true');
     else link.removeAttribute('aria-current');
   }
   for(const section of sections)section.hidden=filter!==filters[0]&&section.dataset.section!==key;
   list=[...document.querySelectorAll('section:not([hidden]) article')];
 }
 function show(i){
   index=(i+list.length)%list.length;
   const card=list[index],alpha=card.classList.contains('transparent');
   const caption=card.querySelector('.caption').cloneNode(true);
   caption.querySelector('h3').id='zoom-title';
   $('#info').replaceChildren(caption);
   viewer.classList.toggle('transparent',alpha);
   surface.hidden=!alpha;
   large.alt=card.querySelector('h3 .mt-'+(ja?'ja':'en')).textContent;
   // Show a cached preview while the full resolution PNG loads.
   large.src=card.querySelector('img').src;
   const img=new Image();
   img.onload=()=>{if(list[index]===card&&dialog.open)large.src=img.src};
   img.src=card.querySelector('.save').href;
   if(!dialog.open)dialog.showModal();
 }
 for(const card of document.querySelectorAll('article')){
   card.querySelector('button').onclick=()=>show(list.indexOf(card));
 }
 $('.prev').onclick=()=>show(index-1);
 $('.next').onclick=()=>show(index+1);
 $('.close').onclick=()=>dialog.close();
 surface.onclick=()=>surface.setAttribute('aria-pressed',String(viewer.classList.toggle('dark')));
 dialog.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight')show(index+1);
   if(e.key==='ArrowLeft')show(index-1);
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>large.removeAttribute('src'));
 // Scrolling back up should leave the selected category in the address.
 $('footer a[href="#top"]').onclick=e=>{
   e.preventDefault();
   window.scrollTo(0,0);
   $('.filters [aria-current]').focus({preventScroll:true});
 };
 window.addEventListener('hashchange',()=>{
   dialog.close();
   select();
   window.mahjongPage.refreshNav();
 });
 select();
})();
