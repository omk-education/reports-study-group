function norm(t){return String(t??'').trim().toLowerCase().replace(/ё/g,'е').replace(/[.\s]/g,'')}
function normalize(v,kind){
 const t=String(v??'').trim(),n=norm(t);
 if(kind==='name'){
  if(!t)throw Error('ФИО не может быть пустым.');
  return t.replace(/\s+/g,' ');
 }
 if(!t)return '';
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
const selectedRows=()=>{
 const [y,,b]=bounds();
 return selection?.rows||range(b-y+1).map(i=>y+i);
};
function selectCell(r,j,extend=false){
 if(!at(r,j))return;
 selection=extend&&selection?[selection[0],selection[1],r,j]:[r,j,r,j];
 paintSelection();
}
function pickRows(j,r){
 if(gridCols[j]?.kind!=='grade')return;
 const [y,x,b,a]=bounds();
 let rows=r==null?gridRows.map((_,i)=>i):selection&&x===j&&a===j?selectedRows():[];
 if(r!=null)rows=rows.includes(r)?rows.filter(i=>i!==r):[...rows,r];
 rows=rows.filter(i=>editable(gridRows[i],gridCols[j])).sort((a,b)=>a-b);
 selection=rows.length?Object.assign([rows[0],j,rows.at(-1),j],{rows}):null;
 paintSelection();
}
function paintSelection(){
 $$('.grid .chosen').forEach(td=>td.classList.remove('chosen'));
 $$('.currentHeader').forEach(n=>n.classList.remove('currentHeader'));
 if(el('selInfo'))el('selInfo').textContent='';
 if(!selection){
  if(el('cellContext'))el('cellContext').textContent='Выберите ячейки или нажмите на название предмета';
  return;
 }
 const [y,x,b,a]=bounds();
 for(const i of selectedRows())for(let k=x;k<=a;k++){
  if(page!=='grades'||editable(gridRows[i],gridCols[k]))at(i,k)?.classList.add('chosen');
 }
 showPosition();
 el('selInfo').textContent=(y===b&&x===a)?gridCols[x].title:'Выделено ячеек · '+$$('.grid .chosen').length;
}
function refreshCells(){
 $$('.grid td[data-pos]').forEach(td=>{
  let [r,j]=coords(td),c=gridCols[j],v=value(gridRows[r],c),input=td.querySelector('input,select');
  if(input){
   input.value=v;input.setAttribute('aria-label',gridRows[r].name+' · '+c.title);
   if(c.kind!=='plan')input.className=['text','name'].includes(c.kind)?'left':cellClass(v,c);
   if(c.kind==='name')input.title=v;
  }
  else if(c.kind!=='tools')td.textContent=v;
 });updateBottom();
}
function applyBlock(data,fill=false){
 if(!gridRows.length||!at(0,0))throw Error('Сначала добавьте строки и дисциплины.');
 const [r,j,b,a]=bounds(),changes=[];
 const rows=selection?.rows,scalar=data.length===1&&data[0].length===1;
 if(rows&&!scalar&&(data.length!==rows.length||data.some(line=>line.length!==1)))throw Error('Для выбранных студентов вставьте одну оценку или столбец из '+rows.length+' значений.');
 const repeat=fill||scalar&&(a>j||b>r);
 if(repeat)data=selectedRows().map(()=>range(a-j+1).map(()=>data[0][0]));
 data.forEach((line,i)=>line.forEach((v,k)=>{
  const row=rows?rows[i]:r+i;let s=gridRows[row],c=gridCols[j+k];
  if(!s||!c)throw Error('Диапазон выходит за границы таблицы. Проверьте начальную ячейку.');
  if(!editable(s,c)){if(!v||repeat||String(v)===value(s,c))return;throw Error('Столбец «'+c.title+'» недоступен для этой строки.')}
  try{const t=normalize(v,c.kind);if(t!==value(s,c))changes.push([s,c,t])}catch(e){throw Error('Строка '+(row+1)+', '+c.title+'. '+e.message)}
 }));
 if(!changes.length)return;
 const renamed=new Map(changes.filter(x=>x[1].kind==='name').map(([s,c,v])=>[s,v]));
 if(renamed.size&&P.students.some(s=>renamed.has(s)&&P.students.some(t=>s!==t&&norm(renamed.get(s))===norm(renamed.get(t)||t.name))))throw Error('В группе уже есть студент с таким ФИО.');
 remember();for(let x of changes)put(...x);save();
 if(changes.some(x=>x[1].kind==='plan'))drawTable(true);else{
  refreshCells();
  if(!rows)selection=[r,j,r+data.length-1,j+Math.max(...data.map(x=>x.length))-1];
  paintSelection();
 }
 notify('Изменено ячеек — '+changes.length);
}
function clipText(){
 let [r,j,b,a]=bounds(),whole=!selection;
 if(whole){b=gridRows.length-1;a=gridCols.length-1}
 const ids=range(a-j+1).map(i=>j+i).filter(i=>gridCols[i].kind!=='tools');
 return (selection?.rows?selectedRows().map(i=>gridRows[i]):gridRows.slice(r,b+1)).map(s=>[...(whole&&page!=='students'?[s.name]:[]),...ids.map(i=>value(s,gridCols[i]))].join('\t')).join('\n');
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
 const subjects=kind==='subjects';
 const tip=subjects?'Вставьте названия, виды контроля и планы из Excel. Для строк без вида или плана выберите значения ниже.':'Вставьте блок из Excel. Начало — выделенная ячейка или первая строка. Пустые ячейки очищают значения.';
 modal(subjects?'Добавить дисциплины':'Вставить данные','<p>'+tip+'</p><textarea id="bulk" rows="9" placeholder="Ctrl + V"></textarea>'+(subjects?'<div class="fields"><label class="field">Вид по умолчанию<select id="defaultType">'+opt(types,'sem')+'</select></label><label class="field">План по умолчанию<select id="defaultScope">'+opt(plans,planScope)+'</select></label></div>':''),()=>{
  if(!el('bulk').value.trim())throw Error('Вставьте данные.');
  const rows=parseText(el('bulk').value);
  if(subjects)addRows(rows,true,el('defaultType').value,el('defaultScope').value);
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
function importRows(rows,subs,def,scope='all'){
 const arr=[];
 for(let row of rows){
  let a=Array.from(row,v=>String(v??'').trim());
  if(/^\d+[.)]?$/.test(a[0])&&a[1])a.shift();
  const [name,t,p]=a;
  if(!name||/^(фио(студента)?|№.*|название(дисциплины)?|дисциплина|предмет|наименование)$/.test(norm(name)))continue;
  if(subs)arr.push(subject(name,t?typeOf(t):def,readPlan(p||scope)));
  else arr.push(person(name,t?normalize(t,'plan')==='ИУП':!!def));
 }if(!arr.length)throw Error('Нет строк для добавления.');return arr;
}
function addRows(rows,subs,def,scope){
 const arr=importRows(rows,subs,def,scope),current=subs?P.subjects:P.students;
 const keys=new Set(current.map(x=>norm(x.name)+(subs?x.type+x.plan:'')));
 const unique=arr.filter(x=>{let k=norm(x.name)+(subs?x.type+x.plan:'');if(keys.has(k))return false;keys.add(k);return true});
 if(!unique.length)throw Error('Эти строки уже есть в проекте.');
 change(()=>{current.push(...unique)});notify('Добавлено '+unique.length+' · Пропущено повторов '+(arr.length-unique.length));
}
function rosterPanel(many){
 if(page!=='students')navigate('students');
 selection=null;paintSelection();
 const holder=el('rosterPanel'),iup=filter==='individual';
 holder.innerHTML='<div class="box rosterEditor">'+
  (many?'<label class="field">Список из Excel<textarea id="nameList" rows="4" placeholder="По одному ФИО в строке. Можно вставить столбцы №, ФИО, план."></textarea></label>':
  '<label class="field">Фамилия, имя, отчество<input autocomplete="off" id="newStudent" placeholder="Введите ФИО"></label>')+
  '<label class="field">'+(many?'План по умолчанию':'Учебный план')+'<select id="newPlan">'+opt({main:'Общий',individual:'ИУП'},iup?'individual':'main')+'</select></label>'+
  '<div class="actions">'+btn('addRoster',many?'Добавить список':'Добавить','plus','primary')+btn('hideRoster','Закрыть')+'</div></div>';
 holder.querySelector(many?'textarea':'input').focus();
}
function commitRoster(){
 const many=el('nameList');
 const iup=el('newPlan').value==='individual';
 if(many){addRows(parseText(many.value),false,iup);return}
 const input=el('newStudent'),name=normalize(input.value,'name');
 if(P.students.some(s=>norm(s.name)===norm(name))&&input.dataset.confirm!==name){
  input.dataset.confirm=name;
  notify('Такое ФИО уже есть. Для добавления полного тёзки снова нажмите «Добавить».');return;
 }
 change(()=>P.students.push(person(name,iup)));
 rosterPanel(false);el('newPlan').value=iup?'individual':'main';
 notify('Студент добавлен · '+name);
}
