// Формат ZIP. Запись без сжатия, чтение Deflate средствами браузера.
const encoder=new TextEncoder(),decoder=new TextDecoder();
const crcTable=range(256).map(n=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc(a){let c=-1;for(let v of a)c=c>>>8^crcTable[(c^v)&255];return (c^-1)>>>0}
function zip(files,mime='application/zip'){
 const parts=[],central=[];let off=0,cd=0;
 function header(n){let a=new Uint8Array(n),v=new DataView(a.buffer);return [a,(p,x)=>v.setUint16(p,x,true),(p,x)=>v.setUint32(p,x,true)]}
 for(let [path,raw] of Object.entries(files)){
  let name=encoder.encode(path),a=typeof raw==='string'?encoder.encode(raw):raw;
  const [h,w,d]=header(30);d(0,0x04034b50);w(4,20);w(6,2048);w(12,33);d(14,crc(a));d(18,a.length);d(22,a.length);w(26,name.length);
  const [b,u,t]=header(46);t(0,0x02014b50);u(4,20);b.set(h.slice(4),6);t(42,off);
  parts.push(h,name,a);central.push(b,name);off+=30+name.length+a.length;cd+=46+name.length;
 }
 let [end,w,d]=header(22);d(0,0x06054b50);w(8,central.length/2);w(10,central.length/2);d(12,cd);d(16,off);
 return new Blob([...parts,...central,end],{type:mime});
}
async function unzip(buffer,archive=false){
 let v=new DataView(buffer),a=new Uint8Array(buffer),u=p=>v.getUint16(p,true),d=p=>v.getUint32(p,true),pos=a.length-22;
 while(pos>=0&&pos>=a.length-65557&&d(pos)!==0x06054b50)pos--;
 if(pos<0||d(pos)!==0x06054b50)throw Error('Файл не является книгой XLSX или XLSM.');
 let n=u(pos+10),p=d(pos+16),files=new Map(),total=0;
 for(let i=0;i<n;i++){
  if(d(p)!==0x02014b50)throw Error('Повреждён архив.');
  let name=decoder.decode(a.slice(p+46,p+46+u(p+28))),l=d(p+42),size=d(p+24),method=u(p+10),check=d(p+16),packed=d(p+20);
  // Журналы Дневник.ру хранят даже небольшие размеры в дополнительном поле ZIP64.
  if([size,packed,l].includes(0xffffffff)){
   const end=p+46+u(p+28)+u(p+30);
   let pos=p+46+u(p+28);
   while(pos+4<=end&&u(pos)!==1)pos+=4+u(pos+2);
   if(pos+4>end)throw Error('Не найдены размеры ZIP64.');
   const limit=pos+4+u(pos+2);
   pos+=4;
   const expand=x=>{
    if(x!==0xffffffff)return x;
    if(limit>end||pos+8>limit||d(pos+4)!==0)throw Error('Недопустимый размер файла ZIP64.');
    pos+=8;return d(pos-8);
   };
   size=expand(size);packed=expand(packed);l=expand(l);
  }
  if(d(l)!==0x04034b50)throw Error('Нет локального заголовка файла.');
  const start=l+30+u(l+26)+u(l+28);
  p+=46+u(p+28)+u(p+30)+u(p+32);
  if(archive){
   if(!/\.xlsx$/i.test(name)||name.startsWith('__MACOSX/'))continue;
   if(files.has(name)||files.size>=40)throw Error('Повтор имени или слишком много книг в архиве.');
  }else if(!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(name))continue;
  if((total+=size)>48e6||![0,8].includes(method))throw Error('Книга слишком велика или использует неподдерживаемое сжатие.');
  if(start+packed>a.length)throw Error('Повреждены данные архива.');
  let raw=a.subarray(start,start+packed);
  if(method===8){
   let reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),out=new Uint8Array(size),o=0;
   for(;;){let x=await reader.read();if(x.done)break;if(o+x.value.length>size){reader.cancel();throw Error('Ошибка размера листа.')}out.set(x.value,o);o+=x.value.length}
   raw=out;
  }
  if(raw.length!==size||crc(raw)!==check)throw Error('Повреждены данные книги.');
  if(archive){files.set(name,raw.slice().buffer);continue}
  let xml=decoder.decode(raw);if(/<!DOCTYPE/i.test(xml))throw Error('Недопустимый XML.');
  files.set(name,new DOMParser().parseFromString(xml,'application/xml'));
 }
 return files;
}
function col(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode((i-1)%26+65)+s;return s}
function idx(a){let i=0;for(let ch of a.replace(/[^A-Z]/g,''))i=i*26+ch.charCodeAt(0)-64;return i-1}
async function readWorkbook(buffer){
 const files=await unzip(buffer),all=(x,k)=>Array.from(x?.getElementsByTagNameNS('*',k)||[]),get=(x,k)=>x.getAttribute(k),strings=all(files.get('xl/sharedStrings.xml'),'si').map(si=>all(si,'t').map(t=>t.textContent).join(''));
 let rel=Object.fromEntries(all(files.get('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[get(r,'Id'),get(r,'Target')]));
 let sheets=[];
 for(let sh of all(files.get('xl/workbook.xml'),'sheet')){
  let target=rel[get(sh,'r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')];
  let xml=target&&files.get(target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,''));
  if(!xml)continue;
  let rows=[];
  for(let c of all(xml,'c')){
   const ref=get(c,'r'),type=get(c,'t'),r=parseInt(ref.replace(/^\D+/,''))-1,j=idx(ref);
   let v=type==='inlineStr'?all(c,'t').map(t=>t.textContent).join(''):all(c,'v')[0]?.textContent;
   if(type==='s')v=strings[+v];
   if(v==null||v==='')continue;
   if(r>15000||j>1500)throw Error('Слишком много строк или столбцов в книге.');
   (rows[r]??=[])[j]=String(v).trim();
  }
  const hidden=new Set();
  for(let col of all(xml,'col'))if(['1','true'].includes(get(col,'hidden')))for(let j=+get(col,'min')-1;j<Math.min(1501,+get(col,'max'));j++)hidden.add(j);
  const values=Array.from(rows,r=>r||[]);values.hidden=hidden;
  sheets.push({name:get(sh,'name'),rows:values});
 }
 if(!sheets.length)throw Error('Нет доступных листов.');return sheets;
}
