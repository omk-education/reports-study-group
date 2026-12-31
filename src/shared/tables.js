// Общая модель таблиц для печати, Excel и Word. Размеры в миллиметрах.
function sheet(land=true,fs=9){
 const width=land?277:190,height=land?190:277;
 return {land,width,height,fs,rows:[],before:[],after:[],widths:[],titles:0};
}
function cell(v='',span=1,cl='',down=1,formula=''){return {v,span,cl,down,formula}}
const C=cell;
const scale=(a,w)=>a.map(v=>v*w/sum(a));
function add(t,h,cells){t.rows.push({h,cells:cells.map(c=>typeof c==='object'?c:C(c))})}
function layout(t){
 let grid=t.rows.map(()=>Array(t.widths.length).fill(null));
 t.rows.forEach((row,i)=>{
  let x=0;for(let c of row.cells){
   while(x<t.widths.length&&grid[i][x])x++;
   if(x+c.span>t.widths.length)throw Error('Не удалось разместить строку '+(i+1));
   for(let y=i;y<i+c.down;y++)for(let j=x;j<x+c.span;j++)grid[y][j]={...c,dx:j-x,dy:y-i};
   x+=c.span;
  }
 });return grid;
}
