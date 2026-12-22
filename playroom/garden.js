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
// Each clearing has the same six places and edges in both views.
// Transpose each 3x2 bed into 2x3. The stream and the hedges separate beds.
const wide=[
  [14,30],[25,29],[36,31],[12,42],[24,43.4],[35,42.5],
  [64,31],[75,29],[86,30],[65,42.5],[76,43.4],[88,42],
  [12,62],[24,60],[35,62],[13,75],[25,74],[36,75.3],
  [64,62],[75,60.5],[86,62],[65,75],[76,74],[87,74.5]
]
const tall=[
  [15.5,23.1],[13.7,33.7],[14.6,44.6],[34,24.2],[35,34.6],[34,44.3],
  [66,24.4],[65,35],[66,44.7],[84.1,23.5],[85,33.9],[85.4,44.1],
  [14,58.5],[14.9,69.1],[14.2,79.3],[34.2,59.6],[34,68.8],[34.7,79],
  [66,59.8],[65.3,69.6],[65.7,79],[84.6,58.8],[85,68.5],[84,78.5]
]
const beds=['Royal Courtyard','Blossom Garden','Rainbow Lawn','Wishing Pond']
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const blank=()=>Array(24).fill(null)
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
  const $=s=>view.querySelector(s), stage=$('.garden-stage'),land=$('.garden-land')
  const field=$('.garden-field'),svg=$('.garden-links'),tray=$('.garden-tray')
  const bowl=$('.pearls'),fold=$('.garden-fold'),ghost=$('.garden-ghost'),live=$('.garden-live')
  const buttons=wide.map((_,i)=>{
    const b=document.createElement('button')
    b.dataset.plot=i
    b.innerHTML='<span class="garden-pad"></span><span class="garden-friend"></span>'
    field.append(b)
    return b
  })
  const soundsOn=()=>!muted()&&!document.hidden&&!view.hidden
  const timers=new Set()
  function later(fn,delay){
    const id=setTimeout(()=>{timers.delete(id);if(!view.hidden&&!document.hidden)fn()},delay)
    timers.add(id)
  }
  let slots=blank(),available=[],page=0,perPage=6,chosen=null,feeding=false,links=[],positions=[]
  let pointer=null,frame=0,lastTime=0,loaded=false,folded=false,bg,layout='',unit=0
  function load(){
    try{
      const v=JSON.parse(localStorage.getItem(SAVE))
      if(v?.version===1 && Array.isArray(v.slots)&&v.slots.length===24)
        slots=v.slots.map(id=>Number.isInteger(id)&&toys[id]&&collected(toys[id])?id:null)
    }catch{}
  }
  function save(){
    try{localStorage.setItem(SAVE,JSON.stringify({version:1,slots}))}catch{}
  }
  function syncSound(){
    $('.garden-sound').innerHTML=icon(muted()?'off':'on')
    $('.garden-sound').setAttribute('aria-label',muted()?'Turn sound on':'Mute')
  }
  function sync(){
    view.classList.toggle('offering',feeding)
    view.classList.toggle('planting',chosen!==null)
    bowl.setAttribute('aria-pressed',feeding)
    for(const item of tray.querySelectorAll('[data-pick]'))item.setAttribute('aria-pressed',+item.dataset.pick===chosen)
    for(const [i,button] of buttons.entries()){
      const toy=toys[slots[i]]
      const where=beds[Math.floor(i/6)]+' '+(i%6+1)
      button.setAttribute('aria-label',toy?(feeding?'Feed ':chosen!==null?'Replace with '+toys[chosen].name+' at ':'Squeeze ')+toy.name+', '+where:
        (chosen!==null?'Place '+toys[chosen].name+' at ':'Empty spot, ')+where)
      button.classList.toggle('buddy',chosen!==null&&friends[chosen].id===slots[i])
    }
  }
  function setFold(value){
    folded=value
    tray.hidden=value
    fold.setAttribute('aria-expanded',!value)
    fold.setAttribute('aria-label',value?'Show my squishies':'Hide my squishies')
    view.classList.toggle('folded',value)
    if(value)chosen=null
    sync()
  }
  function picks(){
    page=clamp(page,0,Math.ceil(available.length/perPage)-1)
    const paged=available.length>perPage
    $('.garden-prev').hidden=$('.garden-next').hidden=!paged
    const group=$('.garden-picks')
    group.replaceChildren()
    for(const toy of available.slice(page*perPage,(page+1)*perPage)){
      const b=document.createElement('button')
      b.dataset.pick=toy.id
      b.setAttribute('aria-label','Place '+toy.name)
      b.innerHTML='<span class="garden-friend"></span>'
      face(b,toy.id);group.append(b)
    }
    sync()
  }
  function render(){
    buttons.forEach((b,i)=>{
      const id=slots[i]
      if(b.dataset.id!==String(id))b.classList.remove('fed','happy','reply','partner')
      if(id!==null){b.dataset.id=id;face(b,id)}
      else delete b.dataset.id
    })
    view.classList.toggle('empty',!slots.some(id=>id!==null))
    drawLinks()
    sync()
  }
  function drawLinks(){
    links=[]
    svg.replaceChildren()
    buttons.forEach(b=>{b.style.removeProperty('--bond');b.classList.remove('paired')})
    if(!positions.length)return
    for(let i=0;i<24;i++){
      const pal=friends[slots[i]]
      if(!pal)continue
      for(const j of [i%3!==2?i+1:-1,i%6<3?i+3:-1]){
        if(j<0||slots[j]!==pal.id)continue
        const [x,y]=positions[i],[a,b]=positions[j]
        const line=document.createElementNS('http://www.w3.org/2000/svg','g')
        const dy=unit*.27,bulge=unit*.3
        const d='M'+x+' '+(y+dy)+' Q'+((x+a)/2+(Math.abs(y-b)>unit*.6?bulge:0))+' '+((y+b)/2+dy+bulge)+' '+a+' '+(b+dy)
        line.setAttribute('data-link',i+'-'+j)
        line.style.setProperty('--bond',pal.color)
        for(const index of [i,j]){
          buttons[index].style.setProperty('--bond',pal.color)
          buttons[index].classList.add('paired')
        }
        for(const cls of ['aura','thread','spark']){
          const p=document.createElementNS(svg.namespaceURI,'path')
          p.setAttribute('class',cls);p.setAttribute('d',d);p.setAttribute('pathLength',100)
          line.append(p)
        }
        svg.append(line);links.push({i,j,line,name:pal.name})
      }
    }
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
    layout=key;cancel();stopEffects()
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
    positions=(portrait?tall:wide).map(([x,y])=>[mapX(x/100),y*sh/100])
    positions.forEach(([x,y],i)=>{
      const b=buttons[i]
      b.style.left=x+'px';b.style.top=y+'px'
    })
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
    magic.size();picks();render()
  }
  // One shared, bounded effects canvas. Nothing renders once particles settle.
  function tick(now){
    frame=0
    if(view.hidden||document.hidden)return
    const dt=clamp((now-lastTime)/1000,.001,.06);lastTime=now
    if(magic.draw(dt))frame=requestAnimationFrame(tick)
  }
  function sparkle(i,power){
    if(slots[i]===null)return
    magic.burst(toys[slots[i]],power,false,buttons[i])
    if(!frame){lastTime=performance.now();frame=requestAnimationFrame(tick)}
  }
  function animate(el,cls,ms){
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
    const key=cls+'Until'
    const until=performance.now()+ms
    el[key]=until
    later(()=>{if(el[key]===until)el.classList.remove(cls)},ms)
  }
  function stopEffects(){
    cancelAnimationFrame(frame);frame=0;magic.clear()
    timers.forEach(clearTimeout);timers.clear()
    for(const b of buttons)b.classList.remove('fed','happy','reply','partner')
    for(const row of links)row.line.classList.remove('pulse')
    $('.garden-rainbow').hidden=true
    view.querySelectorAll('.garden-snack').forEach(el=>el.remove())
  }
  function echo(i,feed){
    const edges=links.filter(row=>row.i===i||row.j===i)
    if(!edges.length)return
    live.textContent=edges[0].name+'!'
    edges.forEach(({line})=>animate(line,'pulse',660))
    // A feed gets a single answer, even in a bed filled with duplicates.
    const edge=edges[0], j=edge.i===i?edge.j:edge.i, id=slots[j]
    later(()=>{
      if(!links.includes(edge)||slots[j]!==id)return
      animate(buttons[j],'reply',540)
      sparkle(j,.42)
      if(soundsOn()&&feed)sounds.play(toys[id],false)
    },feed?420:110)
    if(feed&&i>=18&&(slots[i]===30||slots[i]===31)){
      const rainbow=$('.garden-rainbow')
      rainbow.hidden=false
      animate(rainbow,'show',1360)
      later(()=>{if(!rainbow.classList.contains('show'))rainbow.hidden=true},1400)
    }
  }
  function squeeze(i,feed=false){
    const id=slots[i],b=buttons[i]
    if(id===null)return
    live.textContent=toys[id].name+(feed?' loved a pearl!':'!')
    if(feed){
      const snack=document.createElement('i')
      snack.className='garden-snack';b.append(snack)
      later(()=>snack.remove(),400)
      if(soundsOn())sounds.pearl(true)
    }
    animate(b,feed?'fed':'happy',feed?930:540)
    const pop=()=>{
      if(slots[i]!==id)return
      if(soundsOn())sounds.play(toys[id],false)
      sparkle(i,feed?.92:.6)
      if(feed)echo(i,true)
    }
    if(feed)later(pop,205);else pop()
  }
  function place(i,id,from=null){
    if(i<0||!toys[id]||!collected(toys[id]))return
    feeding=false;chosen=null
    if(slots[i]===id){sync();squeeze(i);return}
    if(from!==null)slots[from]=slots[i]
    slots[i]=id
    save();render()
    live.textContent=toys[id].name+' in '+beds[Math.floor(i/6)]
    animate(buttons[i],'happy',530)
    if(soundsOn())sounds.play(toys[id],false)
    sparkle(i,.45);echo(i,false)
  }
  function remove(i){
    live.textContent=toys[slots[i]].name+' is back in your collection.'
    slots[i]=null;chosen=null;feeding=false;save();render()
    if(soundsOn())sounds.pearl(true)
  }
  function action(control){
    unlockSound()
    const data=control.dataset
    if(data.pick!==undefined){
      feeding=false;chosen=Number(data.pick)
      if(soundsOn())sounds.play(toys[chosen],true)
      live.textContent='Choose a spot for '+toys[chosen].name
    }else if(control===bowl){
      chosen=null;feeding=!feeding
      if(feeding&&soundsOn())sounds.pearl()
      live.textContent=feeding?'Choose a friend to feed':''
    }else if(data.plot!==undefined){
      const i=Number(data.plot)
      if(feeding&&slots[i]!==null){feeding=false;squeeze(i,true)}
      else if(chosen!==null)place(i,chosen)
      else if(slots[i]!==null)squeeze(i)
      else if(!feeding){
        setFold(false)
        live.textContent='Choose a friend from the tray'
      }
    }
    sync()
  }
  // On short screens the buttons' generous hit areas overlap. Resolve by
  // center, so the last button drawn (or one still bouncing) doesn't win.
  function closestPlot(x,y){
    const {left,top}=stage.getBoundingClientRect()
    let index=0,best=Infinity
    positions.forEach(([cx,cy],i)=>{
      const d=(x-left-cx)**2+(y-top-cy)**2
      if(d<best){best=d;index=i}
    })
    return {control:buttons[index],index,distance:best}
  }
  function hitAt(x,y){
    const root=room.getRootNode()
    const el=root.elementFromPoint?root.elementFromPoint(x,y):Array.from(
      view.querySelectorAll('button,.garden-tray')).find(b=>{
        const r=b.getBoundingClientRect()
        return r.width&&x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom
      })
    if(!el||!view.contains(el))return {}
    return el.closest('[data-plot]')?closestPlot(x,y):{control:el.closest('button,.garden-tray')}
  }
  // A child can aim with either the finger or the visible item above it.
  // If both touch different friends, preview and drop on the closer center.
  function destination(e,p,hand=hitAt(e.clientX,e.clientY)){
    const x=e.clientX,y=e.clientY
    const gx=clamp(x,unit*.4,innerWidth-unit*.4)
    const gy=clamp(y-(e.pointerType==='touch'?unit*.57:unit*.28),unit*.45,innerHeight-unit*.5)
    let aim=null
    if(p.from!==null&&hand.control?.closest('.garden-tray,.garden-fold'))aim='home'
    else if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight){
      const item=hitAt(gx,gy)
      const valid=hit=>hit.index!==undefined&&(!p.food||slots[hit.index]!==null)
      if(valid(hand))aim=hand.index
      if(valid(item)&&(aim===null||item.distance<hand.distance))aim=item.index
    }
    return {gx,gy,aim}
  }
  function cancel(){
    if(pointer){
      const p=pointer;pointer=null
      if(view.hasPointerCapture(p.pid))view.releasePointerCapture(p.pid)
    }
    view.classList.remove('gripping','dragging','returning','carrying-pearl')
    ghost.hidden=true
    buttons.forEach(b=>b.classList.remove('pressed','lifting','aim'))
  }
  const source='[data-plot],[data-pick],.pearls'
  view.addEventListener('pointerdown',e=>{
    if(pointer||!e.isPrimary||e.button!==0)return
    let control=e.target.closest(source)
    if(!control)return
    if(control.hasAttribute('data-plot'))control=closestPlot(e.clientX,e.clientY).control
    e.preventDefault();unlockSound()
    const d=control.dataset,i=d.plot===undefined?null:+d.plot
    const from=i!==null&&slots[i]!==null?i:null
    const food=control===bowl, id=from===null?(d.pick===undefined?null:+d.pick):slots[i]
    const canCarry=food||id!==null
    pointer={control,pid:e.pointerId,x:e.clientX,y:e.clientY,from,food,id,canCarry,moving:false}
    view.setPointerCapture(e.pointerId)
    if(canCarry)view.classList.add('gripping')
    if(from!==null){
      control.classList.add('pressed')
      if(!feeding&&chosen===null&&soundsOn())sounds.play(toys[id],true)
    }
  })
  view.addEventListener('pointermove',e=>{
    const p=pointer
    if(!p||e.pointerId!==p.pid)return
    const x=e.clientX,y=e.clientY
    if(!p.moving){
      if(Math.hypot(x-p.x,y-p.y)<(e.pointerType==='touch'?10:6))return
      if(hitAt(x,y).control===p.control)return
      p.moving=true
      if(!p.canCarry)return
      p.control.classList.remove('pressed')
      if(p.from!==null)p.control.classList.add('lifting')
      ghost.hidden=false;view.classList.add('dragging')
      view.classList.toggle('carrying-pearl',p.food)
      if(p.food){if(soundsOn())sounds.pearl()}
      else face(ghost,p.id)
    }
    if(!p.canCarry)return
    const {gx,gy,aim}=destination(e,p)
    ghost.style.left=gx+'px'
    ghost.style.top=gy+'px'
    if(aim!==p.aim){
      p.aim=aim
      view.classList.toggle('returning',aim==='home')
      buttons.forEach((b,i)=>b.classList.toggle('aim',aim===i))
    }
  })
  view.addEventListener('pointerup',e=>{
    const p=pointer
    if(!p||e.pointerId!==p.pid)return
    const hand=hitAt(e.clientX,e.clientY)
    const same=hand.control===p.control
    const target=p.moving&&p.canCarry?destination(e,p,hand).aim:null
    cancel()
    if(!p.moving){
      if(same||Math.hypot(e.clientX-p.x,e.clientY-p.y)<16)action(p.control)
    }else if(same&&hand.index!==undefined&&target===p.from)action(p.control)
    else if(target!==null){
      if(target==='home')remove(p.from)
      else if(p.food){feeding=false;chosen=null;sync();squeeze(target,true)}
      else place(target,p.id,p.from)
    }
  })
  for(const type of ['pointercancel','lostpointercapture'])view.addEventListener(type,e=>{
    if(pointer?.pid===e.pointerId)cancel()
  })
  view.addEventListener('click',e=>{
    const b=e.target.closest(source)
    if(!e.detail&&b)action(b)
    else if(!b&&e.target.closest('.garden-stage')&&!pointer){
      feeding=false;chosen=null;sync()
    }
  })
  view.addEventListener('contextmenu',e=>e.preventDefault())
  view.addEventListener('dragstart',e=>e.preventDefault())
  view.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
    const b=e.target.closest('[data-plot]')
    if(b&&(e.key==='Delete'||e.key==='Backspace')&&slots[+b.dataset.plot]!==null){
      e.preventDefault();remove(+b.dataset.plot)
    }
  })
  fold.onclick=()=>{cancel();setFold(!folded)}
  $('.garden-sound').onclick=toggleSound
  $('.garden-back').onclick=()=>close()
  function turn(by){
    cancel()
    const n=Math.ceil(available.length/perPage)
    page=(page+by+n)%n
    chosen=null;feeding=false;picks()
  }
  $('.garden-prev').onclick=()=>turn(-1)
  $('.garden-next').onclick=()=>turn(1)
  function refresh(){
    const next=toys.filter(collected)
    if(next.length!==available.length){
      available=next
      slots=slots.map(id=>toys[id]&&collected(toys[id])?id:null)
      if(chosen!==null&&!collected(toys[chosen]))chosen=null
      layout='';layoutGarden()
    }
  }
  function open(initial){
    if(!view.hidden)return
    available=toys.filter(collected)
    if(!loaded){load();loaded=true}
    slots=slots.map(id=>toys[id]&&collected(toys[id])?id:null)
    chosen=slots.every(id=>id===null)?initial:null
    page=0;feeding=false;layout=''
    view.hidden=false
    room.classList.add('in-garden')
    setFold(false);syncSound()
    layoutGarden()
    $('.garden-back').focus({preventScroll:true})
  }
  function close(restore=true){
    if(view.hidden)return
    cancel();stopEffects()
    view.hidden=true;room.classList.remove('in-garden')
    if(restore)onBack()
  }
  new ResizeObserver(layoutGarden).observe(view)
  window.addEventListener('blur',cancel)
  window.addEventListener('resize',layoutGarden)
  document.addEventListener('visibilitychange',()=>{
    if(view.hidden)return
    if(document.hidden){cancel();stopEffects()}
    else{layout='';layoutGarden()}
  })
  window.addEventListener('storage',e=>{
    if(e.key!==SAVE&&e.key!==null)return
    cancel();slots=blank();loaded=false
    if(!view.hidden){load();loaded=true;render()}
  })
  return {open,close,syncSound,refresh,get active(){return !view.hidden}}
}
