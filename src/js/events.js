document.addEventListener('click',e=>{let b=e.target.closest('button[data-act]');if(b)run(b.dataset.act).catch(fail)});
document.addEventListener('input',e=>{if(e.target.id==='query'){query=e.target.value;drawTable()}});
document.addEventListener('change',e=>{
 const x=e.target,k=x.dataset.meta,td=x.closest('[data-pos]');
 try{
  if(k){
   if(x.type==='number'&&(Number(x.value)<0||!x.checkValidity()||Number(x.value)>99999999)){x.value=P.meta[k];throw Error('Проверьте число.')}
   change(()=>P.meta[k]=x.type==='checkbox'?x.checked:x.value.trim(),page!=='settings'&&page!=='report');
   if(page==='report')reportCounts();
   if(['term','group','year'].includes(k)){el('top').querySelector('strong').textContent=group();el('top').querySelector('.muted').textContent=periodText()}
  }else if(x.dataset.iup){
   const student=P.students.find(s=>s.id===x.dataset.iup);
   const top=$('.members').scrollTop;
   change(()=>student.individual=x.checked);
   $('.planRoster').open=true;$('.members').scrollTop=top;
   $('[data-iup="'+student.id+'"]').focus({preventScroll:true});
  }else if(x.dataset.prop){
   let c=P.subjects.find(c=>c.id===x.closest('[data-sub]').dataset.sub);
   if(x.value.trim())change(()=>c[x.dataset.prop]=x.value.trim(),x.dataset.prop!=='name');else x.value=c.name;
  }else if(x.id==='filter'){filter=x.value;drawTable()}
  else if(x.id==='period'){period=x.value;drawTable()}
  else if(td){
   let [r,j]=coords(td),s=gridRows[r],c=gridCols[j];
   let v;try{v=normalize(x.value,c.kind)}catch(e){x.value=value(s,c);throw e}
   if(c.kind==='name'&&v!==s.name&&P.students.some(t=>t!==s&&norm(t.name)===norm(v))){x.value=s.name;throw Error('В группе уже есть студент с таким ФИО.')}
   if(v!==value(s,c)){remember();put(s,c,v);save();if(c.kind==='plan')drawTable(true);else refreshCells()}else x.value=v;
  }
 }catch(e){fail(e)}
});
document.addEventListener('pointerdown',e=>{
 let td=e.target.closest('.grid td[data-pos]');if(!td||e.target.closest('button')||e.button!==0||sorting)return;
 if(document.activeElement.closest('.grid')&&document.activeElement!==e.target)document.activeElement.blur();
 const [r,j]=coords(td);
 if(gridCols[j].kind==='grade'&&!e.shiftKey&&(e.ctrlKey||e.metaKey||el('pickMode')?.getAttribute('aria-pressed')==='true')){
  e.preventDefault();drag=false;pickRows(j,r);return;
 }
 selectCell(r,j,e.shiftKey);drag=e.pointerType==='mouse';
});
document.addEventListener('mousedown',e=>{
 const td=e.target.closest('[data-pos]');
 if(td&&(e.shiftKey||e.ctrlKey||e.metaKey||el('pickMode')?.getAttribute('aria-pressed')==='true'))e.preventDefault();
});
document.addEventListener('click',e=>{
 if(e.target.matches('.grid td:not(.name) input')&&!e.shiftKey&&selection&&selection[0]===selection[2]&&selection[1]===selection[3])e.target.select()
});
document.addEventListener('pointerover',e=>{let td=e.target.closest('.grid td[data-pos]');if(drag&&td&&e.buttons===1)selectCell(...coords(td),true)});
document.addEventListener('pointerup',()=>drag=false);
document.addEventListener('focusin',e=>{let td=e.target.closest('[data-pos]');if(td&&e.target.matches('input,select')){let [r,j]=coords(td);if(selection?.[2]!==r||selection?.[3]!==j)selectCell(r,j);e.target.select?.()}});
document.addEventListener('copy',e=>{
 if(e.target.closest('td.name')&&e.target.selectionStart!==e.target.selectionEnd&&selection?.[0]===selection?.[2])return;
 if(!selection||el('modal').open||!el('scroll')||e.target.id==='query'||e.target.closest('#rosterPanel'))return;
 e.preventDefault();e.clipboardData.setData('text/plain',clipText());
});
document.addEventListener('paste',e=>{
 if(el('modal').open||!el('scroll')||e.target.id==='query'||e.target.closest('#rosterPanel'))return;
 let text=e.clipboardData.getData('text/plain');if(!text)return;
 if(e.target.closest('td.name')&&!/[\t\r\n]/.test(text))return;
 e.preventDefault();
 try{if((page==='students'||!P.students.length)&&!selection)addRows(parseText(text),false,false);else applyBlock(page==='money'&&/^\d+,\d+$/.test(text)?[[text]]:parseText(text))}catch(e){fail(e)}
});
document.addEventListener('keydown',e=>{
 const key=e.key,ctrl=e.ctrlKey||e.metaKey,td=e.target.closest('td[data-pos]');
 if(el('modal').open){if(key==='Enter'&&el('single')){e.preventDefault();run('accept').catch(fail)}return}
 if(ctrl&&['KeyS','KeyZ','KeyY','KeyP'].includes(e.code)){
  if(e.code!=='KeyS'&&e.code!=='KeyP'&&e.target.matches('input,textarea')&&!td)return;
  e.preventDefault();document.activeElement.blur();
  if(e.code==='KeyS')run('save');else if(e.code==='KeyP'){if(page==='report')doc='report';if(page!=='docs')navigate('docs');if(ready(doc))window.print();else notify(missingMessage())}else back(e.code==='KeyY'||e.shiftKey);return;
 }
 if(e.target.closest('#rosterPanel')){
  if(key==='Escape')el('rosterPanel').replaceChildren();
  if(key==='Enter'&&(ctrl||e.target.id==='newStudent')){e.preventDefault();run('addRoster').catch(fail)}
  return;
 }
 if(!selection||!el('scroll')||e.target.id==='query')return;
 if(td&&gridCols[coords(td)[1]].kind==='name'){
  if(key==='Escape')e.target.value=gridRows[coords(td)[0]].name;
  if(['Delete','ArrowLeft','ArrowRight'].includes(key))return;
 }
 if(e.target.matches('select'))return;
 if(key==='Escape'){e.target.blur();selection=null;paintSelection();el('pickMode')?.setAttribute('aria-pressed','false');return}
 if(page==='grades'&&!ctrl&&!e.altKey&&/^[2-5]$/.test(key)&&(selection.rows||selection[0]!==selection[2]||selection[1]!==selection[3])){
  e.preventDefault();try{stamp(marks.indexOf(key))}catch(err){fail(err)}return;
 }
 if(key==='Delete'){e.preventDefault();try{applyBlock([['']],true)}catch(err){fail(err)}return}
 if(!td||e.altKey||ctrl)return;
 if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Enter'].includes(key)){
  e.preventDefault();let [r,j]=selection.slice(2),dx=key==='ArrowLeft'?-1:key==='ArrowRight'?1:0,dy=key==='ArrowUp'||key==='Enter'&&e.shiftKey?-1:dx?0:1;
  e.target.blur();r+=dy;j+=dx;
  while(at(r,j)&&!at(r,j).querySelector('input')){r+=dy;j+=dx}
  let to=at(r,j)?.querySelector('input');
  if(to){selectCell(r,j,e.shiftKey&&key!=='Enter');to.focus();to.scrollIntoView({block:'nearest',inline:'nearest'})}
 }
});
window.addEventListener('beforeunload',e=>{if(!storageOK&&dirty){e.preventDefault();e.returnValue=''}});
render();
