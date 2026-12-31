(() => {
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US'),pct=n=>(100*n).toFixed(1)+'%',esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const groups=new Map(),counts={AI:0,Mixed:0,Human:0}
for(const r of rows){
 counts[r.v]++
 if(!groups.has(r.name))groups.set(r.name,{name:r.name,n:0,AI:0,Mixed:0,Human:0})
 const g=groups.get(r.name);g.n++;g[r.v]++;g.flags=g.AI+g.Mixed;g.rate=g.flags/g.n
}
$('show-method').onclick=()=>$('method').showModal()
$('close-method').onclick=()=>$('method').close()
$('legend').innerHTML=Object.entries(counts).map(([key,n])=>'<span><i class="'+key+'"></i>'+key+' '+fmt(n)+'</span>').join('')
const ranked=[...groups.values()].sort((a,b)=>b.flags-a.flags||b.AI-a.AI||b.n-a.n||a.name.localeCompare(b.name))
const cutoff=ranked.filter(g=>g.flags>0).length
const pages=cutoff?[ranked.slice(0,cutoff)]:[]
for(let i=cutoff;i<ranked.length;i+=25)pages.push(ranked.slice(i,i+25))
let current=0
function showPage(index){
 if(index<0||index>=pages.length)return
 current=index
 $('page').textContent='Page '+(index+1)+' of '+pages.length
 $('prev').disabled=index===0
 $('next').disabled=index===pages.length-1
 $('matrix').innerHTML=pages[index].map((g,i)=>{
 const tiles=['AI','Mixed','Human'].map(key=>('<i class="'+key+'"></i>').repeat(g[key])).join('')
 return '<button class="chartrow" aria-expanded="false" aria-controls="pieces-'+i+'" data-name="'+esc(g.name)+'" title="'+g.AI+' AI, '+g.Mixed+' Mixed, '+g.Human+' Human"><strong>'+esc(g.name)+'</strong><span class="tiles" aria-hidden="true">'+tiles+'</span><span>'+g.flags+' / '+g.n+'</span><span><b>'+pct(g.rate)+'</b></span></button><div class="pieces" hidden id="pieces-'+i+'"></div>'
}).join('')
}
function turn(delta){
 showPage(current+delta)
 $('story').focus({preventScroll:true})
 $('story').scrollIntoView()
}
$('prev').onclick=()=>turn(-1)
$('next').onclick=()=>turn(1)
showPage(0)
const perPage=10
function articlesFor(name){
 return rows.filter(r=>r.name===name).sort((a,b)=>
  b.ai-a.ai||b.date.localeCompare(a.date))
}
function renderArticles(panel,index){
 const items=articlesFor(panel.previousElementSibling.dataset.name)
 const n=Math.ceil(items.length/perPage)
 if(index<0||index>=n)return
 const start=index*perPage
 panel.innerHTML=items.slice(start,start+perPage).map(r=>
   '<a target="_blank" rel="noopener" href="'+esc(r.url)+'">'+esc(r.title)+'<small>'+r.date+' · <b class="'+r.v+'">'+r.v+'</b> · '+r.ai+'% AI · '+r.assist+'% AI-assisted · '+r.human+'% human</small></a>'
 ).join('')
 if(n>1){
  panel.insertAdjacentHTML('beforeend','<div class="flex pager"><button data-page="'+(index-1)+'" '+(index===0?'disabled':'')+'>Previous</button><span>Page '+(index+1)+' of '+n+'</span><button data-page="'+(index+1)+'" '+(index===n-1?'disabled':'')+'>Next</button></div>')
 }
}
$('matrix').onclick=e=>{
 const row=e.target.closest('button')
 if(!row)return
 if(row.hasAttribute('data-page')){
  const panel=row.closest('.pieces')
  renderArticles(panel,Number(row.dataset.page))
  panel.previousElementSibling.focus({preventScroll:true})
  panel.previousElementSibling.scrollIntoView({block:'start'})
  return
 }
 const panel=$(row.getAttribute('aria-controls'))
 if(!panel.childElementCount)renderArticles(panel,0)
 panel.hidden=!panel.hidden
 row.setAttribute('aria-expanded',String(!panel.hidden))
}
$('scope').textContent='I ran Irish Times editorials and columns published from 1 January to the morning of 31 December 2026 through Pangram’s AI detector.'+(rows.length<total?' Some columns are still missing.':'')
$('download').onclick=()=>{
 const csv=[['Date','Title','Group','Original byline','Type','Verdict','AI %','AI-assisted %','Human %','Article','Scanned via'],...rows.map(Object.values)].map(row=>row.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));a.download='irish-times-2026.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
})();
