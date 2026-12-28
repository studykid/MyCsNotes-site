(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const {catalog:notes,tree,routes}=window.catalog
const map=new Map(notes.map(n=>[n.id,n])),id=document.body.dataset.id,home=id==='index.html'
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const set=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}}
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x}
const link=(url,text,cls)=>{const x=el('a',text,cls);x.href=url;return x}
const sameTitle=new Map()
for(const note of notes){
 const key=note.title.normalize('NFKC').trim().toLowerCase()
 if(!sameTitle.has(key))sameTitle.set(key,[])
 sameTitle.get(key).push(note)
}
function topicLinks(note,current=false){
 if(!note)return
 const group=sameTitle.get(note.title.normalize('NFKC').trim().toLowerCase())
 if(group.length<2)return
 const box=el('div','','topic-links')
 box.setAttribute('role','navigation')
 box.setAttribute('aria-label','同名笔记 · '+note.title)
 box.append(el('strong',current?'同名笔记':note.title.split(' (')[0]+' · 按主题阅读'))
 for(const peer of group){
  const unique=group.filter(x=>x.topic===peer.topic).length===1
  const label=unique?peer.topic:[peer.cat,...peer.folders].join(' / ')
  const active=current&&peer.id===note.id
  const item=active?el('span',label):link(peer.id,label)
  if(active)item.setAttribute('aria-current','page')
  box.append(item)
 }
 return box
}
const saved=new Set(read('cs-fav',[]))
function theme(dark){document.documentElement.dataset.mode=dark?'dark':'light';$('#theme').textContent=dark?'☀':'◐'}
theme(read('cs-v2-dark',matchMedia('(prefers-color-scheme: dark)').matches))
$('#theme').onclick=()=>{const dark=document.documentElement.dataset.mode!=='dark';theme(dark);set('cs-v2-dark',dark)}
function menu(on){$('#nav').classList.toggle('open',on);$('#shade').hidden=!on;$('#menu').setAttribute('aria-expanded',on)}
$('#menu').onclick=()=>menu(true);$('#close').onclick=$('#shade').onclick=()=>menu(false)
const input=$('#query')
addEventListener('keydown',ev=>{if(ev.key==='Escape')menu(false);if(ev.key==='/'&&ev.target!==input){ev.preventDefault();input.focus()}})
function params(){return new URLSearchParams(location.search)}
function view(k){return 'index.html?v='+encodeURIComponent(k)}
const titles={home:'知识首页',paths:'学习路线',course:'课程笔记',interview:'面试题',saved:'我的收藏',recent:'最近阅读',all:'全部专题'}
const icons={home:'⌂',paths:'⇢',course:'▤',interview:'◎',saved:'☆',recent:'◷',all:'▥'}
for(const k of Object.keys(titles)){
 const a=link(view(k),titles[k]);a.prepend(el('i',icons[k]));a.dataset.key=k;$('#links').append(a)
}
function branch(obj,container){
 for(const [name,b] of Object.entries(obj)){
  const d=el('details'),s=el('summary',name)
  d.append(s);container.append(d)
  branch(b.children,d)
  for(const key of b.items){let n=map.get(key);const a=link(key,n.title);if(key===id)a.className='active';d.append(a)}
  s.append(el('small',d.querySelectorAll('a').length))
  if(d.querySelector('.active'))d.open=true
 }
}
branch(tree,$('#tree'))
if(!home){
 const here=$('#tree .active');if(here)$('#nav').scrollTop=Math.max(0,here.offsetTop-250)
 const siblings=topicLinks(map.get(id),true)
 if(siblings)$('article h1').after(siblings)
 const btn=$('#save')
 function flag(){btn.textContent=saved.has(id)?'★ 已收藏':'☆ 收藏';btn.setAttribute('aria-pressed',saved.has(id))}
 btn.onclick=()=>{if(saved.has(id))saved.delete(id);else saved.add(id);set('cs-fav',[...saved]);flag()};flag()
 try{const last=sessionStorage.getItem('cs-last');if(last&&/^index\.html\?/.test(last))$('#back').href=last}catch{}
 for(const pre of all('.body pre')){
  const copy=el('button','复制代码','copy')
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(pre.innerText);copy.textContent='已复制'}catch{copy.textContent='请手动复制'}setTimeout(()=>copy.textContent='复制代码',1800)}
  pre.before(copy)
 }
 const dialog=$('#zoom')
 for(const img of all('.body img')){
  img.onclick=()=>{dialog.querySelector('img').src=img.src;dialog.showModal()}
  img.onkeydown=e=>{if(e.key==='Enter')img.click()}
 }
 dialog.onclick=()=>dialog.close()
 if($('#outline')){
 const details=$('.mobiletoc');$('#outline').onclick=()=>{details.open=true;details.scrollIntoView()}
 details.onclick=ev=>{if(ev.target.tagName==='A')details.open=false}
 }
 const headings=all('aside a[href^="#s"]')
 function update(){
 const h=document.documentElement.scrollHeight-innerHeight
 $('#meter').style.width=(h>0?Math.min(100,scrollY*100/h):100)+'%'
 const current=headings.filter(a=>$(a.hash)?.getBoundingClientRect().top<=130).pop()
 headings.forEach(a=>a.classList.toggle('on',a===current))
 }
 addEventListener('scroll',update,{passive:true});update()
 window.CSProgress?.mount(id)
}else{
 let full,rev=0
 function load(){return full??=new Promise((ok,fail)=>{const s=el('script');s.src='assets/full.js';s.onload=()=>{for(const [key,t] of window.full)if(map.has(key))map.get(key).plain=t;ok()};s.onerror=()=>{full=null;fail()};document.head.append(s)})}
 const intro=$('#intro'),list=$('#listing')
 function routeCards(){
 const section=el('section','','routes')
 routes.forEach((r,i)=>{
 const a=link('index.html?route='+i,'','route')
 a.append(el('small','0'+(i+1)+'　/　'+r.ids.length+' 篇'),el('b',r.title),el('span',r.desc),el('i','↗'));section.append(a)
 });return section
 }
 function mark(text,terms){
 const frag=document.createDocumentFragment()
 if(!terms.length){frag.append(text);return frag}
 const re=new RegExp('('+terms.map(t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')','ig')
 text.split(re).forEach((v,i)=>frag.append(i%2?el('mark',v):v));return frag
 }
 async function draw(){
 const n=++rev,p=params(),v=p.get('v')||'home',q=p.get('q')||'',r=routes[p.get('route')],isHome=v==='home'&&!q&&!r
 input.value=q;intro.replaceChildren();list.replaceChildren()
 all('#links a').forEach(a=>a.classList.toggle('active',a.dataset.key===(r?'paths':q?'':v)))
 const recent=window.CSProgress?.recent()||[],seen=new Map(recent.map(x=>[x.id,x.percent]))
 let data=notes.filter(x=>!['课程笔记','面试题'].includes(x.cat))
 if(isHome){
 const hero=el('section','','hero'),box=el('div')
 box.append(el('small','STUDYKID   /   CS LIBRARY'),el('h1','计算机知识库'),el('p',data.length+' 篇专题　·　'+notes.filter(x=>x.cat==='课程笔记').length+' 篇课程笔记　·　'+notes.filter(x=>x.cat==='面试题').length+' 道面试题'))
 const last=map.get(recent[0]?.id)
 box.append(link(last?last.id:view('paths'),last?'继续阅读 · '+last.title+' →':'选择学习路线 →','cta'));hero.append(box);intro.append(hero)
 }
 if((isHome||v==='paths')&&!q&&!r)intro.append(el('h2','学习路线'),routeCards())
 if(v==='paths'&&!q&&!r)return
 let terms=[],heading=isHome?'精选专题':titles[v]
 if(q){
 list.append(el('p','正在检索全文…'))
 let limited=false
 try{await load()}catch{limited=true}
 if(n!==rev)return
 list.replaceChildren()
 data=window.CSFind.search(notes,q);terms=window.CSFind.terms(q).filter(Boolean).slice(0,20)
 if(limited)list.append(el('p','全文索引暂不可用，当前仅搜索标题、主题和分类。','search-notice'))
 const links=topicLinks(data[0])
 if(links)list.append(links)
 heading='搜索结果'
 }else if(r){data=r.ids.map(k=>map.get(k));heading=r.title+' · '+r.desc}
 else if(v==='recent')data=recent.map(x=>map.get(x.id)).filter(Boolean)
 else if(v==='saved')data=notes.filter(x=>saved.has(x.id))
 else if(v==='course')data=notes.filter(x=>x.cat==='课程笔记')
 else if(v==='interview')data=notes.filter(x=>x.cat==='面试题')
 const bar=el('div','','bar');bar.append(el('h2',heading+(isHome?'':' · '+data.length)))
 if(isHome)bar.append(link(view('all'),'全部专题 →'))
 list.append(bar)
 if(!data.length)list.append(el('p',v==='saved'&&!q?'打开文章，点击收藏即可保存在本机。':v==='recent'&&!q?'阅读后会在此显示本机记录。':'没有匹配结果，请试试其他关键词。'))
 const limit=isHome?8:Math.max(20,Number(p.get('limit'))||20)
 for(const x of data.slice(0,limit)){
 const a=link(x.id,'','row'),body=el('div'),h=el('h3'),desc=el('p')
 h.append(mark(x.title,terms))
 const raw=(q&&x.plain)||x.summary||""
 const start=terms.map(t=>raw.toLowerCase().indexOf(t.toLowerCase())).find(i=>i>=0)??0
 desc.append(mark((start>26?'…':'')+raw.slice(Math.max(0,start-26),start+118),terms))
 body.append(el('small',[x.cat,x.topic!==x.cat?x.topic:''].filter(Boolean).join(' / ')),h,desc)
 a.append(body,el('span',seen.has(x.id)?'已读 '+Math.round(seen.get(x.id))+'%':x.minutes+' 分钟'));list.append(a)
 }
 if(!isHome&&limit<data.length){const b=el('button','加载更多 ↓','more');b.onclick=()=>{p.set('limit',limit+30);history.replaceState(null,'','?'+p);draw()};list.append(b)}
 }
 let timer
 $('form').onsubmit=e=>{e.preventDefault();clearTimeout(timer);go()}
 function go(){history.replaceState(null,'',input.value.trim()?'?q='+encodeURIComponent(input.value.trim().slice(0,100)):'index.html');scrollTo(0,0);draw()}
 input.oninput=()=>{clearTimeout(timer);timer=setTimeout(go,220)}
 document.addEventListener('click',e=>{if(e.target.closest('a'))try{sessionStorage.setItem('cs-last','index.html'+(location.search||'?v=home'))}catch{}})
 addEventListener('pageshow',ev=>{if(ev.persisted){saved.clear();read('cs-fav',[]).forEach(k=>saved.add(k));draw()}})
 draw()
}
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./offline.js').catch(()=>{})
})()

