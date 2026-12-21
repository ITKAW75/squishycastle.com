(()=>{
const root=document.querySelector('#paint')
const q=s=>root.querySelector(s)
const canvas=q('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),size=canvas.width
const choose=q('#choose'),count=choose.options.length,drawings=q('template').content.children
const colorChoices=Array.from(root.querySelectorAll('[data-tone]'))
const histories=Array.from({length:count},()=>[])
let current=0,revision=0,color=0,table,segments,base,result,ready=false
const tones=colorChoices.map(b=>b.dataset.tone.slice(1).match(/../g).map(x=>parseInt(x,16)))
const report=text=>q('#change').textContent=text
function redraw(){
 const changes=histories[current],tints=new Map(changes)
 q('#undo').disabled=!changes.length
 result.data.set(base)
 for(const [id,i] of tints){
  const pixels=segments[id],rgb=tones[i]
  for(const p of pixels){
   const j=4*p
   for(let c=0;c<3;c++)result.data[j+c]=Math.round(base[j+c]*rgb[c]/255)
  }
 }
 ctx.putImageData(result,0,0)
}
// Index the closed white areas once per drawing. Ink and the clear outside stay untouched.
function regions(){
 const n=size*size,queue=new Int32Array(n)
 table=new Int16Array(n);segments=[null]
 for(let j=0;j<n;j++)if(base[4*j+3]<230||base[4*j]<134)table[j]=-1
 for(let j=0;j<n;j++)if(!table[j]){
  let head=0,end=0
  const id=segments.length
  const visit=p=>{if(table[p]===0){table[p]=id;queue[end++]=p}}
  visit(j)
  while(head<end){const p=queue[head++];visit(p+size);visit(p-size);if(p%size)visit(p-1);if(p%size<size-1)visit(p+1)}
  if(end<160){for(let i=0;i<end;i++)table[queue[i]]=-1}
  else segments.push(queue.slice(0,end))
 }
}
function show(id){
 const token=++revision
 current=(id+count)%count;choose.selectedIndex=current
 const image=new Image()
 ready=false;canvas.style.visibility='hidden'
 q('#undo').disabled=q('#save').disabled=q('#squeeze').disabled=true
 image.onload=()=>{
  if(token!==revision)return
  ctx.clearRect(0,0,size,size);ctx.drawImage(image,0,0,size,size)
  result=ctx.getImageData(0,0,size,size);base=result.data.slice()
  regions();redraw()
  ready=true;canvas.style.visibility='visible'
  q('#save').disabled=q('#squeeze').disabled=false
  report(choose.options[current].text+' is ready')
 }
 image.onerror=()=>{if(token===revision)report('Please try another friend.')}
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(drawings[current]))
}
for(const [i,b] of colorChoices.entries())b.onclick=()=>{
 colorChoices[color].setAttribute('aria-pressed','false')
 color=i;b.setAttribute('aria-pressed','true')
}
function fill(id){
 if(id<=0||!ready)return
 const log=histories[current],last=log.findLast(x=>x[0]===id)
 if((last?.[1]??tones.length-1)===color)return
 log.push([id,color]);redraw()
 report(colorChoices[color].getAttribute('aria-label')+' painted')
}
canvas.onclick=e=>{
 if(!ready)return
 if(!e.detail)return keyboardPaint()
 const b=canvas.getBoundingClientRect(),x=Math.floor(size*(e.clientX-b.left)/b.width),y=Math.floor(size*(e.clientY-b.top)/b.height)
 if(x<0||x>=size||y<0||y>=size)return
 const id=table[y*size+x]
 if(id>0)return fill(id)
 const radius=Math.min(26,Math.ceil(7*size/b.width))
 let near=Infinity,best=-1
 for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
  const which=table[(y+j)*size+x+i],d=i*i+j*j
  if(which>0&&d<near){near=d;best=which}
 }
 fill(best)
}
function keyboardPaint(){
 const used=new Map(histories[current])
 const next=segments.map((p,i)=>i).slice(1).sort((a,b)=>segments[b].length-segments[a].length).find(i=>!used.has(i))
 if(!next){report('All shapes filled. Undo to change one.');return}
 if(color===tones.length-1){report('Choose a color other than Snow.');return}
 fill(next)
}
canvas.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(ready&&!e.repeat)keyboardPaint()}}
q('#undo').onclick=()=>{histories[current].pop();redraw();report('Undone')}
q('#prior').onclick=()=>show(current-1);q('#next').onclick=()=>show(current+1)
choose.onchange=()=>show(choose.selectedIndex)
q('#squeeze').onclick=()=>{
 const paper=q('.paper')
 paper.classList.remove('pop');void paper.offsetWidth;paper.classList.add('pop')
 report(choose.options[current].text+' loves it!')
}
q('#save').onclick=()=>{
 const a=document.createElement('a')
 a.download='Squishy-Castle-'+choose.options[current].text+'.png'
 a.href=canvas.toDataURL('image/png');a.click()
}
root.hidden=false
show(Math.max(0,Array.from(choose.options).findIndex(o=>o.text.toLowerCase()===location.hash.slice(1).toLowerCase())))
})()
