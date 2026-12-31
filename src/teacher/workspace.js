let lessonSearch='',lessonFilter='all';
const lessonKeys=['plan','done','size','marks0','marks1','marks2','marks3','kind','att0','att1','att2','att3'];
const lessonLabels=['План','Факт','Чел.','5','4','3','2, н/а','Вид','5','4','3','2, н/а'];
function lessonValue(row,k){
 const key=lessonKeys[k];
 if(k<3||k===7)return row[key]??'';
 const vector=k<7?row.marks:row.att;
 if(!sum(vector)&&(k<7?row.size===null:!row.kind))return '';
 return vector[Number(key.at(-1))];
}
function lessonMarkup(r,i){
 const cells=lessonKeys.map((key,k)=>{
  const label=(k<3?'':k<7?'Семестр · ':'Аттестация · ')+lessonLabels[k];
  return '<td class="entry '+(k>=7?'att':'')+'"><input autocomplete="off" data-entry-col="'+k+'" '+(k===7?'list="kinds"':'inputmode="numeric"')+' aria-label="'+esc(r.title+' · '+label)+'" placeholder="–" value="'+esc(lessonValue(r,k))+'"></td>';
 }).join('');
 return '<tr data-order="lesson-'+i+'" data-lesson="'+i+'"><td><div class="serial">'+grip('lessons',{name:r.title})+(i+1)+'</div></td><td><button class="flat titleLink" data-act="teacherRow:'+i+'">'+esc(r.title||'Указать дисциплину')+'</button><small class="bad"></small></td>'+cells+'<td class="metric"></td><td class="metric"></td><td class="metric"></td><td>'+btn('removeLesson:'+i,'','trash','flat','Удалить строку')+'</td></tr>';
}
function lessonTable(rows){
 return '<div class="between findLessons"><div class="actions"><input id="lessonSearch" type="search" aria-label="Поиск дисциплины или группы" placeholder="Дисциплина или группа" value="'+esc(lessonSearch)+'"><select id="lessonFilter" aria-label="Отбор строк">'+opt({all:'Все строки',issues:'Требуют проверки',exam:'Экзамены',credit:'Дифзачёты',none:'Без аттестации'},lessonFilter)+'</select><small id="lessonCount"></small></div><small>Enter ↓ · Tab → · Ctrl+V из Excel</small></div>'+
 '<div class="lessonTable"><table><thead><tr><th rowspan="2">№</th><th rowspan="2">Дисциплина и группа</th><th colspan="3">Нагрузка</th><th colspan="4" class="sem">Семестр</th><th colspan="5" class="att">Аттестация</th><th colspan="3">Итоги семестра</th><th rowspan="2"></th></tr><tr>'+
 lessonLabels.map((t,i)=>'<th class="'+(i>=7?'att':i>=3?'sem':'')+'">'+t+'</th>').join('')+
 '<th title="Успеваемость">ПУ</th><th title="Качество">КПУ</th><th title="Средний балл">Ср.</th></tr></thead><tbody>'+rows.map(lessonMarkup).join('')+'</tbody></table></div>'+
 '<div id="noLessons" hidden>Совпадений нет. '+btn('clearSearch','Показать все')+'</div>';
}
function refreshLessons(){
 const d=teacherData(),rows=d.rows,issues=rows.filter(lessonProblem).length;
 const stats=overallStats(rows,'marks');
 const missing=[['name','преподавателя'],['caption','комиссию'],['year','учебный год']].filter(([key])=>!d[key]);
 const need=issues||!rows.length||missing.length;
 $('[data-act=teacherExcel]').disabled=!!need;
 el('readiness').textContent=missing.length?'Укажите '+missing.map(x=>x[1]).join(', '):!rows.length?'Добавьте дисциплины':issues?'Проверьте строки перед выгрузкой':'Отчёт готов к выгрузке';
 el('readiness').className=need?'muted':'ok';
 if(!rows.length)return;
 const total=k=>rows.some(r=>r[k]===null)?'—':sum(rows.map(r=>r[k]));
 const metrics=[['Дисциплины и группы',rows.length],['Часы · факт / план',total('done')+' / '+total('plan')],['С аттестацией',rows.filter(r=>r.kind&&sum(r.att)).length],['ПУ / КПУ за семестр',issues?'—':percentTeacher(stats[4])+' / '+percentTeacher(stats[5])]];
 el('lessonStats').innerHTML=metrics.map(([t,v])=>'<div><small>'+t+'</small><strong>'+v+'</strong></div>').join('')+'<div>'+btn('issues',issues?'Проверить · '+issues:'Без ошибок',issues?'search':'check',issues?'attention':'ok')+'</div>';
 el('draftArea').hidden=!(issues&&rows.some(r=>r.kind&&sum(r.att)));
 let count=0;
 for(const tr of $$('[data-lesson]')){
  const row=rows[+tr.dataset.lesson],error=lessonProblem(row),stat=vectorStats(row.marks);
  tr.hidden=!norm(row.title).includes(norm(lessonSearch))||!(lessonFilter==='all'||lessonFilter==='issues'&&error||lessonFilter==='exam'&&norm(row.kind)==='э'||lessonFilter==='credit'&&norm(row.kind)==='дз'||lessonFilter==='none'&&!row.kind);
  if(!tr.hidden)count++;
  tr.querySelector('.bad').textContent=error;
  tr.querySelectorAll('.metric').forEach((td,i)=>td.textContent=!row.size||sum(row.marks)!==row.size?'—':[percentTeacher(stat[4]),percentTeacher(stat[5]),stat[6]?.toFixed(1).replace('.',',')??'—'][i]);
  tr.querySelectorAll('input').forEach((x,k)=>{
   x.classList.toggle('needs',k<3?row[lessonKeys[k]]===null:k<7?!row.size||sum(row.marks)!==row.size:k===7?!row.kind&&!!sum(row.att):!!row.kind&&(!sum(row.att)||sum(row.att)>row.size));
  });
 }
 el('lessonCount').textContent=count+' из '+rows.length;
 el('noLessons').hidden=!!count;
}
function setLessonFilter(mode){
 lessonSearch='';lessonFilter=mode;
 if(el('lessonSearch')){el('lessonSearch').value='';el('lessonFilter').value=mode;refreshLessons()}
}
function editCells(input,values){
 const visible=$$('[data-lesson]:not([hidden])'),start=visible.indexOf(input.closest('tr')),col=+input.dataset.entryCol;
 if(start<0)return;
 const d=structuredClone(teacherData());
 values.forEach((line,i)=>line.forEach((raw,j)=>{
  const k=col+j,key=lessonKeys[k],tr=visible[start+i],v=raw.trim();
  if(!key||!tr)throw Error('Блок выходит за границы видимых строк или столбцов ввода.');
  const r=d.rows[+tr.dataset.lesson];
  if(k===7){
   if(v&&/^\d+$/.test(v))throw Error('В столбце «Вид» укажите Э, ДЗ или другой вид аттестации.');
   r.kind=v.toUpperCase();return;
  }
  if(v&&!/^\d{1,6}$/.test(v))throw Error('Введите целое число от 0 до 999999.');
  if(k<3)r[key]=teachNumber(v);
  else (k<7?r.marks:r.att)[Number(key.at(-1))]=Number(v);
 }));
 if(JSON.stringify(d)!==JSON.stringify(teacherData()))storeTeacher(d,false);
 for(const tr of visible.slice(start,start+values.length)){
  tr.querySelectorAll('input').forEach((x,k)=>x.value=lessonValue(d.rows[+tr.dataset.lesson],k));
 }
 refreshLessons();
}
function wireLessons(){
 if(el('lessonSearch')){
  el('lessonSearch').oninput=e=>{lessonSearch=e.target.value;refreshLessons()};
  el('lessonFilter').onchange=e=>{lessonFilter=e.target.value;refreshLessons()};
 }
 for(const x of $$('[data-entry-col]')){
  const original=()=>lessonValue(teacherData().rows[+x.closest('tr').dataset.lesson],+x.dataset.entryCol);
  x.onfocus=()=>x.select();
  x.onchange=()=>{try{editCells(x,[[x.value]])}catch(e){x.value=original();fail(e)}};
  x.onpaste=e=>{
   const t=e.clipboardData.getData('text/plain');
   if(!t||!/[\t\n\r]/.test(t))return;
   e.preventDefault();
   try{editCells(x,t.replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(line=>line.split('\t')))}catch(err){fail(err)}
  };
  x.onkeydown=e=>{
   if(e.key==='Escape'){x.value=original();x.blur();return}
   if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)&&x.value===String(original())){
    e.preventDefault();back(e.code==='KeyY'||e.shiftKey);return;
   }
   if(x.hasAttribute('list')&&e.key.startsWith('Arrow'))return;
   if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();
   const cells=$$('[data-lesson]:not([hidden]) [data-entry-col="'+x.dataset.entryCol+'"]');
   const next=cells[cells.indexOf(x)+(e.key==='ArrowUp'||e.shiftKey?-1:1)];
   x.blur();next?.focus();
  };
 }
 refreshLessons();
}
