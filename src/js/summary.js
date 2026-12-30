// Общая модель таблиц для печати, Excel и Word. Размеры в миллиметрах.
function sheet(land=true,fs=9){
 const width=land?277:190,height=land?190:277;
 return {land,width,height,fs,rows:[],before:[],after:[],widths:[],titles:0};
}
function cell(v='',span=1,cl='',down=1,formula=''){return {v,span,cl,down,formula}}
const C=cell;
const scale=(a,w)=>a.map(v=>v*w/sum(a));
function add(t,h,cells){t.rows.push({h,cells:cells.map(c=>typeof c==='object'?c:C(c))})}
function groups(a){let g=[];for(let t of a){if(g.at(-1)?.t===t)g.at(-1).n++;else g.push({t,n:1})}return g}
function summarySheets(){
 const m=P.meta,cs=courseList(),two=m.pages==='2',all=ordered(),included=counted(),tot=stats(),len=cs.length,normal=all.filter(s=>!s.individual).length;
 const cols=[['','№\nп/п'],['','Ф.И.О.'],...cs.map(c=>[c.type,c.name]),['b','поведение'],['e','прилежание'],...['по болезни','по заявлению','другая причина','неуважительная причина','итого'].map(x=>['hours',x]),...marks.slice(0,5).map(x=>['count',x])];
 const raw=[10,58,...cs.map(()=>8.7),10.5,6.6,6.6,6.6,6.6,6.6,7.5,6.5,6.5,6.5,6.5,6.5];
 const middle=Math.min(2+len,Math.max(2,Math.round((sum(raw)/2-68)/8.7)+2));
 const semEnd=2+courseList('sem').length;
 const split=two?(semEnd>2&&Math.abs(semEnd-middle)<=3?semEnd:middle):cols.length;
 const longest=Math.max(26,...cs.map(c=>c.name.length));
 const height=two?275:188, extra=all.length>normal?1:0;
 const rh=Math.min(two?6.6:5.1,(height- (two?65:48))/(all.length+extra+15));
 const vh=Math.min(height-rh*(all.length+extra+15),Math.max(two?66:48,Math.min(two?94:68,longest*(two?1.52:1.04))));
 const factor=Math.min(1,(height-vh)/(rh*(all.length+extra+15))),h=rh*factor;
 return (two?[[0,split],[split,cols.length]]:[[0,cols.length]]).map(([start,end],pi)=>{
  let t=sheet(!two),slice=cols.slice(start,end),w=scale(raw.slice(start,end),t.width),n=end-start;
  t.widths=w;t.fs=Math.min(two?10:8.2,h*2.15,Math.min(...w)*1.3);
  t.vh=vh;t.summary=true;t.lines=[0,2,2+cs.filter(x=>x.type==='sem').length,len+2,len+3,len+4,len+9].map(x=>x-start).filter(x=>x>=0);t.lines.push(0);t.num=pi+1;
  let left=['«УТВЕРЖДАЮ»','Директор ______________ '+m.director,'«____» ______________ 20____ г.'];
  let right=['В Е Д О М О С Т Ь','успеваемости и посещаемости','учащихся '+m.course+' курса специальности '+m.specialty+' за '+term()+' семестр '+m.year+' учебного года'];
  for(let i=0;i<3;i++){
   let head=two?(pi?[C(right[i],n,'plain')]:[C(left[i],2,i?'plain l':'plain'),...(n>2?[C('',n-2,'plain')]:[])]):[C(left[i],2,i?'plain l':'plain'),C(right[i],n-2,'plain')];
   add(t,h*(i===2?1.55:1.05),head);
  }
  add(t,h*.6,[C('',n,'plain')]);
  const first=[],second=[],third=[];
  for(let j=0;j<n;){
   const [key,title]=slice[j],k=j; j++;
   if(!key||key==='b'||key==='e'){first.push(C(title,1,key?'v':'',3));continue}
   const category=x=>['practice','credit','exam'].includes(x)?'att':x,cat=category(key);
   while(j<n&&category(slice[j][0])===cat)j++;
   const labels={sem:'семестровые оценки',att:'промежуточная аттестация',course:'курсовые работы',hours:'пропуски',count:'количество оценок'};
   first.push(C(labels[cat],j-k,'',cat==='att'?1:2));
   if(cat==='att')for(let g of groups(slice.slice(k,j).map(x=>x[0])))second.push(C(types[g.t].toLowerCase(),g.n));
   for(let p=k;p<j;p++)third.push(C(slice[p][1],1,key==='count'?'':'v'));
  }
  add(t,h,first);add(t,h,second);add(t,vh,third);t.titles=7;
  const ids=[],beh=2+len;
  all.forEach((s,i)=>{
   if(i===normal)add(t,h,[C(pi?'': 'Индивидуальный учебный план',n,'b l')]);
   let num=i<normal?i+1:i-normal+1,sc=score(s),data=[num,s.name,...cs.map(c=>grade(s,c)),s.behavior,s.effort,...hours(s),sum(hours(s)),...sc.n.slice(0,5)];
   let row=t.rows.length+1;if(!s.individual||m.include)ids.push(row);
   add(t,h,data.slice(start,end).map((v,j)=>{
    let x=j+start,f='';
    if(x===beh+6)f='SUM('+col(j-4)+row+':'+col(j-1)+row+')';
    if(!two&&len&&x>=beh+7)f='COUNTIF(C'+row+':'+col(beh-1)+row+','+col(j)+'$7)';
    return C(v,1,(x===1?'l ':'')+(i%2===0?'stripe':''),1,f);
   }));
  });
  add(t,h*.8,[C('',n,'')]);
  for(let z=0;z<5;z++){
   const line=[];
   for(let x=start;x<end;x++){
    let j=x-start,v='',f='',letter=col(j),refs=ids.map(r=>letter+r);
    if(x===0){line.push(C(marks[z],2,'total'));x++;continue}
    if(x<beh||x===beh+1){
     let vals=included.map(s=>x<beh?grade(s,cs[x-2]):s.effort);
     v=vals.filter(a=>a===marks[z]||z===0&&a==='зач.'||z===3&&a==='незач.'||z===4&&a==='н/у').length;
     if(refs.length&&refs.length<100)f=refs.map(ref=>'('+ref+'='+(z===4?'"н/а"':marks[z])+')'+([0,3,4].includes(z)?'+('+ref+'="'+({0:'зач.',3:'незач.',4:'н/у'})[z]+'")':'')).join('+');
    }else if(z===0&&x>=beh+2&&x<=beh+6||x===beh+7+z){
     v=x===beh+7+z?tot.n[z]:sum(included.map(s=>x===beh+6?sum(hours(s)):hour(s,x-beh-2)));
     if(refs.length&&refs.length<=200)f='SUM('+refs.join(',')+')';
    }
    line.push(C(v,1,'',1,f));
   }add(t,h,line);
  }
  add(t,h*.8,[C('',n,'plain')]);add(t,h*.8,[C('',n,'plain')]);
  ['ПУ','КПУ','ВПУ'].forEach((label,i)=>{
   const cells=[],hasMetrics=!two||pi===1,front=n-(hasMetrics?5:0);
   if(pi===0&&i){
    if(front>2)cells.push(C(i===1?'Классный руководитель':m.department,2,'plain total'),C(i===1?m.teacher:m.head,Math.min(front-2,14),'line'));
    else cells.push(C((i===1?'Классный руководитель':m.department)+' ______ '+(i===1?m.teacher:m.head),front,'plain'));
    if(front>16)cells.push(C('',front-16,'plain'));
   }else if(front)cells.push(C('',front,'plain'));
   if(hasMetrics)cells.push(C(label,1,'plain'),C('–',1,'plain'),C([tot.pu,tot.kpu,tot.vpu][i].replace('%',''),2,'plain'),C('%',1,'plain'));
   add(t,h,cells);
  });
  const used=sum(t.rows.map(r=>r.h));if(used>height)t.rows.forEach(r=>r.h*=height/used);
  return t;
 });
}
