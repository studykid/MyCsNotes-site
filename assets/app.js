(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const {catalog:notes,routes,tracks,graph,stats}=window.catalog
const map=new Map(notes.map(n=>[n.id,n])),id=document.body.dataset.id,home=id==='index.html'
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const set=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}}
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x}
const link=(url,text,cls)=>{const x=el('a',text,cls);x.href=url;return x}
const path=tracks[0],chapterIds=path.chapters.map(c=>c.sections.flatMap(i=>path.stages[i].ids)),sequence=chapterIds.flat()
const pathLink=id=>'index.html?v=paths#lesson-'+id
const sameTitle=new Map()
for(const note of notes){
 const key=note.title.normalize('NFKC').trim().toLowerCase()
 if(!sameTitle.has(key))sameTitle.set(key,[])
 sameTitle.get(key).push(note)
}
const drills=window.catalog.drills||[]
const drillUrl=d=>'index.html?v=interview&drill='+d.id
const drillKey=d=>'cs-be-score:'+d.id
const score=d=>read(drillKey(d),0)
function drillEntry(){
 const done=drills.filter(score).length
 const next=drills.find(d=>!score(d))||drills.find(d=>score(d)<3)||drills[0]
 const a=link(drillUrl(next),'','drill-entry')
 a.append(el('b','Java 后端面试自测'),el('span',done+' / '+drills.length+' 已练 · '+(done?'继续练习':'开始练习')+' →'))
 return a
}
function drillBack(key){
 const d=drills.find(d=>d.note===key)
 return d&&link(drillUrl(d),'面试自测 · '+d.id+' '+d.topic+' →','drill-back')
}
function showDrill(d,root){
 const box=el('section','','drill'),panel=el('section','','drill-panel')
 box.id='drill'
 const topics=el('nav','','drill-topics')
 topics.setAttribute('aria-label','面试专题')
 const status=el('p','','drill-status')
 status.setAttribute('aria-live','polite')
 const buttons=el('div','','drill-scores')
 const saved=el('small','在此浏览器保存自评，独立于阅读进度。')
 const refresh=()=>{
  const done=drills.filter(score).length
  status.textContent='已练 '+done+' / '+drills.length+'　·　能举一反三 '+drills.filter(x=>score(x)===3).length+' 题'
  topics.querySelectorAll('a').forEach((a,i)=>{
   const n=score(drills[i])
   a.lastChild.textContent=n?n+' 分':'待练'
  })
  for(const b of buttons.children)b.setAttribute('aria-pressed',String(+b.dataset.score===score(d)))
 }
 for(const x of drills){
  const a=link(drillUrl(x),'','drill-topic')
  if(x===d)a.setAttribute('aria-current','page')
  a.append(el('b',x.id.slice(3)+'  '+x.topic),el('small'))
  topics.append(a)
 }
 const answer=el('details'),body=el('div','','drill-answer')
 body.append(el('p',d.answer),el('strong','过关标准'),el('p',d.check))
 answer.append(el('summary','展开参考答案与过关标准'),body)
 answer.ontoggle=()=>answer.firstChild.textContent=answer.open?'收起参考答案':'展开参考答案与过关标准'
 for(const [i,label] of ['复述结论','推演过程','举一反三'].entries()){
  const b=el('button',(i+1)+' 分 · '+label)
  b.dataset.score=i+1
  b.onclick=()=>{
   const value=score(d)===i+1?0:i+1
   set(drillKey(d),value)
   saved.textContent=score(d)!==value?'浏览器未允许保存自评。':value?'已保存，点击同一分数可取消。':'已取消本题自评。'
   refresh()
  }
  buttons.append(b)
 }
 const links=el('div','','drill-links')
 links.append(link(d.note,(d.id==='BE-02'?'看 Java 实验 · ':'复习 · ')+map.get(d.note).title),
  link('index.html?v=graph&n='+d.note,'在图谱中探索 ↗'),link(pathLink(d.note),'回到学习路线'))
 const i=drills.indexOf(d),foot=el('div','','drill-links')
 if(i)foot.append(link(drillUrl(drills[i-1]),'← 上一题'))
 foot.append(link(drillUrl(drills[(i+1)%drills.length]),i===drills.length-1?'回到第一题 ↗':'下一题 · '+drills[i+1].topic+' →','cta'))
 panel.append(el('h1',d.id+'　'+d.title),el('strong','先用 30 秒回答'),el('p',d.question),
  el('strong','追问 · 3 分钟展开'),el('p',d.follow),answer,links,
  el('strong','给这次回答打分'),buttons,saved,foot)
 const heading=el('div','','drill-heading')
 heading.append(link(view('interview'),'← 面试知识'),el('b','Java 后端面试自测'),status)
 box.append(heading,topics,panel)
 root.append(box)
 refresh()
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

function theme(dark){document.documentElement.dataset.mode=dark?'dark':'light';$('#theme').textContent=dark?'☀':'◐'}
theme(read('cs-v2-dark',matchMedia('(prefers-color-scheme: dark)').matches))
$('#theme').onclick=()=>{const dark=document.documentElement.dataset.mode!=='dark';theme(dark);set('cs-v2-dark',dark)}
const input=$('#query')
addEventListener('keydown',ev=>{if(ev.key==='/'&&ev.target!==input){ev.preventDefault();input.focus()}})
function params(){return new URLSearchParams(location.search)}
function view(k){return 'index.html?v='+encodeURIComponent(k)}
if(!home){
 $('#links [data-key=graph]').href='index.html?v=graph&n='+id
 const selfTest=drillBack(id)
 if(selfTest)$('article .info').after(selfTest)
 const siblings=topicLinks(map.get(id),true)
 if(siblings)$('article h1').after(siblings)
 try{
  const last=sessionStorage.getItem('cs-last')
  if(last&&/^index\.html\?/.test(last)){
   $('#back').href=last
   const from=new URLSearchParams(last.split('?')[1])
   $('#back').textContent=from.has('drill')?'← 返回面试自测':from.get('v')==='interview'?'← 返回面试知识':from.has('q')?'← 返回搜索结果':from.get('v')==='graph'?'← 返回知识图谱':'← 返回学习路线'
  }
 }catch{}
 const pos=sequence.indexOf(id)
 if(pos>=0||path.chapters.some(c=>c.extra.includes(id))){
  if($('#back').textContent.includes('学习路线'))$('#back').href=pathLink(id)
  const nav=$('article .adj')
  if(nav&&pos>=0){
   const action=el('div','','path-actions'),box=el('input'),label=el('label')
   box.type='checkbox';box.checked=read('cs-finished',[]).includes(id)
   box.onchange=()=>{
    const done=new Set(read('cs-finished',[]))
    if(box.checked)done.add(id);else done.delete(id)
    set('cs-finished',[...done])
   }
   label.append(box,document.createTextNode(' 已学完本篇'))
   action.append(label,link(pathLink(id),'主课 '+(pos+1)+' / '+sequence.length))
   nav.before(action)
   nav.replaceChildren()
   for(const [offset,text] of [[-1,'← 上一篇'],[1,'下一篇 →']]){
    const key=sequence[pos+offset]
    if(!key){nav.append(el('span'));continue}
    const a=link(key,text)
    a.append(el('b',map.get(key).title));nav.append(a)
   }
  }
 }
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
 function showInterview(){
  const head=el('section','','track-head')
  head.append(el('h1','面试知识'),el('p','先独立回答，再用实验验证。遇到不熟悉的概念，回到学习路线补课，或沿知识图谱继续探索。'))
  if(drills.length)head.append(drillEntry())
  intro.append(head)
  const interviewTopics={
   'n-36b8a1b5552ddf.html':['R10','使用 Lombok 时要注意什么？'],
   'n-5be9ac7e56f53d.html':['R11','GET 和 POST 有什么区别？'],
   'n-71a439947e0042.html':['R10','为什么重写 equals 时也要重写 hashCode？'],
   'n-edbd2f75a53cae.html':['R03','Kafka 的关键配置有哪些？'],
   'n-4d9dd152968b25.html':['R03','Spring Bean 的生命周期有哪些阶段？'],
   'n-d0abf6783a8ea7.html':['R11','TCP 为什么三次握手、四次挥手？'],
   'n-86aa67edc5d2cf.html':['R08','如何实现分布式事务？'],
   'n-49addbac403e0e.html':['R02','如何统计海量数据中的字数？'],
   'n-fafd093a841dee.html':['R10','线程池有哪些参数，分别起什么作用？']
  }
  function section(title,items,key){
   if(!items.length)return
   const box=el('section','','case-index'),grid=el('div','','case-grid')
   box.id=key
   box.append(el('h2',title+' · '+items.length))
   for(const {id,anchor,question} of items){
    const note=map.get(id),card=el('div','','interview-card')
    const a=link(id+(anchor?'#'+anchor:''),'','case-link')
    a.append(el('small',question?note.title:'面试问答'),el('b',question||interviewTopics[id]?.[1]||note.title))
    const refs=el('div','','interview-refs')
    const targets=[id,...(graph[id]?.topics||[])]
    const hit=targets.find(x=>sequence.includes(x))||targets.find(x=>path.chapters.some(c=>c.extra.includes(x)))
    const stage=hit?path.chapters.findIndex((c,i)=>chapterIds[i].includes(hit)||c.extra.includes(hit))+1:path.starts[interviewTopics[id]?.[0]]||1
    refs.append(link(hit?pathLink(hit):view('paths')+'#stage-'+stage,path.chapters[stage-1].title),link('index.html?v=graph&n='+id,'知识图谱 ↗'))
    card.append(a,refs);grid.append(card)
   }
   box.append(grid);list.append(box)
  }
  section('Java 面试推演',window.catalog.cases||[],'cases')
  section('动手验证',window.catalog.experiments||[],'experiments')
  section('常见面试题',notes.filter(x=>x.interview),'questions')
  if(location.hash==='#cases')requestAnimationFrame(()=>$('#cases')?.scrollIntoView())
 }
 function showPath(){
  const done=completed(),{bar,label,update}=meter(path,done)
  const head=el('section','','track-head journey'),next=link('','', 'cta')
  head.append(el('small','计算机科学与工程　/　'+path.chapters.length+' 个阶段'),el('h1','学习路线'),
   el('p','从一条指令的执行，到交付一个 AI 应用。按顺序完成主课，遇到难点再展开延伸阅读。'),bar,label)
  const jump=el('select'),actions=el('div','','journey-actions')
  jump.setAttribute('aria-label','定位学习阶段')
  jump.add(new Option('定位学习阶段',''))
  path.chapters.forEach((c,i)=>jump.add(new Option((i+1)+' · '+c.title,'stage-'+(i+1))))
  jump.onchange=()=>{
   if(!jump.value)return
   const panel=document.getElementById(jump.value)
   panel.open=true
   location.hash=jump.value
   panel.scrollIntoView()
   jump.value=''
  }
  actions.append(next,jump);head.append(actions)
  intro.append(head)
  const timeline=el('div','','timeline'),panels=[],counts=[]
  list.append(timeline)
  function progress(){
   update()
   const current=sequence.find(x=>!done.has(x))
   next.href=current||view('interview')
   next.textContent=current?(bar.value?'继续学习':'开始学习')+' · '+map.get(current).title+' →':'主课已完成 · 进入面试知识 →'
   panels.forEach((panel,i)=>{
    const ids=chapterIds[i],n=ids.filter(x=>done.has(x)).length
    counts[i].textContent=n+' / '+ids.length
    panel.classList.toggle('complete',n===ids.length)
    panel.classList.toggle('current',ids.includes(current))
   })
  }
  path.chapters.forEach((chapter,i)=>{
   const panel=el('details','','milestone'),summary=el('summary'),title=el('div'),count=el('small')
   panel.id='stage-'+(i+1)
   title.append(el('b',chapter.title),el('span',chapter.goal))
   summary.append(el('em',String(i+1).padStart(2,'0')),title,count)
   panel.append(summary);panels.push(panel);counts.push(count)
   for(const index of chapter.sections){
    const section=path.stages[index],phase=el('section','','phase')
    phase.append(el('h2',section.title),el('p',section.goal))
    for(const key of section.ids){
     const note=map.get(key),row=el('div','','lesson'),box=el('input'),a=link(key,'','row')
     row.id='lesson-'+key
     box.type='checkbox';box.checked=done.has(key)
     box.setAttribute('aria-label','已完成 '+note.title)
     box.onchange=()=>{
      const latest=completed()
      if(box.checked)latest.add(key);else latest.delete(key)
      set('cs-finished',[...latest])
      done.clear();for(const k of latest)done.add(k)
      progress()
     }
     a.append(el('h3',note.title))
     row.append(box,a,el('span',note.minutes+' 分钟'));phase.append(row)
    }
    panel.append(phase)
   }
   if(chapter.extra.length){
    const more=el('details','','further')
    more.append(el('summary','延伸阅读 · '+chapter.extra.length+' 篇，不计入主课进度'))
    const groups=new Map()
    for(const key of chapter.extra){
     const x=map.get(key)
     if(!groups.has(x.topic))groups.set(x.topic,[])
     groups.get(x.topic).push(x)
    }
    for(const [topic,group] of groups){
     group.sort((a,b)=>(a.lesson||0)-(b.lesson||0)||a.title.localeCompare(b.title,'zh',{numeric:true}))
     const g=el('details')
     g.append(el('summary',topic+' · '+group.length))
     for(const x of group){
      const a=link(x.id,x.title)
      a.id='lesson-'+x.id
      g.append(a)
     }
     more.append(g)
    }
    panel.append(more)
   }
   if(i+1<path.chapters.length)panel.append(link('#stage-'+(i+2),'下一阶段 · '+path.chapters[i+1].title+' ↓','stage-next'))
   timeline.append(panel)
  })
  progress()
  function focus(){
   const target=document.getElementById(location.hash.slice(1))||document.getElementById('stage-'+path.starts[params().get('track')])
   if(!target){(timeline.querySelector('.current')||panels[0]).open=true;return}
   for(let x=target;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true
   requestAnimationFrame(()=>target.scrollIntoView({block:target.classList.contains('lesson')?'center':'start'}))
  }
  window.onhashchange=focus
  focus()
 }
 function mark(text,terms){
 const frag=document.createDocumentFragment()
 if(!terms.length){frag.append(text);return frag}
 const re=new RegExp('('+terms.map(t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')','ig')
 text.split(re).forEach((v,i)=>frag.append(i%2?el('mark',v):v));return frag
 }
 function neighbors(id){
 const node=graph?.[id]||{}
 return [...new Set([...(node.concepts||[]).map(e=>e.id),...(node.requires||[]),...(node.next||[]),...(node.links||[]),...(node.backlinks||[]),...(node.topics||[]),...(node.quizzes||[])])].filter(key=>map.has(key)&&key!==id)
 }
function drawGraph(focus){
 const cats=['全部',...new Set(notes.map(x=>x.cat))]
 const chips=el('div','','chips')
 const cat=cats.includes(params().get('cat'))?params().get('cat'):'全部'
 const href=id=>'index.html?v=graph&n='+encodeURIComponent(id)
 for(const name of cats){
  const b=el('button',name,name===cat?'on':'')
  b.onclick=()=>{
   const u=new URLSearchParams({v:'graph'})
   if(name!=='全部')u.set('cat',name)
   history.pushState(null,'','?'+u);draw()
  }
  chips.append(b)
 }
 intro.append(el('h1','知识图谱'),el('p','点击相邻节点继续探索，或打开中心文章阅读全文。','search-notice'),chips)
 const starts=el('div','','chips concept-starts')
 const seeds=['Map','Spring','位图','LRU','自旋与阻塞','CAS','可达性分析知识点总结']
 for(const name of seeds){
  const target=notes.find(n=>n.title===name)
  if(target)starts.append(link(href(target.id),name==='可达性分析知识点总结'?'JVM 可达性':name))
 }
 if(cat==='全部')intro.append(starts)
 const pool=notes.filter(x=>cat==='全部'||x.cat===cat).sort((a,b)=>neighbors(b.id).length-neighbors(a.id).length||a.title.localeCompare(b.title,'zh'))
 const current=map.get(focus)||pool.find(x=>x.title==='Map')||pool[0]||notes[0]
 if(!map.has(focus))history.replaceState(null,'',href(current.id)+(cat==='全部'?'':'&cat='+encodeURIComponent(cat)))
 const board=el('div','','graph')
 const side=el('div')
 side.className='graph-index'
 side.append(el('h2','探索起点'))
 for(const x of [current,...pool.filter(n=>n!==current)]){
  const a=link(href(x.id),x.title+(neighbors(x.id).length?' · '+neighbors(x.id).length+' 个关联':''),'row')
  if(current&&x.id===current.id)a.classList.add('active')
  side.append(a)
 }
 if(current){
  const node=graph[current.id]||{}
  const kinds=[['requires','前置'],['next','后续'],['links','引用'],['backlinks','反向引用'],['topics','同专题'],['quizzes','面试题']]
  const edges=[...(node.concepts||[])],seen=new Set(edges.map(e=>e.id))
  for(const [k,label] of kinds)for(const id of node[k]||[])if(map.has(id)&&id!==current.id&&!seen.has(id)){seen.add(id);edges.push({id,label})}
  const direct=edges.length
  function suggest(id,label){
   if(map.has(id)&&id!==current.id&&!seen.has(id)){seen.add(id);edges.push({id,label})}
  }
  for(const t of tracks){
   const ids=t.stages.flatMap(s=>s.ids),i=ids.indexOf(current.id)
   if(i>=0){suggest(ids[i-1],'路线前一篇');suggest(ids[i+1],'路线后一篇')}
  }
  if(!edges.length){
   for(const x of notes)if(x.topic===current.topic&&edges.length<6)suggest(x.id,'同主题推荐')
  }
  if(!edges.length){
   for(const x of pool)if(x.cat===current.cat&&edges.length<3)suggest(x.id,'同分类推荐')
  }
  const near=edges.slice(0,6)
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg')
  svg.setAttribute('viewBox','0 0 420 280')
  svg.setAttribute('role','group')
  svg.setAttribute('aria-label',current.title+' 的知识关联图')
  const cx=210,cy=140,rx=118,ry=88
  near.forEach((e,i)=>{
   const ang=(Math.PI*2*i)/Math.max(near.length,1)-Math.PI/2,x=cx+Math.cos(ang)*rx,y=cy+Math.sin(ang)*ry
   const line=document.createElementNS(NS,'line')
   line.setAttribute('x1',cx);line.setAttribute('y1',cy);line.setAttribute('x2',x);line.setAttribute('y2',y)
   svg.append(line)
   if(node.concepts?.includes(e)){
    const kind=document.createElementNS(NS,'text')
    kind.setAttribute('x',cx+(x-cx)*.57)
    kind.setAttribute('y',cy+(y-cy)*.57+3)
    kind.setAttribute('text-anchor','middle')
    kind.setAttribute('class','edge-name')
    kind.textContent=e.label
    svg.append(kind)
   }
   const title=map.get(e.id).title,a=document.createElementNS(NS,'a')
   a.setAttribute('href',href(e.id));a.setAttribute('class','hop');a.setAttribute('aria-label',e.label+'：'+title)
   const c=document.createElementNS(NS,'circle')
   c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',9);a.append(c)
   const t=document.createElementNS(NS,'text')
   t.setAttribute('x',x);t.setAttribute('y',y+(Math.sin(ang)<-0.4?-14:24));t.setAttribute('text-anchor','middle')
   t.textContent=title.length>8?title.slice(0,7)+'…':title;a.append(t);svg.append(a)
  })
  const mid=document.createElementNS(NS,'circle')
  mid.setAttribute('cx',cx);mid.setAttribute('cy',cy);mid.setAttribute('r',18);svg.append(mid)
  const lab=document.createElementNS(NS,'text')
  lab.setAttribute('x',cx);lab.setAttribute('y',cy+31);lab.setAttribute('text-anchor','middle')
  lab.textContent=current.title.length>10?current.title.slice(0,9)+'…':current.title;svg.append(lab)
  const detail=el('div','','graph-detail')
  const titleRow=el('div','','graph-title')
  titleRow.append(el('h2',current.title),link(current.id,'阅读全文 →','cta'))
  detail.append(el('small',current.topic),titleRow,el('p',current.summary||''),svg)
  const testLink=drillBack(current.id)
  if(testLink)titleRow.after(testLink)
  const rel=el('div','','related')
  rel.append(el('h2','关联探索'))
  if(!near.length)rel.append(el('p','这篇笔记暂无可探索关联。'))
  else if(!direct)rel.append(el('p','此处按学习路线或主题推荐。','search-notice'))
  for(const e of edges){
   const a=link(href(e.id),'','hop')
   if(node.concepts?.includes(e))a.classList.add('concept-hop')
   a.append(el('span',e.label),document.createTextNode(' · '+map.get(e.id).title))
   rel.append(a)
  }
  detail.append(rel);board.append(detail)
 }
 board.append(side);list.append(board)
}

 async function draw(){
 const n=++rev,p=params(),q=p.get('q')||'',r=routes[p.get('route')],track=p.get('track')
 const interviewMode=p.get('v')==='interview'||(track==='R03'&&(p.has('drill')||location.hash==='#cases'))
 const graphMode=p.get('v')==='graph'&&!track&&!r
 input.value=q;intro.replaceChildren();list.replaceChildren()
 all('#links a').forEach(a=>{
  const on=a.dataset.key===(interviewMode?'interview':graphMode?'graph':'paths')
  a.classList.toggle('active',on)
  if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 })
 const recent=window.CSProgress?.recent()||[],seen=new Map(recent.map(x=>[x.id,x.percent]))
 const drill=drills.find(d=>d.id===p.get('drill'))
 if(interviewMode&&!q)return drill?showDrill(drill,intro):showInterview()
 if(graphMode&&!q)return drawGraph(p.get('n'))
 if(!r&&!q)return showPath()
 let data=[],terms=[],heading=''
 if(q){
 list.append(el('p','正在检索全文…'))
 let limited=false
 try{await load()}catch{limited=true}
 if(n!==rev)return
 list.replaceChildren()
 data=window.CSFind.search(notes,q);terms=window.CSFind.terms(q).filter(Boolean).slice(0,20)
 if(limited)list.append(el('p','全文索引暂不可用，当前仅搜索标题、主题和分类。','search-notice'))
 const exact=sameTitle.get(q.normalize('NFKC').trim().toLowerCase())
 if(exact?.length===1 && graph[exact[0].id]?.concepts?.length){
  const center=exact[0],nav=el('nav','','topic-links concept-search')
  nav.setAttribute('aria-label',center.title+' 的跨专题关联')
  nav.append(link('index.html?v=graph&n='+center.id,'从 '+center.title+' 展开图谱 →'))
  for(const edge of graph[center.id].concepts.slice(0,6)){
   const target=map.get(edge.id)
   nav.append(link(graphMode?'index.html?v=graph&n='+edge.id:edge.id,edge.label+' · '+target.title))
  }
  list.append(nav)
 }
 const links=topicLinks(data[0])
 if(links)list.append(links)
 heading=graphMode?'选择图谱中心':'搜索结果'
 }else if(r){data=r.ids.map(k=>map.get(k));heading=r.title+' · '+r.desc}
 if(q){
  const courses=data.filter(x=>x.title.endsWith(' · 目录'))
  if(courses.length&&!graphMode){
   const nav=el('div','','track-topics')
   for(const x of courses)nav.append(link(x.id,x.title))
   intro.append(nav)
  }
 }
 list.append(el('h2',heading+' · '+data.length+' 篇'))
 if(!data.length)list.append(el('p','没有匹配结果，请试试其他关键词。'))
 const limit=Math.max(20,Number(p.get('limit'))||20)
 for(const x of data.slice(0,limit)){
 const a=link(graphMode?'index.html?v=graph&n='+x.id:x.id,'','row'),body=el('div'),h=el('h3'),desc=el('p')
 h.append(mark(x.title,terms))
 const raw=(q&&x.plain)||x.summary||""
 const start=terms.map(t=>raw.toLowerCase().indexOf(t.toLowerCase())).find(i=>i>=0)??0
 desc.append(mark((start>26?'…':'')+raw.slice(Math.max(0,start-26),start+118),terms))
 body.append(el('small',[x.cat,x.topic!==x.cat?x.topic:''].filter(Boolean).join(' / ')),h,desc)
 a.append(body,el('span',seen.has(x.id)?'已读 '+Math.round(seen.get(x.id))+'%':x.minutes+' 分钟'));list.append(a)
 }
 if(limit<data.length){const b=el('button','加载更多 ↓','more');b.onclick=()=>{p.set('limit',limit+30);history.replaceState(null,'','?'+p);draw()};list.append(b)}
 }
 let timer
 $('form').onsubmit=e=>{e.preventDefault();clearTimeout(timer);go()}
 function go(){history.replaceState(null,'',('?v='+(['graph','interview'].includes(params().get('v'))?params().get('v'):'paths'))+(input.value.trim()?'&q='+encodeURIComponent(input.value.trim().slice(0,100)):''));scrollTo(0,0);draw()}
 input.oninput=()=>{clearTimeout(timer);timer=setTimeout(go,220)}
 document.addEventListener('click',e=>{if(e.target.closest('a'))try{sessionStorage.setItem('cs-last','index.html'+(location.search||'?v=home'))}catch{}})
 addEventListener('pageshow',ev=>{if(ev.persisted)draw()})
 addEventListener('popstate',()=>draw())
 draw()
}
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./offline.js').catch(()=>{})
})()


for(const panel of document.querySelectorAll('.algo-trace')){
 const frames=panel.querySelectorAll('[data-frame]')
 const [prev,next,reset]=panel.querySelectorAll('button')
 let at=0
 function show(i){
  frames[at].hidden=true
  at=Math.max(0,Math.min(frames.length-1,i))
  frames[at].hidden=false
  panel.querySelector('output').textContent=(at+1)+' / '+frames.length
  prev.disabled=at===0
  next.disabled=at===frames.length-1
 }
 prev.onclick=()=>show(at-1)
 next.onclick=()=>show(at+1)
 reset.onclick=()=>show(0)
}

for(const lab of document.querySelectorAll('.java-run')){
 const steps=JSON.parse(lab.dataset.steps)
 const find=sel=>lab.querySelector(sel)
 const [prev,play,next,reset]=lab.querySelectorAll('button')
 const range=find('input'),state=find('.jr-state'),source=find('.jr-source')
 let at=0,timer,active
 function pause(){
  clearInterval(timer)
  timer=null
  play.textContent='播放'
 }
 function highlight(){
  active?.classList.remove('jr-active')
  active=find('[data-ln="'+steps[at].line+'"]')
  active.classList.add('jr-active')
  if(source.open){
   const box=source.querySelector('pre')
   box.scrollTop=active.offsetTop-box.clientHeight/2
  }
 }
 function draw(i){
  at=Math.max(0,Math.min(i,steps.length-1))
  const {line,action,values,statement,group}=steps[at]
  const before=steps[at-1]
  find('.jr-status').textContent=action
  state.replaceChildren()
  function row(parts,prior,target){
   parts.forEach((value,n)=>{
    const cell=document.createElement('span')
    if(Array.isArray(value)){
     cell.className='jr-series'
     row(value,prior?.[n],cell)
     if(!value.length)cell.textContent='∅'
    }else{
     cell.textContent=value===''?'""':value
     cell.className='jr-cell'
     if(!prior||prior[n]!==value)cell.classList.add('jr-delta')
    }
    target.append(cell)
   })
  }
  const labels={
   Q19_12:['柱高','右界','左界','栈顶 → 栈底'],
   Q19_11:['温度','今天','已结算','等待天数','栈顶 → 栈底'],
   Q18_06:['已反转 · 从新头开始','未处理 · 从当前节点开始'],
   Q22_01:['有序数组','左界','右界','中点','目标'],
   Q28_06:['入度 · 按课号排列','就绪队列','','已完成'],
   Q24_08:['','','本层剩余','当前行'],
   Q29_05:['实心为当前格，虚线为可选前驱，浅色为原始代价','','','最优来源'],
   Q28_04:['网格 · 1 为待访问陆地','行','列','岛屿数']
  }[lab.dataset.key]
  const key=lab.dataset.key
  const change=before?.group===group?before.values:null
  const numeric=(v)=>Array.isArray(v)&&v.length>1&&v.length<=16&&v.every(x=>typeof x==='string'&&/^-?\d+$/.test(x))
  function make(cls,text=''){
   const node=document.createElement('span')
   node.className=cls
   node.textContent=text
   return node
  }
  function block(name){
   const out=make('jr-field')
   if(name)out.append(make('jr-name',name))
   state.append(out)
   return out
  }
  if(key==='Q24_08'||key==='Q28_06'){
   const tree=key==='Q24_08'
   const title=tree?'高亮当前层 · 第 '+(+values[1]+1)+' 层':'先修 → 后续 · 实心已完成，粗边已就绪'
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('viewBox','0 0 280 170')
   svg.setAttribute('class','jr-network')
   svg.setAttribute('role','img')
   svg.setAttribute('aria-label',title)
   function shape(tag,attrs,text=''){
    const el=document.createElementNS(svg.namespaceURI,tag)
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
    el.textContent=text
    svg.append(el)
   }
   const points=new Map(),edges=[]
   if(tree){
    for(const [id,label] of values[0]){
     const level=Math.floor(Math.log2(+id)),size=2**level
     points.set(+id,{x:280*(id-size+.5)/size,y:24+level*60,label,on:level===+values[1]})
     if(+id>1)edges.push([Math.floor(id/2),+id])
    }
   }else{
    values[0].forEach((degree,i)=>{
     const angle=i*2*Math.PI/values[0].length
     points.set(i,{x:140-105*Math.cos(angle),y:85-62*Math.sin(angle),label:i,on:values[3].includes(String(i)),ready:values[1].includes(String(i))})
    })
    for(const [to,from] of values[2])edges.push([+from,+to])
   }
   for(const [a,b] of edges){
    const u=points.get(a),v=points.get(b)
    const rad=Math.atan2(v.y-u.y,v.x-u.x),dx=Math.cos(rad),dy=Math.sin(rad)
    const x=v.x-20*dx,y=v.y-20*dy
    const hot=!tree&&a===+values[4]&&b===+values[5]
    const color=hot?'var(--accent)':'var(--muted)'
    shape('line',{x1:u.x,y1:u.y,x2:x,y2:y,stroke:color,'stroke-width':hot?3:1.5})
    if(!tree)shape('path',{d:'M0 0L-9 -4L-9 4Z',fill:color,transform:'translate('+x+' '+y+') rotate('+rad*180/Math.PI+')'})
   }
   for(const {x,y,label,on,ready} of points.values()){
    shape('circle',{cx:x,cy:y,r:17,fill:on?'var(--accent)':'var(--bg)',stroke:ready||on?'var(--accent)':'var(--muted)','stroke-width':ready?4:1})
    shape('text',{x,y:y+5,'text-anchor':'middle',fill:on?'var(--bg)':'var(--ink)'},label)
   }
   block(title).append(svg)
  }
  values.forEach((v,j)=>{
   if(key==='Q24_08'&&j<2||key==='Q28_06'&&(j===2||j>3)||key==='Q29_05'&&(j===1||j===2))return
   const old=change?.[j]
   const name=labels?.[j]
   const pool=Array.isArray(v)
   if(pool&&key==='Q18_06'){
    const line=make('jr-chain')
    v.forEach((x,k)=>line.append(make('jr-node'+(k===0?' jr-first':''),x),make('jr-arrow','→')))
    line.append(make('jr-end','∅'))
    block(name).append(line)
   }else if(numeric(v)&&['Q19_12','Q19_11','Q22_01','Q06_01','Q06_02','Q06_03','Q06_04','Q06_05','Q10_02','Q01_02','Q21_07'].includes(key)&&
      (j===0||key==='Q10_02'||key==='Q01_02'||key==='Q19_11'&&j===3)){
    const chart=make('jr-chart')
    const limit=Math.max(...v.map(Number)), min=Math.min(...v.map(Number))
    v.forEach((x,k)=>{
     const col=make('jr-col')
     if(key==='Q22_01'&&(k<+values[1]||k>+values[2]))col.classList.add('jr-out')
     const bar=make('jr-bar')
     const pct=limit===min?50:(Number(x)-min)/(limit-min)*80+8
     bar.style.height=pct+'%'
     if(!old||old[k]!==x)bar.classList.add('jr-changed')
     const pointers=[]
     if(key==='Q22_01'){
      if(k===+values[1])pointers.push('L')
      if(k===+values[2])pointers.push('R')
      if(k===+values[3])pointers.push('M')
     }else if(j===0&&(key==='Q19_12'||key==='Q19_11')){
      if(k===+values[1])pointers.push('i')
      if(k===+values[2])pointers.push('↟')
     }
     if(pointers.length)col.classList.add('jr-pointer')
     col.append(make('jr-num',x),bar,make('jr-pos',pointers.join('')||String(k)))
     chart.append(col)
    })
    block((name||'数组')+' · 下方为下标或指针').append(chart)
   }else if(pool&&v.length&&v.every(Array.isArray)){
    const grid=make('jr-grid')
    for(const [r,line] of v.entries()){
     const group=make('jr-line')
     for(const [c,num] of line.entries()){
      const cell=make('jr-cell',num)
      if(!old||old[r]?.[c]!==num)cell.classList.add('jr-delta')
      if(key==='Q29_05'){
       const i=+values[1],k=+values[2]
       if(r===i&&c===k)cell.classList.add('jr-visit')
       else if(r===i-1&&c===k||r===i&&c===k-1)cell.classList.add('jr-parent')
       else if(!(c===0&&(k>0||r<=i)||r===0&&k>0&&(i>0||c<=k)||k>0&&i>0&&(r<i||r===i&&c<k)))cell.classList.add('jr-future')
      }
      if(key==='Q28_04'&&r===+values[1]&&c===+values[2])cell.classList.add('jr-visit')
      group.append(cell)
     }
     grid.append(group)
    }
    block(name).append(grid)
   }else{
    const box=block(name)
    if(!pool&&['Q19_12','Q19_11','Q22_01'].includes(key)&&v==='-1')box.append(make('jr-cell','—'))
    else row([v],[old],box)
   }
  })

  if(!values.length)state.textContent='此步只记录操作'
  find('.jr-current small').textContent='第 '+line+' 行 · 已完成 '+group+' 项断言'
  find('.jr-current code').textContent=statement
  find('output').textContent=(at+1)+' / '+steps.length
  range.value=at
  prev.disabled=at===0
  next.disabled=at===steps.length-1
  if(next.disabled)pause()
  highlight()
 }
 source.ontoggle=highlight
 prev.onclick=()=>{pause();draw(at-1)}
 next.onclick=()=>{pause();draw(at+1)}
 reset.onclick=()=>{pause();draw(0)}
 range.oninput=()=>{pause();draw(Number(range.value))}
 play.onclick=()=>{
  if(timer){pause();return}
  if(next.disabled)draw(0)
  play.textContent='暂停'
  timer=setInterval(()=>draw(at+1),1100)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 draw(0)
}

for(const lab of document.querySelectorAll('.walk[data-lab]')){
 const find=s=>lab.querySelector(s), rail=find('.walk-rail'),plot=find('.walk-plot')
 const [prev,play,next,reset]=lab.querySelectorAll('.walk-controls button')
 const steps=Array.from(lab.querySelectorAll('ol li'),li=>Array.from(li.querySelectorAll('span'),x=>x.textContent))
 let current=0,timer
 const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 const buttons=steps.map(([action],i)=>{
  const b=make('button',action)
  b.prepend(make('span',String(i+1).padStart(2,'0')))
  b.onclick=()=>{pause();show(i)}
  rail.append(b)
  return b
 })
 function pause(){clearInterval(timer);timer=null;play.textContent='播放'}
 function show(i){
  current=i
  const [action,who,value,note]=steps[i]
  buttons.forEach((b,j)=>{
   b.setAttribute('aria-current',i===j?'step':'false')
   b.classList.toggle('seen',j<i)
  })
  find('output').textContent=(i+1)+' / '+steps.length
  find('.walk-view small').textContent=who+' · '+action
  find('.walk-view strong').textContent=value
  find('.walk-view p').textContent=note
  plot.replaceChildren()
  const numbers=value.match(/-?\d+(?:\.\d+)?/g)?.map(Number)??[]
  const key=lab.dataset.lab
  const history=steps.slice(0,i+1)
  function series(samples,maximum){
   const max=maximum||Math.max(...samples.map(x=>x[1]),1)
   for(const [tag,n] of samples){
    const bar=make('span',tag+' · '+n)
    bar.style.setProperty('--pct',Math.min(100,n/max*100)+'%')
    plot.append(bar)
   }
  }
  if(key==='N0506'){
   series(history.filter(r=>r[0]==='发送').map((r,j)=>['第 '+(j+1)+' 轮',parseInt(r[2])]),8)
  }else if(key==='N0308'){
   series(history.filter(r=>r[2].startsWith('TTL=')).map(r=>[r[1],+r[2].slice(4)]),4)
  }else if(key==='N0501'){
   const used=Number(history.map(r=>r[2].match(/在途=(\d+)/)?.[1]).filter(Boolean).at(-1))
   series([['在途字节',used],['窗口余额',4000-used]],4000)
  }else if(key==='N0303'){
   series(history.filter(r=>r[0]==='命中候选').map(r=>[r[2]+' · 前缀位数',+r[1].split('/')[1]]),32)
  }else if(key==='N0806'){
   series(history.filter(r=>r[0]==='转发').map(r=>[r[1]+' 剩余',Number(r[2].match(/\d+/)[0])]),100)
  }else if(key==='A0514'||key==='A0609'||key==='A0504'){
   for(const [j,r] of steps.entries()){
    if(key==='A0514'&&!r[1].startsWith('第')||key==='A0609'&&r[0]!=='就绪'||key==='A0504'&&r[0]!=='滑动切分')continue
    const b=make('i',j<=i?(key==='A0504'?r[2]:r[1]):'···')
    if(j<=i&&r[2]!=='无关')b.className='selected'
    plot.append(b)
   }
  }else if(key==='A0407'){
   const focus=Number(value.split(' → ').at(-1))
   for(const n of [0,2,4,7,9,12]){
    const node=make('i',String(n))
    if(n===focus)node.className='selected'
    plot.append(node)
   }
  }else if(key==='A0808'){
   const ratio=history.map(r=>r[2].match(/^(\d+)\/(\d+)$/)).filter(Boolean).at(-1)
   if(ratio)series([['通过',+ratio[1]],['总任务',+ratio[2]]],10)
  }else if(['A0108','A0101','A0104','A0105','A0402','A0403','A0405','A0408'].includes(key)&&numbers.length>=2&&numbers.length<=8){
   const max=Math.max(...numbers.map(Math.abs),1e-9)
   for(const n of numbers){
    const bar=make('span',String(n))
    bar.style.setProperty('--pct',Math.abs(n)/max*100+'%')
    bar.classList.toggle('negative',n<0)
    plot.append(bar)
   }
  }else if(['N0404','N0406','N0606','S0304','N0601','A0603','N0707','A0714','N0405','N0607','N0703'].includes(lab.dataset.lab)){
   for(const [j,row] of steps.entries()){
    const hop=make('i',row[1])
    if(i===j)hop.className='selected'
    plot.append(hop)
   }
  }
  prev.disabled=i===0
  next.disabled=i===steps.length-1
  if(next.disabled)pause()
 }
 prev.onclick=()=>{pause();show(current-1)}
 next.onclick=()=>{pause();show(current+1)}
 reset.onclick=()=>{pause();show(0)}
 play.onclick=()=>{
  if(timer){pause();return}
  if(next.disabled)show(0)
  play.textContent='暂停'
  timer=setInterval(()=>show(current+1),1800)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 show(0)
}
