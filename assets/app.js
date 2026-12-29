(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const {catalog:notes,routes,tracks,graph,stats}=window.catalog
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
function menu(on){
 $('#nav').classList.toggle('open',on)
 $('#shade').hidden=!on
 $('#menu').setAttribute('aria-expanded',String(on))
 document.body.style.overflow=on&&matchMedia('(max-width:900px)').matches?'hidden':''
 if(on)$('#close').focus()
 else if($('#menu').offsetParent)$('#menu').focus()
}
$('#menu').onclick=()=>menu(true);$('#close').onclick=$('#shade').onclick=()=>menu(false)
$('#nav').addEventListener('click',ev=>{if(ev.target.closest('a')&&matchMedia('(max-width:900px)').matches)menu(false)})
const input=$('#query')
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#nav').classList.contains('open'))menu(false);if(ev.key==='/'&&ev.target!==input){ev.preventDefault();input.focus()}})
function params(){return new URLSearchParams(location.search)}
function view(k){return 'index.html?v='+encodeURIComponent(k)}
const titles={home:'知识首页',paths:'学习路线',graph:'知识图谱',course:'课程笔记',interview:'面试题',review:'复习计划',wrong:'错题收藏',updates:'内容更新',saved:'我的收藏',recent:'最近阅读',all:'全部专题'}
const icons={home:'⌂',paths:'⇢',graph:'✧',course:'▤',interview:'◎',review:'↻',wrong:'!',updates:'↗',saved:'☆',recent:'◷',all:'▥'}
const groups=[['浏览',['home','paths','graph','all']],['资料',['course','interview']],['学习',['review','wrong','saved','recent']],['动态',['updates']]]
for(const [label,keys] of groups){
 const box=el('div','','nav-group')
 box.setAttribute('role','group')
 box.setAttribute('aria-label',label)
 box.append(el('div',label,'nav-label'))
 for(const k of keys){
  const a=link(view(k),titles[k]);a.prepend(el('i',icons[k]));a.dataset.key=k;box.append(a)
 }
 $('#links').append(box)
}
if(!home){
 const siblings=topicLinks(map.get(id),true)
 if(siblings)$('article h1').after(siblings)
 const btn=$('#save')
 function flag(){btn.textContent=saved.has(id)?'★ 已收藏':'☆ 收藏';btn.setAttribute('aria-pressed',saved.has(id))}
 btn.onclick=()=>{if(saved.has(id))saved.delete(id);else saved.add(id);set('cs-fav',[...saved]);flag()};flag()
 const reviewBtn=$('#review'),wrongBtn=$('#wrong')
 function flags(){
  if(reviewBtn){const on=window.CSProgress?.inReview(id);reviewBtn.textContent=on?'已在复习':'加入复习';reviewBtn.setAttribute('aria-pressed',!!on)}
  if(wrongBtn){const on=window.CSProgress?.inWrong(id);wrongBtn.textContent=on?'已记错题':'记为错题';wrongBtn.setAttribute('aria-pressed',!!on)}
 }
 if(reviewBtn)reviewBtn.onclick=()=>{window.CSProgress?.toggleReview(id);flags()}
 if(wrongBtn)wrongBtn.onclick=()=>{window.CSProgress?.toggleWrong(id);flags()}
 flags()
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
 function topicLinksFor(indices){
  const box=el('div','','track-topics')
  for(const i of indices)box.append(link('index.html?route='+i,routes[i].title))
  return box
 }
 const completed=()=>new Set([].concat(read('cs-finished',[])).filter(k=>map.has(k)))
 function meter(track,done){
  const ids=track.stages.flatMap(stage=>stage.ids)
  const bar=el('progress'),label=el('em')
  bar.max=ids.length
  bar.setAttribute('aria-label',track.title+' 完成进度')
  function update(){
   bar.value=ids.filter(id=>done.has(id)).length
   label.textContent=bar.value+' / '+bar.max+' 篇已完成'
  }
  update()
  return {bar,label,update}
 }
 function trackCards(){
  const grid=el('section','','routes tracks'),done=completed()
  for(const track of tracks){
   const card=link('index.html?track='+track.id,'','route track')
   const {bar,label}=meter(track,done)
   card.append(el('small',track.id.slice(1)+'　/　'+track.stages.length+' 个阶段'),el('b',track.title),el('span',track.desc),bar,label)
   grid.append(card)
  }
  return grid
 }
 function showTrack(track){
  const head=el('section','','track-head'),done=completed()
  const {bar,label,update}=meter(track,done)
  head.append(link(view('paths'),'← 全部学习路线'),el('h1',track.title),el('p',track.desc),bar,label,el('small','完成后勾选文章。进度保存在当前浏览器，同一篇文章在各路线共享。'))
  intro.append(head)
  track.stages.forEach(({title,goal,ids},i)=>{
   const phase=el('section','','phase')
   phase.append(el('h2',String(i+1).padStart(2,'0')+'　'+title),el('p',goal))
   for(const key of ids){
    const note=map.get(key),row=el('div','','lesson'),box=el('input')
    box.type='checkbox'
    box.checked=done.has(key)
    box.setAttribute('aria-label','已完成 '+note.title)
    box.onchange=()=>{
     const latest=completed()
     if(box.checked)latest.add(key);else latest.delete(key)
     set('cs-finished',[...latest])
     done.clear();for(const k of latest)done.add(k)
     update()
    }
    const a=link(key,'','row')
    a.append(el('h3',note.title))
    row.append(box,a,el('span',note.minutes+' 分钟'))
    phase.append(row)
   }
   list.append(phase)
  })
  if(track.specials.length)list.append(el('h2','延伸专题'),topicLinksFor(track.specials))
 }
 function mark(text,terms){
 const frag=document.createDocumentFragment()
 if(!terms.length){frag.append(text);return frag}
 const re=new RegExp('('+terms.map(t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')','ig')
 text.split(re).forEach((v,i)=>frag.append(i%2?el('mark',v):v));return frag
 }
 function neighbors(id){
 const node=graph?.[id]||{}
 return [...new Set([...(node.requires||[]),...(node.next||[]),...(node.links||[]),...(node.backlinks||[]),...(node.topics||[]),...(node.quizzes||[])])].filter(key=>map.has(key)&&key!==id)
 }
 function row(x,seen,terms=[]){
 const a=link(x.id,'','row'),body=el('div'),h=el('h3'),desc=el('p')
 h.append(mark((x.lesson?String(x.lesson).padStart(3,"0")+" · ":"")+x.title,terms))
 const raw=x.plain||x.summary||''
 const start=terms.map(t=>raw.toLowerCase().indexOf(t.toLowerCase())).find(i=>i>=0)??0
 desc.append(mark((start>26?'…':'')+raw.slice(Math.max(0,start-26),start+118),terms))
 body.append(el('small',[x.cat,x.topic!==x.cat?x.topic:''].filter(Boolean).join(' / ')),h,desc)
 a.append(body,el('span',seen.has(x.id)?'已读 '+Math.round(seen.get(x.id))+'%':(x.updated||x.minutes+' 分钟')));list.append(a)
 }
 function drawGraph(focus){
 const cats=['全部',...new Set(notes.map(x=>x.cat))]
 const chips=el('div','','chips')
 let cat=params().get('cat')||'全部'
 for(const name of cats){
  const b=el('button',name,name===cat?'on':'')
  b.onclick=()=>{history.replaceState(null,'','?v=graph'+(name==='全部'?'':'&cat='+encodeURIComponent(name))+(focus?'&n='+encodeURIComponent(focus):''));draw()}
  chips.append(b)
 }
 intro.append(el('h2','知识图谱'),el('p','按路线、正文引用和面试题关联查看知识点。选择一篇笔记查看它的邻近节点。','search-notice'),chips)
 const pool=notes.filter(x=>cat==='全部'||x.cat===cat).slice().sort((a,b)=>neighbors(b.id).length-neighbors(a.id).length||a.title.localeCompare(b.title,'zh'))
 const current=map.get(focus)||pool.find(x=>!x.interview&&x.cat!=='课程笔记'&&!x.title.endsWith(' · 目录')&&neighbors(x.id).length>=2)||pool[0]
 const board=el('div','','graph')
 const side=el('div')
 for(const x of pool.slice(0,40)){
  const a=link('index.html?v=graph&n='+encodeURIComponent(x.id)+(cat==='全部'?'':'&cat='+encodeURIComponent(cat)),x.title+(neighbors(x.id).length?' · '+neighbors(x.id).length+' 个关联':''),'row')
  if(current&&x.id===current.id)a.classList.add('active')
  side.append(a)
 }
 if(current){
  const near=neighbors(current.id).slice(0,6)
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 420 280')
  svg.setAttribute('role','img')
  svg.setAttribute('aria-label',current.title+' 的知识关联')
  const cx=210,cy=140
  near.forEach((id,i)=>{
   const ang=(Math.PI*2*i)/Math.max(near.length,1)-Math.PI/2
   const x=cx+Math.cos(ang)*120,y=cy+Math.sin(ang)*90
   const line=document.createElementNS(svg.namespaceURI,'line')
   line.setAttribute('x1',cx);line.setAttribute('y1',cy);line.setAttribute('x2',x);line.setAttribute('y2',y)
   svg.append(line)
   const c=document.createElementNS(svg.namespaceURI,'circle')
   c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',8)
   svg.append(c)
   const t=document.createElementNS(svg.namespaceURI,'text')
   t.setAttribute('x',x);t.setAttribute('y',y+22);t.setAttribute('text-anchor','middle')
   t.textContent=(map.get(id)?.title||'').slice(0,8)
   svg.append(t)
  })
  const mid=document.createElementNS(svg.namespaceURI,'circle')
  mid.setAttribute('cx',cx);mid.setAttribute('cy',cy);mid.setAttribute('r',16)
  svg.append(mid)
  const label=document.createElementNS(svg.namespaceURI,'text')
  label.setAttribute('x',cx);label.setAttribute('y',cy+36);label.setAttribute('text-anchor','middle')
  label.textContent=current.title.slice(0,12)
  svg.append(label)
  const detail=el('div')
  detail.append(svg,link(current.id,'打开 · '+current.title,'cta'))
  const rel=el('div','','related')
  rel.append(el('h2','邻近笔记'))
  if(!near.length)rel.append(el('p','这篇笔记暂时没有可公开的关联。'))
  for(const id of near)rel.append(link(id,map.get(id).title))
  detail.append(rel)
  board.append(detail)
 }
 board.append(side)
 list.append(board)
 }
 function drawReview(seen){
 const items=(window.CSProgress?.reviews()||[]).map(item=>({...item,note:map.get(item.id)})).filter(x=>x.note)
 const due=items.filter(x=>x.due<=Date.now())
 intro.append(el('h2','复习计划'),el('p','复习安排只保存在当前浏览器。打开笔记后可加入复习，完成后按 1、3、7、14 天再次提醒。','search-notice'))
 const bar=el('div','','bar');bar.append(el('h2','待复习 · '+due.length));list.append(bar)
 if(!due.length)list.append(el('p',items.length?'今天没有到期的复习。':'打开文章，点击“加入复习”即可建立本机计划。'))
 for(const item of due){
  row(item.note,seen)
  const actions=el('div','','review-actions')
  const done=el('button','完成本次复习')
  done.onclick=()=>{window.CSProgress.markReviewed(item.id);draw()}
  const drop=el('button','移出计划')
  drop.onclick=()=>{window.CSProgress.toggleReview(item.id);draw()}
  actions.append(done,drop);list.append(actions)
 }
 if(items.length>due.length){
  const later=el('div','','bar');later.append(el('h2','尚未到期 · '+(items.length-due.length)));list.append(later)
  for(const item of items.filter(x=>x.due>Date.now()))row(item.note,seen)
 }
 }
 function drawWrong(seen){
 const items=(window.CSProgress?.wrongs()||[]).map(item=>map.get(item.id)).filter(Boolean)
 intro.append(el('h2','错题收藏'),el('p','错题记录只保存在当前浏览器。面试题页面可以标记或取消。','search-notice'))
 const bar=el('div','','bar');bar.append(el('h2','错题 · '+items.length));list.append(bar)
 if(!items.length)list.append(el('p','打开面试题，点击“记为错题”即可保存在本机。'))
 for(const x of items)row(x,seen)
 }
 function topicOf(x){return (x.topic&&x.topic!==x.cat?x.topic:null)||(x.folders&&x.folders[0])||x.title}
 function isDir(x){const t=String(x.title||'').trim();return t.endsWith(' · 目录')||t==='目录'}
 function courseOrder(a,b){
  const ta=topicOf(a),tb=topicOf(b)
  if(ta!==tb)return ta.localeCompare(tb,'zh')
  const da=isDir(a),db=isDir(b)
  if(da!==db)return da?-1:1
  const fa=(a.folders||[]).join('/'),fb=(b.folders||[]).join('/')
  if(fa!==fb)return fa.localeCompare(fb,'zh')
  const na=a.lesson,nb=b.lesson
  if(na!=null&&nb!=null&&na!==nb)return na-nb
  if(na!=null&&nb==null)return -1
  if(na==null&&nb!=null)return 1
  return a.title.localeCompare(b.title,'zh')||String(a.id).localeCompare(String(b.id))
 }
 function courseNav(selected){
  const pool=notes.filter(x=>x.cat==='课程笔记')
  const counts=new Map(),parents=new Map()
  for(const x of pool){
   const t=topicOf(x)
   counts.set(t,(counts.get(t)||0)+(isDir(x)?0:1))
   if(!parents.has(t)){
    const folder=x.folders&&x.folders[0]
    parents.set(t,folder&&folder!==t?folder:'')
   }
  }
  const nav=el('nav','','course-nav')
  nav.setAttribute('aria-label','课程主题')
  const all=link('index.html?v=course','全部 · '+[...counts.values()].reduce((a,b)=>a+b,0)+' 节')
  if(!selected)all.setAttribute('aria-current','page')
  nav.append(all)
  const topics=[...counts.keys()].sort((a,b)=>a.localeCompare(b,'zh'))
  const groups=new Map()
  for(const t of topics){
   const g=parents.get(t)||''
   if(!groups.has(g))groups.set(g,[])
   groups.get(g).push(t)
  }
  for(const [g,items] of groups){
   const box=el('div','','course-group')
   if(g)box.append(el('strong',g))
   for(const t of items){
    const a=link('index.html?v=course&topic='+encodeURIComponent(t),t+' · '+counts.get(t)+' 节')
    if(selected===t)a.setAttribute('aria-current','page')
    box.append(a)
   }
   nav.append(box)
  }
  nav.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   history.pushState(null,'',new URL(a.href).search)
   scrollTo(0,0)
   draw()
  })
  return nav
 }
 function drawUpdates(seen){
 const box=el('section','','stats')
 for(const [label,value] of [['公开笔记',stats?.notes||notes.length],['已关联',stats?.connected||0],['学习路线',tracks.length],['最近更新',stats?.updated||'—']]){
  const card=el('div');card.append(el('b',String(value)),el('span',label));box.append(card)
 }
 intro.append(el('h2','内容更新'),el('p','统计只覆盖已审核公开的笔记。日期来自对应文件的最近提交。','search-notice'),box)
 const data=notes.filter(x=>x.updated).slice().sort((a,b)=>b.updated.localeCompare(a.updated)||a.title.localeCompare(b.title,'zh'))
 const bar=el('div','','bar');bar.append(el('h2','近期更新 · '+data.length));list.append(bar)
 const limit=Math.max(20,Number(params().get('limit'))||20)
 for(const x of data.slice(0,limit))row(x,seen)
 if(limit<data.length){const b=el('button','加载更多 ↓','more');b.onclick=()=>{const p=params();p.set('limit',limit+30);history.replaceState(null,'','?'+p);draw()};list.append(b)}
 }
 async function draw(){
 const n=++rev,p=params(),v=p.get('v')||'home',q=p.get('q')||'',r=routes[p.get('route')],track=tracks.find(t=>t.id===p.get('track')),isHome=v==='home'&&!q&&!r&&!track
 input.value=q;intro.replaceChildren();list.replaceChildren()
 all('#links a').forEach(a=>{const on=a.dataset.key===(r||track?'paths':q?'':v);a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 const recent=window.CSProgress?.recent()||[],seen=new Map(recent.map(x=>[x.id,x.percent]))
 let data=notes.filter(x=>!['课程笔记','面试题'].includes(x.cat))
 if(track&&!q)return showTrack(track)
 if(isHome){
 const hero=el('section','','hero'),box=el('div')
 box.append(el('small','STUDYKID   /   CS LIBRARY'),el('h1','计算机知识库'),el('p',data.length+' 篇专题　·　'+notes.filter(x=>x.cat==='课程笔记').length+' 篇课程笔记　·　'+notes.filter(x=>x.cat==='面试题').length+' 道面试题'))
 const last=map.get(recent[0]?.id)
 box.append(link(last?last.id:view('paths'),last?'继续阅读 · '+last.title+' →':'选择学习路线 →','cta'));hero.append(box);intro.append(hero)
 }
 if((isHome||v==='paths')&&!q&&!r)intro.append(el('h2','学习路线'),trackCards())
 if(v==='paths'&&!q&&!r){intro.append(el('h2','专题练习'),topicLinksFor(routes.map((_,i)=>i)));return}
 if(!q&&!r&&v==='graph'){drawGraph(p.get('n'));return}
 if(!q&&!r&&v==='review'){drawReview(seen);return}
 if(!q&&!r&&v==='wrong'){drawWrong(seen);return}
 if(!q&&!r&&v==='updates'){drawUpdates(seen);return}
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
 else if(v==='course'){
  data=notes.filter(x=>x.cat==='课程笔记')
  const topic=p.get('topic')
  if(topic){data=data.filter(x=>topicOf(x)===topic);heading=topic}
  data=data.slice().sort(courseOrder)
 }
 else if(v==='interview')data=notes.filter(x=>x.cat==='面试题')
 if(!r&&((!q&&v==='course')||(q&&data.some(x=>x.cat==='课程笔记'&&x.topic.toLowerCase().includes(q.toLowerCase())))))list.append(courseNav(q?'':p.get('topic')||''))
 const bar=el('div','','bar');bar.append(el('h2',heading+(isHome?'':' · '+data.length+' 篇')))
 if(isHome)bar.append(link(view('all'),'全部专题 →'))
 list.append(bar)
 if(!data.length)list.append(el('p',v==='saved'&&!q?'打开文章，点击收藏即可保存在本机。':v==='recent'&&!q?'阅读后会在此显示本机记录。':'没有匹配结果，请试试其他关键词。'))
 const limit=isHome?8:Math.max(20,Number(p.get('limit'))||20)
 for(const x of data.slice(0,limit)){
 const a=link(x.id,'','row'),body=el('div'),h=el('h3'),desc=el('p')
 h.append(mark((x.lesson?String(x.lesson).padStart(3,"0")+" · ":"")+x.title,terms))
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
 addEventListener('popstate',()=>draw())
 draw()
}
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./offline.js').catch(()=>{})
})()

