function fromSummary(rows,filename='',includeHidden=false){
 const h=rows.findIndex(a=>a.some(x=>norm(x).includes('семестровыеоценки'))||a.some(x=>norm(x)==='поведение')&&a.some(x=>norm(x)==='фио'));
 if(h<0)return null;
 const top=rows[h],sub=rows[h+1],names=rows[h+2];
 const end=top.findIndex(v=>norm(v)==='поведение');
 if(end<2||!sub||!names)throw Error('Не распознана шапка сводной ведомости.');
 let d=blank(),mapping=[],kind='sem',exam=false;rows.omitted=[];
 for(let j=2;j<end;j++){
  const t=norm(top[j]),key=norm(sub[j]);
  if(t.includes('промежут'))exam=true;
  if(t.includes('курс'))kind='course';
  else if(key&&exam)kind=typeOf(key);
  let title=names[j]||(t.includes('курс')?'Курсовая работа':'');
  if(!title)continue;
  if(rows.hidden?.has(j)){
   const active=rows.slice(h+3).some(r=>/^\d+$/.test(r[0])&&r[1]&&r[j]&&!['н/а','—','-'].includes(norm(r[j])));
   if(!active){rows.omitted.push(col(j)+' · '+title);if(!includeHidden)continue}
  }
  const c=subject(title,kind);
  mapping.push([j,c]);d.subjects.push(c);
 }
 let iu=false,prev=0;
 for(let i=h+3;i<rows.length;i++){
  const row=rows[i];
  if(/индивидуальн|\bИУП/i.test(row.slice(0,2).join(' '))&&!/^\d+$/.test(row[0])){iu=true;continue}
  if(!/^\d+$/.test(row[0])||!row[1])continue;
  if(+row[0]<=prev)iu=true;prev=+row[0];
  const s=person(row[1],iu);
  try{
   for(let [j,c] of mapping)s.grades[c.id]=normalize(row[j],'grade');
   s.behavior=normalize(row[end],'behavior');s.effort=normalize(row[end+1],'effort');
   s.hours.base=range(4).map(j=>normalize(row[end+2+j],'hour'));
  }catch(e){throw Error('Строка '+(i+1)+'. '+e.message)}
  d.students.push(s);
 }
 if(!d.subjects.length||!d.students.length)throw Error('В сводной не найдено оценочных столбцов или студентов.');
 const m=d.meta,head=rows.slice(0,h).flat().join(' '),match=head.match(/(\d+)\s+курса\s+(?:специальности|отделения)\s+(.+?)\s+за\s+(II|I|1|2)\s+семестр\s+(\d{4})\s*[-–/]\s*(\d{4})/i);
 if(match){m.course=match[1];m.specialty=match[2];m.term=/II|2/i.test(match[3])?'2':'1';m.year=match[4]+'-'+match[5]}
 m.group=(head.match(/групп[ыа]\s+([0-9]+\s*[а-яёa-z]+\d*)/i)?.[1]||filename.match(/(\d)\s*([а-яё]{2,6}\d*)(?=[\s._-]|$)/i)?.slice(1).join(' ')||'').toUpperCase();
 m.director=(rows[1]?.[0]||'').replace(/^.*директор[\s_]+/i,'').trim();
 for(let a of rows){
  if(/классный руководитель/i.test(a[0]||a[1]))m.teacher=a[2]||'';
  if(/зав.*отделением/i.test(a[0])){m.department=a[0];m.head=a[2]||''}
 }
 return d;
}
function tableImport(rows){
 let h=rows[0];if(!h)return null;
 const ni=h.findIndex(v=>['фио','фиостудента'].includes(norm(v)));if(ni<0)return null;
 let d=blank(),fields=[];
 h.forEach((v,j)=>{
  if(j===ni||!v||/^(№|номер)/i.test(v))return;
  let k=norm(v),a=absLabels.findIndex(t=>norm(t)===k);
  if(['план','иуп','учебныйплан'].includes(k))fields.push([j,'plan']);
  else if(a!==-1)fields.push([j,'hour',a]);
  else if(['поведение','прилежание'].includes(k))fields.push([j,k==='поведение'?'behavior':'effort']);
  else if(k!=='итого'){
   const [label,...rest]=v.split(':'),c=subject(rest.length?rest.join(':').trim():label,rest.length?typeOf(label):'sem');
   d.subjects.push(c);fields.push([j,'grade',c.id]);
  }
 });
 for(let [i,row] of rows.entries()){
  if(!i||!row[ni])continue;let s=person(row[ni]);s.hours.base=['','','',''];
  try{for(let [j,k,id] of fields){let v=normalize(row[j],k);if(k==='plan')s.individual=v==='ИУП';else if(k==='grade')s.grades[id]=v;else if(k==='hour')s.hours.base[id]=v;else s[k]=v}}
  catch(e){throw Error('Строка '+(i+1)+'. '+e.message)}
  d.students.push(s);
 }
 return d;
}
function fileSelect(accept,fn){
 let f=el('file');f.accept=accept;f.value='';f.onchange=async()=>{try{if(f.files.length)await fn(f.files[0])}catch(e){fail(e)}};f.click();
}
const tabFiles='.xlsx,.xlsm,.tsv,.csv,.txt';
async function loadTable(f,mode){
 if(f.size>20e6)throw Error('Выберите файл меньше 20 МБ.');
 let buf=await f.arrayBuffer(),sheets;
 if(/\.xls[mx]$/i.test(f.name))sheets=await readWorkbook(buf);
 else{let t=decoder.decode(buf);if(t.includes('\uFFFD'))t=new TextDecoder('windows-1251').decode(buf);sheets=[{name:f.name,rows:parseText(t)}]}
 if(mode==='summary'&&sheets.some(s=>journalSheet(s)))return reviewJournalFiles([f]);
 if(mode==='summary'&&sheets.some(s=>teacherSheet(s)))return loadTeacherFile(f);
 if(sheets.length===2&&sheets[0].name==='Сводная 1'&&sheets[1].name==='Сводная 2'){
  const [a,b]=sheets, width=Math.max(...a.rows.map(r=>r.length));
  sheets=[{name:'Сводная',rows:a.rows.map((r,i)=>Array.from({length:width},(_,j)=>r[j]||'').concat(b.rows[i]||[]))}];
 }
 let includeHidden=false,index=Math.max(0,sheets.findIndex(s=>norm(s.name)==='сводная'));
 function show(){
  let rows=sheets[index].rows,result=null,error='',message='',subs=mode==='subjects';
  try{
   if(mode==='summary'||subs){
    result=fromSummary(rows,f.name,includeHidden);
    if(!result&&subs)result={subjects:importRows(rows,true,'sem')};
    if(!result)result=tableImport(rows);
    if(!result||!subs&&!result.students.length)throw Error('Нужна сводная ведомость или таблица с заголовком ФИО. Для простого списка используйте «Студенты».');
    message='Дисциплин и видов контроля — '+result.subjects.length;
    if(!subs){
     message+=' · студентов — '+result.students.length+' · ИУП — '+result.students.filter(s=>s.individual).length;
     let prev=P;
     try{P=result;message+=' · расчётный ПУ — '+stats().pu+' · пустых оценок — '+gaps().length}finally{P=prev}
     const record=rows.find(r=>r.some(x=>x==='ПУ'));
     if(record){const raw=record[record.indexOf('ПУ')+2];if(raw!=null&&isFinite(parseFloat(raw)))message+=' · ПУ в книге — '+Math.round(parseFloat(raw))+'%'}
    }
   }else if(mode==='students')message='Студентов — '+importRows(rows,false,false).length;
   else message='Данные будут вставлены с выбранной ячейки.';
  }catch(e){error=e.message}
  let preview=rows.slice(0,9).map(r=>'<tr>'+Array.from(r.slice(0,14),v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
  modal('Импорт данных','<label class="field">Лист<select id="sheet">'+opt(sheets.map(s=>s.name),index)+'</select></label>'+(rows.omitted?.length?'<div class="notice warn">Скрытые предметы без оценок 2–5 и зачётов<br>'+rows.omitted.map(esc).join('<br>')+'<br><label><input id="hiddenSubjects" type="checkbox" '+(includeHidden?'checked':'')+'>Добавить эти предметы в учебный план</label></div>':'')+'<p class="'+(error?'bad':'ok')+'">'+esc(error||message)+'</p><div class="preview"><table>'+preview+'</table></div>'+(mode==='summary'&&!error?'<hr><label class="field">Группа<input id="importGroup" value="'+esc(result.meta.group)+'"></label><p>Импорт заменит группу, цифровой отчёт сохранится. Предыдущее состояние можно вернуть через Ctrl+Z. Читаются сохранённые значения ячеек.</p>':subs?'<p>Новые столбцы дополнят текущий план. Повторы с тем же видом и планом будут пропущены.</p>':''),error?null:()=>{
   if(mode==='summary'){result.meta.group=el('importGroup').value.trim();if(P.digital)result.digital=structuredClone(P.digital);replaceProject(result);notify('Ведомость загружена. Проверьте реквизиты в настройках.')}
   else if(subs)addRows(result.subjects.map(c=>[c.name,c.type,c.plan]),true,'sem');
   else if(mode==='students')addRows(rows,false,false);
   else applyBlock(rows);
   closeModal();
  },'Загрузить');
  if(el('hiddenSubjects'))el('hiddenSubjects').onchange=e=>{includeHidden=e.target.checked;show()};el('sheet').onchange=e=>{index=+e.target.value;includeHidden=false;show()};
 }show();
}
function importMenu(){
 modal('Загрузить данные','<p>Дневник.ру, Excel XLSX, XLSM, CSV, TSV или TXT. Файлы обрабатываются на этом компьютере.</p><div class="choices">'+btn('journal','Электронный журнал · XLS, XLSX, ZIP','book')+btn('teacherSubjects','Преподавателю по предмету · XLS','chart')+btn('load:summary','Сводная ведомость или таблица с ФИО','grid')+btn('load:students','Добавить список студентов','people')+btn('load:subjects','Добавить предметы и курсовые','book')+btn('load:block','Вставить файл в выбранную ячейку','paste')+'</div><hr>'+btn('template','Шаблон таблицы XLSX','down','light')+' '+btn('subTemplate','Шаблон плана XLSX','down','light'));
}
