function navigate(to){page=to;query='';filter='all';render();window.scrollTo(0,0)}

function inputDialog(title,label,fn,value='',extra=''){
 modal(title,'<label class="field">'+esc(label)+'<input id="single" value="'+esc(value)+'"></label>'+extra,()=>{
  const v=el('single').value.trim();if(!v)throw Error('Заполните поле.');fn(v);closeModal();
 });el('single').focus();el('single').select();
}
async function run(action){
 const [a,k]=action.split(':'),s=P.students.find(s=>s.id===k),c=P.subjects.find(c=>c.id===k);
 switch(a){
 case 'column':pickRows(+k);break;
 case 'pickMode':{
  const mode=el('pickMode'),on=mode.getAttribute('aria-pressed')!=='true';
  mode.setAttribute('aria-pressed',String(on));
  if(on){selection=null;paintSelection();el('cellContext').textContent='Выберите студентов в одном столбце, затем нажмите оценку'}
  break}
 case 'stamp':stamp(+k);break;
 case 'menu':{if(innerWidth>1050){document.body.classList.toggle('wideMode');zoomPreview();break}let div=document.createElement('div');div.className='shade';document.body.append(div);el('side').classList.add('show');div.onclick=()=>{div.remove();el('side').classList.remove('show')};break}
 case 'nav':navigate(k);break;
 case 'close':closeModal();break;
 case 'accept':if(dialogAction)await dialogAction();break;
 case 'undo':back(false);break;
 case 'redo':back(true);break;
 case 'reset':filter='all';query='';render();break;
 case 'planScope':planScope=k;showSubjects();updateState();break;
 case 'view':view=k;render();break;
 case 'new':{
  modal('Новый проект','<p>Текущая группа будет заменена. Сохраните её в JSON, если нужно вернуться к ней позже.</p><div class="fields"><label class="field">Группа<input id="newName" placeholder="Например, 2 ИС"></label><label class="field">Семестр<select id="newTerm">'+opt({1:'I',2:'II'},blank().meta.term)+'</select></label></div>'+(starterPlans.length?'<hr><label class="field">Готовый учебный план<select id="starter">'+opt(['Чистый проект',...starterPlans.map(t=>t.group+' · '+t.year+' · '+(t.term==='2'?'II':'I')+' семестр')],0)+'</select></label>':'')+'<p><label><input id="reuse" type="checkbox">Перенести учебный план и реквизиты</label></p><label><input id="same" type="checkbox">Перенести студентов без оценок и пропусков</label>'+(P.digital?'<p><label><input id="keepTeacher" type="checkbox" checked>Перенести цифровой отчёт преподавателя</label></p>':''),()=>{
   const d=blank();if(el('reuse').checked){d.subjects=structuredClone(P.subjects);for(let key of ['year','specialty','college','director','department','teacher','head','genitive','leader','course','pages','include',...range(6).map(i=>'rate'+i)])d.meta[key]=P.meta[key]}
   if(+el('starter')?.value>0){
    const src=starterPlans[+el('starter').value-1];
    d.subjects=src.subjects.map(c=>subject(c.name,c.type,c.plan));
    d.meta.specialty=src.specialty;d.meta.course=src.course;d.meta.year=src.year;
   }
   if(el('keepTeacher')?.checked)d.digital=structuredClone(P.digital);
   if(el('same').checked)d.students=ordered().map(x=>person(x.name,x.individual));
   d.meta.group=el('newName').value.trim();d.meta.course=d.meta.group.match(/^\d+/)?.[0]||d.meta.course;d.meta.term=el('newTerm').value;closeModal();replaceProject(d,'settings');
  },'Создать');
  if(el('starter'))el('starter').onchange=()=>{
   let item=starterPlans[+el('starter').value-1];
   el('reuse').disabled=!!item;
   if(item){el('reuse').checked=false;el('newName').value=item.group;el('newTerm').value=item.term}
   else{el('newName').value='';el('newTerm').value=blank().meta.term}
  };
  el('newName').focus();break}
 case 'demo':ask('Учебный пример','Заменить текущий проект вымышленными данными?',()=>replaceProject(example()),'Открыть');break;
 case 'save':download(new Blob([JSON.stringify(P,null,2)],{type:'application/json'}),'Проект '+suffix()+'.json');dirty=false;updateState();notify('Проект выгружен в JSON');break;
 case 'open':fileSelect('.json',async f=>{
  if(f.size>20e6)throw Error('Слишком большой файл.');
  let d=validate(JSON.parse(await f.text()));ask('Открыть проект','Заменить текущие данные проектом «'+d.meta.group+'»? Студентов — '+d.students.length+', дисциплин — '+d.subjects.length+'.',()=>replaceProject(d),'Открыть');
 });break;
 case 'import':importMenu();break;
 case 'journal':chooseJournals();break;
 case 'loadTeacher':fileSelect('.xlsx',loadTeacherFile);break;
 case 'teacherSubjects':selectLocalFiles('.xls',loadTeacherSubjects);break;
 case 'teacherRow':teacherEdit(k);break;
 case 'removeLesson':removeLesson(k);break;
 case 'teacherGroup':teacherFromGroup();break;
 case 'teacherExcel':teacherExcel();break;
 case 'load':case 'subImport':closeModal();fileSelect(k==='summary'?tabFiles+',.xls,.zip':tabFiles,f=>/\.(xls|zip)$/i.test(f.name)?reviewJournalFiles([f]):loadTable(f,k||'subjects'));break;
 case 'pasteNames':case 'addPerson':rosterPanel(a==='pasteNames');break;
 case 'addRoster':commitRoster();break;
 case 'hideRoster':el('rosterPanel').replaceChildren();break;
 case 'pasteSubjects':pasteDialog('subjects');break;
 case 'paste':pasteDialog('data');break;
 case 'copy':{const t=clipText();if(!t)throw Error('Нет данных для копирования.');try{await navigator.clipboard.writeText(t);notify('Данные скопированы')}catch{modal('Копирование','<p>Нажмите Ctrl+C для копирования.</p><textarea id="bulk" readonly>'+esc(t)+'</textarea>');el('bulk').select()}break}
 case 'fill':if(!selection)throw Error('Выделите ячейку или диапазон.');inputDialog('Заполнить выделение','Значение для всех выделенных ячеек',v=>applyBlock([[v]],true));break;
 case 'delStudent':{
  const cell=$('[data-order="'+s.id+'"] td:last-child');
  cell.innerHTML=btn('confirmDelete:'+s.id,'Удалить','','bad','Удалить студента и его данные')+btn('cancelDelete:'+s.id,'','close','flat','Отмена');
  break}
 case 'cancelDelete':drawTable(true);break;
 case 'confirmDelete':change(()=>P.students=P.students.filter(x=>x!==s));notify('Студент удалён · Ctrl+Z восстанавливает все данные');break;
 case 'sort':change(()=>P.students.sort((a,b)=>a.name.localeCompare(b.name,'ru')));break;
 case 'addSubject':inputDialog('Новая дисциплина','Название предмета или курсовой работы',v=>change(()=>P.subjects.push(subject(v,el('type').value,el('plan').value))),'','<div class="fields"><label class="field">Вид контроля<select id="type">'+opt(types,k||'sem')+'</select></label><label class="field">План<select id="plan">'+opt(plans,planScope)+'</select></label></div>');break;
 case 'cloneSub':change(()=>P.subjects.push(subject(c.name,c.type==='sem'?'exam':c.type,c.plan)));break;
 case 'delSub':ask('Удалить дисциплину?',c.name+' и все оценки по этому столбцу будут удалены.',()=>change(()=>{P.subjects=P.subjects.filter(x=>x!==c);P.students.forEach(s=>delete s.grades[c.id])}),'Удалить');break;

 case 'subExport':case 'subTemplate':case 'template':template(a);break;
 case 'effort':ask('Предложить прилежание','Заполнить пустые ячейки по пропускам без причины? 0–4 ч → 5, 5–10 ч → 4, 11–36 ч → 3, свыше 36 ч → 2. Проверьте результат.',()=>change(()=>P.students.forEach(s=>{let n=hour(s,3);if(!s.effort&&Object.keys(s.hours).length)s.effort=String(n<5?5:n<=10?4:n<=36?3:2)})),'Заполнить');break;
 case 'suggest':{
  let list=P.students.filter(s=>{const sc=score(s);return !s.money[0]&&!sc.missing&&sc.good&&(sc.n[0]+sc.n[1])});
  if(!+P.meta.rate0)throw Error('Укажите сумму в настройках.');
  if(!list.length)throw Error('Нет новых кандидатов с полностью заполненными оценками на 4 и 5.');
  ask('Обычная стипендия · '+P.meta.rate0+' ₽','Добавить для '+list.length+' чел. по всем оценкам, включая ИУП? '+list.map(plainName).join(', ')+'. Ранее введённые суммы сохранятся.',()=>change(()=>list.forEach(s=>s.money[0]=P.meta.rate0)),'Заполнить');break}
 case 'doc':doc=k;render();break;
 case 'reportStep':reportSection=k;showReport();window.scrollTo(0,0);break;
 case 'reportWord':{if(!ready('report'))return review();const {name,blob}=exported('report');download(blob,name);break}
 case 'reportDoc':doc='report';navigate('docs');break;
 case 'review':review();break;
 case 'print':if(ready(doc))window.print();else review();break;
 case 'export':{let {name,blob}=exported(doc);download(blob,name);break}
 case 'department':openDepartment();break;
 case 'extraFields':closeModal();reportSection='department';navigate('report');break;
 case 'sendGroup':saveSnapshot();break;
 case 'selectSnapshots':el('snapshots').click();break;
 case 'bundle':await bundle();break;
 case 'help':modal('Как работать с ведомостями','<h3>1. Создайте группу</h3><p>«Создать» открывает чистый проект. Для готовой книги выберите «Сводная» → «Импорт». В настройках проверьте группу, специальность, учебный год и подписи.</p><h3>2. Подготовьте данные</h3><p>В «Студентах» вставьте ФИО и план. В «Учебном плане» добавьте семестр, практику, зачёты, экзамены и курсовые. Один предмет можно использовать несколько раз.</p><h3>3. Введите оценки</h3><p>Щёлкните первую ячейку и вставьте блок Ctrl+V. Для одного предмета нажмите на его название, проведите по ячейкам или выберите отдельных студентов через Ctrl + щелчок. В режиме «Выбор строк» достаточно нажимать на ячейки. Проставьте оценку кнопкой или клавишей 2–5. Ctrl+C копирует, Delete очищает, Ctrl+Z отменяет. «Копировать» без выделения включает ФИО. Точечный маркер меняет порядок строк или столбцов внутри раздела. Перетащите его мышью или коснитесь и потяните. С клавиатуры выберите маркер и нажмите пробел, чтобы ввести номер позиции. Пустая ячейка означает, что оценка ещё не введена. Прочерк исключает предмет.</p><h3>4. Проверьте результаты</h3><p>Заполните посещаемость, поведение, стипендии, достижения и свободные поля отчёта. В «Печати и экспорте» доступны А4, Word, Excel и комплект ZIP. Суммы и подписи проверяет руководитель.</p><h3>5. Сохраните проект</h3><p>Ctrl+S скачивает JSON со всеми данными. Для продолжения выберите «Открыть». Черновик хранится в текущем браузере и может быть удалён при очистке данных. JSON и отчёты содержат персональные данные. Храните их в защищённом месте.</p>');break;
 }
}
