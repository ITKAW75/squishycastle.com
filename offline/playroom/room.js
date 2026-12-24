import {toys} from './toys.js?v=830a15964176'
import {makeModel} from './soft.js'
import {makeMagic, makeSounds, stamp} from './magic.js?v=6f5fd0644a89'
import {makeGarden} from './garden.js?v=eb9126854474'

const asset = path => new URL(path,import.meta.url).href
const icons = {
  flower:'<path d="M16 27Q10 17 2 23Q6 32 16 29Q28 32 31 22Q22 18 16 27" fill="#68dc62" stroke="#fff" stroke-width="2"/><path d="M16 4C23 -2 27 5 25 9C34 11 31 21 24 20C24 28 15 29 13 23C6 28 1 20 6 16C-1 11 5 4 10 7C10 4 13 2 16 4" fill="#ff7ebc" stroke="#fff" stroke-width="2"/><circle cx="16" cy="14" r="5" fill="#ffdc38" stroke="#fff9d5" stroke-width="2"/>',
  star:'<path d="M16 2 20 11 30 12 22.5 19 24.7 29 16 24 7 29 9 19 2 12 12 11Z" fill="#ffe447" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  check:'<circle cx="16" cy="16" r="14" fill="#36b659" stroke="#fff" stroke-width="2.8"/><path d="m9.5 16 4 4.5 9-10" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  heart:'<path fill="#ff709f" stroke="white" stroke-width="2.5" d="M16 29C-11 13 6-4 16 8 26-4 43 13 16 29Z"/>',
  arrow:'<path d="m15 6-10 10 10 10M6 16h21" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>',
  play:'<path fill="currentColor" d="M4 5Q4 0 9 2.8L28 13Q33 16 28 19L9 29Q4 32 4 27Z"/>',
  on:'<path fill="currentColor" d="M1 12Q1 10 3 10H8L15 4Q17 2 17 5V27Q17 30 15 28L8 22H3Q1 22 1 20Z"/><path d="M21.5 11Q26 16 21.5 21M26 6Q35 16 26 26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  off:'<path fill="currentColor" d="M1 12Q1 10 3 10H8L15 4Q17 2 17 5V27Q17 30 15 28L8 22H3Q1 22 1 20Z"/><path d="m21 12 8 8m-8 0 8-8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
  hand:'<path d="M9 21V5a3 3 0 0 1 6 0v8q3-4 6 0 4-2 5 2 4 0 4 4l-1 6q-1 6-8 6h-4Q11 31 7 26L2 19q-1-6 4-4Z" fill="white" stroke="#c93073" stroke-width="1.6" stroke-linejoin="round"/>'
}
const icon=(name,cls='')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 32 32">'+icons[name]+'</svg>'
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
const saveGame=()=>read('squishy-castle-garden-v1')||{}
const muteKey='squishy-playroom-silent'
const sheets=['toys','friends'].map(file=>{
  const img=new Image()
  img.src=asset('../'+file+'.webp')
  return img
})

