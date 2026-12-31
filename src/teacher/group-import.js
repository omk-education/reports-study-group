// Обмен через выбранный пользователем JSON. В отчёт передаются только распределения.
function summarizeGroup(data){
 if(data?.format!=='reports-study-group'||data.version!==1||!Array.isArray(data.subjects)||!Array.isArray(data.students))
  throw Error('Выберите JSON учебной группы. Для проекта преподавателя используйте «Открыть проект».');
 const meta=data.meta;
 if(!meta||typeof meta.group!=='string'||!meta.group.trim()||typeof meta.year!=='string'||!['1','2'].includes(meta.term)||typeof meta.include!=='boolean')
  throw Error('В проекте группы проверьте название, год, семестр и настройку ИУП.');
 const bad=()=>{throw Error('Проверьте состав группы, учебный план и оценки в исходном проекте.')};
 const valid=['5','4','3','2','н/а','зач.','незач.','н/у','—',''];
 for(const c of data.subjects){
  if(typeof c?.name!=='string'||!c.name.trim()||typeof c.id!=='string'||!['main','individual','all'].includes(c.plan)||
     !['sem','credit','exam','course','practice'].includes(c.type))bad();
 }
 if(new Set(data.subjects.map(c=>c.id)).size!==data.subjects.length)bad();
 for(const s of data.students)if(typeof s?.individual!=='boolean'||!s.grades||typeof s.grades!=='object')bad();
 const students=data.students.filter(s=>meta.include||!s.individual);
 const distribution=c=>{
  const grades=students.filter(s=>c.plan==='all'||(c.plan==='individual')===s.individual)
   .map(s=>Object.hasOwn(s.grades,c.id)?s.grades[c.id]:'').filter(g=>g!=='—');
  if(!grades.every(v=>valid.includes(v)))bad();
  const number=v=>grades.filter(g=>g===v).length;
  return {size:grades.length,marks:[number('5'),number('4'),number('3'),number('2')+number('н/а')],
   na:number('н/а'),free:number('н/у'),pass:number('зач.'),fail:number('незач.'),empty:number('')};
 };
 const choices=data.subjects.filter(c=>c.type==='sem').map(c=>{
  const result={...distribution(c),name:c.name,group:meta.group};
  const exams=data.subjects.filter(t=>t.type!=='sem'&&sameDiscipline(t.name,c.name)&&(t.plan===c.plan||t.plan==='all'||c.plan==='all'));
  if(exams.length===1){
   const t=exams[0],a=distribution(t);
   if(a.size&&a.size===sum(a.marks)){result.att=a.marks;result.kind={credit:'ДЗ',exam:'Э',course:'КР',practice:'П'}[t.type]}
  }
  return result;
 }).filter(c=>c.size);
 if(!choices.length)throw Error('В группе нет семестровых дисциплин с учащимися для переноса.');
 return {choices,year:meta.year,term:meta.term,demo:data.demo===true};
}
async function teacherFromGroup(f){
 const {choices,year,term,demo}=summarizeGroup(await readProjectFile(f));
 const d=structuredClone(teacherData());
 if(d.rows.length&&(journalYear(d.year)!==journalYear(year)||d.term!==term))throw Error('Группа и отчёт относятся к разным периодам. Выберите другой файл или создайте новый отчёт.');
 d.year=year;d.term=term;
 reviewTeacherRows(d,choices,true,demo);
}
