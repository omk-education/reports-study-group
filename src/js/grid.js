function gradeTools(){
 return '<div class="quick"><button type="button" class="pickMode" id="pickMode" aria-pressed="false" data-act="pickMode" title="По одному щелчку добавляйте студентов в одном столбце">Выбор строк</button>'+[...marks.slice(0,4),'зач.','незач.','н/а','н/у','—'].map((m,i)=>btn('stamp:'+i,m,'','stamp','Внести в выделение · '+m)).join('')+'<span class="context" id="cellContext">Выберите ячейки или нажмите на название предмета</span><span id="completion"></span></div>';
}
function progress(){
 const empty=gaps().length,total=sum(P.students.map(s=>score(s).g.length));
 if(el('completion'))el('completion').innerHTML=!total?'':empty?btn('review','Заполнить ещё '+empty,'','warnLink'):'<span class="ok">'+icon('check')+' '+total+' из '+total+'</span>';
}
function showPosition(){
 if(!selection||!el('cellContext'))return;
 const [r,j,b,a]=bounds(),c=gridCols[j];
 const info=r===b&&j===a?plainName(gridRows[r])+'  /  '+c.title:'Выбрано · '+$$('.grid .chosen').length+(j===a?'  /  '+c.title:' ячеек');
 el('cellContext').textContent=info;el('cellContext').title=info;
 $$('.currentHeader').forEach(n=>n.classList.remove('currentHeader'));
 for(let k=j;k<=a;k++)el('scroll').querySelector('[data-col="'+k+'"]')?.classList.add('currentHeader');
}
function stamp(i){
 if(!selection)throw Error('Сначала выделите ячейку.');
 const [r,j,b,a]=bounds();
 if(!gridCols.slice(j,a+1).some(c=>c.kind==='grade'))throw Error('Выберите столбец для оценки.');
 applyBlock([[([...marks.slice(0,4),'зач.','незач.','н/а','н/у','—'])[i]]],true);
 if(!selection.rows&&r===b&&j===a){let next=r+1;while(next<gridRows.length&&!editable(gridRows[next],gridCols[j]))next++;
  const input=at(next,j)?.querySelector('input');if(input){input.focus({preventScroll:true});input.scrollIntoView({block:'nearest',inline:'nearest'})}
 }
}

