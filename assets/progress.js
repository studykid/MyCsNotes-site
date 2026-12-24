(()=>{
const key='cs-positions'
function recent(){try{return JSON.parse(localStorage.getItem(key))||[]}catch{return []}}
window.CSProgress={recent,mount(id){
 const prev=recent().find(x=>x.id===id)
 const height=()=>document.documentElement.scrollHeight-innerHeight
 if(!location.hash&&!scrollY&&prev&&prev.percent<99)scrollTo(0,height()*prev.percent/100)
 function save(){
 const percent=height()>0?Math.max(0,Math.min(100,scrollY*100/height())):100
 try{localStorage.setItem(key,JSON.stringify([{id,percent,time:Date.now()},...recent().filter(x=>x.id!==id)].slice(0,400)))}catch{}
 }
 let t
 addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(save,160)},{passive:true})
 addEventListener('pagehide',save);save()
}}
})()
