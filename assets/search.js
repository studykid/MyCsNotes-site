(()=>{
const aliases=['jvm|java虚拟机|java 虚拟机','es|elasticsearch','dp|动态规划','gc|垃圾回收','os|操作系统','倒排索引|inverted index','mysql|innodb','query dsl|查询语句','tcp|传输控制协议'].map(a=>a.split('|'))
function groups(q){
 const s=q.trim().toLowerCase().slice(0,100),find=t=>aliases.find(a=>a.includes(t))
 return find(s)?[find(s)]:s.split(/\s+/).filter(Boolean).map(t=>find(t)||[t])
}
window.CSFind={terms:q=>groups(q).flat(),search(notes,q){
 const parts=groups(q)
 return notes.map(n=>{
 let score=0
 const fields=[n.title,n.topic,n.cat,n.plain].map(t=>(t||'').toLowerCase())
 for(const g of parts){
 const i=fields.findIndex(t=>g.some(k=>t.includes(k)))
 if(i<0)return [n,0]
 score+=[20,6,3,1][i]
 }
 return [n,score]
 }).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
}}
})()