const cdef=(key,title,kind,width=90,section='',extra={})=>({key,title,kind,width,section,...extra});
function columns(){
 const a=[];
 if(page==='grades'){
  for(let c of courseList(view))a.push(cdef(c.id,c.name,'grade',view==='all'?87:109,types[c.type]||'За год',{c}));
  for(let j=0;j<5;j++)a.push(cdef(j,marks[j],'count',44,'Количество оценок'));
 }else if(page==='students'){
  a.push(cdef('name','ФИО студента','name',310),cdef('individual','Учебный план','plan',148),cdef('note','Примечание','text',210),cdef('tools','Действия','tools',120));
 }else if(page==='attendance'){
  for(let i=0;i<4;i++)a.push(cdef(i,absLabels[i],'hour',90,period==='base'?'Начальные часы':months[period]));
  a.push(cdef('total','Всего часов','total',80,'За семестр'),cdef('behavior','Поведение','behavior',105),cdef('effort','Прилежание','effort',98));
 }else if(page==='money'){
  moneyLabels.forEach((v,i)=>a.push(cdef(i,v,'money',105,i<2?'Академическая':'Социальная')));
 }else achievements.forEach((t,i)=>a.push(cdef(i,t,'ach',106,i<8?'Учебные':i<16?'Научные':i<18?'Общественные':i<25?'Творческие':'Спортивные')));
 return a;
}
function showGrid(){
 if(view==='annual'&&!P.yearSubjects?.length)view='sem';
 let attendance=page==='attendance',students=page==='students';
 let pre=page==='grades'?'<div class="stats" id="stats">'+summaryCards()+'</div>':page==='money'?'<div class="between notice"><div>Предложение для полностью заполненных строк без троек и задолженностей.<br>Повышенную и социальную укажите вручную. Проверьте назначения.</div>'+btn('suggest','Предложить по оценкам','star')+'</div>':attendance?'<div class="notice">После импорта часы находятся в «Начальных часах». При помесячном вводе укажите только дополнительные часы.</div>':'';
 let bar=page==='grades'?'<div class="tabs">'+Object.entries({sem:'Семестр',att:'Аттестация и курсовые',all:'Все оценки',...(P.yearSubjects?.length?{annual:'За год'}:{})}).map(([k,t])=>btn('view:'+k,t+' · '+courseList(k).length,'',view===k?'active':'')).join('')+'</div>':'';
 el('content').innerHTML=(students?'<div id="rosterPanel"></div>':'')+pre+'<div class="box">'+bar+'<div class="between tools"><div class="actions"><label class="find">'+icon('search')+'<input id="query" placeholder="Поиск по ФИО" value="'+esc(query)+'"></label><select id="filter" aria-label="Фильтр">'+opt({all:'Все студенты',main:'Общий план',individual:'ИУП',debt:'С долгами',empty:'Без части оценок'},filter)+'</select>'+(attendance?'<select id="period" aria-label="Период">'+opt({base:'Начальные часы',...months},period)+'</select>':'')+'</div><div class="actions">'+btn('undo','','undo','flat','Отменить · Ctrl+Z')+btn('redo','','redo','flat','Повторить · Ctrl+Y')+btn('copy','Копировать','copy')+(students?'':btn('paste','Вставить','paste'))+(students?btn('sort','А–Я'):attendance?btn('effort','Прилежание'):btn('fill','Заполнить'))+'</div></div>'+(page==='grades'?((view==='annual'?'<div class="notice">Годовые оценки хранятся отдельно. Показатели вверху и печатные формы относятся к семестру.</div>':'')+gradeTools()):'')+'<div class="scroll '+(page==='grades'?'':'tall')+'" id="scroll"></div><div id="bottom" class="between bottom"></div></div><div id="hint"></div>';
 drawTable();
}
function value(s,c){
 switch(c.kind){
 case 'grade':return grade(s,c.c);
 case 'count':return String(score(s,view).n[c.key]);
 case 'hour':return s.hours[period]?.[c.key]??'';
 case 'total':return String(sum(hours(s)));
 case 'money':case 'ach':return s[c.kind][c.key]||'';
 case 'plan':return s.individual?'ИУП':'Общий';
 default:return s[c.key]||'';
 }
}
function cellClass(v,c){if(!v&&c.kind==='grade'&&view!=='annual')return 'miss';return c.kind==='grade'||c.kind==='effort'?(['2','3','4','5'].includes(v)?'g'+v:['н/а','н/у','незач.'].includes(v)?'na':v==='зач.'?'g5':''):''}
function editable(s,c){return !!c&&!['count','total','tools'].includes(c.kind)&&(c.kind!=='grade'||applies(s,c.c))}
function drawTable(keep=false){
 const wrap=el('scroll'),pos=[wrap.scrollLeft,wrap.scrollTop];selection=null;
 if(el('cellContext'))el('cellContext').textContent='Выберите ячейки или нажмите на название предмета';
 gridCols=columns();
 gridRows=ordered().filter(s=>s.name.toLowerCase().includes(query.toLowerCase())&&(filter==='all'||(filter==='main'?!s.individual:filter==='individual'?s.individual:filter==='debt'?score(s).bad:score(s).missing)));
 if(!P.students.length||!gridRows.length||page==='grades'&&!courseList(view).length){
  let none=!P.students.length,miss=!gridRows.length;
  wrap.innerHTML='<div class="empty"><div class="tile">'+icon(none?'people':'book')+'</div><h2>'+(none?'Добавьте студентов':miss?'Совпадений нет':'Нет дисциплин в этом разделе')+'</h2><p>'+(none?'Вставьте имена из Excel или загрузите готовую сводную ведомость.':miss?'Сбросьте поиск и фильтр.':'Настройте предметы и виды контроля в учебном плане.')+'</p><div class="actions">'+(none?btn('pasteNames','Вставить список','paste','primary')+btn('import','Импорт','up'):miss?btn('reset','Сбросить'):btn('nav:subjects','Учебный план','book','primary'))+'</div></div>';el('bottom').innerHTML='';el('hint').innerHTML='';return;
 }
 const nested=gridCols.some(c=>c.section),sections=[];
 for(let c of gridCols){let g=sections.at(-1);if(g&&g.t===c.section)g.n++;else sections.push({t:c.section,n:1})}
 const roster=page==='students';
 let span=nested?' rowspan="2"':'';
 let table='<table class="grid" style="min-width:calc('+(roster?'0px':'var(--name)')+' + '+(44+sum(gridCols.map(c=>c.width)))+'px)"><colgroup><col style="width:44px">'+(roster?'':'<col style="width:var(--name)">')+gridCols.map(c=>'<col style="width:'+c.width+'px">').join('')+'</colgroup><thead><tr><th'+span+'>№</th>'+(roster?'':'<th'+span+'>ФИО студента</th>')+(nested?sections.map((g,i)=>'<th colspan="'+g.n+'" class="section '+(i%2?'alt':'')+'">'+esc(g.t)+'</th>').join('')+'</tr><tr>':'')+gridCols.map((c,j)=>'<th data-col="'+j+'" '+(c.kind==='grade'?'data-order="'+c.c.id+'"':'')+' title="'+esc(c.title)+'">'+(c.kind==='grade'&&view!=='annual'?grip('columns',c.c):'')+(c.kind==='grade'?'<button type="button" class="pickColumn" data-act="column:'+j+'" title="Выбрать столбец · '+esc(c.title)+'"><div>'+esc(c.title)+'</div></button>':'<div>'+esc(c.title)+'</div>')+'</th>').join('')+'</tr></thead><tbody>';
 let numbers=[0,0];
 gridRows.forEach((s,r)=>{
  if(s.individual&&!gridRows[r-1]?.individual)table+='<tr class="split"><td colspan="'+(gridCols.length+(roster?1:2))+'"><span>Индивидуальный учебный план · '+(P.meta.include?'включён в итоги':'вне итогов')+'</span></td></tr>';
  table+='<tr data-order="'+s.id+'"><td><div class="serial">'+grip('students',s)+(++numbers[+s.individual])+'</div></td>'+(roster?'':'<td class="name" title="'+esc(s.name)+'">'+esc(s.name)+'</td>');
  gridCols.forEach((c,j)=>{
   const v=value(s,c), edit=editable(s,c);
   const label='aria-label="'+esc(s.name+' · '+c.title)+'"';
   let content=esc(v);
   if(c.kind==='tools')content=btn('delStudent:'+s.id,'','trash','flat','Удалить · '+s.name);
   else if(c.kind==='plan')content='<select '+label+' class="planChoice '+(s.individual?'iup':'')+'">'+opt({'Общий':'Общий','ИУП':'ИУП'},v)+'</select>';
   else if(edit)content='<input '+(c.kind==='behavior'?'list="chooseBehavior" ':'')+label+' title="'+esc(c.kind==='name'?v:c.title)+'" autocomplete="off" class="'+(['text','name'].includes(c.kind)?'left':cellClass(v,c))+'" value="'+esc(v)+'" '+(['hour','effort','ach','money'].includes(c.kind)?'inputmode="decimal"':'')+'>';
   table+='<td data-pos="'+r+','+j+'" class="'+(c.kind==='name'?'name ': '')+(edit?'edit':v==='—'?'placeholder':'result')+'">'+content+'</td>';
  });table+='</tr>';
 });
 wrap.innerHTML=table+'</tbody></table>';
 if(keep)wrap.scrollTo(...pos);
 updateBottom();
}
function updateBottom(){
 let st=stats(),g=page==='grades'&&view!=='annual';
 if(page==='grades'){el('stats').innerHTML=summaryCards();if(view!=='annual')progress()}
 el('bottom').innerHTML='<span>Строк '+gridRows.length+' из '+P.students.length+' · ИУП '+P.students.filter(s=>s.individual).length+'</span><span id="selInfo"></span>'+(g?'<span>ВПУ '+st.vpu+' · Пустых оценок '+gaps().length+' · Долгов '+st.bad+'</span>':'');
 el('hint').innerHTML=(g&&gaps().length?'<div class="notice warn between">'+esc(missingMessage())+btn('review','Перейти к ячейке','arrow')+'</div>':'')+'<div class="between muted tiny"><span>'+(g?'Оценки 2–5, зач., незач., н/а, н/у (уваж.), — (не изучает). ':'')+'Выделите блок мышью или Shift + стрелки. Ctrl+C и Ctrl+V работают с Excel.</span>'+field('include','Учитывать ИУП в итогах','check')+'</div>';
}
