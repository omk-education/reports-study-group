function template(kind){
 let t=sheet(true,10),plan=kind!=='template';
 let data=plan?(kind==='subTemplate'?[subject('Математика'),subject('Математика','exam'),subject('Разработка приложения','course')]:courseList()).map(c=>[c.name,types[c.type],plans[c.plan]]):[];
 let header=plan?['Название','Вид контроля','План']:['ФИО','План','Семестр: Математика','Зачёт: Физическая культура','Экзамен: Математика','Курсовая работа: Проект','Поведение','Прилежание',...absLabels];
 t.widths=plan?[120,55,50]:[65,32,...header.slice(2).map(()=>35)];add(t,15,header);data.forEach(a=>add(t,8,a));
 download(excel([t],[plan?'План':'Группа']),(kind==='subExport'?'План '+suffix():plan?'Шаблон плана':'Шаблон ведомости')+'.xlsx');
}
function exported(id){
 let models=documentModel(id),ext=docs[id][1].toLowerCase(),name=docs[id][0]+' '+suffix()+'.'+ext;
 let blob=ext==='docx'?word(models[0]):excel(models,id==='summary'?(models.length===1?['Сводная']:['Сводная 1','Сводная 2']):[id==='absence'?'Пропуски':'Активность']);
 return {name,blob};
}
async function bundle(){
 let files={};for(let id of Object.keys(docs)){let {name,blob}=exported(id);files[name.replace(/[\\/:*?"<>|]/g,'-')]=new Uint8Array(await blob.arrayBuffer())}
 download(zip(files),'Документы '+suffix()+'.zip');
}
