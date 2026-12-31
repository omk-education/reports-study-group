function peers(){
 return P.digital.rows.map((row,i)=>({id:'lesson-'+i,name:row.title,row}));
}
function sameBlock(){return true}
function relocate(kind,source,target,after){
 const items=peers(),from=items.find(x=>x.id===source),to=items.find(x=>x.id===target);
 if(!from||!to||from===to)return;
 const arr=items.filter(x=>x!==from);
 arr.splice(arr.indexOf(to)+Number(after),0,from);
 if(arr.every((x,i)=>items[i]===x))return;
 const box=$('.lessonTable'),top=box.scrollTop,left=box.scrollLeft;
 change(()=>P.digital.rows=arr.map(item=>item.row));
 $('.lessonTable').scrollTo(left,top);
 const placedRow=$('[data-order="lesson-'+arr.indexOf(from)+'"]');
 placedRow.classList.add('placed');placedRow.querySelector('.grip').focus({preventScroll:true});
 notify('Порядок сохранён · Ctrl+Z для отмены');
}
