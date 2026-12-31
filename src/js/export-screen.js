function showDocs(){
 const opts=Object.entries(docs).map(([k,[v,ext,i]])=>'<button data-act="doc:'+k+'" class="'+(k===doc?'active':'')+'">'+icon(i)+'<span>'+v+'<small>'+ext+' · A4</small></span></button>').join('');
 const st=stats();
 el('content').innerHTML=(missingMessage()?'<div class="notice warn between"><span>Черновик. '+esc(missingMessage())+' Для окончательной выгрузки заполните все оценки учебного плана.</span>'+btn('review','Перейти к исправлению','arrow')+'</div>':'')+'<div class="docs"><section><div class="box list">'+opts+'</div>'+(doc==='report'?btn('nav:report','Редактировать отчёт','doc'):'')+(doc==='summary'?'<div class="box pad stack">'+field('pages','Сводная на А4',{1:'1 лист · альбомный',2:'2 листа · книжные'})+'<small>'+(P.meta.pages==='2'?'Для склейки обрежьте внутренние поля по границе таблицы. ФИО только на первом листе.':'Для широкой ведомости выберите два листа.')+'</small></div>':'')+'<p class="tiny muted">Печать в браузере — А4, масштаб 100%, без колонтитулов. Файл PDF можно сохранить через диалог печати.</p></section><div class="box"><div class="between tools"><strong id="pages"></strong><div class="actions">'+btn('print','Печать / PDF','print')+btn('export','Скачать '+docs[doc][1],'down','primary')+'</div></div><div id="preview"></div></div></div>';
 el('preview').innerHTML=paperPages(documentModel(doc));
 if(!ready(doc)){el('print').innerHTML='';for(let name of ['export','print'])$('[data-act="'+name+'"]').disabled=true}
 if(!ready('bundle'))$('[data-act="bundle"]').disabled=true;
 el('pages').textContent='А4 · листов '+el('preview').children.length;
 zoomPreview();
}
function zoomPreview(){if(!el('preview'))return;for(let p of $$('#preview .page'))p.style.zoom=Math.min(1,(el('preview').clientWidth-34)/p.offsetWidth)}
window.addEventListener('resize',zoomPreview);
