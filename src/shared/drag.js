function grip(kind,record){
 const title='Перетащить · '+record.name;
 return '<button class="grip" type="button" data-grip="'+kind+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" aria-description="Перетащите или нажмите пробел и выберите позицию с клавиатуры"><svg viewBox="0 0 16 20" fill="currentColor" aria-hidden="true">'+[4,10,16].map(y=>'<circle cx="5" cy="'+y+'" r="1.5"/><circle cx="11" cy="'+y+'" r="1.5"/>').join('')+'</svg></button>';
}
let sorting=null;
function placeByNumber(button){
 const kind=button.dataset.grip,id=button.closest('[data-order]').dataset.order,items=peers(kind),from=items.find(s=>s.id===id);
 const block=items.filter(s=>sameBlock(kind,from,s)),i=block.indexOf(from);
 inputDialog('Позиция в разделе','Введите номер от 1 до '+block.length,v=>{
  if(!Number.isInteger(+v)||+v<1||+v>block.length)throw Error('Проверьте номер позиции.');
  relocate(kind,id,block[+v-1].id,+v-1>i);
 },String(i+1));
}
function resetMark(d){if(d.mark)d.mark.classList.remove('beforeRow','afterRow','beforeCol','afterCol');d.mark=null}
function endSort(commit){
 const d=sorting;if(!d)return;sorting=null;
 cancelAnimationFrame(d.frame);d.shadow?.remove();document.body.classList.remove('sorting');d.source.classList.remove('moving');
 const target=d.mark?.dataset.order;resetMark(d);
 if(d.handle.hasPointerCapture(d.pointer))d.handle.releasePointerCapture(d.pointer);
 if(commit&&target)relocate(d.kind,d.source.dataset.order,target,d.after);
 else if(commit&&d.invalid)notify(d.horizontal||d.kind==='subjects'?'Перемещение возможно внутри одного вида контроля':'Перемещение возможно внутри одного учебного плана');
}
function paintDrop(d){
 const {x,y,horizontal}=d;
 d.shadow.style.transform='translate('+Math.max(4,Math.min(x+15,innerWidth-d.shadow.offsetWidth-6))+'px,'+Math.max(4,Math.min(y+15,innerHeight-60))+'px)';
 const area=d.sc?.getBoundingClientRect()||{left:0,right:innerWidth,top:0,bottom:innerHeight};
 let node=document.elementFromPoint(x,y)?.closest('[data-order]');
 if(horizontal&&d.sc&&x>=area.left&&x<=area.right&&y>=area.top&&y<=area.bottom){
  node=d.nodes.find(e=>{let b=e.getBoundingClientRect();return b.left<=x&&x<b.right});
 }
 resetMark(d);d.invalid=false;
 if(!node||!d.nodes.includes(node)||node===d.source)return;
 const item=d.items.find(c=>c.id===node.dataset.order);
 if(!item||!sameBlock(d.kind,d.record,item)){d.invalid=true;return}
 const b=node.getBoundingClientRect();
 const delta=horizontal?x-(b.left+b.right)/2:y-(b.top+b.bottom)/2;
 d.after=Math.abs(delta)<4?d.items.indexOf(item)>d.items.indexOf(d.record):delta>0;
 node.classList.add((d.after?'after':'before')+(horizontal?'Col':'Row'));d.mark=node;
}
function scrollSort(){
 const d=sorting;if(!d||!d.shadow)return;
 const box=d.sc?.getBoundingClientRect()||{top:0,bottom:innerHeight,left:0,right:innerWidth};
 const edge=(x,min,max)=>x<min+32?-12:x>max-32?12:0;
 const dy=d.horizontal?0:edge(d.y,box.top+(d.sc?d.sc.querySelector('thead').offsetHeight:0),Math.min(box.bottom,innerHeight));
 const dx=d.horizontal?edge(d.x,box.left+d.sc.querySelector('th:nth-child(2)').offsetWidth+44,box.right):0;
 if(dx||dy){(d.sc||window).scrollBy(dx,dy);paintDrop(d)}
 d.frame=requestAnimationFrame(scrollSort);
}
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('[data-grip]');if(!handle||e.button!==0||sorting)return;
 e.preventDefault();document.activeElement?.blur();if(!handle.isConnected)return;
 const source=handle.closest('[data-order]'),kind=handle.dataset.grip,items=peers(kind);
 const record=items.find(c=>c.id===source.dataset.order);
 const nodes=$$('[data-grip="'+kind+'"]').map(el=>el.closest('[data-order]'));
 const horizontal=kind==='columns';handle.setPointerCapture(e.pointerId);
 sorting={source,handle,kind,record,items,nodes,horizontal,sc:el('scroll')||$('.lessonTable'),sx:e.clientX,sy:e.clientY,pointer:e.pointerId};
});
document.addEventListener('pointermove',e=>{
 const d=sorting;if(!d||e.pointerId!==d.pointer)return;
 d.x=e.clientX;d.y=e.clientY;
 if(!d.shadow){
  if(Math.hypot(d.x-d.sx,d.y-d.sy)<4)return;
  d.shadow=document.createElement('div');d.shadow.className='dragLabel';d.shadow.textContent=d.record.name;document.body.append(d.shadow);
  d.source.classList.add('moving');document.body.classList.add('sorting');d.frame=requestAnimationFrame(scrollSort);
 }
 paintDrop(d);
});
document.addEventListener('pointerup',e=>{if(sorting?.pointer===e.pointerId)endSort(true)});
document.addEventListener('pointercancel',()=>endSort(false));
window.addEventListener('blur',()=>endSort(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')endSort(false)});
document.addEventListener('click',e=>{const b=e.target.closest('.grip');if(b&&e.detail===0)placeByNumber(b)});
