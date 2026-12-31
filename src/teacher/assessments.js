// Ведомость Дневник.ру содержит отметки за одну работу, а не оценки за семестр.
function parseAssessment(text,file){
 const {rows}=journalHTML(text);
 const field=key=>rows.find(r=>norm(r[0])===key)?.[1]||'';
 const label=field('тип'),type=norm(label),lesson=field('занятие'),split=lesson.indexOf(',');
 const kind=type==='экзамен'?'Э':/^(?:диф|дифф|дифференцированный)зачет$/.test(type)?'ДЗ':'';
 const name=lesson.slice(split+1).trim(),date=lesson.slice(0,split).trim();
 if(!label||split<1||!name||!rows.some(r=>r[0]==='№'&&norm(r[2])==='оценка'))
  throw Error('Нужна ведомость занятия с группой и столбцом «Оценка».');
 const groups=[];
 let section;
 for(const r of rows){
  const m=r[0]?.match(/^группа\s*:?\s+(.+)$/i);
  if(m){
   section={file,label,name,date,kind,group:m[1].trim(),entries:[]};
   groups.push(section);continue;
  }
  if(!/^\d+$/.test(r[0]))continue;
  if(!section||!r[1])throw Error('Проверьте группу и список студентов.');
  const raw=journalText(r[2]),n=norm(raw),v=['н/а','на','неатт','неаттестован'].includes(n)?'н/а':raw;
  const index=['5','4','3','2','н/а'].indexOf(v);
  section.entries.push({student:r[1],v,index});
 }
 if(!groups.length||groups.some(x=>!x.entries.length))throw Error('Не найдены строки группы.');
 return groups;
}
function assessmentYear(date){
 const words=date.toLowerCase().match(/^\d{1,2}\s+([а-яё]+)\s+(\d{4})/);
 const numeric=date.match(/^\d{1,2}[./-](\d{1,2})[./-](\d{4})/);
 const month=words?'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ').indexOf(words[1])+1:Number(numeric?.[1]);
 if(!(month>=1&&month<=12))return '';
 const year=Number((words||numeric)[2])-Number(month<9);
 return year+'-'+(year+1);
}
async function loadAssessments(files){
 if(!files.length||files.length>80||sum(files.map(f=>f.size))>24e6)throw Error('Выберите до 80 файлов общим размером до 24 МБ.');
 const original=teacherData(),seen=new Set(),list=[],skipped=[];
 for(const file of files){
  try{
   if(file.size>2e6)throw Error('Файл превышает 2 МБ.');
   for(const x of parseAssessment(await file.text(),file.name)){
    const label=x.name+' · '+x.group+' · '+x.date;
    const valid=x.entries.filter(e=>e.index>=0);
    if(!x.kind){
     const reason=norm(x.label)==='зачет'?'Обычный зачёт. Числовые оценки ПА не выставляются.':'Вид работы не поддерживается.';
     skipped.push(label+' — '+reason+' Строк — '+x.entries.length+'.');continue;
    }
    const year=assessmentYear(x.date);
    if(year&&year!==journalYear(original.year)){
     skipped.push(label+' — другой учебный год ('+year+').');continue;
    }
    if(!valid.length){skipped.push(label+' — нет оценок 2–5 или н/а.');continue}
    const key=JSON.stringify([x.kind,norm(x.name),groupKey(x.group),x.date,x.entries.map(e=>[norm(e.student),e.v]).sort()]);
    if(seen.has(key)){skipped.push(label+' — повтор ведомости.');continue}
    seen.add(key);list.push(x);
   }
  }catch(e){skipped.push(file.name+' — '+e.message)}
 }
 if(original!==teacherData())throw Error('Отчёт изменился во время чтения. Загрузите файлы ещё раз.');
 reviewAssessments(original,list,skipped);
}
function reviewAssessments(d,list,skipped){
 const cards=list.map((x,i)=>{
  const choices={skip:'Пропустить',add:'Добавить новую строку'};
  const matches=teacherMatches(d,x,choices);
  const selected=matches.length===1?String(matches[0]):d.rows.length?'skip':'add';
  const hint=matches.length>1?'Несколько совпадений, выберите строку.':!matches.length&&d.rows.length?'Нет точного совпадения. Выберите строку или добавьте новую.':'';
  const entries=x.entries.map((e,j)=>'<label><input type="checkbox" data-entry="'+j+'" '+(e.index<0?'disabled':'checked')+'><span>'+esc(e.student)+'</span><b>'+esc(e.v||'пусто')+'</b></label>').join('');
  return '<section class="assessment" id="exam-'+i+'"><div class="between"><div class="row"><span class="pill">'+x.kind+'</span><strong>'+esc(x.name)+' · '+esc(x.group)+'</strong></div><small>'+esc(x.date)+'</small></div>'+
   '<div class="examGrid"><label class="field">Строка цифрового отчёта<select id="examTarget-'+i+'">'+opt(choices,selected)+'</select></label>'+
   '<div class="examCounts" id="examCounts-'+i+'"></div></div>'+
   (hint?'<p class="tiny muted">'+hint+'</p>':'')+
   '<details><summary>Сверить список · '+x.entries.length+' чел.</summary><small>'+esc(x.file)+' · Снимите отметки у тех, кого нужно исключить. Серые строки в расчёт не входят.</small><div class="examPeople">'+entries+'</div></details>'+
   '<div id="examInfo-'+i+'" class="examInfo"></div>'+
   '<label class="replaceExam" hidden><input type="checkbox" id="examReplace-'+i+'">Заменить прежние результаты ПА</label></section>';
 }).join('');
 const notes=skipped.length?'<details class="examSkipped" open><summary>Пропущено · '+skipped.length+'</summary><ul>'+skipped.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></details>':'';
 const body='<div class="assessmentReview"><p><b>'+esc(d.name||'Преподаватель не указан')+' · '+esc(d.year)+' · '+esc(d.term)+' семестр</b></p>'+
  '<p>Проверьте дату и группу. В файле нет ФИО преподавателя и номера семестра. Загружаются только результаты ПА. Н/А входит в «2, н/а».</p>'+
  notes+(list.length?'<div id="assessmentSummary" role="status"></div>'+cards:'<p>Нет ведомостей для загрузки.</p>')+'</div>';
 modal('Экзамены и дифференцированные зачёты',body,list.length?()=>{
  const result=calculate();
  if(!result.changes.length||result.blocked)throw Error('Проверьте отмеченные строки.');
  const copy=structuredClone(d);
  for(const {key,title,kind,att} of result.changes){
   if(key==='add')copy.rows.push({title,kind,att,plan:null,done:null,size:null,marks:gradeVector()});
   else Object.assign(copy.rows[Number(key)],{kind,att});
  }
  if(!validTeacherReport(copy))throw Error('Проверьте данные. В одном отчёте допускается до 500 строк.');
  closeModal();importTeacher(copy);
  notify('Обновлено строк ПА — '+result.changes.length+'. Ctrl+Z отменяет импорт.');
 }:null,'Применить');
 // При закрытии убираем из DOM поимённые строки, в проекте остаются только суммы.
 el('modal').addEventListener('close',()=>{
  if(!el('modal').open&&$('.assessmentReview')){el('modal').replaceChildren();dialogAction=null}
 },{once:true});
 if(!list.length)return;
 const root=$('.assessmentReview'),accept=$('#modal [data-act="accept"]');
 function calculate(){
  const changes=[],targets=new Set();
  let blocked=false,unchanged=0;
  list.forEach((x,i)=>{
   const card=el('exam-'+i),key=el('examTarget-'+i).value,old=d.rows[key],replace=el('examReplace-'+i);
   const att=gradeVector(),names=new Set();
   let na=0,duplicate=false;
   for(const input of card.querySelectorAll('[data-entry]:checked')){
    const entry=x.entries[input.dataset.entry],name=norm(entry.student);
    if(names.has(name))duplicate=true;
    names.add(name);
    if(entry.index===4)na++;
    att[Math.min(3,entry.index)]++;
   }
   const n=sum(att),title=x.name+', '+x.group,kind=x.kind;
   el('examCounts-'+i).innerHTML=['5','4','3','2, н/а'].map((m,k)=>'<div><small>'+m+'</small><b>'+att[k]+'</b></div>').join('');
   const previous=!!old&&(!!old.kind||!!sum(old.att)),same=previous&&old.kind===kind&&old.att.every((v,k)=>v===att[k]);
   const needConfirm=previous&&!same;
   replace.parentElement.hidden=!needConfirm;
   const messages=['Учтено '+n+' из '+x.entries.length+' · н/а '+na+'.'];
   let error='';
   if(key!=='skip'){
    const id=old?'row:'+key:'new:'+groupKey(x.group)+':'+(practiceKey(x.name)?JSON.stringify(practiceKey(x.name)):subjectKey(x.name)||norm(x.name));
    if(targets.has(id))error='Для одной строки выбрано две ведомости. Пропустите лишнюю.';
    else if(!old&&d.rows.some(r=>norm(r.title)===norm(title)))error='Такая строка уже есть. Выберите её для обновления.';
    else if(duplicate)error='Повтор ФИО. Проверьте список студентов.';
    else if(!n)error='Выберите хотя бы одну оценку.';
    else if(old&&old.size!==null&&n>old.size)error='Оценок больше численности ('+old.size+'). Проверьте список.';
    else if(same){messages.push('ПА уже совпадает.');unchanged++}
    else if(needConfirm&&!replace.checked)error='Подтвердите замену или пропустите ведомость.';
    else changes.push({key,title,kind,att});
    targets.add(id);
    if(needConfirm)messages.push('В отчёте было '+old.kind+' · '+old.att.join(' / ')+'.');
    if(!old)messages.push('Для новой строки понадобятся часы и данные семестра.');
    if(old&&old.size>n)messages.push('В группе '+old.size+' чел. Проверьте разницу.');
   }else messages.push('Пропускается.');
   if(error)blocked=true;
   const info=el('examInfo-'+i);
   info.classList.toggle('bad',!!error);info.textContent=[...messages,error].join(' ');
  });
  el('assessmentSummary').textContent='Ведомостей · '+list.length+'     К загрузке · '+changes.length+'     Совпадают · '+unchanged;
  accept.disabled=blocked||!changes.length;
  return {changes,blocked};
 }
 root.onchange=e=>{
  if(e.target.matches('select,[data-entry]'))e.target.closest('.assessment').querySelector('.replaceExam input').checked=false;
  calculate();
 };
 calculate();
}
