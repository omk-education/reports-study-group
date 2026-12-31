// Один отчёт ЦМК за семестр может содержать несколько дисциплин и групп.
function newDigital(){
 const now=new Date(),start=now.getFullYear()-Number(now.getMonth()<7);
 return {name:'',caption:'',year:start+'-'+(start+1),term:now.getMonth()<7?'2':'1',rows:[]};
}
const teacherSheet=s=>/отч[её]т.*комиссии/i.test(s.rows[0]?.[0])&&/преподавателя/i.test(s.rows[3]?.[0]);
const teachNumber=v=>v==null||v===''?null:Number(v);
const gradeVector=()=>[0,0,0,0];
function countMark(v){return Number.isSafeInteger(v)&&v>=0&&v<=999999}
function validTeacherReport(data){
 const vector=a=>Array.isArray(a)&&a.length===4&&a.every(countMark);
 return !!data&&['name','caption','year','term'].every(k=>typeof data[k]==='string')&&
  ['1','2'].includes(data.term)&&Array.isArray(data.rows)&&data.rows.length<=500&&
  data.rows.every(r=>r&&typeof r.title==='string'&&typeof r.kind==='string'&&
   [r.plan,r.done,r.size].every(x=>x===null||countMark(x))&&vector(r.marks)&&vector(r.att));
}
function lessonProblem(r){
 if(!r.title.trim())return 'Заполните название дисциплины и группу.';
 if(r.kind&&sum(r.att)&&!sum(r.marks)&&r.plan===null&&r.done===null)return 'Только аттестация. Добавьте часы, численность и оценки за семестр.';
 if(r.plan===null||r.done===null)return 'Укажите часы по плану и фактически.';
 if(!r.size||sum(r.marks)!==r.size)return 'Сумма семестровых оценок должна совпасть с численностью.';
 if(!r.kind&&sum(r.att))return 'Заполните вид аттестации.';
 if(r.kind&&!sum(r.att))return 'Заполните результаты аттестации.';
 if(sum(r.att)>r.size)return 'Аттестованных больше, чем студентов.';
 return '';
}
function vectorStats(a){
 const n=sum(a);
 if(!n)return [];
 return [...a.map(v=>100*v/n),100*(n-a[3])/n,100*(a[0]+a[1])/n,(5*a[0]+4*a[1]+3*a[2]+2*a[3])/n];
}
function overallStats(rows,key){
 const data=rows.map(r=>vectorStats(r[key])).filter(s=>s.length);
 return data.length?range(7).map(i=>sum(data.map(s=>s[i]))/data.length):[];
}
const percentTeacher=x=>x==null?'—':Math.round(x)+'%';
const teacherData=()=>P.digital;
function storeTeacher(d,refresh=true){
 if(!validTeacherReport(d))throw Error('Проверьте значения отчёта. Часы и количество оценок должны быть целыми неотрицательными числами.');
 change(()=>P.digital=d,refresh);
}
function showTeacher(){
 const d=teacherData(),rows=d.rows,stats=overallStats(rows,'marks');
 const field=(k,title,placeholder)=>'<label class="field">'+title+(k==='term'?'<select data-digital="'+k+'">'+opt({1:'I',2:'II'},d.term)+'</select>':'<input data-digital="'+k+'" placeholder="'+placeholder+'" value="'+esc(d[k])+'">')+'</label>';
 const details=rows.filter(lessonProblem).length;
 const preview=rows.map((r,i)=>{
  const stat=vectorStats(r.marks),err=lessonProblem(r);
  return '<tr data-order="lesson-'+i+'"><td><div class="serial">'+grip('lessons',{name:r.title})+(i+1)+'</div></td><td><button class="flat titleLink" data-act="teacherRow:'+i+'">'+esc(r.title)+'</button>'+(err?'<small class="bad">'+esc(err)+'</small>':'')+'</td>'+
  [r.plan??'—',r.done??'—',r.size??'—',...(r.size===null&&!sum(r.marks)?range(4).map(()=>'—'):r.marks),percentTeacher(stat[4]),percentTeacher(stat[5]),stat[6]?.toFixed(1).replace('.',',')??'—',r.kind||'—',r.kind?r.att.join(' / '):'—'].map(x=>'<td>'+esc(x)+'</td>').join('')+
  '<td>'+btn('removeLesson:'+i,'','trash','flat','Удалить строку')+'</td></tr>';
 }).join('');
 el('content').innerHTML='<div class="teacher"><section class="box pad"><h2>Преподаватель и период</h2><div class="fields">'+
  field('name','Преподаватель','Фамилия И.О.')+field('caption','Цикловая методическая комиссия','Преподавателей дисциплин…')+
  field('year','Учебный год','2026-2027')+field('term','Семестр','')+'</div></section>'+
  (details&&rows.some(r=>r.kind&&sum(r.att))?'<div class="between notice"><span>Аттестация загружена. Для итогового отчёта проверьте данные семестра и часы.</span>'+btn('teacherDraft','Черновик XLSX','down')+'</div>':'')+
  '<div class="box"><div class="between tools"><div class="actions">'+btn('teacherRow','Добавить строку','plus','light')+btn('teacherSubjects','По предмету · XLS','up')+btn('assessments','Экзамены и дифзачёты · XLS','up')+btn('teacherGroup','Из группы · JSON','people')+'</div><div class="actions">'+btn('undo','','undo','flat','Отменить')+btn('redo','','redo','flat','Повторить')+'</div></div>'+
  (rows.length?'<div class="lessonTable"><table><thead><tr>'+['№','Дисциплина и группа','План','Факт','Чел.','5','4','3','2, н/а','ПУ','КПУ','С/А','ПА','5 / 4 / 3 / 2, н/а',''].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+preview+'</tbody></table></div>'+
   '<div class="between pad"><b>Строк · '+rows.length+'　 Часов · '+sum(rows.map(r=>r.done))+' из '+sum(rows.map(r=>r.plan))+'</b><span>'+(details?'<span class="bad">Проверить строк — '+details+'</span>':'ПУ '+percentTeacher(stats[4])+'　 КПУ '+percentTeacher(stats[5]))+'</span></div>':
   '<div class="empty"><div class="tile">'+icon('chart')+'</div><h2>Дисциплины и группы</h2><p>Добавьте строку вручную, загрузите выгрузки Дневник.ру или выберите проект группы. Для продолжения готового отчёта используйте «Открыть XLSX».</p></div>')+
   '</div><p class="muted tiny">Перетащите строку за маркер слева или нажмите название для изменения часов и оценок. Итоги по дисциплинам усредняются на расчётном листе. Для обновления оценок из группы повторите импорт.</p></div>';
 $('[data-act=teacherExcel]').disabled=!rows.length||!!details;
 $$('[data-digital]').forEach(x=>x.onchange=()=>{
  const copy=structuredClone(teacherData());
  copy[x.dataset.digital]=x.value.trim();storeTeacher(copy,false);
 });
}
function teacherEdit(index){
 const d=structuredClone(teacherData());
 const row=d.rows[index]||{title:'',kind:'',plan:null,done:null,size:null,marks:gradeVector(),att:gradeVector()};
 const input=(key,title,val,type='number')=>'<label class="field">'+title+'<input id="tr-'+key+'" type="'+type+'" min="0" max="999999" value="'+esc(val??'')+'"></label>';
 const vector=key=>'<div class="teacherVector">'+['5','4','3','2, н/а'].map((m,i)=>input(key+i,m,key==='marks'&&row.kind&&!sum(row.marks)&&row.size===null?'':row[key][i])).join('')+'</div>';
 modal('Дисциплина и группа',input('title','Название, курс и группа',row.title,'text')+
 '<div class="teacherVector">'+input('plan','Часов по плану',row.plan)+input('done','Проведено',row.done)+input('size','Студентов',row.size)+'</div><h3>Семестровые оценки</h3>'+vector('marks')+
 input('kind','Вид аттестации · Э, ДЗ, КР или пусто',row.kind,'text')+vector('att')+'<p class="muted" id="lessonHint"></p>',()=>{
  const r=read();
  if(!r.title)throw Error('Нужны название и группа.');
  if(index===undefined)d.rows.push(r);else d.rows[index]=r;
  storeTeacher(d);closeModal();
 },'Сохранить строку');
 function read(){
  const raw=k=>el('tr-'+k).value.trim(),num=k=>teachNumber(raw(k));
  return {title:raw('title'),plan:num('plan'),done:num('done'),size:num('size'),kind:raw('kind'),
   marks:range(4).map(i=>num('marks'+i)??0),att:range(4).map(i=>num('att'+i)??0)};
 }
 const hint=()=>{const r=read();el('lessonHint').textContent='Оценок за семестр — '+sum(r.marks)+', по аттестации — '+sum(r.att)+'. '+lessonProblem(r)};
 el('modal').querySelectorAll('input').forEach(x=>x.oninput=hint);hint();
}
function removeLesson(i){
 const d=structuredClone(teacherData());
 ask('Удалить строку?',d.rows[i].title,()=>{d.rows.splice(i,1);storeTeacher(d)},'Удалить');
}
function teacherFromWorkbook(sheets){
 const candidates=sheets.filter(teacherSheet);
 const source=candidates.find(s=>!/печать/i.test(s.name))||candidates[0];
 if(!source)throw Error('Нужен цифровой отчёт преподавателя по форме ЦМК.');
 const rows=source.rows,period=journalText(rows[1]?.[0]);
 const d={name:rows[7]?.[0]||'',caption:rows[0][7]||'',year:journalYear(period.match(/\d{4}\s*[/-]\s*\d{4}/)?.[0]),term:period.match(/([12])\s*сем/i)?.[1],rows:[]};
 for(const r of rows.slice(8)){
  if(/^итого(?:$|[\s:])/i.test(r[0]))break;
  if(!r[0])continue;
  const grades=start=>range(4).map(i=>Number(r[start+2*i]||0));
  d.rows.push({title:r[0],plan:teachNumber(r[1]),done:teachNumber(r[2]),size:teachNumber(r[4]),marks:grades(5),kind:r[16]||'',att:grades(17)});
 }
 if(!d.rows.length||!d.year||!validTeacherReport(d))throw Error('Проверьте период и строки дисциплин в файле.');
 return d;
}
function importTeacher(d){
 const box=$('.lessonTable'),pos=[box?.scrollLeft||0,box?.scrollTop||0];
 storeTeacher(d);
 $('.lessonTable')?.scrollTo(...pos);
 notify('Цифровой отчёт обновлён · строк '+d.rows.length);
}
async function loadTeacherFile(f){
 if(f.size>20e6)throw Error('Выберите файл меньше 20 МБ.');
 const d=teacherFromWorkbook(await readWorkbook(await f.arrayBuffer()));
 ask('Открыть цифровой отчёт?',d.name+' · '+d.year+' · строк '+d.rows.length+'. Часов по плану — '+sum(d.rows.map(r=>r.plan))+'. Будет заменён только цифровой отчёт. Проценты пересчитаются из чисел.',
  ()=>{importTeacher(d)},'Открыть отчёт');
}
function subjectTotals(text){
 const {rows,clean}=journalHTML(text);
 const title=clean(text.match(/<h5\b[^>]*>([\s\S]*?)<\/h5>/i)?.[1]||'');
 const parts=title.match(/^(.+?),\s*(\d{4}\s*[-/]\s*\d{4})\s+учебный год,\s*(.+?),\s*([12])\s*(?:-й\s*)?семестр/i);
 if(!parts||!rows[1]?.some(v=>v==='Н/А'))throw Error('Выберите выгрузку «Преподавателю по предмету» за семестр.');
 const list=[];
 for(const a of rows.slice(2)){
  if(a.length<16||!a[0]||!/сем/i.test(a[1]))continue;
  const numbers=a.slice(2,12).map(x=>Number(x));
  if(!numbers.every(countMark)||sum(numbers.slice(1))!==numbers[0])throw Error('Проверьте распределение оценок в группе '+a[0]+'.');
  const [size,five,four,three,two,na,free,pass,fail,empty]=numbers;
  list.push({teacher:parts[1],year:journalYear(parts[2]),term:parts[4],name:parts[3],group:a[0],size,marks:[five,four,three,two+na],na,free,pass,fail,empty});
 }
 if(!list.length)throw Error('Нет данных по семестру.');
 return list;
}
function teacherShort(full){
 const [family,...parts]=journalText(full).split(' ');
 return family+' '+parts.map(s=>s[0]+'.').join('');
}
async function loadTeacherSubjects(files){
 const list=[];
 if(files.length&&files[0].size<=2e6&&/examWorkExcelExport/i.test(files[0].name))return loadAssessments(files);
 for(const f of files){
  if(f.size>2e6)throw Error('Слишком большой файл XLS.');
  try{list.push(...subjectTotals(await f.text()))}catch(e){throw Error(f.name+' — '+e.message)}
 }
 const first=list[0];
 if(list.some(x=>x.year!==first.year||x.term!==first.term||norm(x.teacher)!==norm(first.teacher)))throw Error('Выберите файлы одного преподавателя за один семестр.');
 const choices=[...new Map(list.map(r=>[JSON.stringify(r),r])).values()];
 const d=structuredClone(teacherData());
 if(d.rows.length&&(journalYear(d.year)!==first.year||d.term!==first.term))throw Error('Период выгрузки отличается от открытого цифрового отчёта.');
 if(d.name&&nameKey(d.name)!==nameKey(first.teacher))throw Error('В открытом отчёте другой преподаватель. Проверьте ФИО.');
 d.year=first.year;d.term=first.term;d.name||=teacherShort(first.teacher);
 reviewTeacherRows(d,choices);
}
// При загрузке семестра и ПА сокращение может быть в любой из двух ведомостей.
function teacherMatches(d,x,options){
 const clean=n=>journalText(n).replace(/^(?:огсэ|ен|оп|уд|мдк|сг|од|оод|опц)\.?\s*\d+(?:\.\d+)*\s+/i,'');
 function shortened(a,b){
  const words=clean(a).toLowerCase().split(/\s+/),short=clean(b).toLowerCase().replace(/\./g,'').split(/\s+/);
  return words.length>=2&&norm(clean(b))===norm(words.map(w=>w[0]).join(''))||
   short.length===words.length&&short.every((t,j)=>t&&words[j].startsWith(t));
 }
 return d.rows.flatMap((r,k)=>{
  const split=r.title.lastIndexOf(',');
  if(split>=0&&groupKey(r.title.slice(split+1))!==groupKey(x.group))return [];
  options[k]=r.title;
  if(split<0)return [];
  const name=r.title.slice(0,split);
  if(sameDiscipline(name,x.name))return [k];
  if(practiceKey(name)||practiceKey(x.name)||clean(name)!==name&&clean(x.name)!==x.name)return [];
  return shortened(name,x.name)||shortened(x.name,name)?[k]:[];
 });
}
function reviewTeacherRows(d,choices,manual=false,demo=false){
 const actions={skip:'Пропустить',add:'Добавить строку'};
 const content=choices.map((x,i)=>{
  const options={...actions};
  const candidates=teacherMatches(d,x,options);
  const selected=manual?'skip':candidates.length===1?String(candidates[0]):candidates.length?'skip':'add';
  return '<section class="subjectReview"><strong>'+esc(x.name)+' · '+esc(x.group)+'</strong><p>Студентов — '+x.size+' · оценки 5 / 4 / 3 / 2, н/а — '+x.marks.join(' / ')+'.'+
   (x.att?' '+esc(x.kind)+' — '+x.att.join(' / ')+'.':'')+'</p>'+
   (x.free+x.pass+x.fail+x.empty?'<p class="bad">Без числовой оценки · освобождены или н/у — '+x.free+', зачётов — '+x.pass+', незачётов — '+x.fail+', пусто — '+x.empty+'. Нужна ручная сверка.</p>':'')+
   '<label class="field">Действие<select id="action-'+i+'">'+opt(options,selected)+'</select></label>'+
   (x.na?'<label class="row">Исключить из Н/А после сверки<input type="number" min="0" max="'+x.na+'" value="0" id="omit-'+i+'"> из '+x.na+'</label>':'')+
   '<p class="muted" id="compare-'+i+'"></p></section>';
 }).join('');
 const values=i=>{
  const x=choices[i],omit=Number(el('omit-'+i)?.value||0),key=el('action-'+i).value;
  const marks=[...x.marks];marks[3]-=omit;
  return {key,omit,marks,size:x.size-omit,old:d.rows[key]};
 };
 modal('Сверка дисциплин · '+d.year+' · '+d.term+' семестр',
 (manual&&demo?'<div class="notice warn">Выбрана учебная группа с вымышленными данными.</div>':'')+'<p>'+esc(d.name||'Укажите преподавателя в отчёте')+'. Выберите строку для обновления или добавьте новую. Существующие часы и названия сохраняются. Н/А входит в «2, н/а».</p>'+content,()=>{
  const keys=new Set(),copy=structuredClone(d);
  for(const [i,x] of choices.entries()){
   const {key,omit,marks,size,old}=values(i);
   if(key==='skip')continue;
   if(!countMark(omit)||omit>x.na)throw Error('Проверьте исключения Н/А.');
   const title=x.name+', '+x.group;
   const unique=key==='add'?norm(title):key;
   if(keys.has(unique)||key==='add'&&copy.rows.some(r=>norm(r.title)===norm(title)))throw Error('Строка повторяется. Выберите обновление или пропуск.');
   keys.add(unique);
   const updated={...(old||{title,plan:null,done:null,kind:'',att:gradeVector()}),marks,size};
   if(x.att)Object.assign(updated,{kind:x.kind,att:x.att});
   if(old)copy.rows[key]=updated;else copy.rows.push(updated);
  }
  if(!keys.size)throw Error('Выберите хотя бы одну строку.');
  closeModal();importTeacher(copy);
 },'Применить');
 function compare(i){
  const {key,old,size,marks}=values(i);
  el('compare-'+i).textContent=key==='skip'?'':(old?'Сейчас — '+old.size+' чел., '+old.marks.join(' / ')+'. ':'')+'После импорта — '+size+' чел., '+marks.join(' / ')+'.';
 }
 choices.forEach((x,i)=>{
  el('action-'+i).onchange=()=>compare(i);
  if(x.na)el('omit-'+i).oninput=()=>compare(i);
  compare(i);
 });
}
