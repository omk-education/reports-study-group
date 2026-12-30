function signatures(){return [['Классный руководитель',P.meta.teacher],[P.meta.department,P.meta.head],['Староста',P.meta.leader]].map(([k,v])=>({v:k+'       _______________    '+v,k:'sign'}))}
function documentModel(id){
 let m=P.meta,students=ordered(),t=sheet(id!=='grant'&&id!=='report'),head=v=>t.before.push({v,k:'head'}),text=v=>t.before.push({v,k:''});
 const amounts=range(6).map(i=>m['rate'+i]||'—'),rates=moneyLabels.map((s,i)=>s+'\n'+amounts[i]);
 if(id==='summary')return summarySheets();
 if(id==='report'){t.fs=12;t.form=id;t.margins=[12.7,12.7,12.5,12.7];t.before=reportText();return [t]}
 if(id==='grant'||id==='grades')return [scholarship(id,students)];
 if(id==='debt'){
  head('Академическая задолженность · группа '+group()+' · '+periodText());
  t.fs=11;t.widths=[10,63,22,182];add(t,8,['№','ФИО','Кол-во','Дисциплина, вид контроля и оценка']);t.titles=1;
  students.forEach(s=>{let a=courseList().filter(c=>['2','н/а','незач.'].includes(grade(s,c)));if(a.length)add(t,9,[t.rows.length,C(s.name,1,'l'),a.length,C(a.map(c=>c.name+' ('+types[c.type]+') — '+grade(s,c)).join('\n'),1,'l')])});
  if(t.rows.length===1)add(t,10,[C('По введённым оценкам задолженностей нет',4)]);
  t.after=signatures().slice(0,1);
 }else if(id==='absence'){
  head('Пропуски занятий · группа '+group()+' · '+periodText());
  const keys=['base',...range(12).filter(j=>students.some(s=>s.hours[j])).map(String),'total'];
  t.fs=Math.min(8.5,230/keys.length/5);
  t.widths=scale([10,60,...range(keys.length*5).map(()=>Math.min(14,230/(5*keys.length)))],277);
  add(t,8,[C('№',1,'',2),C('ФИО',1,'',2),...keys.map(k=>C(k==='total'?'Итого':k==='base'?'Начальные часы':months[k],5,'b'))]);
  add(t,6,keys.flatMap(()=>['Б','З','Д','Н','Σ']));t.titles=2;
  students.forEach((s,i)=>add(t,6,[i+1,C(s.name,1,'l'),...keys.flatMap(k=>{let a=k==='total'?hours(s):s.hours[k]||[0,0,0,0];return [...a,sum(a)]})]));
  t.after=[{v:'Б — болезнь, З — заявление, Д — другая причина, Н — без уважительной причины. Все значения в часах.'}];
 }else{
  head('Итоговый учёт успеваемости и позитивной активности · '+group()+' · '+periodText());
  t.fs=7.6;t.widths=scale([9,54,...achievements.map(()=>6.5)],277);
  add(t,10,[C('№',1,'',2),C('ФИО',1,'',2),C('Учебные достижения',8),C('Научные достижения',8),C('Общество',2),C('Творчество',7),C('Спорт',8)]);
  add(t,55,achievements.map(v=>C(v,1,'v')));t.titles=2;
  students.forEach((s,i)=>add(t,5.5,[i+1,C(s.name,1,'l'),...achievements.map((_,j)=>s.ach[j]||'')]));
 }
 return [t];
}
function layout(t){
 let grid=t.rows.map(()=>Array(t.widths.length).fill(null));
 t.rows.forEach((row,i)=>{
  let x=0;for(let c of row.cells){
   while(x<t.widths.length&&grid[i][x])x++;
   if(x+c.span>t.widths.length)throw Error('Не удалось разместить строку '+(i+1));
   for(let y=i;y<i+c.down;y++)for(let j=x;j<x+c.span;j++)grid[y][j]={...c,dx:j-x,dy:y-i};
   x+=c.span;
  }
 });return grid;
}
function tableHTML(t){
 const g=layout(t);
 return '<table class="paper '+(t.form||'')+(t.summary?' summary':'')+'"  style="font-size:'+t.fs+'pt"><colgroup>'+t.widths.map(w=>'<col style="width:'+w+'mm">').join('')+'</colgroup>'+g.map((row,i)=>'<tr style="height:'+t.rows[i].h+'mm">'+row.map((c,j)=>{
  if(!c||c.dx||c.dy)return '';
  let f=t.fs,v=String(c.v),h=sum(t.rows.slice(i,i+c.down).map(r=>r.h)),w=sum(t.widths.slice(j,j+c.span));
  let vert=c.cl.split(' ').includes('v');
  if(t.form){f=c.fs||t.fs}else if(t.summary||vert){
   const longest=Math.max(1,...v.split('\n').map(l=>l.length));
   f=Math.min(t.fs,vert?(h-2)/(longest*.188):(w-1)/(longest*(c.cl.includes('plain')?.2:.184)));
   if(c.cl.includes('plain')&&v.length>65)f=Math.min(t.fs,(w-1)/(longest*.18));
  }else if(i<t.titles)f=Math.min(f,8.5);
  const band=t.summary&&i>=4&&i<t.rows.length-5;
  let extra=band?((t.lines.includes(j)?'border-left-width:.48mm;':'')+(j+c.span===row.length?'border-right-width:.48mm;':'')+([4,7,t.rows.length-10].includes(i)?'border-top-width:.48mm;':'')+(i===t.rows.length-6?'border-bottom-width:.48mm;':'')):'';
  if(t.summary&&c.cl.includes('plain')&&i===0)f*=1.14;
  let content=vert?'<span style="max-height:'+(h-2)+'mm">'+esc(v)+'</span>':esc(v);
  if(c.bottom)content='<div class="payBox" style="min-height:'+(h-2)+'mm"><div>'+esc(v)+'</div><b>'+esc(c.bottom)+'</b></div>';
  return '<td colspan="'+c.span+'" rowspan="'+c.down+'" class="'+c.cl+'" style="font-size:'+Math.max(2.4,f)+'pt;'+extra+'">'+content+'</td>';
 }).join('')+'</tr>').join('')+'</table>';
}
function paperPages(models){
 const root=el('print');root.innerHTML='';
 const land=models[0].land;el('pageStyle').textContent='@page{size:A4 '+(land?'landscape':'portrait')+';margin:0}';
 let prior=root.style.cssText;root.style.cssText='display:block;position:absolute;top:0;left:-5000px;visibility:hidden';
 for(let t of models){
  let box,body;const size=media(t);
  function fresh(){
   box=document.createElement('div');box.className='page';
   box.style.cssText='width:'+size.w+'mm;height:'+(size.h-.3)+'mm;padding:'+size.top+'mm '+size.right+'mm '+size.bottom+'mm '+size.left+'mm;font-size:'+t.fs+'pt';
   body=document.createElement('div');body.style.height=(size.bodyHeight-.5)+'mm';box.append(body);root.append(box);
  }
  fresh();
  const over=()=>body.scrollHeight>body.clientHeight+1;
  function paragraph(a){
   if(a.newPage&&body.children.length)fresh();
   let x=document.createElement('div');x.className='para '+(a.k||'');if(a.runs)richHTML(x,a);else x.textContent=a.v;body.append(x);
   if(over()){
    x.remove();let l=body.lastElementChild;
    if(l?.classList.contains('h'))l.remove();else l=null;
    fresh();if(l)body.append(l);body.append(x);
    if(over()){
     x.remove();let text=a.v;
     while(text.length){let item=x.cloneNode();body.append(item);let k=0,hi=text.length;
      while(k<hi){let mid=Math.ceil((k+hi)/2);item.textContent=text.slice(0,mid);if(over())hi=mid-1;else k=mid}
      if(k<text.length&&text.lastIndexOf(' ',k)>k*.7)k=text.lastIndexOf(' ',k);
      k=Math.max(1,k);item.textContent=text.slice(0,k);text=text.slice(k).trimStart();if(text)fresh()
     }
    }
   }
  }
  t.before.forEach(paragraph);
  if(t.rows.length){
   let tmp=document.createElement('div');tmp.innerHTML=tableHTML(t);let table=tmp.firstChild;body.append(table);
   if(t.summary){
    const ratio=Math.min(1,(body.clientHeight-2)/table.offsetHeight,(body.clientWidth-.2)/table.offsetWidth);
    table.dataset.fit=ratio;
   }else if(over()){
    let rows=Array.from(table.rows).slice(t.titles);rows.forEach(x=>x.remove());const head=table.cloneNode(true);
    for(let r of rows){
     table.append(r);if(over()){r.remove();fresh();table=head.cloneNode(true);body.append(table);table.append(r)}
    }
   }
  }
  if(t.after.length&&t.form&&body.clientHeight-body.lastElementChild.getBoundingClientRect().bottom+body.getBoundingClientRect().top<(t.form==='grant'?111:74))fresh();
  t.after.forEach(paragraph);
 }
 const tables=Array.from(root.querySelectorAll('table[data-fit]'));
 const fit=Math.min(1,...tables.map(x=>+x.dataset.fit));
 for(const table of tables)table.style.zoom=String(fit);
 root.style.cssText=prior;
 return root.innerHTML;
}
