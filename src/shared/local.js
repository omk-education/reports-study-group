let P,storageOK=true,dirty=false,historyBack=[],historyNext=[],dialogAction=null;
function notify(t){el('toast').textContent=t;clearTimeout(notify.timer);notify.timer=setTimeout(()=>el('toast').textContent='',4500)}
function modal(title,body,action,accept='Применить'){
 let m=el('modal');dialogAction=action;
 m.innerHTML='<div class="between head"><h2>'+esc(title)+'</h2>'+btn('close','','close','flat','Закрыть')+'</div><div class="body">'+body+'<p class="bad" role="alert" id="err"></p></div>'+(action?'<div class="end">'+btn('close','Отмена')+btn('accept',accept,'','primary')+'</div>':'');
 if(!m.open)m.showModal();m.scrollTop=0;
}
function closeModal(){el('modal').close();dialogAction=null}
function fail(e){let text=e.message||String(e);if(el('modal').open)el('err').textContent=text;else notify(text)}
function ask(title,body,fn,label){modal(title,'<p>'+esc(body)+'</p>',()=>{closeModal();fn()},label)}
function remember(){historyBack.push(JSON.stringify(P));if(historyBack.length>45)historyBack.shift();historyNext=[]}
function save(){
 dirty=true;
 try{localStorage.setItem(storageKey,JSON.stringify(P));storageOK=true}catch{storageOK=false}
 updateState();
}
function updateState(){
 if(el('status'))el('status').innerHTML=storageOK?(dirty?'Черновик сохранён':'Локальный проект'):'Нет автосохранения';
 for(const [a,arr] of [['undo',historyBack],['redo',historyNext]]){const b=$('[data-act="'+a+'"]');if(b)b.disabled=!arr.length}
}
function change(fn,refresh=true){remember();fn();save();if(refresh)render()}
function back(next){let a=next?historyNext:historyBack,b=next?historyBack:historyNext;if(!a.length)return;b.push(JSON.stringify(P));P=JSON.parse(a.pop());save();render()}
function inputDialog(title,label,fn,value='',extra=''){
 modal(title,'<label class="field">'+esc(label)+'<input id="single" value="'+esc(value)+'"></label>'+extra,()=>{
  const v=el('single').value.trim();if(!v)throw Error('Заполните поле.');fn(v);closeModal();
 });el('single').focus();el('single').select();
}
function fileSelect(accept,fn){
 let f=el('file');f.accept=accept;f.value='';f.onchange=async()=>{try{if(f.files.length)await fn(f.files[0])}catch(e){fail(e)}};f.click();
}
function selectLocalFiles(accept,onFiles){
 const input=document.createElement('input');
 input.type='file';input.multiple=true;input.accept=accept;
 input.onchange=()=>{if(input.files.length)onFiles([...input.files]).catch(fail)};
 input.click();
}
function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
window.addEventListener('beforeunload',e=>{if(!storageOK&&dirty){e.preventDefault();e.returnValue=''}});
