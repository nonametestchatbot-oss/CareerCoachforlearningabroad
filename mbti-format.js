// Render source text only through the supplied HTML escaper, including highlighted labels.
function chapterHTML(pages,styles=[],escapeText=esc){
 const blocks=[];
 let current;
 for(const [i,page] of pages.entries()){
  for(const [j,line] of page.split('\n').entries()){
   const role=styles[i]?.[j],text=line.trim();
   if(!text||role==='x')continue;
   if(/^[•▪–]\s*/u.test(text)&&role!=='s'||role==='b'){
    const list=blocks.at(-1)?.items||[];
    if(!list.length)blocks.push({items:list});
    current={text:text.replace(/^[•▪◦–]\s*/u,''),children:[]};
    list.push(current);
   }else if(role==='s'||/^◦\s*/u.test(text)){
    const child=text.replace(/^[◦•]\s*/u,'');
    if(current)current.children.push(child);
    else if(blocks.at(-1)?.subs)blocks.at(-1).subs.push(child);
    else blocks.push({subs:[child]});
   }else if(role==='c'&&current){
    current.text+=' '+text;
   }else{
    current=null;
    blocks.push({tag:role==='h'?'h4':'p',text});
   }
  }
 }
 const sub=items=>items.length?'<ul class="subpoints">'+items.map(x=>'<li>'+escapeText(x)+'</li>').join('')+'</ul>':'';
 function item({text,children}){
  const label=text.match(/^([^.!?;:。]{1,70}[.:?!])(?=\s+\S)/u)?.[1];
  const body=label?'<strong>'+escapeText(label)+'</strong>'+escapeText(text.slice(label.length)):escapeText(text);
  return '<li>'+body+sub(children)+'</li>';
 }
 return blocks.map(b=>b.items?'<ul class="points">'+b.items.map(item).join('')+'</ul>':
  b.subs?sub(b.subs):'<'+b.tag+'>'+escapeText(b.text)+'</'+b.tag+'>').join('');
}
