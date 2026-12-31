// Вкладки следуют разделам печатной формы. Числа для свода хранятся отдельно.
const reportSteps={
 movement:['Движение группы','people',['initial','start','left','came']],
 study:['Учебный труд','chart',[]],
 clubs:['Внеурочная работа','star',['clubs','sports','events','matches']],
 order:['Посещаемость и дисциплина','clock',['praise','penalty']],
 ideas:['Предложения','doc',['ideas']],
 department:['Для отделения','folder',Object.keys(groupInputs)]
};
function reportCounts(){
 for(const [id,[,,keys]] of Object.entries(reportSteps)){
  const node=el('filled-'+id);
  if(node)node.textContent=keys.length?keys.filter(k=>P.meta[k]!=='').length+' из '+keys.length:'Автоматически';
  if(id===reportSection&&keys.length)el('sectionCount').textContent='Заполнено полей · '+node.textContent;
 }
 const text=el('balance');
 if(text){
  const m=P.meta,changes=[m.arrivals,...leaverKeys.map(k=>m[k])];
  const full=m.start!==''&&changes.every(x=>x!=='');
  const expected=+m.start+Number(m.arrivals)-sum(changes.slice(1));
  text.textContent=full?(expected===P.students.length?'Численность совпадает со списком.':'По данным о движении ожидается '+expected+' чел. Проверьте числа для отделения и состав группы.'):'Численность на конец семестра берётся из списка группы.';
  text.classList.toggle('bad',full&&expected!==P.students.length);
 }
}
function reportFigures(items){
 return '<div class="reportFigures">'+items.map(([t,v])=>'<div><small>'+esc(t)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
}
function reportBody(){
 const people=counted(),all=P.students.length,iu=P.students.filter(s=>s.individual).length;
 const notes=(k,t,wide=false)=>field(k,t,'area',wide);
 const tools=(a,t)=>'<div class="reportTools">'+btn(a,t,'arrow','flat')+'</div>';
 switch(reportSection){
 case 'movement':return '<p class="muted">Укажите численность на две даты. Включите студентов на ИУП в состав группы.</p>'+
  '<div class="movementNumbers">'+field('initial','На начало обучения','number')+field('start','На начало семестра','number')+
  '<div class="field">На конец семестра<output>'+all+' чел. · ИУП '+iu+'</output></div></div>'+
  '<small id="balance"></small><h3>Изменения за семестр</h3><div class="reportFields">'+notes('left','Выбыли')+notes('came','Прибыли')+'</div>'+
  '<p class="muted tiny">Укажите количество, ФИО, номер и дату приказа. Если изменений нет, оставьте поле пустым.</p>'+tools('nav:students','Проверить список группы');
 case 'study':{
  const rows=reportText(),from=rows.findIndex(x=>x.v.startsWith('1.2. ')),to=rows.findIndex(x=>x.newPage);
  return '<p class="muted">Данные из сводной ведомости. В расчёте '+people.length+' из '+all+' чел. '+(iu?'ИУП '+(P.meta.include?'включён.':'исключён.'):'')+'</p>'+
   ['sem','att'].map((k,i)=>{
    const st=stats(k);
    return '<h3>'+(i?'Промежуточная аттестация':'Семестр')+'</h3>'+reportFigures([['ПУ',st.pu],['КПУ',st.kpu],['ВПУ',st.vpu],['Долгов',st.bad]]);
   }).join('')+
   '<details class="studyLists"><summary>Фамилии и дисциплины в отчёте</summary>'+rows.slice(from+1,to).map(x=>'<p class="'+(x.k==='h'?'resultHeading':'')+'">'+esc(x.v)+'</p>').join('')+'</details>'+tools('nav:grades','Открыть сводную');
 }
 case 'clubs':return '<p class="muted">Укажите названия и число участников. Каждое мероприятие можно записать с новой строки.</p>'+
  '<div class="reportFields">'+notes('clubs','Кружки')+notes('sports','Секции')+notes('events','Олимпиады, конкурсы и другие ОКМ',true)+notes('matches','Спортивные мероприятия',true)+'</div>';
 case 'order':{
  const a=range(4).map(i=>sum(people.map(s=>hour(s,i))));
  return '<p class="muted">Часы пропусков за семестр для '+people.length+' чел.</p>'+
   reportFigures([['Всего',sum(a)],['По болезни',a[0]],['По уважительной причине',a[1]+a[2]],['Без причины',a[3]]])+
   '<p>Поведение заполнено у '+people.filter(s=>s.behavior).length+' из '+people.length+' чел.</p>'+tools('nav:attendance','Проверить посещаемость')+
   '<div class="reportFields">'+notes('praise','Поощрения')+notes('penalty','Наказания')+'</div><small>Укажите основание, вид и количество.</small>';
 }
 case 'ideas':return '<p class="muted">Предложения по организации работы классного руководителя войдут в раздел 4.</p>'+
  '<div class="reportFields">'+notes('ideas','Предложения',true)+'</div><h3>Подпись и заголовок</h3><div class="reportFields">'+field('teacher','Классный руководитель')+field('genitive','ФИО в родительном падеже')+'</div><small>Эти реквизиты также доступны в настройках проекта.</small>';
 case 'department':return '<div id="extraFields"><p class="muted">Только для свода отделения. Укажите ноль, если событий не было. Оставьте поле пустым, если число неизвестно.</p>'+
  [[0,6,'Движение и время'],[6,13,'Внеурочная работа'],[13,17,'Поощрения и наказания']].map(([i,j,label])=>'<h3>'+label+'</h3><div class="reportFields numbers">'+Object.entries(groupInputs).slice(i,j).map(([k,v])=>field(k,v,'number')).join('')+'</div>').join('')+'</div>'+tools('department','Подготовить свод отделения');
 }
}
function showReport(){
 const keys=Object.keys(reportSteps),index=keys.indexOf(reportSection),next=keys[index+1],warning=missingMessage();
 const nav=Object.entries(reportSteps).map(([id,[label,i]])=>'<button type="button" data-act="reportStep:'+id+'" '+(reportSection===id?'aria-current="step"':'')+'>'+icon(i)+'<span>'+label+'<small id="filled-'+id+'"></small></span></button>').join('');
 const title=reportSteps[reportSection][0];
 el('content').innerHTML=(warning?'<div class="notice warn between"><span>Черновик. '+esc(warning)+'</span>'+btn('review','Исправить','arrow')+'</div>':'')+
  '<div class="reportLayout"><nav aria-label="Разделы отчёта" class="reportNav box">'+nav+'</nav>'+
  '<section class="box reportForm"><div class="between"><h2>'+title+'</h2><div class="actions">'+btn('undo','','undo','flat','Отменить')+btn('redo','','redo','flat','Повторить')+'</div></div>'+
  reportBody()+'<div class="between reportEnd"><span class="muted tiny" id="sectionCount">'+(reportSection==='study'?'Расчёт по оценкам':'')+'</span>'+
  (next&&next!=='department'?btn('reportStep:'+next,reportSteps[next][0],'arrow'):btn('reportDoc','Предпросмотр А4','print'))+'</div></section></div>';
 $('[data-act="reportWord"]').disabled=!!warning;
 const current=$('.reportNav [aria-current]');
 if(current.offsetParent&&innerWidth<=820)current.parentElement.scrollLeft=current.offsetLeft-current.parentElement.offsetLeft-8;
 reportCounts();updateState();
}
