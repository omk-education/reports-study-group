const plainName=s=>s.name.split(/\s+/).slice(0,2).join(' ');
const ordered=()=>[...P.students.filter(s=>!s.individual),...P.students.filter(s=>s.individual)];
const counted=()=>ordered().filter(s=>!s.individual||P.meta.include);
const courseList=(part='all')=>part==='annual'?(P.yearSubjects||[]):Object.keys(types).flatMap(t=>P.subjects.filter(c=>c.type===t&&(part==='all'||(part==='sem'?t==='sem':t!=='sem'))));
const applies=(s,c)=>c.plan==='all'||(c.plan==='individual')===s.individual;
const grade=(s,c)=>applies(s,c)?(c.type==='annual'?s.yearGrades?.[c.id]:s.grades[c.id])||'':'—';
const hour=(s,i)=>sum(Object.values(s.hours).map(a=>a[i]));
const hours=s=>range(4).map(i=>hour(s,i));
function gaps(){
 const cs=courseList(),out=[];
 for(const s of ordered())for(const c of cs)if(grade(s,c)==='')out.push({s,c});
 return out;
}
function missingMessage(){
 if(!P.students.length)return 'Добавьте студентов.';
 if(!P.subjects.length)return 'Добавьте дисциплины в учебный план.';
 const empty=gaps();
 return empty.length?'Не выставлено оценок — '+empty.length+'. Первая пустая ячейка — '+empty[0].s.name+', '+empty[0].c.name+' ('+types[empty[0].c.type]+').':'';
}
function ready(id){
 if(['absence','positive'].includes(id))return !!P.students.length;
 return !missingMessage();
}
function review(){
 const a=gaps();
 if(!P.students.length)return navigate('students');
 if(!P.subjects.length)return navigate('subjects');
 if(!a.length)return notify('Все оценки заполнены.');
 const x=a[0];view=x.c.type==='sem'?'sem':'att';navigate('grades');
 const r=gridRows.indexOf(x.s),j=gridCols.findIndex(c=>c.c===x.c);
 let input=at(r,j)?.querySelector('input');if(input){input.focus();input.scrollIntoView({block:'center',inline:'center'})}
}
function score(s,part='all'){
 const cs=courseList(part),g=cs.map(c=>grade(s,c)).filter(v=>v!=='—');
 const n=marks.map(v=>g.filter(x=>x===v).length);
 const bad=n[3]+n[4]+n[6],missing=g.filter(x=>!x).length;
 const pending=missing;
 const pass=g.length>missing&&!bad&&!pending&&!n[7],good=pass&&!n[2],fine=good&&!n[1]&&n[0]>0;
 return {g,n,bad,missing,pending,pass,good,fine,subjects:values=>cs.filter(c=>values.includes(grade(s,c))).map(c=>c.name)};
}
function stats(part='all'){
 const all=counted().map(s=>score(s,part)).filter(x=>x.g.length);
 const n=marks.map((v,i)=>sum(all.map(x=>x.n[i])));
 const pct=(a,b)=>b?Math.round(a*100/b)+'%':'—';
 const missing=sum(all.map(x=>x.missing));
 return {n,pu:missing?'—':pct(all.filter(x=>x.pass).length,all.length),kpu:missing?'—':pct(all.filter(x=>x.good).length,all.length),vpu:missing?'—':pct(n[0]+n[1],sum(n.slice(0,5))),missing,bad:sum(all.map(x=>x.bad))};
}
const group=()=>P.meta.group||'Новая группа',term=()=>P.meta.term==='2'?'II':'I';
const periodText=()=>term()+' семестр · '+P.meta.year;
