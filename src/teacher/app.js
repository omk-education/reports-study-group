const storageKey='study.teacher.independent.v1';
function teacherProject(d){
 if(!validTeacherReport(d))throw Error('Проверьте данные цифрового отчёта.');
 // Явный состав JSON исключает чужие поля, в том числе из старого общего файла.
 const {name,caption,year,term}=d;
 const rows=d.rows.map(({title,plan,done,size,marks,kind,att})=>({title,plan,done,size,marks:[...marks],kind,att:[...att]}));
 return {format:'reports-study-teacher',version:1,digital:{name,caption,year,term,rows}};
}
function readTeacherProject(raw){
 if(raw?.version!==1||!['reports-study-teacher','reports-study-group'].includes(raw.format))
  throw Error('Нужен JSON проекта преподавателя или прежнего общего проекта.');
 if(raw.format==='reports-study-group'&&!raw.digital)
  throw Error('В этом проекте только группа. Для переноса распределений выберите «Из группы · JSON».');
 return teacherProject(raw.digital);
}
async function readProjectFile(f){
 if(f.size>20e6)throw Error('Выберите проект размером до 20 МБ.');
 try{return JSON.parse((await f.text()).replace(/^\uFEFF/,''))}
 catch{throw Error('Не удалось прочитать файл проекта JSON.')}
}
async function openTeacher(f){
 const raw=await readProjectFile(f),next=readTeacherProject(raw);
 const d=next.digital;
 const hint=raw.format==='reports-study-group'?'Из общего файла будет взят только цифровой отчёт. ':'';
 ask('Открыть проект?',hint+(d.name||'Преподаватель не указан')+' · '+d.year+' · '+d.term+' семестр · строк '+d.rows.length+'. Текущий отчёт будет заменён.',()=>change(()=>{lessonSearch='';lessonFilter='all';P=next}),'Открыть');
}
function render(){
 el('top').innerHTML='<div class="row"><div class="logo">'+icon('chart')+'</div><strong>Отчёт преподавателя</strong><small id="status"></small></div>'+
  '<div class="actions">'+btn('help','','help','flat','Как работать')+btn('new','Создать','plus','flat')+btn('open','Открыть проект','folder')+btn('save','Сохранить проект','save','primary')+'</div>';
 el('main').innerHTML='<div class="between title"><div><h1>Цифровой отчёт</h1><p><span id="readiness" role="status"></span></p></div>'+
  '<div class="actions">'+btn('loadTeacher','Открыть XLSX','folder')+btn('teacherExcel','Скачать XLSX','down','primary')+'</div></div>'+
  (!storageOK?'<div class="notice warn">Локальный черновик недоступен. Сохраните проект в файл.</div>':'')+
  '<section id="content"></section>';
 showTeacher();updateState();
}
async function run(action){
 const [a,k]=action.split(':');
 switch(a){
 case 'close':closeModal();break;
 case 'accept':if(dialogAction)await dialogAction();break;
 case 'undo':case 'redo':back(a==='redo');break;
 case 'new':ask('Новый цифровой отчёт','Заменить текущий отчёт чистым проектом? Сохраните JSON, чтобы вернуться к нему позже.',()=>change(()=>{lessonSearch='';lessonFilter='all';P=teacherProject(newDigital())}),'Создать');break;
 case 'save':{
  const d=teacherData(),file='Проект преподавателя '+(d.name||'без имени')+' '+d.year+' '+d.term+' семестр.json';
  download(new Blob([JSON.stringify(teacherProject(d),null,2)],{type:'application/json'}),file);
  dirty=false;updateState();notify('Проект преподавателя сохранён в JSON');break}
 case 'open':fileSelect('.json',openTeacher);break;
 case 'issues':setLessonFilter(teacherData().rows.some(lessonProblem)&&lessonFilter!=='issues'?'issues':'all');break;
 case 'clearSearch':setLessonFilter('all');break;
 case 'teacherGroup':fileSelect('.json',teacherFromGroup);break;
 case 'loadTeacher':fileSelect('.xlsx',loadTeacherFile);break;
 case 'assessments':selectLocalFiles('.xls',loadAssessments);break;
 case 'teacherSubjects':selectLocalFiles('.xls',loadTeacherSubjects);break;
 case 'teacherRow':teacherEdit(k);break;
 case 'removeLesson':removeLesson(k);break;
 case 'teacherExcel':teacherExcel();break;
 case 'teacherDraft':teacherExcel(true);break;
 case 'help':modal('Как подготовить отчёт',
  '<h3>Продолжить работу</h3><p>Откройте JSON преподавателя или прежний общий проект. Из общего файла загрузится только цифровой отчёт. Для готовой книги ЦМК нажмите «Открыть XLSX».</p>'+
  '<h3>Добавить дисциплины</h3><p>Выберите выгрузки «Преподавателю по предмету» в формате XLS или добавьте строку вручную. Кнопка «Из группы · JSON» читает распределения оценок из проекта группы с учётом её настройки ИУП. На сверке выберите строки для добавления или обновления. Имена студентов в проект преподавателя не переносятся.</p>'+
  '<h3>Экзамены и дифзачёты</h3><p>Загрузите ведомости examWorkExcelExport.xls, проверьте дату, группу и дисциплину. В уже заполненных строках изменится только ПА. Новые строки дополните часами и данными семестра. Обычный зачёт «ЗЧ» в числовые оценки не входит.</p>'+
  '<h3>Проверить и сохранить</h3><p>Нажмите название дисциплины, чтобы исправить часы и результаты. Ctrl+S сохраняет проект, Ctrl+Z отменяет изменение. Выгрузка XLSX содержит лист А4 для печати и расчётный лист с формулами.</p>');break;
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-act]');
 if(button)run(button.dataset.act).catch(fail);
});
document.addEventListener('keydown',e=>{
 if(el('modal').open){
  if(e.key==='Enter'&&el('single')){e.preventDefault();run('accept').catch(fail)}
  return;
 }
 if(!(e.ctrlKey||e.metaKey)||!['KeyS','KeyZ','KeyY'].includes(e.code))return;
 if(e.code!=='KeyS'&&e.target.matches('input,textarea'))return;
 e.preventDefault();document.activeElement.blur();
 run(e.code==='KeyS'?'save':e.code==='KeyY'||e.shiftKey?'redo':'undo').catch(fail);
});
try{
 const raw=localStorage.getItem(storageKey);
 if(raw)P=readTeacherProject(JSON.parse(raw));
}catch{storageOK=false}
if(!P)P=teacherProject(newDigital());
render();
