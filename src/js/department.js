// Сведения для отделения отделены от резервной копии и от комплекта печатных документов.
const packetType='reports-study-group.totals';
const resultKeys=['examined','excellent','good','three','debt','excused','highMarks','allMarks'];
const autoKeys=['roster','individual','included','hours','sick','valid','absent','short','medium','long','hoursEntered','eff5','eff4','eff3','eff2','best','fair','poor',...['sem','att'].flatMap(p=>resultKeys.map(k=>p+k))];
const optionalKeys=['initial','start',...Object.keys(groupInputs)];
const allKeys=[...autoKeys,...optionalKeys];
function groupPacket(withNames=false){
 const m=P.meta,rows=counted(),n=fn=>rows.filter(fn).length,abs=rows.map(s=>hour(s,3));
 const hoursByType=range(4).map(i=>sum(rows.map(s=>hour(s,i))));
 const v={
  roster:P.students.length,individual:P.students.filter(s=>s.individual).length,included:rows.length,
  hours:sum(hoursByType),sick:hoursByType[0],valid:hoursByType[1]+hoursByType[2],absent:hoursByType[3],
  short:abs.filter(x=>x>=5&&x<=10).length,medium:abs.filter(x=>x>=11&&x<=36).length,long:abs.filter(x=>x>36).length,
  hoursEntered:n(s=>Object.values(s.hours).some(a=>a.some(x=>x!==''))),
  best:n(s=>s.behavior==='прим.'),fair:n(s=>s.behavior==='удовл.'),poor:n(s=>s.behavior==='неудовл.')
 };
 for(let i=2;i<=5;i++)v['eff'+i]=n(s=>s.effort===String(i));
 for(const k of optionalKeys)v[k]=m[k].trim()===''?null:Number(m[k]);
 for(const p of ['sem','att']){
  const a=rows.map(s=>score(s,p)).filter(x=>x.g.length);
  const count=fn=>a.filter(fn).length;
  const values=[a.length,count(x=>x.fine),count(x=>x.good&&!x.fine),count(x=>x.pass&&!x.good),count(x=>x.bad),count(x=>!x.bad&&x.n[7]),sum(a.map(x=>x.n[0]+x.n[1])),sum(a.map(x=>sum(x.n.slice(0,5))))];
  resultKeys.forEach((k,i)=>v[p+k]=values[i]);
 }
 return {format:packetType,version:1,demo:!!P.demo,year:m.year.trim().replace(/\s*[-–—/]\s*/,'-'),term:m.term,group:m.group.trim(),include:m.include,
  teacher:withNames?m.teacher:'',leader:withNames?m.leader:'',values:v};
}
function verifyPacket(p){
 if(p?.format!==packetType||p.version!==1||!p.values)throw Error('Выберите файл «Итоги группы» версии 1 из раздела «Для отделения».');
 const v=p.values;
 if(!['year','group','teacher','leader'].every(k=>typeof p[k]==='string'&&p[k].length<180)||!p.group.trim()||!/^\d{4}-\d{4}$/.test(p.year)||+p.year.slice(-4)!==+p.year.slice(0,4)+1||!['1','2'].includes(p.term)||typeof p.demo!=='boolean'||typeof p.include!=='boolean')throw Error('Проверьте группу и учебный год в настройках. Формат года — 2026-2027.');
 for(const k of allKeys){
  if(v[k]===null&&optionalKeys.includes(k))continue;
  if(!Number.isSafeInteger(v[k])||v[k]<0||v[k]>1e10)throw Error('Проверьте числовые показатели группы '+p.group+'.');
 }
 if(!v.roster||v.individual>v.roster||v.included!==v.roster-(p.include?0:v.individual)||v.sick+v.valid+v.absent!==v.hours||v.short+v.medium+v.long>v.included||v.hoursEntered>v.included||v.best+v.fair+v.poor>v.included||v.eff5+v.eff4+v.eff3+v.eff2>v.included)throw Error('Не сходятся численность или пропуски группы '+p.group+'.');
 for(const part of ['sem','att']){
  if(v[part+'examined']>v.included||sum(resultKeys.slice(1,6).map(k=>v[part+k]))!==v[part+'examined']||v[part+'highMarks']>v[part+'allMarks'])throw Error('Проверьте результаты учёбы группы '+p.group+'.');
 }
 return p;
}
const leaverKeys=['leftBad','leftExams','leftOwn','leftLeave'];
const exactTotal=values=>values.some(v=>v==null)?null:sum(values);
function packetWarnings(p){
 const a=p.values,w=[];
 let open=optionalKeys.filter(k=>a[k]==null).length;
 if(open)w.push('не заполнено полей — '+open);
 if(a.hoursEntered<a.included)w.push('нет сведений о пропусках у '+(a.included-a.hoursEntered)+' чел.');
 if(a.best+a.fair+a.poor<a.included||a.eff5+a.eff4+a.eff3+a.eff2<a.included)w.push('есть пропуски в поведении или прилежании');
 const left=exactTotal(leaverKeys.map(k=>a[k]));
 if(left!==null&&a.start!==null&&a.arrivals!==null&&a.start+a.arrivals-left!==a.roster)w.push('не сходится движение студентов');
 if(a.budget!==null&&a.hours>a.budget)w.push('пропуски превышают бюджет времени');
 if(a.individual&&!p.include)w.push('вне расчёта ИУП — '+a.individual);
 return w;
}
function openDepartment(){
 const p=groupPacket(),v=p.values,w=packetWarnings(p),msg=missingMessage();
 modal('Для отделения · предварительный свод','<div class="dept"><section><h3>1. Подготовить итоги одной группы</h3><p>'+esc(group()+' · '+periodText())+'</p>'+
 '<table class="review"><tr><th>В списке</th><th>ИУП</th><th>В расчёте</th><th>Часы пропусков</th></tr><tr><td>'+v.roster+'</td><td>'+v.individual+'</td><td>'+v.included+'</td><td>'+(v.hoursEntered===v.included?v.hours:'—')+'</td></tr></table>'+
 (msg?'<p class="bad">'+esc(msg)+'</p>':'')+(w.length?'<p class="muted">'+esc(w.map(x=>x[0].toUpperCase()+x.slice(1)).join('. '))+'.</p>':'')+
 '<p>Файл JSON содержит только итоги и реквизиты группы. Индивидуальные оценки, выплаты и тексты отчёта останутся в проекте.</p><label class="row"><input id="includeNames" type="checkbox">Добавить ФИО классного руководителя и старосты</label>'+
 '<div class="actions" style="margin-top:14px">'+btn('extraFields','Дополнить показатели')+btn('sendGroup','Скачать итоги JSON','down','primary')+'</div></section>'+
 '<section><h3>2. Собрать группы за один семестр</h3><p>Выберите один или несколько файлов «Итоги группы». Получите книгу Excel по учебной и воспитательной работе. Открытый проект не изменится.</p>'+btn('selectSnapshots','Выбрать файлы групп','folder')+'<input type="file" id="snapshots" accept=".json" multiple hidden></section></div>');
 $('[data-act=sendGroup]').disabled=!!msg;
 el('snapshots').onchange=async e=>{try{
  const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;
  const records=[];
  for(const f of files){
   if(f.size>100000)throw Error(f.name+' — выберите файл итогов группы.');
   let data;try{data=JSON.parse(await f.text())}catch{throw Error('Не удалось прочитать '+f.name)}
   records.push(verifyPacket(data));
  }
  if(el('modal').open&&el('snapshots')===e.target)previewDepartment(records);
 }catch(e){fail(e)}};
}
function saveSnapshot(){
 if(missingMessage())throw Error(missingMessage());
 const p=verifyPacket(groupPacket(el('includeNames').checked));
 download(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),'Итоги группы '+suffix()+'.json');
}
function previewDepartment(records){
 const first=records[0],seen=new Set();
 for(const p of records){
  if(p.year!==first.year||p.term!==first.term)throw Error('Выбраны разные семестры или учебные годы. Проверьте '+p.group+'.');
  if(p.demo!==first.demo)throw Error('Учебный пример нельзя смешивать с рабочими группами.');
  const id=p.group.toLocaleLowerCase('ru').replace(/[\s«»"“”]/g,'');
  if(seen.has(id))throw Error('Группа '+p.group+' выбрана дважды. Оставьте одну версию.');
  seen.add(id);
 }
 records.sort((a,b)=>a.group.localeCompare(b.group,'ru',{numeric:true}));
 const title=first.term+' семестр '+first.year;
 const col=(s,tag='td')=>'<'+tag+'>'+esc(s)+'</'+tag+'>';
 const row=(items,tag)=>'<tr>'+items.map(x=>col(x,tag)).join('')+'</tr>';
 const list=records.map(p=>row([p.group,p.values.roster,p.values.individual,p.values.included,p.values.attexamined])).join('');
 const notes=records.map(p=>{const w=packetWarnings(p);return w.length?'<li>'+esc(p.group+' — '+w.join(', '))+'</li>':''}).join('');
 modal('Свод отделения · '+title,'<div class="dept"><p>Предварительная книга на двух листах А4 по образцам 2018–2019 года. Итоговые проценты рассчитаны по суммарным данным групп с учётом ИУП и фактического состава аттестации.</p><table class="review">'+row(['Группа','Список','ИУП','В расчёте','Сдавали'],'th')+list+row(['Итого',...['roster','individual','included','attexamined'].map(k=>sum(records.map(p=>p.values[k])))],'th')+'</table>'+
 (notes?'<p>Неполные показатели и их итоги останутся пустыми.</p><ul>'+notes+'</ul>':'')+
 '<div class="fields"><label class="field">Отделение<input id="deptName" maxlength="95" placeholder="Название"></label><label class="field">Зав. отделением<input id="deptHead" maxlength="95" placeholder="Фамилия И.О."></label></div></div>',()=>{
  const dep=el('deptName').value.trim(),head=el('deptHead').value.trim();
  const tabs=departmentTables(records,title,dep,head);
  download(excel(tabs,['Учебная работа','Воспитательная работа']),'Свод отделения '+dep+' '+title+'.xlsx');
  closeModal();
 },'Скачать XLSX');
}
function departmentTables(records,title,dep,head){
 const a=sheet(true,10),b=sheet(true,10),H=(s,n=1,d=1)=>C(s,n,'b',d),V=(s,d=1)=>C(s,1,'v',d);
 a.dept=b.dept=true;
 a.widths=[10,24,...range(35).map(()=>6),...range(11).map(()=>7.6)].map(w=>w/.56);
 b.widths=[11,7,32,...range(41).map(()=>6.3)].map(w=>w/.56);
 const banner=' · '+(dep||'Отделение')+' · '+title+' уч. года · '+(records[0].demo?'учебный пример':'предварительно');
 add(a,12,[C('Итоги учебной работы'+banner,48,'plain')]);
 add(a,6,[C('',48,'plain')]);
 add(a,8,[V('Группа',3),H('Классный руководитель',1,3),H('Движение студентов',9),H('Результаты успеваемости за семестр',13,2),H('Результаты промежуточной аттестации',13,2),H('Пропуски занятий',11)]);
 add(a,13,[V('На начало обучения',2),V('На начало семестра',2),V('Прибыло всего',2),H('Выбыло',5),V('На конец семестра',2),V('Бюджет времени',2),V('Всего пропущено',2),H('По болезни',3),H('По уважительной причине',3),H('Без причины',3)]);
 const grades=['На «5»','%','На «4» и «5»','%','С «3»','%','«2», н/а, незачёт','%','Н/а по уважительной причине','%','ПУ','КПУ'];
 add(a,55,['Всего','По неуспеваемости','По итогам аттестации','По собственному желанию','В академический отпуск',...grades,'ВПУ','Сдавали экзамены и зачёты',...grades,...range(3).flatMap(()=>['Всего','% от пропусков','% от бюджета времени'])].map(s=>V(s)));
 add(b,13,[C('Сводная таблица по отчётам классных руководителей'+banner,44,'plain')]);
 add(b,9,[V('Группа',4),V('В расчёте, чел.',4),H('Классный руководитель, староста',1,4),H('2. Внеурочная работа',14),H('3. Отношение к учебному труду и правилам внутреннего распорядка',27)]);
 add(b,16,[H('2.1. Кружки',2,2),H('2.2. Секции',2,2),H('2.3. Участие в мероприятиях',8),H('2.4. Спортивные мероприятия',2,2),H('3.1. Пропущено часов',9),H('3.2. Поощрения',2),H('3.3. Наказания',2),H('Прилежание',8),H('Поведение',6)]);
 add(b,17,[...['Российские','Республиканские','Районные','Колледжные'].map(x=>H(x,2)),V('Всего',2),H('Из них без причины',2),H('Без причины, по студентам',6),...['Индивидуальные','Групповые','Индивидуальные','Групповые'].map(x=>V(x,2)),...['«5»','«4»','«3»','«2»','Примерное','Удовлетворительное','Неудовлетворительное'].map(x=>H(x,2))]);
 const pairs=range(7).flatMap(()=>['Кол-во','%']);
 add(b,37,[...pairs,'Кол-во','%','5–10 ч, чел.','%','11–36 ч, чел.','%','Более 36 ч, чел.','%',...pairs].map(x=>V(x)));
 const blocks=records.map(p=>{
  const v={...p.values};
  v.left=exactTotal(leaverKeys.map(k=>v[k]));
  if(v.hoursEntered!==v.included)for(const k of ['hours','sick','valid','absent','short','medium','long'])v[k]=null;
  if(v.eff5+v.eff4+v.eff3+v.eff2!==v.included)for(const i of [5,4,3,2])v['eff'+i]=null;
  if(v.best+v.fair+v.poor!==v.included)v.best=v.fair=v.poor=null;
  return v;
 });
 const total=Object.fromEntries(Object.keys(blocks[0]).map(k=>[k,exactTotal(blocks.map(o=>o[k]))]));
 [...blocks,total].forEach((v,i)=>{
  const p=records[i],totalRow=!p,style=totalRow?'b':i%2?'stripe':'';
  const data=x=>C(x??'',1,style);
  const pct=(n,d)=>data(n==null||!d?null:Math.round(n*1000/d)/10);
  const results=key=>{
   const n=v[key+'examined'],good=v[key+'excellent']+v[key+'good'];
   return [...resultKeys.slice(1,6).flatMap(k=>[data(n?v[key+k]:null),pct(v[key+k],n)]),pct(good+v[key+'three'],n),pct(good,n)];
  };
  const id=p?.group||'Итого';
  add(a,9,[data(id),data(p?.teacher),...['initial','start','arrivals','left',...leaverKeys,'roster'].map(k=>data(v[k])),
   ...results('sem'),pct(v.semhighMarks,v.semallMarks),data(v.attexamined),...results('att'),data(v.budget),data(v.hours),...['sick','valid','absent'].flatMap(k=>[data(v[k]),pct(v[k],v.hours),pct(v[k],v.budget)])]);
  const paired=keys=>keys.flatMap(k=>[data(v[k]),pct(v[k],v.included)]);
  add(b,10,[data(id),data(v.included),data(p?[p.teacher,p.leader].filter(Boolean).join(', '):'Отделение'),
   ...paired(['clubCount','sportCount','nationalCount','republicCount','districtCount','localCount','matchCount']),
   data(v.hours),data(v.absent),pct(v.absent,v.hours),...paired(['short','medium','long']),
   ...['rewardOne','rewardGroup','penaltyOne','penaltyGroup'].map(k=>data(v[k])),
   ...paired(['eff5','eff4','eff3','eff2','best','fair','poor'])]);
 });
 const warnings=records.filter(p=>packetWarnings(p).length).map(p=>p.group);
 for(const t of [a,b]){
  const foot=text=>add(t,8,[C(text,t.widths.length,'plain l')]);
  foot('В списках — '+total.roster+' чел. Из них ИУП — '+total.individual+'. В расчёте — '+total.included+'. Семестровые оценки — '+total.semexamined+' чел. Аттестация — '+total.attexamined+' чел.');
  foot('Пусто — нет данных или неприменимо. Проценты по отделению рассчитаны из суммарных чисел. Учтены настройки ИУП каждой группы.');
  if(warnings.length)foot('Проверить данные или учёт ИУП — '+warnings.join(', ')+'. Проверьте перечень при сборке.');
  foot('Зав. отделением ________________________ / '+(head||'_______________'));
 }
 return [a,b];
}

