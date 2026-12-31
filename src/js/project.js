const types={sem:'Семестр',practice:'Практика',credit:'Зачёты',exam:'Экзамены',course:'Курсовые работы'};
const plans={all:'Общий и ИУП',main:'Общий',individual:'ИУП'};
const absLabels=['По болезни','По заявлению','Другая причина','Без уваж. причины'];
const moneyLabels=['Академическая','Повышенная','По справке о госпомощи','Сирота · 1–4 курс','Сирота · 1–2 курс / родитель','Инвалидность'];
const marks=['5','4','3','2','н/а','зач.','незач.','н/у'];
const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const categories=['Международные','Всероссийские','Ведомственные','Региональные','Республиканские','Муниципальные'];
const achievements=['Отличная учёба','Проекты',...categories.map(t=>'Олимпиады · '+t),'Патент','Свидетельство',...categories.map(t=>'Публикации · '+t),'Проведение мероприятий','Участие',...categories.map(t=>'Награды · '+t),'Публичное представление',...categories.map(t=>'Спорт · '+t),'Акции, статьи, стенды','Золотой знак ГТО'];
const uid=()=>crypto.randomUUID?.()||'k'+Math.random().toString(36).slice(2);
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const groupInputs={
 arrivals:'Прибыло',leftBad:'Выбыло по неуспеваемости',leftExams:'По результатам аттестации',leftOwn:'По собственному желанию',leftLeave:'В академический отпуск',budget:'Бюджет времени, чел.-ч',
 clubCount:'Участники кружков',sportCount:'Участники секций',nationalCount:'Российские мероприятия',republicCount:'Республиканские',districtCount:'Районные',localCount:'Колледжные',matchCount:'Спортивные мероприятия',
 rewardOne:'Поощрений индивидуальных',rewardGroup:'Поощрений групповых',penaltyOne:'Наказаний индивидуальных',penaltyGroup:'Наказаний групповых'
};
function blank(){
 const year=+today().slice(0,4)-(+today().slice(5,7)<8?1:0);
 return {format:'reports-study-group',version:1,demo:false,students:[],subjects:[],meta:{group:'',...Object.fromEntries(Object.keys(groupInputs).map(k=>[k,''])),year:year+'-'+(year+1),term:+today().slice(5,7)<8?'2':'1',course:'1',specialty:'09.02.07 Информационные системы и программирование',college:'ГБПОУ Республики Марий Эл\n«Оршанский многопрофильный колледж им. И. К. Глушкова»',director:'',teacher:'',genitive:'',head:'',department:'Зав. отделением информационных систем',leader:'',date:today(),include:false,pages:'1',start:'',initial:'',left:'',came:'',clubs:'',sports:'',events:'',matches:'',praise:'',penalty:'',ideas:'',...Object.fromEntries([600,1100,1000,1100,1000,1000].map((v,i)=>['rate'+i,String(v)]))}};
}
function person(name,individual=false){return {id:uid(),name,individual,grades:{},hours:{},behavior:'',effort:'',money:{},ach:{},note:''}}
function subject(name,type='sem',plan='all'){return {id:uid(),name,type,plan}}
function example(){
 const d=blank();d.demo=true;Object.assign(d.meta,{group:'2 ИС',course:'2',initial:'14',start:'12'});
 const names=['Основы алгоритмизации','Компьютерные сети','Операционные системы','Иностранный язык','Физическая культура','Архитектура ЭВМ','Графический дизайн','Математика'];
 d.subjects=[...names.map(n=>subject(n)),subject('Учебная практика','practice'),subject(names[4],'credit'),subject(names[3],'credit'),subject(names[0],'exam'),subject(names[1],'exam'),subject('Разработка интерфейса','course')];
 d.students=['Алексеева Мария Игоревна','Белов Иван Олегович','Васильева Анна Петровна','Громов Илья Романович','Денисова Елена Олеговна','Егоров Артём Андреевич','Захарова Ольга Ильинична','Котов Дмитрий Сергеевич','Морозова Лидия Игоревна','Смирнов Павел Иванович','Волков Кирилл Олегович','Соколова Дарья Игоревна'].map((name,i)=>{
  let s=person(name,i>=10);d.subjects.forEach((c,j)=>s.grades[c.id]=j===9?'зач.':i===1?'5':i===6&&j===3?'2':String((i===3||i===8||i===10?3:4)+(i*7+j*3+Math.floor(j/3))%(i===3||i===8||i===10?3:2)));
  s.hours.base=[i*2,2*(i%3),0,i%4*4].map(String);s.effort=i%4>1?'4':'5';s.behavior='прим.';return s});
 return d;
}
// В автономную поставку можно включить справочники без студентов.
const starterPlans=[];
const storageKey='study.group.offline.v1';
function validate(d){
 if(d?.format!=='reports-study-group'||d.version!==1||!Array.isArray(d.students)||!Array.isArray(d.subjects)||!d.meta)throw Error('Это не проект «Ведомости» версии 1.');
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const check=(v,m)=>{if(!v)throw Error('Повреждены данные проекта. '+m)};
 if(d.digital!==undefined)check(validTeacherReport(d.digital),'Цифровой отчёт');
 for(const k of Object.keys(groupInputs))if(d.meta[k]===undefined)d.meta[k]='';
 delete d.meta.skipEmpty;delete d.meta.manualPu;
 for(let [k,v] of Object.entries(blank().meta))check(typeof d.meta[k]===typeof v,k);
 check(['1','2'].includes(d.meta.pages)&&['1','2'].includes(d.meta.term),'Параметры печати и семестра');
 if(d.yearSubjects!==undefined)check(Array.isArray(d.yearSubjects)&&d.yearSubjects.every(c=>c.type==='annual'&&c.plan==='all'),'Годовые дисциплины');
 for(let arr of [d.subjects,d.students,d.yearSubjects||[]]){
  check(new Set(arr.map(x=>x.id)).size===arr.length,'Повтор идентификатора');
  arr.forEach(x=>check(/^[a-zA-Z0-9-]{5,80}$/.test(x.id)&&typeof x.name==='string'&&x.name.trim(),'Наименование'));
 }
 for(let c of d.subjects)check(Object.hasOwn(types,c.type)&&Object.hasOwn(plans,c.plan),'Учебный план');
 for(let s of d.students){
  if(s.yearGrades!==undefined)check(obj(s.yearGrades)&&Object.values(s.yearGrades).every(g=>[...marks,'','—'].includes(g)),'Годовые оценки');
  check(typeof s.individual==='boolean'&&typeof s.behavior==='string'&&typeof s.effort==='string'&&typeof s.note==='string'&&[s.grades,s.money,s.hours,s.ach].every(obj),'Строка студента');
  check(Object.values(s.grades).every(g=>[...marks,'','—'].includes(g))&&Object.values(s.hours).every(a=>Array.isArray(a)&&a.length===4&&a.every(v=>/^\d{0,6}$/.test(v)))&&[...Object.values(s.money),...Object.values(s.ach)].every(v=>typeof v==='string'&&/^\d{0,8}([.]\d{1,2})?$/.test(v)),'Оценки, пропуски или суммы');
 }
 return d;
}
let P,storageOK=true;
try{let raw=localStorage.getItem(storageKey);if(raw)P=validate(JSON.parse(raw))}catch{storageOK=false}
if(!P)P=example();
let planScope='all',reportSection='movement';
let page='grades',view='sem',query='',filter='all',period='base',doc='summary',historyBack=[],historyNext=[],dialogAction=null,gridCols=[],gridRows=[],selection=null,drag=false,dirty=false;
const menu={grades:['Сводная','grid'],students:['Студенты','people'],subjects:['Учебный план','book'],attendance:['Посещаемость','clock'],money:['Стипендии','bag'],activity:['Достижения','star'],report:['Отчёт руководителя','doc'],teacher:['Цифровой отчёт','chart'],docs:['Печать и экспорт','print'],settings:['Настройки','settings']};
const titleMap={teacher:'Цифровой отчёт преподавателя',grades:'Сводная ведомость',students:'Студенты группы',subjects:'Учебный план',attendance:'Посещаемость и прилежание',money:'Стипендии',activity:'Достижения студентов',report:'Отчёт классного руководителя',settings:'Настройки проекта',docs:'Печать и экспорт'};
function notify(t){el('toast').textContent=t;clearTimeout(notify.timer);notify.timer=setTimeout(()=>el('toast').textContent='',4500)}
function modal(title,body,action,accept='Применить'){
 let m=el('modal');dialogAction=action;
 m.innerHTML='<div class="between head"><h2>'+esc(title)+'</h2>'+btn('close','','close','flat','Закрыть')+'</div><div class="body">'+body+'<p class="bad" role="alert" id="err"></p></div>'+(action?'<div class="end">'+btn('close','Отмена')+btn('accept',accept,'','primary')+'</div>':'');
 if(!m.open)m.showModal();m.scrollTop=0;
}
function closeModal(){el('modal').close();dialogAction=null}
function fail(e){let text=e.message||String(e);if(el('modal').open)el('err').textContent=text;else notify(text)}
function ask(title,body,fn,label){modal(title,'<p>'+esc(body)+'</p>',()=>{closeModal();fn()},label)}
function remember(){historyBack.push(JSON.stringify(P));if(historyBack.length>45)historyBack.shift();historyNext=[]}
function save(){
 dirty=true;
 try{localStorage.setItem(storageKey,JSON.stringify(P));storageOK=true}catch{storageOK=false}
 updateState();
}
function updateState(){
 if(el('status'))el('status').innerHTML=storageOK?(dirty?'Черновик сохранён':'Локальный проект'):'Нет автосохранения';
 for(const [a,arr] of [['undo',historyBack],['redo',historyNext]]){const b=$('[data-act="'+a+'"]');if(b)b.disabled=!arr.length}
}
function change(fn,refresh=true){remember();fn();save();if(refresh)render()}
function replaceProject(d,dest='grades'){validate(d);change(()=>{P=d;page=dest;query='';filter='all';period='base';view='sem';doc='summary';planScope='all';reportSection='movement'})}
// Импорт данных сохраняет рабочий экран. Сброс навигации нужен при открытии проекта.
function applyImport(d){
 validate(d);
 const box=el('scroll'),pos=[box?.scrollLeft||0,box?.scrollTop||0];
 const same=!P.demo&&groupKey(P.meta.group)===groupKey(d.meta.group);
 change(()=>{
  P=d;
  if(!same){query='';filter='all'}
  if(view==='annual'&&!P.yearSubjects?.length)view='sem';
  if(view==='sem'&&!courseList('sem').length){
   if(courseList('att').length)view='att';
   else if(P.yearSubjects?.length)view='annual';
  }
 });
 if(same)el('scroll')?.scrollTo(...pos);
}
function back(next){let a=next?historyNext:historyBack,b=next?historyBack:historyNext;if(!a.length)return;b.push(JSON.stringify(P));P=JSON.parse(a.pop());save();render()}