class SquishyPlayroom extends HTMLElement {
  constructor(){
    super()
    this.attachShadow({mode:'open'})
  }
  connectedCallback(){
    if (this.built) return
    this.built=true
    const inGame=this.closest('dialog')
    const root=this.shadowRoot
    const $=selector=>root.querySelector(selector)
    root.innerHTML=`
      <link rel="stylesheet" href="${asset('room.css?v=16f87f792c0b')}">
      <link rel="stylesheet" href="${asset('garden.css?v=38681e1ed7bb')}">
      <div class="room ${inGame?'in-game':''}" style="visibility:hidden">
        <div class="sky" aria-hidden="true"></div><div class="clouds" aria-hidden="true"></div>
        <header>
          <div class="group">
            ${inGame?'<button class="cream back" aria-label="Back to my book">'+icon('arrow')+'</button>':'<a class="cream back" href="../" aria-label="Back to Squishy Castle">'+icon('arrow')+'</a>'}
            <img class="logo" alt="Squishy Castle" src="${asset('../logo.webp')}">
          </div>
          <h1 class="title">${icon('star')}Playroom${icon('star')}</h1>
          <div class="group">
            <button class="cream sound" aria-label="Mute">${icon('on')}</button>
            ${inGame?'':'<a class="game" href="../play/">'+icon('play')+'<span>Play<span class="wide"> game</span></span></a>'}
          </div>
        </header>
        <main>
          <section class="stage" aria-label="Try a squishy">
            <h2 class="name" aria-live="polite">Rosie</h2>
            <div class="spell"><canvas width="128" height="128" aria-hidden="true"></canvas><span></span></div>
            <button class="squish" aria-label="Squeeze Rosie" aria-describedby="where">
              <span class="plate"></span><span class="shadow"></span>
              <canvas class="model" width="800" height="800" aria-hidden="true"></canvas>
              <span class="base-label">${icon('hand')}Squeeze me!</span>
            </button>
          </section>
          <section class="chest" aria-label="Squishy collection">
            <div class="tabs">
              <button class="all" aria-pressed="true">${icon('star')}All 32</button>
              <button class="mine" aria-pressed="false">${icon('heart')}Mine <span></span></button>
              <button class="garden-enter" aria-label="Squishy Garden">${icon('flower')}Garden</button>
            </div>
            <div class="tray"></div>
            <p class="box-foot" id="where" aria-live="polite"></p>
          </section>
        </main>
        <canvas class="magic" aria-hidden="true"></canvas>
      </div>`
    const style=root.querySelector('link')
    if(style.sheet) $('.room').style.visibility=''
    else style.onload=()=>{$('.room').style.visibility='';refreshSize()}
    const button=$('.squish')
    const model=makeModel($('.model'))
    const sounds=makeSounds()
    // An older cached game page may still supply the previous audio interface.
    const music=typeof SFX!=='undefined'&&SFX.playroom?SFX:null
    const magic=makeMagic($('.magic'),button,reduced)
    let muted,sessionCleared=0,cleared=0,selected=toys[0],mine=false,active=false,ready=false,version=0
    let q=0,v=0,tilt=0,x=0,y=0,bounce=0,vy=0,press=null,release=0,drip=0,frame=0,previous=0
    const collected=t=>t.unlock<=cleared
    const garden=makeGarden($('.room'),{
      collected,icon,magic,sounds,unlockSound,reduced,
      muted:()=>muted,toggleSound:()=>$('.sound').click(),
      onBack:()=>{
        if(!inGame && location.hash==='#garden')history.replaceState(history.state,'',location.pathname+location.search)
        refreshSize();$('.garden-enter').focus({preventScroll:true})
      }
    })
    function enterGarden(gesture){
      updateCollection()
      cancelAnimationFrame(frame);frame=0;press=null;release=0
      q=v=tilt=bounce=vy=0
      magic.clear()
      if(gesture)unlockSound()
      garden.open(collected(selected)?selected.id:0)
    }
    $('.garden-enter').onclick=()=>enterGarden(true)
    inGame?.addEventListener('cancel',e=>{
      if(garden.active){e.preventDefault();garden.close()}
    })
    const cells=toys.map(toy=>{
      const tile=document.createElement('button')
      tile.className='pick'
      tile.dataset.toy=toy.id
      tile.style.setProperty('--swatch',toy.shade)
      tile.style.setProperty('--x',toy.id%4*100/3+'%')
      tile.style.setProperty('--y',Math.floor(toy.id%16/4)*100/3+'%')
      tile.innerHTML='<span class="face '+(toy.id>=16?'later':'')+'"></span>'+icon('check','owned')
      tile.addEventListener('click',()=>{unlockSound();choose(toy,true)})
      $('.tray').append(tile)
      return tile
    })
    function updateCollection(){
      const save=saveGame()
      cleared=Math.max(sessionCleared,Number.isInteger(save.cleared)?clamp(save.cleared,0,28):0)
      const count=toys.filter(collected).length
      $('.mine span').textContent=count
      const grid=$('.tray')
      grid.classList.toggle('earned',mine&&count<=18)
      if(mine&&count<=18){
        const rows=count<=8?2:3
        grid.style.setProperty('--rows',rows)
        grid.style.setProperty('--cols',Math.ceil(count/rows))
      }
      cells.forEach((b,i)=>{
        const toy=toys[i],own=collected(toy)
        b.setAttribute('aria-label',toy.name+', '+toy.magic+(own?', collected':', try this toy'))
        b.querySelector('.owned').style.display=own?'':'none'
        b.hidden=mine&&!own
      })
      $('.all').setAttribute('aria-pressed',!mine)
      $('.mine').setAttribute('aria-pressed',mine)
      if(garden.active)garden.refresh()
      if (mine&&!collected(selected))choose(toys[0],false)
      status()
    }
    function status(){
      $('.box-foot').innerHTML=collected(selected)
        ? icon('check')+selected.name+' is in your collection!'
        : icon('star')+'Win Level '+selected.level+' • Wave '+selected.wave+' to collect '+selected.name
    }
    function filter(onlyMine){mine=onlyMine;updateCollection()}
    $('.mine').onclick=()=>filter(true)
    $('.all').onclick=()=>filter(false)
    function speaker(off){
      muted=off
      $('.sound').innerHTML=icon(muted?'off':'on')
      $('.sound').setAttribute('aria-label',muted?'Turn sound on':'Mute')
      garden.syncSound()
      sounds.quiet(muted)
      music?.playroom(true,muted)
    }
    function unlockSound(){
      if(!muted&&!document.hidden){music?.unlock();sounds.init();sounds.quiet(false)}
    }
    $('.sound').onclick=()=>{
      speaker(!muted)
      try{localStorage.setItem(muteKey,JSON.stringify(muted))}catch{}
      if(!muted){unlockSound();if(!garden.active)sounds.play(selected,false)}
    }
    function choose(toy,play){
      const index=++version
      const same=toy===selected&&ready
      selected=toy
      press=null; release=0; q=0;v=0;tilt=0;x=0;y=0;bounce=0;vy=0
      if(!same)magic.clear()
      cells.forEach((el,i)=>el.setAttribute('aria-pressed',i===selected.id))
      const ink=toy.color.slice(1).match(/../g).map((s,i)=>Math.round(parseInt(s,16)*.51+[32,7,45][i]))
      $('.room').style.setProperty('--ink','rgb('+ink.join(',')+')')
      $('.room').style.setProperty('--haze',toy.shade)
      $('.name').textContent=toy.name
      $('.spell span').textContent=toy.magic
      const c=$('.spell canvas').getContext('2d')
      c.clearRect(0,0,128,128);c.drawImage(stamp(toy.fx),0,0)
      button.setAttribute('aria-label','Squeeze '+toy.name+' — '+toy.magic)
      status()
      const sheet=sheets[Number(toy.id>=16)]
      ready=false
      function show(){
        if(index!==version||!active)return
        if(!same)model.set(sheet,toy.id)
        ready=true
        if(play){q=reduced.matches?.05:.69;pop(.9)}
        else paint()
      }
      if (sheet.complete && sheet.naturalWidth) show()
      else sheet.decode().then(show).catch(()=>{if(index===version) $('.box-foot').textContent='Please refresh to load the toys.'})
    }
    function paint(){
      if(!ready)return
      model.draw(q,x,y,tilt,bounce)
      $('.shadow').style.transform='scale('+(1+.1*q-.37*bounce)+')'
      $('.shadow').style.opacity=clamp(1-1.8*bounce,.3,1)
    }
    function start(){
      if(frame||!active||document.hidden||garden.active)return
      previous=performance.now()
      frame=requestAnimationFrame(tick)
    }
    function pop(power=1){
      if(!ready)return
      release=0
      vy=reduced.matches?0:2.7*power
      if(!muted)sounds.play(selected,false)
      magic.burst(selected,power)
      start()
    }
    function tick(now){
      frame=0
      if(!active||document.hidden||garden.active)return
      const dt=clamp((now-previous)/1000,.001,.052)
      previous=now
      if(release && now>=release)pop(1+clamp((now-downAt-150)/2400,0,.24))
      if(press!==null&&!reduced.matches&&now>drip){
        magic.burst(selected,.67,true)
        drip=now+260
      }
      const pushed=press!==null||release>0
      const target=pushed?(reduced.matches?.08:1):0
      const steps=Math.ceil(dt/.008)
      const h=dt/steps
      for(let i=0;i<steps;i++){
        v+=((target-q)*(pushed?475:365)-v*(pushed?34:16))*h
        q=clamp(q+v*h,-.25,1.08)
        tilt+=((pushed?x:0)-tilt)*h*13
        vy-=h*15
        bounce+=h*vy
        if(bounce<0){if(vy<-1.6&&!pushed)v+=1.9;bounce=0;vy=0}
      }
      const moving=Math.abs(q-target)+Math.abs(v)+Math.abs(tilt-(pushed?x:0))+bounce>.002
      if(!moving){q=target;v=0;tilt=pushed?x:0}
      paint()
      const effects=magic.draw(dt)
      if(!frame&&(moving||pushed||effects))frame=requestAnimationFrame(tick)
    }
    function locate(e){
      const b=button.getBoundingClientRect()
      x=clamp((e.clientX-b.left)/b.width*2.5-1.25,-.94,.94)
      y=clamp((e.clientY-b.top)/b.height*2.5-1.25,-.86,.86)
    }
    let downAt=0
    function begin(id){
      if(!ready||press!==null)return
      press=id;release=0;downAt=performance.now();drip=downAt+180;vy=0;bounce=0
      unlockSound()
      if(!muted)sounds.play(selected,true)
      start()
    }
    function finish(id){
      if(press!==id)return
      press=null
      release=Math.max(downAt+95,performance.now())
      start()
    }
    button.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      button.setPointerCapture(e.pointerId)
      locate(e);begin(e.pointerId)
    }
    button.onpointermove=e=>{if(press===e.pointerId)locate(e)}
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>finish(e.pointerId)
    button.oncontextmenu=e=>e.preventDefault()
    button.onkeydown=e=>{
      if(e.code==='Space'||e.key==='Enter'){
        e.preventDefault()
        if(!e.repeat){x=0;y=0;begin('key')}
      }
    }
    button.onkeyup=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();finish('key')}}
    button.onblur=()=>finish('key')
    button.onclick=e=>{if(!e.detail&&press===null&&!release){x=0;y=0;begin('key');finish('key')}}
    function refreshSize(){
      if(!active)return
      magic.size()
      paint()
    }
    new ResizeObserver(refreshSize).observe($('.room'))
    const stop=()=>{
      cancelAnimationFrame(frame);frame=0;press=null;release=0
      sounds.quiet(true)
      magic.clear()
    }
    this.open=(initial=0,progress)=>{
      active=true
      mine=false
      speaker(Boolean(saveGame().muted||read(muteKey)))
      updateCollection()
      if(Array.isArray(progress)){
        // When saving is disabled, the game still knows which toys this session earned.
        const furthest=Math.max(...progress.map(id=>toys[id]?.unlock||0))
        sessionCleared=furthest;updateCollection()
      }
      refreshSize()
      choose(toys[initial]||toys[0],false)
    }
    if(inGame){
      $('.back').onclick=()=>inGame.close()
      inGame.addEventListener('close',()=>{active=false;garden.close(false);stop()})
    }else{
      const requested=location.hash.slice(1).toLowerCase()
      this.open(toys.find(t=>t.name.toLowerCase()===requested)?.id??0)
      if(requested==='garden')enterGarden(false)
      // A direct visit has no earlier game gesture to start Web Audio.
      const startMusic=()=>{if(!muted&&!document.hidden)music?.unlock()}
      window.addEventListener('pointerdown',startMusic,{capture:true})
      window.addEventListener('keydown',startMusic,{capture:true})
      window.addEventListener('pageshow',()=>{updateCollection();refreshSize()})
      window.addEventListener('storage',updateCollection)
    }
    window.addEventListener('blur',()=>{if(press!==null)finish(press)})
    document.addEventListener('visibilitychange',()=>{
      if(!active)return
      if(!inGame)music?.pause(document.hidden)
      if(document.hidden)stop()
      else{updateCollection();refreshSize();start()}
    })
  }
}
customElements.define('squishy-playroom',SquishyPlayroom)
