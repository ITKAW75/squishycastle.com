import {catalog} from './catalog.js'
import {request,stepper,joinUrl,number,icon,readPicks,toPicks,total} from './shared.js'
import {makeModel} from './foam.js'
const $=id=>document.getElementById(id),all=selector=>[...document.querySelectorAll(selector)]
const back=$('back'),drawer=$('drawer'),lightbox=$('lightbox'),frame=parent!==window,quiet=matchMedia('(prefers-reduced-motion:reduce)')
const typeName=d=>d.type==='friend'?'Castle Crew':'Lava League'
const historyKey='castle-store-picks-1'
let saved=''
try{saved=sessionStorage.getItem(historyKey)||''}catch{}
let selected=readPicks(saved),current=catalog.find(e=>e.slug===location.hash.slice(1))||catalog[0],tab=1,filter='all'
const sprite=d=>'art/'+d.id+'.webp'
const portrait=d=>'portraits/'+d.id+'.webp'
const staged=(d,view)=>'display/'+d.id+'-'+view+'.webp'
const gallery=d=>[portrait(d),d.id===1?'rosie.webp':staged(d,'set'),d.id===1?'squeeze.webp':'art/'+d.id+'-squeeze.webp',...['front','back','box'].map(view=>staged(d,view))]
const printImage=(d,i)=>{
 const side=['front','back','box'][i-3]
 return (d.id===1?'':(i===5?'art/':'cards/')+d.id+'-')+side+'.webp'
}
const labels=['In hand','Full set','Squeeze','Card front','Card back','Box back']
const galleryCaption=()=>['Digital mockup. Size, colors and finish may change.','Concept art. One squishy shown in and out of the box.','Press and hold, then release. The real material is still to be chosen.',current.magic+' • Collectible '+number(current.id),current.name+' + '+catalog[current.buddy-1].name+' • '+current.combo,'Concept packaging. The final artwork and safety labels may change.'][tab]
const press=$('squeeze')
let foam,amt=0,target=0,raf=0,point=0,anim=0
function render(t){
 if(tab!==2)return
 const k=Math.min(60,t-(anim||t-20));anim=t
 amt=quiet.matches?target:target+(amt-target)*(1-Math.exp(-k/(target?69:365)))
 if(Math.abs(amt-target)<.002)amt=target
 foam.draw(amt,point,-.48,point*amt*.21,0)
 if(amt!==target)raf=requestAnimationFrame(render)
}
function change(v){
 target=v;anim=0
 press.querySelector('span').textContent=v?'Let go!':'Squeeze me!'
 cancelAnimationFrame(raf)
 if(foam&&tab===2)raf=requestAnimationFrame(render)
}
let trigger
press.onpointerdown=e=>{
 if(!e.isPrimary)return
 clearTimeout(trigger)
 press.setPointerCapture(e.pointerId)
 const b=press.getBoundingClientRect()
 point=Math.max(-.85,Math.min(.85,(e.clientX-b.left-b.width/2)/(b.height*.42)))
 change(1)
}
press.onpointerup=()=>{clearTimeout(trigger);trigger=setTimeout(()=>change(0),130)}
press.onpointercancel=()=>change(0)
press.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();point=0;change(1)}}
press.onkeyup=()=>change(0)
press.onclick=e=>{if(e.detail===0){change(1);clearTimeout(trigger);trigger=setTimeout(()=>change(0),300)}}
press.onblur=()=>change(0)
let seq=0
function view(i){
 tab=i;const d=current,src=gallery(d),v=++seq
 clearTimeout(trigger);cancelAnimationFrame(raf)
 press.hidden=true
 $('photo').hidden=false
 $('photo').alt=tab===0?'Digital mockup of '+d.name+' resting in a hand':d.name+' • '+labels[tab]
 $('photo').src=src[i]
 document.querySelector('figcaption').textContent=galleryCaption()
 all('#gallery button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 if(tab===2){
  const image=new Image()
  image.onload=()=>{
   if(seq!==v)return
   try{
    foam ||= makeModel(press.querySelector('canvas'))
    foam.set(image);point=-.2;amt=.85
    $('photo').hidden=true;press.hidden=false
    press.setAttribute('aria-label','Squeeze '+d.name)
    change(0)
   }catch{press.hidden=true;$('photo').hidden=false;document.querySelector('figcaption').textContent='A squeeze preview of '+d.name+'.'}
  }
  image.src=sprite(d)
 }
}
function show(d,jump=false,remember=false){
 current=d
 if(remember)history.replaceState(null,'','#'+d.slug)
 document.title=d.name+' • Squishy Castle collection'
 $('preview').classList.toggle('rival',d.type==='foe')
 $('badge').textContent=typeName(d)+' · '+number(d.id)
 $('title').classList.toggle('long',d.name.length>8)
 $('title').textContent=d.name;$('subtitle').textContent=d.title
 $('story').textContent=d.story
 $('inbox').textContent='Each set would include one '+d.name+' squishy and the '+d.magic+' card.'
 $('paper').href=d.id===1?'rosie-card.pdf':'cards/'+d.id+'.pdf'
 $('paper').download=d.name+' - printable card and box art.pdf'
 if($('profile')){
  $('profile').href='../characters/'+d.slug+'/'
  $('profile').textContent='Meet '+d.name+' and '+catalog[d.buddy-1].name
 }
 const src=labels.map((_,i)=>'display/thumb/'+d.id+'-'+i+'.webp')
 $('gallery').innerHTML=labels.map((name,i)=>'<button type="button"><img alt="" src="'+src[i]+'">'+name+'</button>').join('')
 all('#gallery button').forEach((b,i)=>b.onclick=()=>view(i))
 view(jump?1:tab);buttons()
 if(jump){
  $('title').tabIndex=-1;$('title').focus({preventScroll:true})
  $('preview').scrollIntoView({behavior:quiet.matches?'instant':'smooth'})
 }
}
$('prev').onclick=()=>show(catalog[(current.id+42)%44],false,true)
$('next').onclick=()=>show(catalog[current.id%44],false,true)
$('enlarge').onclick=()=>{
 $('full').src=gallery(current)[tab];$('full').alt=current.name+' • '+labels[tab]
 $('flat').hidden=tab<3
 const readLabel=tab===5?'Read box':'Read card';$('flat').textContent=readLabel
 $('flat').onclick=()=>{
  const flat=$('full').getAttribute('src')===gallery(current)[tab]
  $('full').src=flat?printImage(current,tab):gallery(current)[tab]
  $('full').alt=current.name+' • '+labels[tab]+(flat?' • print artwork':'')
  $('flat').textContent=flat?'Show mockup':readLabel
 }
 lightbox.showModal()
}
$('dismiss').onclick=()=>lightbox.close()
lightbox.onclick=e=>{if(e.target===lightbox)lightbox.close()}
function card(d){
 const a=document.createElement('article')
 a.className='card '+d.type;a.id='d'+d.id;a.dataset.id=d.id
 a.innerHTML='<button class="art" aria-label="Preview '+d.name+'"><img loading="lazy" decoding="async" src="'+portrait(d)+'" alt=""><small>'+number(d.id)+'</small><span>'+d.name+'</span></button><div class="quick"></div>'
 a.querySelector('.art').onclick=()=>show(d,true,true)
 return a
}
function refreshGrid(){
 const q=$('find').value.trim().toLowerCase()
 let n=0
 for(const d of catalog){
  const shown=(filter==='all'||d.type===filter)&&[d.name,d.title,d.magic,d.combo,d.id.toString().padStart(3,'0'),typeName(d),d.boss?'boss':''].join(' ').toLowerCase().includes(q)
  $('d'+d.id).hidden=!shown
  if(shown)n++
 }
 $('nohit').hidden=!!n
 all('#filter button').forEach(b=>b.setAttribute('aria-pressed',filter===b.dataset.filter))
}
$('find').oninput=refreshGrid
all('#filter button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;refreshGrid()})
$('clear').onclick=()=>{filter='all';$('find').value='';refreshGrid()}
function quick(d){
 const holder=$('d'+d.id),q=selected.get(d.id)
 holder.querySelector('.quick').innerHTML=q?stepper(d.id,d.name,q):'<button class="add" data-add="'+d.id+'" aria-label="Add '+d.name+' to my list">'+icon('heart')+' Add</button>'
 holder.classList.toggle('selected',!!q)
}
function buttons(){
 const q=selected.get(current.id),n=total(selected)
 $('actions').innerHTML=q?stepper(current.id,current.name,q)+'<button class="pink" id="review">Review list</button>':'<button class="plum" data-add="'+current.id+'">'+icon('heart')+' Add to my list</button>'
 if($('review'))$('review').onclick=review
 all('.count').forEach(el=>el.textContent=n)
 document.querySelector('.dock').hidden=!n
 $('signup').href=joinUrl(selected)
 $('signup').hidden=!n
 $('empty').hidden=!!n
 document.querySelector('.totals').textContent=n?n+' squish'+(n===1?'y':'ies')+' • '+selected.size+' design'+(selected.size>1?'s':''):''
}
function drawList(){
 $('picked').innerHTML=Array.from(selected,([id,q])=>{
 const d=catalog[id-1]
 return '<div class="item" data-id="'+id+'"><img alt="" src="'+sprite(d)+'"><div>'+d.name+'<button class="remove" data-remove="'+id+'" aria-label="Remove '+d.name+'">Remove</button></div>'+stepper(id,d.name,q)+'</div>'
 }).join('')
}
function review(){
 drawList();drawer.showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-change],[data-add],[data-remove]')
 if(!b)return
 const area=b.closest('#actions,.quick,#picked'),keyboard=e.detail===0
 const id=Number(b.dataset.add||b.dataset.remove||b.parentElement.dataset.id),d=catalog[id-1]
 const q=b.dataset.remove?0:Math.min(99,Math.max(0,(selected.get(id)||0)+Number(b.dataset.change||1)))
 if(q)selected.set(id,q);else selected.delete(id)
 try{sessionStorage.setItem(historyKey,toPicks(selected))}catch{}
 $('announce').textContent=d.name+(q?' in your list, quantity '+q: ' removed')+'. Total '+total(selected)
 quick(d);buttons();if(drawer.open)drawList()
 if(keyboard){
  const f=area.querySelector('[data-id="'+id+'"] [data-change="'+(b.dataset.change||1)+'"]:not([disabled])')||area.querySelector('button:not([disabled])')||$('keep')
  f.focus({preventScroll:true})
 }
})
all('.mylist').forEach(b=>b.onclick=review)
$('keep').onclick=()=>{drawer.close();$('collection').scrollIntoView()}
$('close').onclick=()=>drawer.close()
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
if(frame){
 const leave=()=>parent.postMessage('castle:close-preview',location.origin)
 back.querySelector('span').textContent='Back to game'
 back.onclick=e=>{e.preventDefault();leave()}
 document.querySelector('.brand').onclick=back.onclick
 document.querySelector('footer a:first-child').onclick=back.onclick
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!drawer.open&&!lightbox.open){e.preventDefault();leave()}
 })
 $('signup').target='_blank'
 for(const a of document.querySelectorAll('a[href^="../characters/"]'))a.target='_blank'
}
back.setAttribute('aria-label',frame?'Back to game':'Back to castle')
let fetched=0
async function count(){
 if(Date.now()-fetched<30000||document.hidden)return
 fetched=Date.now()
 try{
 const {people}=await request()
 if(!Number.isSafeInteger(people)||people<0)throw Error()
 $('counter').textContent=people.toLocaleString('en-US')+' / 1,000'
 document.querySelector('progress').value=people
 $('goal').textContent='Grown-ups on the list'
 }catch{
 $('counter').textContent='Goal • 1,000';$('goal').textContent='Live count unavailable';document.querySelector('progress').removeAttribute('value')
 }
}
$('grid').append(...catalog.map(card))
catalog.forEach(quick);show(current);refreshGrid()
if(location.hash==='#collection'||location.hash==='#how')$(location.hash.slice(1)).scrollIntoView()
if(frame)parent.postMessage('castle:preview-ready',location.origin)
window.addEventListener('pageshow',()=>{fetched=0;count()})
window.addEventListener('focus',count);document.addEventListener('visibilitychange',count);setInterval(count,120000)
