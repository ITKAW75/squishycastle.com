import {stamp} from './magic.js?v=6f5fd0644a89'
import {toys} from './toys.js?v=830a15964176'

// The similarly named squishy-castle-garden-v1 belongs to the campaign.
const SAVE='squishy-castle-playroom-garden-v1'
const bonds=[
  [1,2,'Frostfire','#80f5ff'], [0,4,'Glitter hearts','#ff8bd2'],
  [3,5,'Golden bloom','#fae834'], [6,7,'Bubble zap','#77f8ff'],
  [8,10,'Eclipse','#e0aeff'], [9,13,'Berry burst','#ff80aa'],
  [12,15,'Pearl clouds','#f6cbff'], [11,14,'Star shower','#ffda63'],
  [16,17,'Honey garden','#ffbb4b'], [18,19,'Cookie dough','#fda37e'],
  [20,21,'Tidal wave','#4de6ff'], [22,23,'Melon ice','#9bffb0'],
  [24,25,'Peach paws','#ff9e5a'], [26,27,'Mirror magic','#bca4ff'],
  [28,29,'Ocean hugs','#91f0ff'], [30,31,'Wishing pond','#ffd577']
]
const friends=[]
for(const [a,b,name,color] of bonds){
  friends[a]={id:b,name,color};friends[b]={id:a,name,color}
}
const beds=['Royal Courtyard','Blossom Garden','Rainbow Lawn','Wishing Pond']
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const asset=f=>new URL(f,import.meta.url).href

function face(el,id){
  el.style.setProperty('--col',id%4*100/3+'%')
  el.style.setProperty('--row',Math.floor(id%16/4)*100/3+'%')
  el.style.setProperty('--swatch',toys[id].shade)
  el.classList.toggle('later',id>=16)
}

