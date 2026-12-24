const $=id=>document.getElementById(id)
const get=k=>{try{return localStorage.getItem('cs-'+k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem('cs-'+k,v)}catch{}}
const mode=m=>{document.documentElement.dataset.theme=m;$('theme').textContent=m==='dark'?'☀':'◐'}
mode(get('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))
$('theme').onclick=()=>{const m=document.documentElement.dataset.theme==='dark'?'light':'dark';mode(m);put('theme',m)}
const fav=new Set(JSON.parse(get('fav')||'[]'))
if($('save')){
 const b=$('save'),id=b.dataset.id
 const sync=()=>{b.textContent=fav.has(id)?'★ 已收藏':'☆ 收藏';b.setAttribute('aria-pressed',fav.has(id))}
 sync();b.onclick=()=>{if(fav.has(id))fav.delete(id);else fav.add(id);put('fav',JSON.stringify([...fav]));sync()}
}
if($('cards')){
 const all=window.notes
 const el=(name,txt)=>{const e=document.createElement(name);e.textContent=txt;return e}
 let cat='',limit=18,hits=[]
 const q=$('q')
 function render(){
 const terms=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const saved=location.hash==='#saved'
 const pool=all.filter(n=>(!saved||fav.has(n.id))&&terms.every(t=>(n.title+' '+n.topic+' '+n.cat+' '+n.plain).toLowerCase().includes(t)))
 $('filters').replaceChildren()
 for(const name of ['',...new Set(all.map(x=>x.cat))]){
 const b=el('button',name||'全部')
 b.setAttribute('aria-pressed',name===cat);b.onclick=()=>{cat=name;limit=18;render()};$('filters').append(b)
 }
 hits=pool.filter(n=>!cat||n.cat===cat)
 if(terms.length)hits.sort((a,b)=>Number(b.title.toLowerCase().includes(terms[0]))-Number(a.title.toLowerCase().includes(terms[0])))
 $('heading').textContent=(saved?'我的收藏':terms.length?'搜索结果':cat||'全部笔记')+' · '+hits.length
 $('cards').replaceChildren()
 for(const n of hits.slice(0,limit)){
 const a=el('a','');a.href=n.id
 const s=el('small',n.cat+' / '+n.topic),h=el('h3',n.title)
 const start=terms.length?Math.max(0,n.plain.toLowerCase().indexOf(terms[0])-15):0
 a.append(s,h,el('p',n.plain.slice(start,start+115)),el('span',(fav.has(n.id)?'★　':'')+n.minutes+' 分钟阅读　↗'));$('cards').append(a)
 }
 $('more').hidden=limit>=hits.length;$('random').disabled=!hits.length
 if(!hits.length)$('cards').append(el('p',saved?'暂无匹配的收藏。打开文章，点「☆ 收藏」即可保存在本机。':'没有找到匹配的笔记，请试试其他关键词或分类。'))
 }
 q.oninput=()=>{limit=18;render()}
 $('more').onclick=()=>{limit+=18;render()}
 $('random').onclick=()=>{if(hits.length)location.href=hits[Math.floor(Math.random()*hits.length)].id}
 onkeydown=e=>{if(e.key==='/'&&document.activeElement!==q){e.preventDefault();q.focus()}}
 function view(){cat='';q.value='';limit=18;render();if(location.hash==='#saved')$('library').scrollIntoView()}
 onhashchange=view;view()
 addEventListener('pageshow',e=>{if(e.persisted){fav.clear();JSON.parse(get('fav')||'[]').forEach(id=>fav.add(id));render()}})
}
