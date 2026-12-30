function norm(t){return String(t??'').trim().toLowerCase().replace(/ё/g,'е').replace(/[.\s]/g,'')}
function normalize(v,kind){
 const t=String(v??'').trim(),n=norm(t);if(!t)return '';
 if(kind==='grade'){
  if(/^[2345]$/.test(t))return t;
  if(['з','зч','зач','зачет','зачтено','+'].includes(n))return 'зач.';
  if(['нз','нзч','н/з','незач','незачет','незачтено'].includes(n))return 'незач.';
  if(['на','н/а','неат','неатт','неаттестован'].includes(n))return 'н/а';
  if(['ну','н/у','ну/п','н/аув','н/а(ув)'].includes(n))return 'н/у';
  if(['-','–','—','осв'].includes(n))return '—';
 }else if(kind==='plan'){
  if(['иуп','1','инд','индивидуальный'].includes(n))return 'ИУП';
  if(['0','общий','обычный','оуп'].includes(n))return 'Общий';
 }else if(kind==='behavior'){
  if(['прим','примерное','п'].includes(n))return 'прим.';
  if(['удовл','удов','удовлетворительное','у'].includes(n))return 'удовл.';
  if(['неуд','неудовл','неудовлетворительное','н'].includes(n))return 'неудовл.';
 }else if(kind==='effort'){if(/^[2-5]$/.test(t))return t}
 else if(kind==='hour'||kind==='ach'){if(/^\d{1,6}$/.test(t))return String(+t)}
 else if(kind==='money'){if(/^\d{1,8}([.,]\d{1,2})?$/.test(t))return String(+t.replace(',','.'))}
 else return t;
 throw Error('Недопустимое значение «'+t.slice(0,40)+'».');
}
function put(s,c,v){
 if(c.kind==='grade'&&c.c.type==='annual')(s.yearGrades??={})[c.key]=v;
 else if(c.kind==='grade')s.grades[c.key]=v;
 else if(c.kind==='hour')(s.hours[period]??=['','','',''])[c.key]=v;
 else if(c.kind==='money'||c.kind==='ach')s[c.kind][c.key]=v;
 else if(c.kind==='plan')s.individual=v==='ИУП';
 else s[c.key]=v;
}
const coords=td=>td.dataset.pos.split(',').map(Number);
const at=(r,j)=>$('[data-pos="'+r+','+j+'"]');
const bounds=()=>selection?[Math.min(selection[0],selection[2]),Math.min(selection[1],selection[3]),Math.max(selection[0],selection[2]),Math.max(selection[1],selection[3])]:[0,0,0,0];
function selectCell(r,j,extend=false){
 if(!at(r,j))return;
 selection=extend&&selection?[selection[0],selection[1],r,j]:[r,j,r,j];showPosition();
 const [y,x,b,a]=bounds();
 $$('.grid .chosen').forEach(td=>td.classList.remove('chosen'));
 for(let i=y;i<=b;i++)for(let k=x;k<=a;k++)at(i,k)?.classList.add('chosen');
 el('selInfo').textContent=(y===b&&x===a)?gridCols[x].title:'Выделено '+(b-y+1)+' × '+(a-x+1);
}
function refreshCells(){
 $$('.grid td[data-pos]').forEach(td=>{
  let [r,j]=coords(td),c=gridCols[j],v=value(gridRows[r],c),input=td.querySelector('input');
  if(input){input.value=v;input.className=c.kind==='text'?'left':cellClass(v,c)}
  else if(c.kind!=='tools')td.textContent=v;
 });updateBottom();
}
function applyBlock(data,fill=false){
 if(!gridRows.length||!at(0,0))throw Error('Сначала добавьте строки и дисциплины.');
 const [r,j,b,a]=bounds(),changes=[];
 if(fill||data.length===1&&data[0].length===1&&(a>j||b>r))data=range(b-r+1).map(()=>range(a-j+1).map(()=>data[0][0]));
 data.forEach((line,i)=>line.forEach((v,k)=>{
  let s=gridRows[r+i],c=gridCols[j+k];
  if(!s||!c)throw Error('Диапазон выходит за границы таблицы. Проверьте начальную ячейку.');
  if(!editable(s,c)){if(!v||fill||String(v)===value(s,c))return;throw Error('Столбец «'+c.title+'» недоступен для этой строки.')}
  try{const t=normalize(v,c.kind);if(t!==value(s,c))changes.push([s,c,t])}catch(e){throw Error('Строка '+(r+i+1)+', '+c.title+'. '+e.message)}
 }));
 if(!changes.length)return;
 remember();for(let x of changes)put(...x);save();
 if(changes.some(x=>x[1].kind==='plan'))drawTable(true);else{refreshCells();selectCell(r,j);selectCell(r+data.length-1,j+Math.max(...data.map(x=>x.length))-1,true)}
 notify('Изменено ячеек — '+changes.length);
}
function clipText(){
 let [r,j,b,a]=bounds(),whole=!selection;
 if(whole){b=gridRows.length-1;a=gridCols.length-1}
 const ids=range(a-j+1).map(i=>j+i).filter(i=>gridCols[i].kind!=='tools');
 return gridRows.slice(r,b+1).map(s=>[...(whole?[s.name]:[]),...ids.map(i=>value(s,gridCols[i]))].join('\t')).join('\n');
}
function parseText(text){
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
 let first=text.split('\n')[0],sep=first.includes('\t')?'\t':first.includes(';')?';':first.includes(',')?',':'\t';
 let rows=[],line=[],s='',q=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'&&(q||s==='')){if(q&&text[i+1]==='"'){s+='"';i++}else q=!q}
  else if(!q&&(c===sep||c==='\n')){line.push(s.trim());s='';if(c==='\n'){rows.push(line);line=[]}}
  else s+=c;
 }
 if(q)throw Error('Незакрытые кавычки.');
 line.push(s.trim());rows.push(line);return rows;
}
function pasteDialog(kind){
 let names=kind==='names',subjects=kind==='subjects';
 let tip=names?'По одному ФИО в строке. Можно вставить столбцы «№», «ФИО», «План» или список без номера. Для индивидуального плана укажите ИУП во втором столбце.':subjects?'Столбцы из Excel — название, вид контроля, план. Поддерживаются семестр, практика, зачёт, экзамен, курсовая работа. Можно вставить только названия.':'Вставьте прямоугольный блок из Excel. Начало — выделенная ячейка или первая строка. Пустые ячейки очищают значения.';
 modal(names?'Добавить список студентов':subjects?'Добавить дисциплины':'Вставить данные','<p>'+tip+'</p><textarea id="bulk" rows="9" placeholder="Ctrl + V"></textarea>'+(subjects?'<label class="field">Вид по умолчанию<select id="defaultType">'+opt(types,'sem')+'</select></label>':names?'<label><input id="defaultPlan" type="checkbox">По умолчанию ИУП</label>':''),()=>{
  if(!el('bulk').value.trim())throw Error('Вставьте данные.');
  let rows=parseText(el('bulk').value);
  if(names||subjects)addRows(rows,subjects,subjects?el('defaultType').value:el('defaultPlan').checked);
  else applyBlock(rows);
  closeModal();
 });el('bulk').focus();
}
function typeOf(t){
 let k=norm(t);
 if(k.includes('курс')||k==='кр')return 'course';if(k.includes('практ'))return 'practice';if(k.includes('зач'))return 'credit';if(k.includes('экз'))return 'exam';if(k.includes('сем'))return 'sem';if(Object.hasOwn(types,k))return k;
 throw Error('Неизвестный вид контроля «'+t+'».');
}
function readPlan(v){if(!v||['all','общийииуп','все','оба'].includes(norm(v)))return 'all';if(Object.hasOwn(plans,v))return v;return normalize(v,'plan')==='ИУП'?'individual':'main'}
function importRows(rows,subs,def){
 const arr=[];
 for(let row of rows){
  let a=Array.from(row,v=>String(v??'').trim());
  if(/^\d+[.)]?$/.test(a[0])&&a[1])a.shift();
  const [name,t,p]=a;
  if(!name||/^(фио(студента)?|№.*|название(дисциплины)?|дисциплина|предмет|наименование)$/.test(norm(name)))continue;
  if(subs)arr.push(subject(name,t?typeOf(t):def,readPlan(p)));
  else arr.push(person(name,t?normalize(t,'plan')==='ИУП':!!def));
 }if(!arr.length)throw Error('Нет строк для добавления.');return arr;
}
function addRows(rows,subs,def){
 const arr=importRows(rows,subs,def),current=subs?P.subjects:P.students;
 const keys=new Set(current.map(x=>norm(x.name)+(subs?x.type+x.plan:'')));
 const unique=arr.filter(x=>{let k=norm(x.name)+(subs?x.type+x.plan:'');if(keys.has(k))return false;keys.add(k);return true});
 if(!unique.length)throw Error('Эти строки уже есть в проекте.');
 change(()=>{current.push(...unique);filter='all';query=''});notify('Добавлено '+unique.length+' · Пропущено повторов '+(arr.length-unique.length));
}