export function makeGarden(room,{collected,icon,magic,sounds,unlockSound,reduced,muted,toggleSound,onBack}){
  const view=document.createElement('section')
  view.hidden=true
  view.className='garden'
  view.setAttribute('aria-label','Squishy Garden')
  view.innerHTML=`
    <canvas class="garden-land" aria-hidden="true"></canvas>
    <div class="garden-stage">
      <svg class="garden-links" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg>
      <div class="garden-field"></div>
      <div class="garden-rainbow" hidden></div>
      <div class="garden-shimmers" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i></div>
    </div>
    <div class="garden-head">
      <button class="garden-back cream" aria-label="Back to Playroom">${icon('arrow')}</button>
      <h2>Squishy Garden</h2>
      <button class="garden-pause cream" aria-label="Pause little hops"></button>
      <button class="garden-sound cream"></button>
    </div>
    <div class="garden-dock">
      <button class="garden-fold cream" aria-expanded="true">${icon('heart')}${icon('arrow')}</button>
      <div class="garden-tray" role="group" aria-label="My collected squishies">
        <button class="garden-prev" aria-label="Previous friends">${icon('arrow')}</button>
        <div class="garden-picks"></div>
        <button class="garden-next" aria-label="More friends">${icon('arrow')}</button>
      </div>
      <button class="pearls" aria-label="Feed a magic pearl" aria-pressed="false">
        <img alt="" draggable="false" src="${asset('pearls.webp')}"><span>Feed</span>
      </button>
    </div>
    <div class="garden-ghost" hidden><span class="garden-friend"></span></div>
    <div role="status" class="garden-live"></div>`
  room.insertBefore(view,room.querySelector('.magic'))
  const $=s=>view.querySelector(s),stage=$('.garden-stage'),land=$('.garden-land'),field=$('.garden-field'),svg=$('.garden-links')
  const ghost=$('.garden-ghost'),tray=$('.garden-tray'),bowl=$('.pearls'),fold=$('.garden-fold'),live=$('.garden-live'),pause=$('.garden-pause')
  const marker=document.createElement('i');marker.className='garden-hint';marker.hidden=true;stage.insertBefore(marker,field)

  let available=[],page=0,perPage=6,chosen=null,feeding=false,folded=false,paused=reduced.matches
  let bg,layout='',unit=0,pointer=null,people=[],links=[],bounds=[],tall=false,seq=0,socialFrame=0,motion=null,fxFrame=0,lastFx=0
  let idleTimer,beat=0
  const timed=new Set()
  function later(fn,ms){
   const id=setTimeout(()=>{timed.delete(id);if(!view.hidden&&!document.hidden)fn()},ms)
   timed.add(id)
  }
  function configure(pt,H,W,mapX){
   tall=pt
   bounds=beds.map((name,z)=>{
     const right=z%2,low=z>1
     const [l,r,t,b]=pt?
       [right?.636:.114,right?.886:.364,low?.567:.213,low?.785:.454]:
       [right?.612:.092,right?.908:.388,low?.604:.292,low?.779:.438]
     const x1=mapX(l),x2=mapX(r)
     return {name,z,x1,x2,y1:t*H,y2:b*H}
   })
   const b=bounds[0],w=b.x2-b.x1,h=b.y2-b.y1
   unit=Math.min(unit*.94,w/(pt?1.38:2.56),h/(pt?2.42:1.26))
   view.style.setProperty('--unit',unit+'px')
   for(const p of people){p.u=p.homeU;p.v=p.homeV}
   const laid=[]
   for(const p of people){
     const q=project(p)
     const open=free(p.z,q.x,q.y,p,laid)
     if(open){p.u=open.u;p.v=open.v}
     laid.push(p)
   }
   spaceApart()
  }
  // Resolve contact in each clearing without tying a friend to a seat.
  function spaceApart(only){
   for(const b of bounds){
     if(only!==undefined && b.z!==only)continue
     const group=people.filter(p=>p.z===b.z)
     for(let pass=0;pass<40;pass++){
       let adjusted=false
       for(let i=1;i<group.length;i++)for(let j=0;j<i;j++){
         const first=group[i],second=group[j],a=project(first),c=project(second)
         const r=dist(a,c),need=unit*1.045-r
         if(need<.025)continue
         const theta=r<.0001?(i*72+j*36)*Math.PI/180:Math.atan2(a.y-c.y,a.x-c.x)
         const dx=Math.cos(theta)*need*.54,dy=Math.sin(theta)*need*.54
         Object.assign(first,point(b.z,a.x+dx,a.y+dy))
         Object.assign(second,point(b.z,c.x-dx,c.y-dy))
         adjusted=true
       }
       if(!adjusted)break
     }
     for(const p of group){p.baseU=p.u;p.baseV=p.v}
   }
  }
  function project(p){
   const z=bounds[p.z]
   return {x:z.x1+(tall?p.v:p.u)*(z.x2-z.x1),y:z.y1+(tall?p.u:p.v)*(z.y2-z.y1)}
  }
  function point(z,x,y){
   const b=bounds[z],a=clamp((x-b.x1)/(b.x2-b.x1),0,1),c=clamp((y-b.y1)/(b.y2-b.y1),0,1)
   return {z,u:tall?c:a,v:tall?a:c}
  }
  function xy(el,x,y){el.style.left=x+'px';el.style.top=y+'px'}
  function dist(p,q){return Math.hypot(p.x-q.x,p.y-q.y)}
  function free(z,x,y,skip=null,all=people){
   const rest=all.filter(r=>r!==skip&&r.z===z)
   if(rest.length>=6||((!skip||skip.z!==z)&&!ids.slice(z*6,z*6+6).includes(null)))return null
   const target=point(z,x,y),origin=project(target)
   const spots=rest.map(project)
   function clearance(q){return Math.min(Infinity,...spots.map(s=>dist(q,s)/unit))}
   if(clearance(origin)>=1.01)return target
   let best=null,max=-Infinity
   // Sample space around a finger only when the requested position is occupied.
   for(let k=1;k<=280;k++){
    const a=k*2.399963,r=Math.sqrt(k/280)*unit*3.75
    const s=point(z,origin.x+r*Math.sin(a),origin.y+r*Math.cos(a))
    const pos=project(s),space=clearance(pos)
    const score=Math.min(space,1.04)-.06*dist(origin,pos)/unit
    if(score>max){best=s;max=score}
    if(space>1.02&&r<unit*1.4)return s
   }
   return best
  }
  function add(id,z,u,v){
   const el=document.createElement('button'),p={id,z,u,v,homeU:u,homeV:v,el,key:seq++}
   el.dataset.plot=p.key;el.dataset.id=id
   el.innerHTML='<span class="garden-pad"></span><span class="garden-friend"></span>'
   face(el,id);field.append(el);people.push(p)
   p.face=el.lastElementChild
   p.pad=el.firstElementChild
   return p
  }
  function position(p){
   const q=project(p);p.x=q.x;p.y=q.y;xy(p.el,q.x,q.y)
   p.el.style.zIndex=10+Math.round(q.y)
   p.el.classList.toggle('pond',p.z===3)
  }
  function linePath(l){
   const {a,b}=l
   const bend=Math.abs(b.x-a.x)<unit*.55?unit*.37:0
   const d='M'+a.x+' '+(a.y+unit*.34)+' Q'+((a.x+b.x)/2+bend)+' '+((a.y+b.y)/2+unit*.59)+' '+b.x+' '+(b.y+unit*.34)
   for(const c of l.g.children)c.setAttribute('d',d)
  }
  function pairLinks(){
   svg.replaceChildren();links=[]
   for(const p of people){p.el.classList.remove('paired');p.link=null}
   const matches=[]
   for(const a of people)for(const b of people)if(a.key<b.key&&a.z===b.z&&friends[a.id].id===b.id)
     matches.push({a,b,d:dist(a,b)})
   for(const l of matches.sort((a,b)=>a.d-b.d)){
    const {a,b}=l
    if(a.link||b.link)continue
    const g=document.createElementNS(svg.namespaceURI,'g');l.g=g
    g.dataset.link=a.key+'-'+b.key
    for(const c of ['aura','thread','spark']){
     const line=document.createElementNS(svg.namespaceURI,'path')
     line.setAttribute('class',c);line.setAttribute('pathLength',100);g.append(line)
    }
    g.style.setProperty('--bond',friends[a.id].color)
    for(const p of [a,b]){p.link=l;p.el.classList.add('paired');p.el.style.setProperty('--bond',friends[a.id].color)}
    linePath(l);svg.append(g);links.push(l)
   }
  }
  function pickPage(){
   const n=Math.max(1,Math.ceil(available.length/perPage))
   $('.garden-prev').hidden=$('.garden-next').hidden=n===1
   page=(page+n)%n
   const group=$('.garden-picks')
   group.replaceChildren()
   for (const t of available.slice(page*perPage,(page+1)*perPage)){
     const b=document.createElement('button')
     b.dataset.pick=t.id;b.innerHTML='<span class="garden-friend"></span>'
     b.setAttribute('aria-label','Place '+t.name)
     face(b,t.id);group.append(b)
   }
   sync()
  }
  function sync(){
   stage.querySelectorAll('.garden-place-key').forEach(b=>b.remove())
   view.classList.toggle('offering',feeding);view.classList.toggle('planting',chosen!==null)
   bowl.setAttribute('aria-pressed',String(feeding))
   for(const b of tray.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(+b.dataset.pick===chosen))
   for(const p of people){
    p.el.classList.toggle('buddy',chosen!==null&&friends[chosen].id===p.id)
    p.el.setAttribute('aria-label',(feeding?'Feed ':'Squeeze ')+toys[p.id].name+' in '+beds[p.z]+(p.link?', '+friends[p.id].name:''))
   }
  }
  function render(){
   for(const p of people)position(p)
   pairLinks();sync()
  }
  function effect(el,cls,ms){
   el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)
   const key=cls+'Until',end=el[key]=performance.now()+ms
   later(()=>{if(el[key]===end)el.classList.remove(cls)},ms)
  }
  function burst(p,power){
   if(!people.includes(p))return
   magic.burst(toys[p.id],power,false,p.el)
   if(fxFrame)return
   lastFx=performance.now()
   const tick=time=>{
     const dt=clamp((time-lastFx)/1000,.002,.05);lastFx=time
     fxFrame=magic.draw(dt)?requestAnimationFrame(tick):0
   }
   fxFrame=requestAnimationFrame(tick)
  }
  function transient(el,frames,ms){
   if(reduced.matches||!el.animate)return
   if(stage.querySelectorAll(".hello,.pond-ring").length>=12)stage.querySelector(".hello,.pond-ring").remove()
   stage.append(el)
   const a=el.animate(frames,{duration:ms,easing:'ease-out',fill:'both'})
   a.onfinish=()=>el.remove()
  }
  function ring(p){
   if(p.z!==3||reduced.matches)return
   const e=document.createElement('i');e.className='pond-ring';xy(e,p.x,p.y+unit*.38)
   transient(e,[{opacity:.9,transform:'translate(-50%,-50%) scale(.68)'},{opacity:0,transform:'translate(-50%,-50%) scale(1.86)'}],1100)
  }
  function token(a,b,fx){
   if(reduced.matches||!people.includes(b))return
   const e=stamp(fx).cloneNode(false);e.width=e.height=128;e.getContext('2d').drawImage(stamp(fx),0,0)
   e.className='hello';e.setAttribute('aria-hidden','true')
   const dx=b.x-a.x,dy=b.y-a.y
   xy(e,a.x,a.y-.25*unit)
   const f=(k,h,s,o)=>({opacity:o,transform:'translate(-50%,-50%) translate('+(dx*k)+'px,'+(dy*k-h*unit)+'px) scale('+s+')'})
   transient(e,[f(0,0,.32,0),f(.19,.36,.86,1),f(.49,.61,1.09,1),f(.83,.32,.85,.94),f(1,.08,.3,0)],1080)
  }
  function partner(p){return p.link?(p.link.a===p?p.link.b:p.link.a):null}
  function thank(p,feed=false){
   const q=partner(p)
   if(!q)return
   const bond=p.link
   effect(bond.g,'pulse',660)
   token(p,q,toys[p.id].fx)
   later(()=>{
    if(p.link!==bond||!people.includes(q)||pointer)return
    effect(q.el,'reply',550);ring(q);burst(q,.34)
    if(feed&&soundsOn())sounds.play(toys[q.id],false)
   },630)
   if(feed&&p.z===3&&(p.id===31||p.id===30)){
    const rainbow=$('.garden-rainbow')
    rainbow.hidden=false;effect(rainbow,'show',1360)
    later(()=>{if(!rainbow.classList.contains('show'))rainbow.hidden=true},1450)
   }
  }
  function play(p,feed=false){
   if(!p)return
   still();chosen=null;feeding=false;sync();rest(4100)
   if(feed){
    if(soundsOn())sounds.pearl(true)
    const pearl=document.createElement('i');pearl.className='garden-snack';p.el.append(pearl)
    later(()=>pearl.remove(),410)
   }
   effect(p.el,feed?'fed':'happy',feed?920:550)
   live.textContent=toys[p.id].name+(feed?' loved a pearl!':'!')
   const pop=()=>{if(people.includes(p)){if(soundsOn())sounds.play(toys[p.id],false);burst(p,feed?.92:.6);ring(p);thank(p,feed)}}
   if(feed)later(pop,195);else pop()
  }

  function resetSprite(p){p.face.style.transform='';p.pad.style.scale=''}
  function still(){
   cancelAnimationFrame(socialFrame);socialFrame=0
   if(motion)for(const p of motion){resetSprite(p);position(p);if(p.link)linePath(p.link)}
   motion=null
  }
  function rest(delay=3900){
   clearTimeout(idleTimer)
   if(view.hidden||paused||document.hidden||reduced.matches||pointer||!people.length)return
   idleTimer=setTimeout(visit,delay)
  }
  function visit(){
   if(view.hidden||paused||reduced.matches||document.hidden||pointer||!people.length)return
   const first=beat===0?people.find(p=>p.id===31):null
   const longest=Math.min(...people.map(p=>p.lastVisit||0))
   const pool=people.filter(p=>(p.lastVisit||0)===longest)
   const a=first||pool[Math.floor(Math.random()*pool.length)]
   const buddy=partner(a)
   const ordinary=people.filter(p=>p.z===a.z&&p!==a&&p!==buddy).sort((m,n)=>dist(m,a)-dist(n,a))[0]
   const b=beat%3===1&&ordinary?ordinary:buddy||ordinary
   const paired=b&&b===buddy
   a.lastVisit=beat+1
   beat++
   const from={u:a.u,v:a.v}
   const angle= b?Math.atan2(b.y-a.y,b.x-a.x):Math.random()*Math.PI*2
   const maxHop=unit*.31
   let goal=from,score=-100
   // All idle movement stays near the child's chosen position.
   for(const offset of [0,.68,-.68,1.4,-1.4,2.1,-2.1,Math.PI]){
     const q=point(a.z,a.x+maxHop*Math.cos(angle+offset),a.y+maxHop*Math.sin(angle+offset))
     const home=project({...a,u:a.baseU??a.homeU,v:a.baseV??a.homeV}),end=project(q)
     if(dist(home,end)>unit*.55||people.some(p=>p!==a&&p.z===a.z&&dist(p,end)<unit*1.025))continue
     const value=dist(a,end)/unit+.05*Math.cos(offset)
     if(value>score){goal=q;score=value}
   }
   const dir=b?Math.sign(b.x-a.x):Math.cos(angle)
   const time=performance.now()
   let sent=false,landed=false
   motion=b?[a,b]:[a]
   const hop=(p,k,side,height)=>{
    k=clamp(k,0,1)
    const up=clamp((k-.19)/.6,0,1),arc=4*up*(1-up)
    const squeeze=.12*Math.sin(Math.PI*clamp(k/.24,0,1))+.078*Math.sin(Math.PI*clamp((k-.735)/.265,0,1))
    const sy=1-squeeze+.04*arc
    p.face.style.transform='translateY('+(-height*arc)+'%) rotate('+(6*side*Math.sin(Math.PI*k))+'deg) scale('+(1/Math.sqrt(sy))+','+sy+')'
    p.pad.style.scale=(1-.19*arc)+' '+(1-.25*arc)
   }
   const update=now=>{
     const t=(now-time)/1000,k=clamp((t-.19)/.56,0,1)
     const w=k*k*(3-2*k)
     a.u=from.u+(goal.u-from.u)*w;a.v=from.v+(goal.v-from.v)*w
     position(a)
     if(a.link)linePath(a.link)
     hop(a,t/.95,dir,15)
     if(b)hop(b,(t-.98)/.88,-dir,paired?13:8)
     if(t>.43&&!sent&&b){
      sent=true
      if(paired)effect(a.link.g,'pulse',660)
      token(a,b,paired?toys[a.id].fx:'heart')
     }
     if(t>.77&&!landed){landed=true;ring(a)}
     if(t<1.90){socialFrame=requestAnimationFrame(update);return}
     if(b)ring(b)
     still();rest(2900+Math.random()*2100)
   }
   socialFrame=requestAnimationFrame(update)
  }
  function local(x,y){
   const r=stage.getBoundingClientRect()
   return {x:x-r.left,y:y-r.top}
  }
  function near(point,max=.64){
   const p=people.slice().sort((a,b)=>dist(a,point)-dist(b,point))[0]
   return p&&dist(p,point)<=Math.max(23,unit*max)?p:null
  }
  function aim(point,skip){
   let zone=-1,best=Infinity
   for(const b of bounds){
    const dx=Math.max(0,b.x1-point.x,point.x-b.x2),dy=Math.max(0,b.y1-point.y,point.y-b.y2)
    const d=Math.hypot(dx,dy)
    if(d<best){zone=b.z;best=d}
   }
   if(best>unit*.8)return null
   return {z:zone,place:free(zone,point.x,point.y,skip)}
  }
  function place(target,id,existing){
   if(!target||!toys[id]||!collected(toys[id]))return
   still()
   const q=target.place
   if(!q){
     live.textContent=beds[target.z]+' is full. Try another area.'
     for(const p of people)if(p.z===target.z)effect(p.el,'full',650)
     return
   }
   const p=existing||add(id,q.z,q.u,q.v)
   Object.assign(p,q,{homeU:q.u,homeV:q.v});spaceApart(p.z)
   remember(p)
   chosen=null;feeding=false;render();rest()
   if(soundsOn())sounds.play(toys[id],false)
   effect(p.el,'happy',540);ring(p);burst(p,.35);thank(p)
   live.textContent=toys[id].name+' in '+beds[p.z]
  }
  function remove(p){
   people=people.filter(q=>q!==p)
   ids[p.slot]=null;homes[p.slot]=null;save()
   p.el.remove();chosen=null;feeding=false;render();rest()
   if(soundsOn())sounds.pearl(true)
   live.textContent=toys[p.id].name+' went back in the tray.'
  }
  function choose(id){
   feeding=false;chosen=id;sync()
   if(soundsOn())sounds.play(toys[id],true)
   live.textContent=chosen===null?'':toys[chosen].name+' is ready. Tap a garden area.'
  }
  function feedMode(){feeding=!feeding;chosen=null;sync();if(feeding&&soundsOn())sounds.pearl()}
  function foldTray(){
   folded=!folded;tray.hidden=folded
   view.classList.toggle('folded',folded)
   fold.setAttribute('aria-expanded',String(!folded))
   fold.setAttribute('aria-label',folded?'Show my squishies':'Hide my squishies')
   chosen=null;sync()
  }
  function cancel(){
   const p=pointer;pointer=null
   if(p&&view.hasPointerCapture(p.pid))view.releasePointerCapture(p.pid)
   for(const s of people)s.el.classList.remove('pressed','aim','lifting')
   view.classList.remove('carrying-pearl','dragging','gripping','returning')
   ghost.hidden=marker.hidden=true
   if(p)rest()
  }
  function destination(e,p){
   const hand=local(e.clientX,e.clientY)
   const root=room.getRootNode()
   const el=root.elementFromPoint?.(e.clientX,e.clientY)??Array.from(view.querySelectorAll('.garden-tray,.garden-fold,.garden-head')).find(el=>{
     const r=el.getBoundingClientRect()
     return r.width&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
   })
   const back=!!p.from&&!!el?.closest('.garden-tray,.garden-fold')
   const offset=e.pointerType==='touch'?unit*.48:unit*.16
   const shown={x:hand.x,y:hand.y-offset}
   const finger=near(hand,.72),lifted=near(shown,.72)
   const hit=finger&&lifted?(dist(finger,hand)<=dist(lifted,shown)?finger:lifted):finger||lifted
   const target=back||p.food||el?.closest('.garden-dock,.garden-head')?null:aim(hand,p.from)
   return {hand,hit,target,back,offset}
  }
  view.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||pointer||e.target.closest('.garden-head,.garden-prev,.garden-next,.garden-fold'))return
   const control=e.target.closest('[data-pick],.pearls'),point=local(e.clientX,e.clientY)
   if(!control&&!e.target.closest('.garden-stage'))return
   e.preventDefault();unlockSound();clearTimeout(idleTimer);still()
   const from=control?null:near(point)
   const pick=control?.hasAttribute('data-pick')?Number(control.dataset.pick):null
   const food=control===bowl
   pointer={pid:e.pointerId,x:e.clientX,y:e.clientY,from,pick,food,moving:false}
   if(from&&!feeding&&chosen===null&&soundsOn())sounds.play(toys[from.id],true)
   if(from){from.el.classList.remove('fed','happy','reply');from.el.classList.add('pressed')}
   if(food||from||pick!==null)view.classList.add('gripping')
   view.setPointerCapture(e.pointerId)
  })
  view.addEventListener('pointermove',e=>{
   const p=pointer
   if(!p||e.pointerId!==p.pid)return
   if(!p.moving){
     if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<(e.pointerType==='touch'?10:5))return
     p.moving=true
     if(!p.food&&!p.from&&p.pick===null)return
     view.classList.add('dragging');view.classList.toggle('carrying-pearl',p.food)
     if(!p.food)face(ghost,p.from?p.from.id:p.pick)
     else if(soundsOn())sounds.pearl()
     if(p.from){p.from.el.classList.remove('pressed');p.from.el.classList.add('lifting')}
     ghost.hidden=false
   }
   if(ghost.hidden)return
   const d=destination(e,p)
   xy(ghost,e.clientX,e.clientY-d.offset)
   view.classList.toggle('returning',d.back)
   for(const s of people)s.el.classList.toggle('aim',p.food&&s===d.hit)
   marker.hidden=!d.target?.place
   if(!marker.hidden){const q=project(d.target.place);xy(marker,q.x,q.y+unit*.35)}
  })
  view.addEventListener('pointerup',e=>{
   const p=pointer
   if(!p||e.pointerId!==p.pid)return
   const d=destination(e,p);cancel()
   if(e.clientX<0||e.clientY<0||e.clientX>=innerWidth||e.clientY>=innerHeight)return
   if(p.moving&&(p.from||p.pick!==null||p.food)){
     if(d.back)remove(p.from)
     else if(p.food)play(d.hit,true)
     else if(d.target)place(d.target,p.from?p.from.id:p.pick,p.from)
   }else if(p.pick!==null)choose(p.pick)
   else if(p.food)feedMode()
   else if(feeding)play(p.from||d.hit,true)
   else if(chosen!==null&&d.target)place(aim(d.hand,null),chosen,null)
   else if(p.from)play(p.from)
   else {feeding=false;chosen=null;sync()}
  })
  for(const event of ['pointercancel','lostpointercapture'])view.addEventListener(event,e=>{if(e.pointerId===pointer?.pid)cancel()})
  view.addEventListener('contextmenu',e=>e.preventDefault())
  view.addEventListener('dragstart',e=>e.preventDefault())
  // A keyboard or switch user can still choose a clearing without a pointer.
  function chooseWithKeys(id){
    choose(id)
    for(const b of bounds){
      const q=free(b.z,(b.x1+b.x2)/2,(b.y1+b.y2)/2)
      if(!q)continue
      const el=document.createElement('button'),at=project(q)
      el.className='garden-hint garden-place-key'
      el.setAttribute('aria-label','Place '+toys[id].name+' in '+b.name)
      xy(el,at.x,at.y)
      el.onclick=()=>{
        if(id!==chosen)return
        const spot=free(b.z,at.x,at.y)
        place({z:b.z,place:spot},id,null)
        if(spot)people[people.length-1].el.focus({preventScroll:true})
      }
      stage.append(el)
    }
    const first=stage.querySelector('.garden-place-key')
    if(first)first.focus({preventScroll:true})
    else live.textContent='Garden full. Return a friend to the tray first.'
  }
  view.addEventListener('click',e=>{
   if(e.detail)return
   const c=e.target.closest('button')
   if(!c)return
   unlockSound()
   if(c.matches('[data-pick]'))chooseWithKeys(Number(c.dataset.pick))
   else if(c===bowl)feedMode()
   else if(c.matches('[data-plot]'))play(people.find(p=>p.el===c),feeding)
  })
  view.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
   const p=people.find(p=>p.el===e.target)
   if(p&&['Delete','Backspace'].includes(e.key)){e.preventDefault();still();remove(p)}
   if(p&&e.key.startsWith('Arrow')){
    e.preventDefault();still();rest()
    const step=unit*.26,x=p.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y=p.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
    place(aim({x,y},p),p.id,p)
   }
  })
  function turn(by){cancel();chosen=null;feeding=false;page+=by;pickPage()}
  $('.garden-prev').onclick=()=>turn(-1);$('.garden-next').onclick=()=>turn(1)
  fold.onclick=()=>{cancel();foldTray()}
  function paintPause(){
   pause.hidden=reduced.matches
   pause.innerHTML=paused?icon('play'):'<svg aria-hidden="true" viewBox="0 0 32 32"><rect x="6" y="4" width="7.3" height="24" rx="3.6" fill="currentColor"/><rect x="19" y="4" width="7.3" height="24" rx="3.6" fill="currentColor"/></svg>'
   pause.setAttribute('aria-pressed',String(paused))
   const label=paused?'Resume little hops':'Pause little hops'
   pause.setAttribute('aria-label',label);pause.title=label
   view.classList.toggle('pause',paused)
  }
  pause.onclick=()=>{
   if(reduced.matches){live.textContent='Little hops are off in reduced motion mode.';return}
   paused=!paused;paintPause();still();rest(400)
  }

  // Preserve the castle's proportions on square tablets and very wide displays.
  // Stretch only the open flowerbed sections. Plot centers use the same mapping.
  function layoutGarden(){
    if(view.hidden)return
    const w=view.clientWidth,h=view.clientHeight,style=getComputedStyle(view)
    if(!w||!h)return
    const left=parseFloat(style.paddingLeft),right=parseFloat(style.paddingRight)
    const top=parseFloat(style.paddingTop),bottom=parseFloat(style.paddingBottom)
    const width=w-left-right,height=h-top-bottom
    const key=[w,h,left,right,top,bottom].join('/')
    if(layout===key)return
    layout=key;cancel();clearEffects()
    const portrait=height>=width*.96
    view.classList.toggle('tall',portrait)
    const margin=portrait?.148:.158
    const foldSize=clamp(Math.min(.083*height,.119*width),40,88)
    const bowlSize=clamp(Math.min(.144*height,.17*width),57,156)
    const twoRows=portrait&&width<540&&height>=width*1.28
    view.classList.toggle('stacked',twoRows)
    const cell=twoRows?clamp(height*.066,39,62):clamp(height*.099,41,110)
    perPage=twoRows||width>=500?6:width<365?3:4
    const gap=clamp(width*.009,3,7)
    const pageRoom=available.length>perPage?clamp(Math.min(width*.073,height*.085),25,64)*2:0
    // Reserve both edge buttons, page arrows, gaps and the tray bevel. Never
    // let the browser flex-shrink the bowl when the collection has many pages.
    const cols=twoRows?3:perPage
    const free=width-bowlSize-foldSize-pageRoom-38-(cols+3)*gap
    const side=Math.min(cell,Math.floor(free/cols))
    const dock=Math.max((twoRows?side*2+gap:side)+20,bowlSize*.81+6,foldSize+6)
    const sh=height-Math.max(0,dock+6-margin*height)
    unit=portrait?Math.min(width*.168,sh*.09):Math.min(width*.103,sh*.122)
    const vars={'--unit':unit,'--cell':side,'--fold':foldSize,'--bowl':bowlSize,'--page':pageRoom/2,'--gap':gap}
    view.style.setProperty('--cols',cols)
    for(const [key,value] of Object.entries(vars))view.style.setProperty(key,value+'px')
    Object.assign(stage.style,{width:width+'px',height:sh+'px',left:left+'px',top:top+'px'})
    const ratio=portrait?941/1672:1672/941
    const middle=portrait?.117:.088
    const mid=clamp(middle*ratio*sh,width*.06,width*.137)
    const x0=width*.5-mid, x1=width*.5+mid
    const mapX=f=>f<.5?(f/(.5-middle))*(x0+left*.78)-left*.78:
      width+right*.78-((1-f)/(.5-middle))*(x0+right*.78)
    configure(portrait,sh,width,mapX)
    const file=asset(portrait?'royal-garden-tall.webp':'royal-garden.webp')
    if(bg?.src!==file){bg=new Image();bg.src=file}
    const paint=()=>{
      if(key!==layout||view.hidden)return
      const dpr=Math.min(2,devicePixelRatio||1,2400/Math.max(w,h))
      land.width=Math.round(w*dpr);land.height=Math.round(h*dpr)
      const c=land.getContext('2d'),iw=bg.naturalWidth,ih=bg.naturalHeight
      c.setTransform(land.width/w,0,0,land.height/h,0,0)
      c.imageSmoothingQuality='high'
      // Continue the sky, shrubs and foreground under the system bars.
      const sx=[0,.062*iw,(.5-middle)*iw,(.5+middle)*iw,.938*iw,iw]
      const dx=[0,left+mapX(.062),left+x0,left+x1,left+mapX(.938),w]
      const sy=[0,ih*.049,ih*.82,ih],dy=[top*.78,top+sh*.049,top+sh*.82,h]
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        c.drawImage(bg,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],
          dx[i],dy[j],dx[i+1]-dx[i]+.5,dy[j+1]-dy[j]+.5)
      }
      if(top){
        const sky=c.createLinearGradient(0,0,0,top*1.24)
        sky.addColorStop(0,'#45c4ff');sky.addColorStop(.64,'#19afff');sky.addColorStop(1,'#19afff00')
        c.fillStyle=sky;c.fillRect(0,0,w,top*1.24)
      }
    }
    if(bg.complete&&bg.naturalWidth)paint();else bg.onload=paint
    if(chosen!==null)page=Math.max(0,Math.floor(available.findIndex(t=>t.id===chosen)/perPage))
    magic.size();pickPage();render();rest(1300)
  }
  // Keep the same 24 IDs readable by the previous game. The optional coordinates
  // are relative to each clearing, so they survive a change of screen shape.
  // Only a placement or a removal writes a save. Hops and resizing never do.
  let loaded=false,ids=Array(24).fill(null),homes=Array(24).fill(null)
  const soundsOn=()=>!muted()&&!document.hidden&&!view.hidden
  function syncSound(){
    $('.garden-sound').innerHTML=icon(muted()?'off':'on')
    $('.garden-sound').setAttribute('aria-label',muted()?'Turn sound on':'Mute')
  }
  function load(){
    if(loaded)return
    loaded=true
    ids=Array(24).fill(null);homes=Array(24).fill(null)
    try{
      const saved=JSON.parse(localStorage.getItem(SAVE))
      if(saved?.version!==1||!Array.isArray(saved.slots)||saved.slots.length!==24)return
      saved.slots.forEach((id,i)=>{
        if(!Number.isInteger(id)||!toys[id])return
        ids[i]=id
        const pair=saved.positions?.[i]
        if(Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isFinite(x)&&x>=0&&x<=1))homes[i]=pair
      })
    }catch{}
  }
  function save(){
    try{localStorage.setItem(SAVE,JSON.stringify({version:1,slots:ids,positions:homes}))}catch{}
  }
  function populate(){
    field.replaceChildren()
    people=[];links=[];seq=0
    ids.forEach((id,i)=>{
      if(id===null||!collected(toys[id]))return
      // Old 3 by 2 placements transpose to 2 by 3 on a portrait screen.
      const [u,v]=homes[i]||[.09+.41*(i%3),i%6<3?.12:.88]
      const p=add(id,Math.floor(i/6),u,v)
      p.slot=i
    })
  }
  function remember(p){
    const start=p.z*6
    if(p.slot===undefined||Math.floor(p.slot/6)!==p.z){
      const next=ids.findIndex((id,i)=>i>=start&&i<start+6&&id===null)
      if(next<0)return
      if(p.slot!==undefined){ids[p.slot]=null;homes[p.slot]=null}
      p.slot=next
    }
    ids[p.slot]=p.id
    homes[p.slot]=[p.homeU,p.homeV]
    save()
  }
  function clearEffects(){
    clearTimeout(idleTimer);still()
    cancelAnimationFrame(fxFrame);fxFrame=0
    timed.forEach(clearTimeout);timed.clear()
    magic.clear()
    for(const p of people)p.el.classList.remove('fed','happy','reply','full')
    for(const l of links)l.g.classList.remove('pulse')
    view.querySelectorAll('.hello,.pond-ring,.garden-snack').forEach(n=>n.remove())
    const rainbow=$('.garden-rainbow')
    rainbow.hidden=true;rainbow.classList.remove('show')
  }
  function reload(){
    cancel();clearEffects()
    available=toys.filter(collected)
    if(chosen!==null&&!collected(toys[chosen]))chosen=null
    load();populate()
    layout='';layoutGarden()
  }
  function open(initial){
    if(!view.hidden)return
    load()
    chosen=ids.every(id=>id===null)&&collected(toys[initial]||toys[0])?initial:null
    page=0;feeding=false;beat=0
    if(folded)foldTray()
    view.hidden=false;room.classList.add('in-garden')
    reload();syncSound();paintPause()
    $('.garden-back').focus({preventScroll:true})
  }
  function close(restore=true){
    if(view.hidden)return
    cancel();clearEffects()
    view.hidden=true;room.classList.remove('in-garden')
    if(restore)onBack()
  }
  function refresh(){
    if(!view.hidden&&available.length!==toys.filter(collected).length)reload()
  }
  $('.garden-back').onclick=()=>close()
  $('.garden-sound').onclick=toggleSound
  window.addEventListener('storage',e=>{
    if(e.key!==SAVE&&e.key!==null)return
    loaded=false
    if(!view.hidden)reload()
  })
  document.addEventListener('visibilitychange',()=>{
    if(view.hidden)return
    if(document.hidden){cancel();clearEffects()}
    else {layout='';layoutGarden()}
  })
  window.addEventListener('blur',()=>{if(!view.hidden){cancel();still();rest()}})
  reduced.addEventListener('change',()=>{paused=reduced.matches;still();paintPause();rest(1200)})
  // Late-loading styles can change the measured stage. Paint outside the resize delivery.
  new ResizeObserver(()=>requestAnimationFrame(layoutGarden)).observe(view)
  window.addEventListener('resize',layoutGarden)
  return {open,close,syncSound,refresh,get active(){return !view.hidden}}
}
