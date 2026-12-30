function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const suffix=()=>group()+' '+P.meta.year+' '+term()+' семестр';
const docs={summary:['Успеваемость и посещаемость','XLSX','grid'],grades:['Ведомость с оценками','DOCX','book'],grant:['Ведомость на стипендии','DOCX','bag'],report:['Отчёт руководителя','DOCX','doc'],debt:['Академическая задолженность','DOCX','clock'],absence:['Пропуски по месяцам','XLSX','clock'],positive:['Позитивная активность','XLSX','star']};
// Структура форм за 2026–2027 учебный год. В модели нет персональных данных из исходных документов.
const strongRun=(v,u=false)=>({v:String(v),b:true,u}),underRun=v=>({v:String(v),u:true});
function paraModel(values,style={}){
 const runs=values.map(v=>typeof v==='object'?v:{v:String(v)});
 return {runs,v:runs.map(r=>r.v||'').join(''),...style};
}
function reportText(){
 const m=P.meta,rows=[],students=counted(),B=strongRun,U=underRun;
 const p=(a,o={})=>rows.push(paraModel(a,{line:15.8,fs:12,...o}));
 const h=(v,extra={})=>p([B(v)],{k:'h',keep:true,...extra});
 const names=(label,a,empty='')=>p([B(label),' – ',B(a.length),a.length?', '+a.join(', '):empty,'.']);
 const unit=group().replace(/^\s*\d+\s*/,'')||group();
 const yr=m.year.replace(/\s*[-–/]\s*/,' / ');
 p([B('Отчёт классного руководителя '+(m.genitive||m.teacher||'________________')+' '),B(m.course,true),B(' курса группы '),B(unit,true)],{align:'center',keep:true});
 p([B('по итогам '),B(term(),true),B(' семестра '),B(yr,true),B(' уч.г.')],{align:'center',keep:true,after:15.8});
 h('1. Результаты учебного труда');
 p([B('1.1. '),'Движение студентов'],{keep:true});
 ['обучения','семестра','семестра'].forEach((word,i)=>{
  const amount=[m.initial,m.start,P.students.length][i];
  p([B('1.1.'+(i+1)+'. '),'Количество студентов на '+(i===2?'конец ':'начало ')+word,{tab:100},U(amount===''?'___':amount),'.']);
 });
 h('1.1.4. Выбыло (количество, Ф.И., № приказа)');
 p([m.left||'–'],{indent:10,after:14});
 h('Прибыло (количество, Ф.И., № приказа)',{indent:10});
 p([m.came||'–'],{indent:10,after:14});
 const iu=ordered().filter(x=>x.individual).length;
 if(iu)p(['Индивидуальный учебный план – '+iu+'. '+(m.include?'Включены в общие показатели.':'В общих показателях не учитываются.')],{after:6});
 h('1.2. Учебный труд');
 for(const part of ['sem','att']){
  const sem=part==='sem',scores=students.map(s=>[s,score(s,part)]).filter(a=>a[1].g.length);
  p([B(sem?'1.2.1. ':'1.2.2. '),B(sem?'Результаты за семестр (количество, Ф.И.):':'Результаты промежуточной аттестации (количество, Ф.И.)',true)],{k:'h',keep:true,before:sem?0:15});
  if(!scores.length){p(['Нет данных.']);continue}
  function out(label,fn,values,info=''){
   const a=scores.filter(([s,x])=>fn(x)).map(([s,x])=>plainName(s)+(values?' – '+x.subjects(values).join(', '):''));
   p([B(label),info,' – ',B(a.length),a.length?', '+a.join(', '):info?', нет':'','.']);
  }
  out('только на «5»',x=>x.fine);
  out(sem?'только на «4» и «5»':'на «4» и «5»',x=>x.good&&x.n[1]&&(!sem||x.n[1]>4));
  if(sem){
   out('близкие к отличным (до четырёх 4)',x=>x.good&&x.n[1]>0&&x.n[1]<=4);
   out('с одной, двумя «3»',x=>x.pass&&x.n[2]>0&&x.n[2]<=2,['3'],' (Ф.И., предмет)');
  }
  out('с «3»-ми',x=>x.pass&&x.n[2]>(sem?2:0));
  out('Неуспевающие',x=>x.bad,['2','н/а','незач.'],sem?' (количество «2» и неат., Ф.И., предмет)':' (количество, Ф.И., предмет)');
  out('Неаттестованные',x=>x.n[7],['н/у'],' по уважительной причине (количество, Ф.И., предмет)');
  if(scores.some(a=>a[1].missing))out('Оценки не заполнены',x=>x.missing,['']);
  let st=stats(part);
  p([B('Показатели успеваемости'),sem?' в процентах по семестру:':' в процентах по промежуточной аттестации:'],{keep:true});
  h('ПУ – '+st.pu+', КПУ – '+st.kpu+', ВПУ – '+st.vpu+'.',{indent:6,keep:false});
 }
 h('2. Внеурочная работа:',{newPage:true});
 const tail=v=>v?(/[.!?…]$/.test(v)?v:v+'.'):'–';
 [['clubs','Участие студентов в кружках (в каких, сколько)'],['sports','Участие студентов в секциях (в каких, сколько)'],['events','Участие в ОКМ: олимпиады, викторины, конкурсы, вечера и др. (название, количество)'],['matches','Участие в спортивных мероприятиях (название, количество студентов)']].forEach(([key,label],i)=>p([B('2.'+(i+1)+'. '),label+': '+tail(m[key])],{align:'both'}));
 h('3. Отношение к учебному труду, к правилам внутреннего распорядка',{before:14});
 h('3.1. Посещаемость');
 const a=range(4).map(i=>sum(students.map(s=>hour(s,i))));
 p([B('3.1.1. '),'Пропущено часов – '+sum(a)+'.']);
 p(['Из них:'],{keep:true});
 for(const v of ['по болезни – '+a[0]+',','по уважительной причине – '+(a[1]+a[2])+',','без причины – '+a[3]+'.'])p([v],{indent:6});
 p([B('3.1.2. '),'Пропущено без причины (Ф.И., количество):'],{keep:true});
 for(const [lo,hi,label] of [[5,10,'от 5 до 10 часов:'],[11,36,'от 11 до 36 часов:'],[37,Infinity,'свыше 36 часов:']]){
  h(label);let list=students.filter(s=>hour(s,3)>=lo&&hour(s,3)<=hi).map(s=>plainName(s)+' – '+hour(s,3));
  p([list.length?list.join(', ')+'.':'–'],{indent:6});
 }
 h('3.2. Прилежание:');
 for(const v of marks.slice(0,4))names('«'+v+'» (количество, Ф.И.)',students.filter(s=>s.effort===v).map(plainName));
 h('3.3. Поведение');
 for(const [label,code] of [['Прим.','прим.'],['Удовл.','удовл.'],['Неудовл.','неудовл.']])names('«'+label+'» (количество, Ф.И.)',students.filter(s=>s.behavior===code).map(plainName),', нет');
 p([B('3.4. Поощрений'),' (за что, количество, вид): '+tail(m.praise)]);
 p([B('3.5. Наказаний'),': '+tail(m.penalty)]);
 p([B('4. Предложения по организации работы классного руководителя:'),' '+tail(m.ideas)]);
 return rows;
}
function scholarship(id,students){
 const m=P.meta,grant=id==='grant',t=sheet(!grant,12),B=strongRun;
 const rate=j=>m['rate'+j]||'—';
 const head=(text,fs,after=0,b=true)=>t.before.push(paraModel([b?B(text):text],{fs,align:'center',line:fs*1.22,after,keep:true}));
 t.form=id;t.margins=grant?[7.5,8.7,20,8.7]:[7.5,12.7,12.7,12.7];
 const label=(v,n=1,cl='b',d=1,fs=12)=>({...C(v,n,cl,d),fs});
 if(grant){
  t.widths=scale([10.51,70.52,17,17.07,20,17.5,22.93,17.07],192.6);
  head(m.college,10,21,false);
  head('Ведомость\nна получение академической стипендии, повышенной академической стипендии,\nсоциальной стипендии студентами группы '+group().toUpperCase()+'\nна основании их достижений в учебной и позитивной деятельности студентов\nи иных документов, подтверждающих их особый статус',12,18);
  add(t,5,[label('№\nп/п',1,'b top',5),label('ФИО',1,'b top',5),label('Размер стипендии',6)]);
  add(t,6.8,[label('Госуд.\nакаде-\nмическая',1,'b top',3,10),label('Госуд.\nакадем.\nповы-\nшенная',1,'b top',3,10),label('социальная',4)]);
  add(t,5.9,[label('По справке о гос. помощи',1,'b top',2,11),label('Сирота',2),label('Инва-\nлид',1,'b top',2,11)]);
  add(t,27,[label('1,2,3,4 курс\nтроеч-\nники',1,'b top',1,10),label('1, 2 курс\nударники, а также, если 1 родитель – инвалид I группы',1,'b top',1,10)]);
  add(t,9.7,range(6).map(i=>label((i===1?'до ':'')+rate(i))));
  const recipients=students.filter(s=>Object.values(s.money).some(x=>Number(x)>0));
  recipients.forEach((s,i)=>add(t,5,[label(i+1,1,'b l'),label(s.name,1,'b l'),...range(6).map(j=>label(s.money[j]||''))]));
  if(!recipients.length)add(t,7,[C('Нет назначенных выплат',8)]);
  let date='«___» ____________ 20___ г.';
  if(m.date){const d=new Date(m.date+'T12:00:00');date=d.toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric'}).replace(/^(\d+)/,'«$1»')}
  t.after.push(paraModel(['Дата составления ведомости: '+date],{before:12,after:13,indent:21.3,keep:true,fs:12}));
 }else{
  t.widths=scale([11.8,64.22,9.42,9.42,9.42,9.42,12.47,8.87,8.87,8.87,8.87,8.87,9.03,29.05,21.61,13.85,15.98,13.56],271.6);
  head('Ведомость учета успеваемости и позитивной деятельности\nстудентов группы '+group().toLowerCase()+' за '+m.term+' семестр '+m.year+' учебного года\nдля начисления академической стипендии',14);
  add(t,7.2,[label('№\nп/п',1,'top',5),label('ФИО студента',1,'b top',5,14),label('Оценки за семестр',5,'b',4,14),label('Результаты промеж.\nаттестации',6,'b',4,14),label('Размер стипендии',5)]);
  const payment=(text,j,d,fs)=>({...label(text,1,'b top pay',d,fs),bottom:j===0?rate(0)+' / '+rate(1):rate(j)});
  add(t,6.8,[payment('Академи-\nческая\nпростая/\nповышенная',0,4,11),label('Социальная',4)]);
  add(t,6.8,[payment('По\nсправкам о\nгос.\nпомощи',2,3,11),label('Сирота',2),payment('Инва-\nлид',5,3,10)]);
  add(t,6.5,[payment('1,2\nкурс\nудар-\nники',4,2,10),payment('1,2,3,4\nкурс\nтроеч-\nники\nбез «2»',3,2,10)]);
  add(t,43.5,[...marks.slice(0,4).map(v=>label(v,1,'b',1,14)),label('Неаттестован по\nуваж. причине',1,'b v'),...marks.slice(0,4).map(v=>label(v,1,'b',1,14)),label('зачёт',1,'b v',1,14),label('незачёт',1,'b v',1,14)]);
  students.forEach((s,i)=>{
   let a=score(s,'sem').n,b=score(s,'att').n;
   add(t,7.1,[label(i+1),C(s.name,1,'l'),...a.slice(0,4),a[7],...b.slice(0,4),b[5],b[6],[s.money[0],s.money[1]].filter(Boolean).join(' / '),...[2,4,3,5].map(j=>s.money[j]||'')]);
  });
 }
 t.titles=5;
 [['Классный руководитель',m.teacher],['Зав. отделением',m.head],['Староста',m.leader]].forEach(([label,name],i)=>{
  t.after.push(paraModel([label,{tab:50},'___________ '+name],{before:i||grant?0:12,fs:12,indent:grant?21.3:0,line:14.2,keep:i<2}));
 });
 return t;
}
function media(t){
 const [top,right,bottom,left]=t.margins||[10,10,10,10],w=t.land?297:210,h=t.land?210:297;
 return {top,right,bottom,left,w,h,bodyWidth:w-left-right,bodyHeight:h-top-bottom};
}
function richWord(a){
 const indent=a.indent||0,fs=a.fs||12,tab=a.runs.find(x=>x.tab)?.tab;
 const line=Math.round((a.line||fs*1.16)*20);
 const runs=a.runs.map(r=>r.tab?'<w:r><w:tab/></w:r>':'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>'+(r.b?'<w:b/>':'')+'<w:sz w:val="'+Math.round(fs*2)+'"/>'+(r.u?'<w:u w:val="single"/>':'')+'<w:lang w:val="ru-RU"/></w:rPr>'+String(r.v).split('\n').map(x=>'<w:t xml:space="preserve">'+esc(x)+'</w:t>').join('<w:br/>')+'</w:r>').join('');
 return '<w:p><w:pPr>'+(a.keep?'<w:keepNext/>':'')+(a.newPage?'<w:pageBreakBefore/>':'')+(tab?'<w:tabs><w:tab w:val="left" w:pos="'+tw(tab+indent)+'"/></w:tabs>':'')+'<w:spacing w:before="'+Math.round((a.before||0)*20)+'" w:after="'+Math.round((a.after||0)*20)+'" w:line="'+line+'" w:lineRule="atLeast"/><w:ind w:left="'+tw(indent)+'"/><w:jc w:val="'+(a.align||'left')+'"/></w:pPr>'+runs+'</w:p>';
}
function richHTML(x,a){
 const tab=a.runs.find(r=>r.tab);
 x.style.cssText='font-size:'+a.fs+'pt;line-height:'+(a.line||a.fs*1.16)+'pt;text-align:'+(a.align==='both'?'justify':a.align||'left')+';font-weight:normal;margin:'+(a.before||0)+'pt 0 '+(a.after||0)+'pt '+(a.indent||0)+'mm';
 x.innerHTML=(tab?'<span style="display:inline-block;width:'+tab.tab+'mm">':'')+a.runs.map(r=>r.tab?'</span>':'<span style="font-weight:'+(r.b?'bold':'normal')+';text-decoration:'+(r.u?'underline':'none')+'">'+esc(r.v)+'</span>').join('');
}
function wordCell(t,c,i,j,w,para){
 const codes=c.cl.split(' '),vert=codes.includes('v'),top=codes.includes('top'),bold=codes.includes('b');
 const fs=c.fs||t.fs,align=codes.includes('l')?'left':'center';
 let body=c.dy?para('',1):para(c.v,fs,align,bold);
 if(c.bottom&&!c.dy){
  const height=sum(t.rows.slice(i,i+c.down).map(r=>r.h));
  const lines=String(c.v).split('\n').length;
  const gap=Math.max(2,height*2.8346-lines*fs*1.16-20);
  body+=richWord(paraModel([strongRun(c.bottom)],{fs:11,align:'center',before:gap}));
 }
 return '<w:tc><w:tcPr><w:tcW w:w="'+tw(w)+'" w:type="dxa"/>'+(c.span>1?'<w:gridSpan w:val="'+c.span+'"/>':'')+(c.down>1?'<w:vMerge w:val="'+(c.dy?'continue':'restart')+'"/>':'')+(vert?'<w:textDirection w:val="btLr"/>':'')+'<w:vAlign w:val="'+(top?'top':'center')+'"/></w:tcPr>'+body+'</w:tc>';
}

