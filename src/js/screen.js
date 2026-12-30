function summaryCards(){
 const st=stats(),iu=P.students.filter(s=>s.individual).length;
 return [['people',P.students.length,'Студенты'+(iu?' · ИУП '+iu:'')],['chart',st.pu,'Успеваемость · ПУ'],['cap',st.kpu,'Качество · КПУ'],['clock',sum(counted().map(s=>sum(hours(s))))+' ч','Пропуски']].map(([i,v,t])=>'<div class="stat box"><i>'+icon(i)+'</i><div><span>'+t+'</span><b>'+v+'</b></div></div>').join('')
}
function render(){
 el('side').classList.remove('show');$('.shade')?.remove();
 el('side').innerHTML='<div class="brand"><div class="logo">'+icon('book')+'</div>Ведомости</div>'+Object.entries(menu).map(([k,[t,i]])=>((k==='grades'||k==='money'||k==='settings')?'<div class="section">'+({grades:'Учебная группа',money:'Отчётность',settings:'Проект'})[k]+'</div>':'')+btn('nav:'+k,t,i,k===page?'active':'')).join('')+'<div class="foot">'+btn('help','Как работать','help')+'<div class="local">'+icon('shield')+'Работа без интернета</div></div>';
 el('top').innerHTML='<div class="row">'+btn('menu','','menu','flat','Меню')+'<strong>'+esc(group())+'</strong>'+(P.demo?'<span class="pill demo">Пример</span>':'')+'<span class="muted hide-sm">'+esc(periodText())+'</span></div><div class="actions"><small class="hide-sm" id="status"></small>'+btn('new','Создать','plus','flat')+btn('open','Открыть','folder')+btn('save','Сохранить проект','save','primary')+'</div>';
 let extra=page==='teacher'?btn('loadTeacher','Открыть XLSX','folder')+btn('teacherExcel','Скачать XLSX','down','primary'):page==='grades'?btn('import','Импорт','up')+btn('nav:docs','Печать и экспорт','print','primary'):page==='students'?btn('pasteNames','Вставить список','paste')+btn('addPerson','Добавить студента','plus','primary'):page==='subjects'?btn('subExport','Скачать план','down')+btn('subImport','Загрузить','up')+btn('pasteSubjects','Вставить','paste')+btn('addSubject','Добавить','plus','primary'):page==='docs'?btn('department','Для отделения','folder')+btn('bundle','Все документы ZIP','down','primary'):page==='report'?btn('reportDoc','К отчёту','arrow','primary'):page==='settings'?btn('demo','Открыть пример','book'):btn('import','Импорт','up');
 let desc={teacher:'Часы, результаты семестра и аттестации по дисциплинам и группам.',grades:P.demo?'Учебный пример. Создайте проект или импортируйте свою ведомость.':'Перетащите строку или заголовок столбца за точечный маркер.',students:'Перетащите строку за маркер слева от номера. Порядок сохранится во всех ведомостях.',subjects:'Перетаскивайте предметы внутри раздела. Чтобы сменить раздел, выберите другой вид контроля.',attendance:'Суммы за семестр складываются из начальных часов и данных по месяцам.',report:'Списки и показатели рассчитываются по ведомости. Здесь заполните текстовые разделы.',money:'Суммы в рублях. Пустая ячейка означает отсутствие выплаты.',activity:'Укажите количество достижений по каждой категории.',settings:'Реквизиты для всех документов и правила подсчёта.',docs:'Проверьте данные в макете перед выгрузкой.'};
 el('main').innerHTML='<div class="between title"><div><h1>'+titleMap[page]+'</h1><p>'+desc[page]+'</p></div><div class="actions">'+extra+'</div></div>'+(!storageOK?'<div class="notice warn">Локальный черновик недоступен. Сохраните проект в файл.</div>':'')+'<section id="content"></section>';
 selection=null;
 if(['grades','students','attendance','money','activity'].includes(page))showGrid();
 else if(page==='subjects')showSubjects();
 else if(page==='teacher')showTeacher();
 else if(page==='docs')showDocs();
 else showForm();
 updateState();
}
function field(key,label,type='text',wide=false){
 const v=P.meta[key],a=' data-meta="'+key+'"';
 if(type==='check')return '<label class="row"><input type="checkbox" '+a+(v?' checked':'')+'>'+label+'</label>';
 return '<label class="field '+(wide?'wide':'')+'">'+label+(type==='area'?'<textarea'+a+'>'+esc(v)+'</textarea>':typeof type==='object'?'<select'+a+'>'+opt(type,v)+'</select>':'<input type="'+type+'" '+a+' value="'+esc(v)+'" '+(type==='number'?'min="0"':'')+'>')+'</label>';
}
const fields=(title,...args)=>'<div class="box pad"><h2>'+title+'</h2><div class="fields">'+args.map(v=>field(...v)).join('')+'</div></div>';
function showForm(){
 el('content').innerHTML=page==='settings'?
 fields('Группа и период',['group','Группа'],['course','Курс','number'],['year','Учебный год'],['term','Семестр',{1:'I',2:'II'}],['specialty','Код и название специальности','text',true],['college','Учебное заведение','area',true])+
 fields('Подписи и дата',['director','Директор'],['teacher','Классный руководитель'],['genitive','Руководитель в родительном падеже'],['department','Должность заведующего'],['head','Заведующий отделением'],['leader','Староста'],['date','Дата составления','date'])+
 '<div class="box pad stack"><h2>Показатели и печать</h2>'+field('include','Учитывать ИУП в общих показателях, итогах пропусков и отчёте','check')+field('pages','Сводная ведомость',{'1':'1 лист А4 · альбомный','2':'2 листа А4 · книжные, для склейки'})+'<small>ПУ — доля успевающих. КПУ — доля успевающих без троек. ВПУ — доля четвёрок и пятёрок среди оценок 2–5 и н/а. Зачёты в ВПУ не входят. Для каждого студента заполните все оценки его плана. Прочерк допустим только для дисциплины, которую студент не изучает.</small></div>'+
 fields('Размеры стипендий, ₽',...moneyLabels.map((t,i)=>['rate'+i,t,'number'])):
 fields('Движение студентов · на конец семестра '+P.students.length,['initial','На начало обучения','number'],['start','На начало семестра','number'],['left','Выбыли · ФИО, номер и дата приказа','area',true],['came','Прибыли · ФИО, номер и дата приказа','area',true])+
 fields('Внеурочная работа',['clubs','Кружки','area'],['sports','Секции','area'],['events','ОКМ · название и число участников','area',true],['matches','Спортивные мероприятия','area',true])+
 fields('Поощрения и предложения',['praise','Поощрения','area'],['penalty','Наказания','area'],['ideas','Предложения по организации работы','area',true])+
 '<details class="box pad forDept" id="extraFields"><summary>Для свода отделения · дополнительные показатели</summary><p class="muted">Укажите числа для сводных таблиц, если они известны. Пустое поле означает отсутствие данных. Число участий в мероприятиях может быть больше численности группы.</p>'+
 [[0,6,'Движение и время'],[6,13,'Внеурочная работа'],[13,17,'Поощрения и наказания']].map(([i,j,label])=>'<h3>'+label+'</h3><div class="fields">'+Object.entries(groupInputs).slice(i,j).map(([k,v])=>field(k,v,'number')).join('')+'</div>').join('')+'</details>';
}
