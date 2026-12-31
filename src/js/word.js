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
