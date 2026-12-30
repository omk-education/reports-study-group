const xmlHeader='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',relNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships',mainNS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
function packageOffice(files,main,overrides,ext){
 files['_rels/.rels']=xmlHeader+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+relNS+'/officeDocument" Target="'+main+'"/></Relationships>';
 files['[Content_Types].xml']=xmlHeader+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+Object.entries(overrides).map(([path,v])=>'<Override PartName="/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.'+v+'+xml"/>').join('')+'</Types>';
 return zip(files,'application/vnd.openxmlformats-officedocument.'+ext);
}
const tw=mm=>Math.round(mm*1440/25.4);
function word(t){
 const para=(v,fs,align='left',bold=false,space=0,keep=false)=>'<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:spacing w:before="0" w:after="'+space+'" w:line="240" w:lineRule="auto"/><w:jc w:val="'+align+'"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'+(bold?'<w:b/>':'')+'<w:sz w:val="'+Math.round(fs*2)+'"/><w:lang w:val="ru-RU"/></w:rPr>'+String(v).split('\n').map(x=>'<w:t xml:space="preserve">'+esc(x)+'</w:t>').join('<w:br/>')+'</w:r></w:p>';
 const size=media(t),paragraphs=arr=>arr.map(a=>a.runs?richWord(a):legacy(a)).join('');
 const legacy=({v,k})=>para(v,k==='head'?13:12,k==='head'?'center':'left',k==='head'||k==='h',k==='sign'?180:85,k==='h'||k==='head');
 let body=paragraphs(t.before);
 if(t.rows.length){
  const grid=layout(t);
  const borders=['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:color="111111"/>').join('');
  body+='<w:tbl><w:tblPr><w:tblW w:w="'+tw(sum(t.widths))+'" w:type="dxa"/><w:tblBorders>'+borders+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="38" w:type="dxa"/><w:right w:w="38" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+t.widths.map(w=>'<w:gridCol w:w="'+tw(w)+'"/>').join('')+'</w:tblGrid>';
  grid.forEach((row,i)=>{
   body+='<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="'+tw(t.rows[i].h)+'" w:hRule="atLeast"/>'+(i<t.titles?'<w:tblHeader/>':'')+'</w:trPr>';
   row.forEach((c,j)=>{
    if(!c||c.dx)return;let w=sum(t.widths.slice(j,j+c.span));
    body+=wordCell(t,c,i,j,w,para);
   });body+='</w:tr>';
  });
  body+='</w:tbl>';
 }
 body+=paragraphs(t.after);
 let xml=xmlHeader+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="'+tw(size.w)+'" w:h="'+tw(size.h)+'" w:orient="'+(t.land?'landscape':'portrait')+'"/><w:pgMar w:top="'+tw(size.top)+'" w:right="'+tw(size.right)+'" w:bottom="'+tw(size.bottom)+'" w:left="'+tw(size.left)+'" w:header="280" w:footer="280" w:gutter="0"/></w:sectPr></w:body></w:document>';
 return packageOffice({'word/document.xml':xml},'word/document.xml',{'word/document.xml':'wordprocessingml.document.main'},'wordprocessingml.document');
}
function excel(tables,names){
 const files={},over={'xl/workbook.xml':'spreadsheetml.sheet.main','xl/styles.xml':'spreadsheetml.styles'};
 const fonts=[],formats=[],keys=new Map();
 const borders=['<border/>','<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border>','<border><bottom style="thin"/></border>'];
 function style(c,fs,t,i,j){
  let vertical=c.cl==='v',bold=c.cl.includes('b')||c.cl.includes('plain')||c.cl==='line',border=c.cl.includes('plain')?0:c.cl==='line'?2:1,align=c.cl.includes('l ')||c.cl==='l'?'left':c.cl.includes('total')||c.cl==='line'?'right':'center';
  let family='Arial';
  const format=c.fixed===1?164:c.fixed===2?2:c.fixed===0?1:0;
  if(t?.digital){
   fs=i<2?13:i<7?10:11;
   if(c.cl==='courseName'||c.cl==='plain l')align='left';
   if(i===3&&j===4)vertical=true;
  }
  if(t?.dept){
   fs=i===0?13:10;
   if(c.cl==='plain l')align='left';
  }
  if(t?.summary){
   if(c.cl.includes('plain')||c.cl==='line'){family='Times New Roman';fs=i===0&&c.v==='В Е Д О М О С Т Ь'?14:12;if(c.cl==='plain l')align='left'}
   else{
    fs=vertical?10:11;
    const kind=(k,thick)=>'<'+k+' style="'+(thick?'medium':'thin')+'"/>';
    const edge='<border>'+kind('left',t.lines.includes(j))+kind('right',j===t.widths.length-1)+kind('top',[4,7,t.rows.length-10].includes(i))+kind('bottom',i===t.rows.length-6)+'</border>';
    if(!borders.includes(edge))borders.push(edge);border=borders.indexOf(edge);
   }
  }
  let key=[vertical,bold,border,align,fs,c.cl.includes('stripe'),family,format].join();
  if(!keys.has(key)){
   let id=fonts.length;keys.set(key,id);
   fonts.push('<font>'+(bold?'<b/>':'')+'<sz val="'+fs+'"/><name val="'+family+'"/></font>');
   formats.push('<xf numFmtId="'+format+'" applyNumberFormat="1" fontId="'+id+'" fillId="'+(c.cl.includes('stripe')?2:0)+'" borderId="'+border+'" xfId="0" applyBorder="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center" '+(vertical?'textRotation="90" ':'')+(c.cl.includes('plain')||vertical||c.cl.trim().startsWith('l')||c.cl==='line'||(t?.summary&&i>=7)||(t?.dept&&i>=5)||(t?.digital&&i>=8&&j>0)?'shrinkToFit="1"':'wrapText="1"')+'/></xf>');
  }return keys.get(key);
 }
 style(C('',1,'plain'),10);
 let sheets='',rels='',areas='';
 tables.forEach((t,num)=>{
  const path='xl/worksheets/sheet'+(num+1)+'.xml',name=names[num],n=t.widths.length;
  over[path]='spreadsheetml.worksheet';
  const para=({v})=>({h:9,cells:[C(v,n,'plain')]});
  let grid=layout({...t,rows:[...t.before.map(para),...t.rows,...t.after.map(para)]}),merges=[],rows='',heights=[...t.before.map(()=>9),...t.rows.map(r=>r.h),...t.after.map(()=>9)];
  grid.forEach((row,i)=>{
   rows+='<row r="'+(i+1)+'" ht="'+((t.summary?([17.4,15.6,15.6,16.2,16.5,15.75,204][i]||18):heights[i]*2.83465)).toFixed(2)+'" customHeight="1">';
   row.forEach((c,j)=>{
    if(!c)return;
    const ref=col(j)+(i+1),v=c.dx||c.dy?'':c.v;
    if(!c.dx&&!c.dy&&(c.span>1||c.down>1))merges.push('<mergeCell ref="'+ref+':'+col(j+c.span-1)+(i+c.down)+'"/>');
    const numeric=typeof v==='number'||/^[0-9]{1,8}([.][0-9]{1,2})?$/.test(v)&&!/^0\d/.test(v);
    let fs=Math.max(3,Math.floor(t.fs*2)/2);
    if(c.cl==='v'&&String(v).length>27)fs=Math.min(fs,Math.max(4,Math.floor(heights[i]*5/String(v).length)));
    rows+='<c r="'+ref+'" s="'+style(c,fs,t,i,j)+'"'+(numeric?'': ' t="inlineStr"')+'>'+(numeric?(c.formula?'<f>'+esc(c.formula)+'</f>':'')+'<v>'+v+'</v>':'<is><t xml:space="preserve">'+esc(v)+'</t></is>')+'</c>';
   });rows+='</row>';
  });
  let widths=t.widths.map((w,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+(w*(t.summary?(t.land?.78:.62):.56)).toFixed(2)+'" customWidth="1"/>').join('');
  files[path]=xmlHeader+'<worksheet xmlns="'+mainNS+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><cols>'+widths+'</cols><sheetData>'+rows+'</sheetData>'+(merges.length?'<mergeCells count="'+merges.length+'">'+merges.join('')+'</mergeCells>':'')+'<printOptions horizontalCentered="1"/><pageMargins left="0.35" right="0.35" top="0.35" bottom="0.35" header="0" footer="0"/><pageSetup paperSize="9" orientation="'+(t.land?'landscape':'portrait')+'" fitToWidth="1" fitToHeight="1"/></worksheet>';
  sheets+='<sheet name="'+esc(name)+'" sheetId="'+(num+1)+'" r:id="rId'+(num+1)+'"/>';
  rels+='<Relationship Id="rId'+(num+1)+'" Type="'+relNS+'/worksheet" Target="worksheets/sheet'+(num+1)+'.xml"/>';
  areas+='<definedName name="_xlnm.Print_Area" localSheetId="'+num+'">&apos;'+esc(name)+'&apos;!$A$1:$'+col(n-1)+'$'+grid.length+'</definedName>';
 });
 files['xl/workbook.xml']=xmlHeader+'<workbook xmlns="'+mainNS+'" xmlns:r="'+relNS+'"><sheets>'+sheets+'</sheets><definedNames>'+areas+'</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
 files['xl/_rels/workbook.xml.rels']=xmlHeader+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels+'<Relationship Id="rStyles" Type="'+relNS+'/styles" Target="styles.xml"/></Relationships>';

 files['xl/styles.xml']=xmlHeader+'<styleSheet xmlns="'+mainNS+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="'+borders.length+'">'+borders.join('')+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+formats.length+'">'+formats.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 return packageOffice(files,'xl/workbook.xml',over,'spreadsheetml.sheet');
}
