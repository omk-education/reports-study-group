// Цифровой отчёт ЦМК. Строки в печатной форме и в расчёте построены из одних данных.
function teacherBook(d,print,draft=false){
 const t=sheet(true,10),blankRow=()=>C('',28,'plain');
 t.digital=true;t.paperCopy=print;
 const groupWidths=range(11).map(i=>[0,2,4,6].includes(i)?4.9:print?5.8:7.6);
 t.widths=[33,7.3,7.3,7.3,7.8,...groupWidths,6.6,...groupWidths].map(x=>x/.56);
 add(t,8,[C('Отчёт цикловой методической комиссии',7,'plain'),C(d.caption,21,'plain')]);
 add(t,7,[C('по итогам '+d.term+' семестра '+d.year.replace(/\s*[-–/]\s*/,' / ')+' уч. года',28,'plain')]);
 if(draft)add(t,7,[C('ЧЕРНОВИК · Незаполненные сведения требуют проверки',28,'plain')]);
 else add(t,4,[blankRow()]);
 const hdr=(v,n=1,m=1)=>C(v,n,'b',m);
 add(t,10,[hdr('ФИО преподавателя, название предмета, курс, группа',1,3),hdr('Количество часов',3),hdr('Количество студентов в группе',1,3),
  hdr('Результаты семестра',11,2),hdr('Результаты промежуточной аттестации (ПА) или ИГА (экзаменов, семестровых зачётов, контрольных работ)',12,2)]);
 add(t,12,[...['по плану','проведено','не проведено'].map(x=>C(x,1,'v',2))]);
 const headings=['«5»','%','«4»','%','«3»','%','«2», н/а','%','ПУ','КПУ','С/А'];
 add(t,23,[...headings,'Вид ПА',...headings].map(x=>hdr(x)));
 add(t,4,[blankRow()]);
 add(t,8,[C(d.name,28,'plain l')]);
 const last=8+d.rows.length;
 const round=(n,p)=>Math.round(n*10**p)/10**p;
 function numeric(n,formula,places){
  if(n==null)return C('');
  return {...C(print?round(n,places):n,1,'',1,print?'':formula),fixed:print?places:2};
 }
 function metrics(r,index,key){
  const marks=r[key],sem=key==='marks',letters=sem?['F','H','J','L']:['R','T','V','X'];
  if(!sem&&!r.kind||draft&&sem&&!sum(marks))return range(11).map(()=>C(''));
  const [a,b,c,e]=letters.map(letter=>letter+index);
  const divisor=sem?'E'+index:'('+[a,b,c,e].join('+')+')';
  const values=vectorStats(marks);
  const eq=(n,f,p=0)=>numeric(n,'IF('+divisor+'=0,"",('+f+')/'+divisor+')',p);
  return [...marks.flatMap((n,i)=>[C(n),eq(values[i],letters[i]+index+'*100')]),
   eq(values[4],'('+[a,b,c].join('+')+')*100'),eq(values[5],'('+a+'+'+b+')*100'),
   eq(values[6],a+'*5+'+b+'*4+'+c+'*3+'+e+'*2',1)];
 }
 d.rows.forEach((r,i)=>{
  const n=9+i;
  const h=Math.max(11,Math.ceil(r.title.length/21)*5.8+3);
  const missing=r.plan===null||r.done===null?'':C(Math.max(0,r.plan-r.done),1,'',1,print?'':'MAX(0,B'+n+'-C'+n+')');
  add(t,h,[C(r.title,1,'courseName'),r.plan??'',r.done??'',missing,r.size??'',...metrics(r,n,'marks'),r.kind,...metrics(r,n,'att')]);
 });
 add(t,5,[blankRow()]);
 const totals=range(28).map(i=>{
  if(i===0)return C('ИТОГО',1,'b');
  if(i===16)return C('ПА',1,'b');
  const column=col(i),refs=column+'9:'+column+last;
  const nums=t.rows.slice(8,8+d.rows.length).map(x=>x.cells[i].v).filter(n=>typeof n==='number');
  if(!nums.length)return C('');
  const average=[6,8,10,12,13,14,15,18,20,22,24,25,26,27].includes(i);
  const value=average?overallStats(d.rows,i<16?'marks':'att')[[1,3,5,7,8,9,10].indexOf(i-(i<16?5:17))]:sum(nums);
  const result=average?numeric(value,'AVERAGE('+refs+')',[15,27].includes(i)?1:0):C(value,1,'',1,print?'':'SUM('+refs+')');
  result.cl='b';return result;
 });
 add(t,10,totals);
 return t;
}
function teacherExcel(draft=false){
 const d=teacherData(),error=d.rows.map(lessonProblem).find(Boolean);
 if(!d.year||!draft&&(!d.name||!d.caption))throw Error('Заполните ФИО, комиссию и учебный год.');
 if(!d.rows.length||!draft&&error)throw Error(error||'Добавьте дисциплины.');
 const label=d.name.split(/\s+/)[0].replace(/[\\/?*:\[\]']/g,'').slice(0,22)||'Отчёт';
 if(draft&&d.rows.some(r=>r.kind&&!sum(r.att)||!r.kind&&sum(r.att)||r.size!==null&&sum(r.att)>r.size||sum(r.marks)&&sum(r.marks)!==r.size))throw Error('Сверьте численность и оценки перед выгрузкой черновика.');
 const title=(draft?'Черновик · ':'')+'Цифровой отчёт '+(d.name?d.name+' ':'')+d.year+' '+d.term+' семестр.xlsx';
 download(excel([teacherBook(d,true,draft),teacherBook(d,false,draft)],[label+' печать',label]),title);
}
