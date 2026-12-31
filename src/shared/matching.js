function norm(t){return String(t??'').trim().toLowerCase().replace(/ё/g,'е').replace(/[.\s]/g,'')}
// Извлекаем только текст таблиц. HTML, внешние стили и ссылки из XLS не открываются.
const journalText=x=>String(x??'').replace(/\s+/g,' ').trim();
const groupKey=x=>norm(x).replace(/[«»"“”]/g,'');
const journalYear=x=>String(x||'').replace(/\s*[–—/-]\s*/,'-');
function nameKey(s){
 const parts=journalText(s).toLowerCase().replace(/ё/g,'е').split(/[.,\s]+/).filter(Boolean);
 return [parts[0],parts.slice(1).map(x=>x[0]).join('')].join(':');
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
