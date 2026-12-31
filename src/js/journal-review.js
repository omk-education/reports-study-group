// Пока открыт мастер, все изменения существуют только в отдельной копии.
function selectLocalFiles(accept,onFiles){
 const input=document.createElement('input');
 input.type='file';input.multiple=true;input.accept=accept;
 input.onchange=()=>{if(input.files.length)onFiles([...input.files]).catch(fail)};
 input.click();
}
function chooseJournals(){
 selectLocalFiles('.xls,.xlsx,.zip',reviewJournalFiles);
}
async function reviewJournalFiles(files){
 modal('Электронный журнал','<p>Читаю файлы на этом компьютере…</p><div id="readingJournal"></div>');
 const owner=el('readingJournal');
 if(files[0]?.size<2e6&&files.every(f=>/\.xls$/i.test(f.name))&&/преподавателю по предмету/i.test(await files[0].text())){
  if(!owner.isConnected||!el('modal').open)return;
  return loadTeacherSubjects(files);
 }
 const data=await journalSources(files);
 if(!owner.isConnected||!el('modal').open)return;
 const options=Object.create(null);
 for(const p of data.parts)options[groupKey(p.group)]=p.group;
 const first=!P.demo&&options[groupKey(P.meta.group)]?groupKey(P.meta.group):Object.keys(options)[0];
 choose(first);
 function choose(key,year,term){
  const parts=data.parts.filter(p=>groupKey(p.group)===key);
  const years=[...new Set(parts.map(s=>s.year).filter(Boolean))];
  const same=!P.demo&&key===groupKey(P.meta.group);
  year=year||(same&&years.includes(journalYear(P.meta.year))?journalYear(P.meta.year):years[0])||journalYear(P.meta.year);
  const terms=parts.filter(p=>!p.year||p.year===year).map(p=>p.term).filter(Boolean);
  term=term||(terms.includes(P.meta.term)?P.meta.term:terms[0])||P.meta.term;
  const filtered=parts.filter(p=>(!p.term||p.term===term)&&(!p.year||p.year===year));
  const canMerge=!P.demo&&(same||!P.meta.group&&!P.students.length)&&journalYear(P.meta.year)===year&&P.meta.term===term;
  const base=canMerge?structuredClone(P):blank();
  if(!canMerge&&P.digital)base.digital=structuredClone(P.digital);
  if(!canMerge||!base.meta.group){
   base.meta.group=options[key].replace(/^(\d+)\s*/,'$1 ').trim().toUpperCase();
   base.meta.course=key.match(/^\d+/)?.[0]||'1';
  }
  Object.assign(base.meta,{year,term});
  const sheet=prepareJournal(base,filtered);
  const sources=filtered.map(p=>p.file+' · '+({progress:'семестр',unmarked:'год',exam:'ведомость',book:'журнал'})[p.kind]);
  const warn=[...data.errors,...data.duplicates.map(f=>'Пропущен повтор '+f)];
  if(filtered.length!==data.parts.length)warn.push('Другие группы или периоды не будут загружены — '+(data.parts.length-filtered.length)+'.');
  if(filtered.some(p=>p.kind==='exam'))warn.push('Для отдельных ведомостей сверьте дату и выбранный семестр.');
  if(filtered.some(p=>p.kind==='book'))warn.push('Часы пропусков и причины в журнале не разделены. Посещаемость из табеля остаётся без изменений.');
  if(!canMerge)warn.push('Список и учебный план будут заменены. Отменить импорт можно через Ctrl+Z.');
  const selector=(id,label,opts,value)=>'<label class="field">'+label+'<select id="'+id+'">'+opt(opts,value)+'</select></label>';
  modal('Сверка с электронным журналом','<div class="journal">'+
    '<div class="fields">'+selector('journalGroup','Группа',options,key)+
    (years.length?selector('journalYear','Учебный год',Object.fromEntries(years.map(y=>[y,y])),year):
    '<label class="field">Учебный год<input id="journalYear" value="'+esc(year)+'"></label>')+
    selector('journalTerm','Семестр',{1:'I',2:'II'},term)+'</div>'+
    '<p class="muted">'+(canMerge?'Обновление открытой группы. ':'Новый состав группы. ')+'Пустые ячейки не меняют оценки. Годовые итоги сохраняются отдельно.</p>'+
    '<details><summary>Источники · '+filtered.length+'</summary><ul>'+sources.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></details>'+
    (warn.length?'<div class="notice warn">'+warn.map(esc).join('<br>')+'</div>':'')+
    '<div id="journalStats"></div>'+sheet.html+
    '<label class="row"><input type="checkbox" id="replaceMarks">Заменить расхождения с проектом по выбранным источникам</label><div id="journalWarnings"></div></div>',()=>{
     if(!/^\d{4}-\d{4}$/.test(year)||+year.slice(5)!==+year.slice(0,4)+1)throw Error('Проверьте учебный год.');
     const result=sheet.preview();
     if(!result.d.students.length||!filtered.length)throw Error('Выберите студентов и период.');
     if(result.blocked)throw Error('Оставьте один источник для каждой спорной оценки.');
     applyImport(result.d);
     closeModal();notify('Изменено оценок — '+result.changed+'. Ctrl+Z отменяет всю загрузку.');
    },'Применить импорт');
  el('journalGroup').onchange=e=>choose(e.target.value);
  el('journalTerm').onchange=e=>choose(key,year,e.target.value);
  el('journalYear').onchange=e=>choose(key,journalYear(e.target.value),term);
  const draw=()=>{
   const r=sheet.preview();
   el('journalStats').innerHTML='<b>Студентов · '+r.d.students.length+'</b><b>ИУП · '+r.d.students.filter(x=>x.individual).length+'</b><b>Изменений · '+r.changed+'</b><b>Расхождений · '+r.notes.length+'</b>';
   el('journalWarnings').innerHTML=r.notes.length?'<details open><summary>Результаты сверки</summary><ul>'+r.notes.slice(0,100).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>':'';
   el('modal').querySelector('[data-act=accept]').disabled=r.blocked||!r.d.students.length||!filtered.length;
  };
  document.querySelectorAll('.journal [data-map],.journal [data-student],#replaceMarks').forEach(n=>n.onchange=draw);
  draw();
 }
}
function prepareJournal(base,parts){
 const entryTypes={...types,annual:'За год'};
 const plans=[...base.subjects,...(base.yearSubjects||[])];
 const columns=[],people=base.students.map(s=>({s,old:true,active:true})),issues=[];
 const hasRoster=parts.some(p=>['progress','unmarked'].includes(p.kind));
 const hasCurrent=base.students.length>0;
 const weights={progress:0,unmarked:1,exam:2,book:3};
 for(const part of [...parts].sort((a,b)=>weights[a.kind]-weights[b.kind])){
  for(const col of part.columns){
   const count=col.entries.filter(([n,g])=>g&&!g.startsWith('?')).length;
   const sourceNames=new Map();
   for(const [name,v] of col.entries){
    const hits=nameMatch(people.map(x=>x.s),name);
    if(hits.length>1){issues.push('Неоднозначное ФИО — '+name);continue}
    let s=hits[0];
    if(!s){
     s=person(name);
     const active=!hasCurrent&&(!hasRoster||['progress','unmarked'].includes(part.kind));
     people.push({s,active,old:false});
    }else if(shortName(s.name)&&!shortName(name))s.name=name;
    if(sourceNames.has(s.id)){
     sourceNames.set(s.id,'');
     issues.push('Повтор ФИО внутри столбца — '+name+' · '+col.name);
    }else sourceNames.set(s.id,v);
   }
   const suggestions={};
   const compatible=plans.filter(t=>sameDiscipline(t.name,col.name));
   const candidates=compatible.filter(t=>t.type===col.type);
   const fullName=compatible.find(t=>t.name.length>col.name.length)?.name||col.name;
   let selected='';
   if(col.type&&candidates.length===1)selected=candidates[0].id;
   if(col.type&&col.type!=='final'&&!candidates.length){
    const c=subject(fullName,col.type);
    plans.push(c);selected=c.id;
   }
   if(!count&&!['progress','unmarked'].includes(part.kind))selected='';
   columns.push({...col,part,sourceNames,count,selected,suggestions,fullName});
  }
 }
 // Сначала распознаём ведомости и явные экзамены из всего пакета.
 // Один итог связывается ровно с одним видом контроля.
 for(const c of columns.filter(c=>c.type==='final'&&c.count)){
  const matches=plans.filter(t=>['credit','exam','practice'].includes(t.type)&&sameDiscipline(t.name,c.name));
  if(matches.length>1){
   c.ambiguous=true;
   continue;
  }
  if(matches.length===1)c.selected=matches[0].id;
  else{
   const kind=practiceKey(c.name)?'practice':'credit';
   const t=subject(c.fullName,kind);
   plans.push(t);c.selected=t.id;c.guess=true;
  }
 }
 for(const source of columns.filter(c=>c.part.kind==='book')){
  for(const t of plans)if(![...base.subjects,...(base.yearSubjects||[])].includes(t)&&sameDiscipline(source.name,t.name)&&source.name.length>t.name.length)t.name=source.name;
 }
 // Без ведомости состава пустые строки архива требуют ручного подтверждения.
 if(!hasRoster&&!hasCurrent&&parts.some(p=>p.kind==='book')){
  for(const entry of people)if(!columns.some(c=>c.sourceNames.get(entry.s.id)))entry.active=false;
 }
 const originalOrder=new Map(people.map(({s},i)=>[s.id,i]));
 people.sort((x,y)=>Number(x.active)-Number(y.active));
 const subjects=columns.map((c,i)=>{
  const choices={'':'Пропустить'};
  for(const t of plans){
   if(t.type==='annual'&&c.type!=='annual'||c.type==='annual'&&t.type!=='annual')continue;
   choices[t.id]=entryTypes[t.type]+' · '+t.name;
  }
  if(c.type!=='annual')for(const [kind,label] of Object.entries(types)){
   if(!plans.some(t=>t.type===kind&&sameDiscipline(t.name,c.name))){
    const id='add-'+kind;
    choices[id]='Создать · '+label;c.suggestions[id]=subject(c.fullName,kind);
   }
  }
  return '<tr><td title="'+esc(c.part.file)+'">'+esc(c.source)+'<small>'+esc(c.sheet||c.part.file)+'</small></td><td>'+esc(c.name)+(c.ambiguous?'<small class="bad">Несколько вариантов · выберите вручную</small>':c.guess?'<small>Новый столбец · проверьте вид</small>':'')+'</td><td>'+c.count+'</td><td><select aria-label="Столбец '+(i+1)+'" data-map="'+i+'">'+opt(choices,c.selected)+'</select></td></tr>';
 }).join('');
 const rows=people.map(({s,active,old},i)=>'<tr><td>'+esc(s.name)+'</td><td>'+(old?'В проекте':active?'Добавить':'Вне списка')+'</td><td><select data-student="'+i+'" aria-label="'+esc(s.name)+'">'+
  opt({...(old?{}:{skip:'Исключить'}),main:'Общий',individual:'ИУП'},active?(s.individual?'individual':'main'):'skip')+'</select></td></tr>').join('');
 const html='<details '+(people.some(x=>!x.active)?'open':'')+'><summary>Состав группы и ИУП · вне списка '+people.filter(x=>!x.active).length+'</summary><div class="journalTable"><table>'+rows+'</table></div></details>'+
  '<details open><summary>Сопоставление дисциплин</summary><p class="muted tiny">«Итог» направляется в зачёт, экзамен или практику по плану. Если вида контроля ещё нет, проверьте предложенный столбец. Явная оценка экзамена или отдельной ведомости имеет приоритет.</p><div class="journalTable"><table><thead><tr><th>Источник</th><th>Дисциплина</th><th>Оценок</th><th>Столбец в проекте</th></tr></thead><tbody>'+subjects+'</tbody></table></div></details>';
 function preview(){
  const d=structuredClone(base),notes=[...new Set(issues)],seen=new Map(),assign=new Map();
  let changed=0,blocked=false;
  d.students=[];
  people.forEach(({s},i)=>{
   const mode=$('[data-student="'+i+'"]').value;
   if(mode!=='skip')d.students.push({...structuredClone(s),individual:mode==='individual'});
  });
  d.students.sort((s,t)=>originalOrder.get(s.id)-originalOrder.get(t.id));
  const targets=new Map(plans.map(c=>[c.id,c]));
  const orderedSources=columns.map((c,i)=>({c,i})).sort((a,b)=>Number(a.c.type==='final')-Number(b.c.type==='final'));
  const explicit=new Set();
  orderedSources.forEach(({c,i})=>{
   const key=$('[data-map="'+i+'"]').value;
   c.target=null;if(!key)return;
   let t=targets.get(key)||c.suggestions[key];
   const pool=t.type==='annual'?(d.yearSubjects??=[]):d.subjects;
   if(!targets.has(key))t=pool.find(x=>x.type===t.type&&sameDiscipline(t.name,x.name))||t;
   if(!pool.some(x=>x.id===t.id))pool.push(t);
   c.target=t;
   for(const s of d.students){
    const v=c.sourceNames.get(s.id);
    if(!v)continue;
    const label=s.name+' · '+entryTypes[t.type]+' · '+t.name+' — ';
    if(v.startsWith('?')){notes.push(label+'неизвестное значение '+v.slice(1));continue}
    if(!applies(s,t)){notes.push(label+'вне учебного плана');continue}
    const k=s.id+':'+t.id;
    if(c.type==='final'&&explicit.has(k)){
     if(seen.get(k)!==v)notes.push(label+'в «Итог» '+v+', выбран явный результат '+seen.get(k)+'. Чтобы взять итог, пропустите другой источник.');
     continue;
    }
    if(['exam','credit','practice'].includes(c.type))explicit.add(k);
    if(seen.has(k)&&seen.get(k)!==v){
     blocked=true;notes.push(label+'источники расходятся ('+seen.get(k)+' и '+v+'). Пропустите один из столбцов.');continue;
    }
    seen.set(k,v);
    if(assign.has(k))continue;
    assign.set(k,true);
    const dest=t.type==='annual'?(s.yearGrades??={}):s.grades;
    const old=dest[t.id];
    if(old===v)continue;
    if(old){
     notes.push(label+old+' → '+v+(el('replaceMarks').checked?' · заменить':' · оставить прежнюю'));
     if(!el('replaceMarks').checked)continue;
    }
    dest[t.id]=v;changed++;
   }
  });
  return {d,notes,changed,blocked};
 }
 return {html,preview,columns};
}
