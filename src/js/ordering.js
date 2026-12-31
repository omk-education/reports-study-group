function planRoster(){
 if(planScope!=='individual')return '';
 const people=P.students.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 return '<details class="planRoster"><summary>Студенты на ИУП · '+people.filter(s=>s.individual).length+'</summary>'+
  '<p class="muted">Отметьте студентов на ИУП. Изменения сразу отразятся в списке группы и ведомостях. Общие для двух планов дисциплины видны на обеих вкладках.</p>'+
  '<div class="members">'+people.map(s=>'<label><input type="checkbox" data-iup="'+s.id+'" '+(s.individual?'checked':'')+'>'+esc(s.name)+'</label>').join('')+'</div>'+
  btn('nav:students','К списку группы','people','flat')+'</details>';
}
function showSubjects(){
 const all=courseList(),visible=mode=>all.filter(t=>mode==='all'||applies({individual:mode==='individual'},t)),rows=visible(planScope);
 const tabs=Object.entries({all:'Все дисциплины',main:'Общий план',individual:'ИУП'}).map(([k,label])=>btn('planScope:'+k,label+' · '+visible(k).length,'',planScope===k?'active':'')).join('');
 el('content').innerHTML='<div class="box plan"><div class="tabs">'+tabs+'</div>'+planRoster()+'<div class="between tools"><div class="actions"><strong>Студентов · '+P.students.filter(s=>planScope==='all'||s.individual===(planScope==='individual')).length+'</strong>'+btn('undo','','undo','flat','Отменить · Ctrl+Z')+btn('redo','','redo','flat','Повторить · Ctrl+Y')+'</div>'+btn('subTemplate','Шаблон XLSX','down','light')+'</div>'+
 '<div class="planLabels"> <span>№</span><span>Предмет или курсовая работа</span><span>Вид контроля</span><span>Учебный план</span><span></span></div>'+
 Object.entries(types).map(([key,title])=>{
  const list=rows.filter(c=>c.type===key);
  return '<section class="planGroup"><div class="between blockTitle"><div class="row">'+title+' <span class="pill">'+list.length+'</span></div>'+btn('addSubject:'+key,'Добавить','plus','flat')+'</div>'+
  list.map(c=>'<div class="subject" data-sub="'+c.id+'" data-order="'+c.id+'"><div class="serial">'+grip('subjects',c)+(rows.indexOf(c)+1)+'</div><input aria-label="Название" data-prop="name" title="'+esc(c.name)+'" value="'+esc(c.name)+'"><select aria-label="Вид контроля" data-prop="type">'+opt(types,c.type)+'</select><select aria-label="План" data-prop="plan">'+opt(plans,c.plan)+'</select><div class="actions">'+btn('cloneSub:'+c.id,'','copy','flat','Копировать без оценок')+btn('delSub:'+c.id,'','trash','flat','Удалить дисциплину')+'</div></div>').join('')+'</section>';
 }).join('')+'</div><p class="muted tiny">Для семестровой оценки и экзамена по одному предмету создайте две строки. При изменении вида контроля строка переходит в соответствующий раздел.</p>';
}
function peers(kind){
 return kind==='students'?ordered():courseList().filter(t=>kind!=='subjects'||planScope==='all'||applies({individual:planScope==='individual'},t));
}
function sameBlock(kind,a,b){return kind==='students'?a.individual===b.individual:a.type===b.type}
function relocate(kind,source,target,after){
 const subject=kind!=='students',items=subject?P.subjects:P.students;
 const from=items.find(x=>x.id===source),to=items.find(x=>x.id===target);
 if(!from||!to||from===to||!sameBlock(kind,from,to))return;
 const arr=items.filter(x=>x!==from);
 arr.splice(arr.indexOf(to)+Number(after),0,from);
 if(arr.every((x,i)=>items[i]===x))return;
 const sc=el('scroll'),left=sc?.scrollLeft,top=sc?.scrollTop,win=window.scrollY;
 remember();if(subject)P.subjects=arr;else P.students=arr;save();
 if(page==='subjects')showSubjects();else drawTable();
 updateState();if(sc)sc.scrollTo(left,top);window.scrollTo(0,win);
 const node=$('[data-order="'+source+'"] .grip');node?.focus({preventScroll:true});
 node?.closest('[data-order]')?.classList.add('placed');
 notify('Порядок сохранён · Ctrl+Z для отмены');
}
