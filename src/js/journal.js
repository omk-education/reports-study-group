// Извлекаем только текст таблиц. HTML, внешние стили и ссылки из XLS не открываются.
const journalText=x=>String(x??'').replace(/\s+/g,' ').trim();
const groupKey=x=>norm(x).replace(/[«»"“”]/g,'');
const journalYear=x=>String(x||'').replace(/\s*[–—/-]\s*/,'-');
function journalGrade(input){
 const x=journalText(input);
 if(!x||/^[-–—]$/.test(x))return '';
 try{return normalize(x,'grade')}catch{return '?'+x}
}
function nameKey(s){
 const parts=journalText(s).toLowerCase().replace(/ё/g,'е').split(/[.,\s]+/).filter(Boolean);
 return [parts[0],parts.slice(1).map(x=>x[0]).join('')].join(':');
}
function shortName(s){return /^[^\s,]+[,\s]+[а-яёa-z]\s*\.?\s*[а-яёa-z]\.?$/i.test(s)}
function nameMatch(students,name){
 let hits=students.filter(s=>norm(s.name)===norm(name));
 if(!hits.length)hits=students.filter(s=>(shortName(name)||shortName(s.name))&&nameKey(name)===nameKey(s.name));
 return hits;
}
// Сокращения журнала и плана различаются. Сравниваем вид практики и номер ПМ.
function practiceKey(name){
 const s=journalText(name).toLowerCase().replace(/(\d)\.\d+/g,'$1').replace(/[^а-я0-9]/g,'');
 const hit=s.match(/^(уп|пп|учебнаяпрактика|производственнаяпрактика)(?:по)?(?:пм)?(\d*)/);
 if(!hit||hit[1].length===2&&!/^(?:уп|пп)(?:пм|\d|$)/.test(s))return null;
 const n=hit[2]||s.match(/пм(\d+)/)?.[1];
 return {kind:hit[1][0],module:n?String(Number(n)):''};
}
function subjectKey(s){
 return norm(s).replace(/\(сг\)/g,'').replace(/^(?:огсэ|ен|оп|уд|мдк|сг|од|оод|опц|уппм|пппм)\d+/,'')
  .replace(/[^а-яa-z0-9]/g,'').replace(/^экотрасли$/,'экономикаотрасли')
  .replace(/^учебнаяпрактикапопм\d+$/,'учебнаяпрактика');
}
function sameDiscipline(a,b){
 const p=practiceKey(a),q=practiceKey(b);
 if(p||q)return !!(p&&q&&p.kind===q.kind&&p.module===q.module);
 const x=subjectKey(a),y=subjectKey(b);
 if(!x||!y)return false;
 const code=s=>s.toLowerCase().match(/(?:мдк|пм)\.?\s*\d+(?:\.\d+)?/)?.[0].replace(/[.\s]/g,'');
 if(code(a)&&code(b)&&code(a)!==code(b))return false;
 return x===y||(Math.min(x.length,y.length)>=17&&(x.startsWith(y)||y.startsWith(x)));
}
function journalHTML(text){
 if(!/<table\b/i.test(text))throw Error('Для XLS поддерживается только выгрузка Дневник.ру в виде таблицы HTML.');
 const area=document.createElement('textarea');
 const clean=raw=>{
  area.innerHTML=raw.replace(/<br\b[^>]*>/gi,' ').replace(/<[^>]*>/g,'');
  return journalText(area.value);
 };
 const rows=Array.from(text.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi),m=>
  Array.from(m[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]\s*>/gi),x=>clean(x[1])));
 return {rows,clean};
}
function parseJournalXls(text,file){
 const {rows,clean}=journalHTML(text);
 const title=clean(text.match(/<h5\b[^>]*>([\s\S]*?)<\/h5>/i)?.[1]||'');
 const period=title.match(/^(.+?),\s*(\d{4}\s*[/–-]\s*\d{4})/i);
 const names=rows.filter(row=>/^\d+$/.test(row[0])&&row[1]);
 const header=rows.find(row=>/фамилия/i.test(row[1]));
 function series(name,type,j,source){
  return {name:journalText(name),type,source,entries:names.map(row=>[row[1],journalGrade(row[j])])};
 }
 if(!names.length)throw Error('Не найдены строки учащихся.');
 if(period&&header){
  const end=header.findIndex(x=>/^(ср\.?\s*балл|рейтинг)/i.test(x));
  if(end<3)throw Error('Не найдены столбцы дисциплин.');
  const term=title.match(/([12])\s*семестр/i)?.[1]||'';
  return {group:period[1],year:journalYear(period[2]),term,file,kind:term?'progress':'unmarked',
   columns:header.slice(2,end).map((s,i)=>series(s,term?'sem':'annual',i+2,term?'Семестр':'За год'))};
 }
 const label=rows.find(r=>/^тип$/i.test(r[0]))?.[1]||'';
 const info=rows.find(r=>/^занятие$/i.test(r[0]))?.[1]||'';
 const group=rows.find(r=>/^группа\s+/i.test(r[0]))?.[0].replace(/^группа\s+/i,'');
 if(!label||!group||!info.includes(','))throw Error('Не удалось распознать ведомость Дневник.ру.');
 const type=/экзам/i.test(label)?'exam':/зач[её]т/i.test(label)?'credit':/курсов/i.test(label)?'course':'';
 const name=info.slice(info.indexOf(',')+1).trim();
 return {group,year:'',term:'',file,kind:'exam',columns:[series(name,type,2,label+' · '+info.split(',')[0])]};
}
const journalSheet=s=>/^Группа\s*:/i.test(s.rows[0]?.[0])&&/^Дисциплина\s*:/i.test(s.rows[2]?.[0]);
function parseJournalBook(sheets,file){
 const out=[];
 for(const sheet of sheets.filter(journalSheet)){
  const rows=sheet.rows,get=i=>journalText(rows[i]?.[0]).replace(/^[^:]*:\s*/,'');
  const group=get(0).replace(/\s+\(.*$/,''),year=journalYear(get(1)),name=get(2),teacher=get(3);
  const i=rows.findIndex(r=>r.some(c=>/^[12]\s*сем/i.test(c)));
  if(i<0)throw Error('Не найден семестр на листе '+sheet.name+'.');
  const names=rows.slice(i+1).filter(r=>/^\d+$/.test(r[0])&&r[1]);
  const cols=rows[i].flatMap((t,j)=>{
   t=journalText(t);
   const term=t.match(/^([12])\s*сем/i)?.[1];
   const type=term?'sem':/^год$/i.test(t)?'annual':/^экзамен$/i.test(t)?'exam':/^итог$/i.test(t)?'final':null;
   if(!type)return [];
   const entries=names.map(r=>[journalText(r[1]),journalGrade(r[j])]);
   if(!term&&!entries.some(x=>x[1]))return [];
   return [{name,type,source:t,term,entries,teacher,sheet:sheet.name}];
  });
  const terms=[...new Set(cols.map(c=>c.term).filter(Boolean))];
  // Общий итог книги не должен попасть сразу в два семестра.
  const finalTerm=cols.filter(c=>c.term&&c.entries.some(([,v])=>v)).at(-1)?.term||terms.at(-1);
  for(const term of terms){
   let part=out.find(x=>x.term===term&&x.year===year&&groupKey(x.group)===groupKey(group));
   if(!part){part={group,year,term,file,kind:'book',columns:[]};out.push(part)}
   part.columns.push(...cols.filter(c=>c.term===term||!c.term&&term===finalTerm));
  }
 }
 if(!out.length)throw Error('Не найден журнал с листами дисциплин. Для обычной сводной используйте импорт таблицы.');
 return out;
}
async function journalSources(files){
 if(files.length>80||sum(files.map(f=>f.size))>48e6)throw Error('Выберите до 80 файлов общим размером до 48 МБ.');
 const parts=[],seen=new Set(),duplicates=[],errors=[];
 async function read(file,buf){
  try{
   if(/\.zip$/i.test(file)){
    const books=await unzip(buf,true);
    if(!books.size)throw Error('Нет журналов XLSX.');
    for(const [name,bytes] of books)await read(name,bytes);
    return;
   }
   const loaded=/\.xlsx$/i.test(file)?parseJournalBook(await readWorkbook(buf),file):[parseJournalXls(decoder.decode(buf),file)];
   for(const p of loaded){
    const key=JSON.stringify({...p,file:''});
    if(seen.has(key)){duplicates.push(file);continue}
    seen.add(key);parts.push(p);
   }
  }catch(e){errors.push(file+' — '+e.message)}
 }
 for(const f of files)await read(f.name,await f.arrayBuffer());
 if(!parts.length)throw Error(errors.join(' ')||'Нет данных для загрузки.');
 return {parts,duplicates,errors};
}
