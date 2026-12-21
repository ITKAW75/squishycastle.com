import {makeModel} from '../store/foam.js'
import {makeMagic} from '../playroom/magic.js'
import {toys} from '../playroom/toys.js'

// A single gel surface moves between the ten cards. No game state is read or saved.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const sky=document.querySelector('#sparkles')
const notice=document.querySelector('#announcer')
const holder=document.createElement('span')
holder.setAttribute('aria-hidden','true')
holder.style.display='contents'
const gel=document.createElement('canvas')
gel.width=gel.height=420
holder.append(gel)
const model=makeModel(gel)
let current=null,pressing=false,depth=0,frame=0,previous=0,delay=0,x=0
const magic=makeMagic(sky,{getBoundingClientRect:()=>current.getBoundingClientRect()},reduced)
function tick(now){
  frame=0
  const ms=Math.min(64,now-(previous||now-16))
  previous=now
  const target=pressing?1:0
  depth=reduced.matches?target:depth+(target-depth)*(1-Math.exp(-ms/(target?64:255)))
  if(Math.abs(depth-target)<.003)depth=target
  if(current){
    model.draw(depth,x,-.48,x*depth*.21,0)
    if(!depth&&!pressing)rest()
  }
  const alive=!sky.hidden&&magic.draw(ms/1000)
  if(!alive)sky.hidden=true
  if(depth!==target||alive)queue()
  else previous=0
}
function queue(){
  if(!frame)frame=requestAnimationFrame(tick)
}
function rest(){
  current?.classList.remove('active')
  holder.remove()
  current=null
  depth=0
}
function press(button,clientX){
  clearTimeout(delay)
  if(button!==current){
    rest()
    current=button
    model.set(button.querySelector('img'))
    button.append(holder)
  }
  pressing=true
  const rect=button.getBoundingClientRect()
  x=clientX==null?0:Math.min(.85,Math.max(-.85,(clientX-rect.left-rect.width/2)/(rect.width*.4)))
  model.draw(depth,x,-.48,0,0)
  button.classList.add('active')
  queue()
}
function release(button,wait=105){
  if(!pressing||button!==current)return
  clearTimeout(delay)
  delay=setTimeout(()=>{
    pressing=false
    const friend=toys[Number(button.dataset.id)-1]
    notice.textContent=friend.name+' • '+button.closest('article').querySelector('.effect').textContent+'!'
    if(sky.hidden){sky.hidden=false;magic.size()}
    magic.burst(friend,.85)
    queue()
  },wait)
}
function cancel(button){
  if(current!==button)return
  clearTimeout(delay)
  pressing=false
  queue()
}
// The original link opens that friend's Playroom if scripting is unavailable.
for(const link of document.querySelectorAll('.press')){
  const img=link.querySelector('img')
  img.decode().then(()=>{
    const button=document.createElement('button')
    button.type='button'
    button.className='press'
    button.dataset.id=link.dataset.id
    button.setAttribute('aria-label',link.getAttribute('aria-label'))
    button.append(...link.childNodes)
    link.replaceWith(button)
    button.onpointerdown=event=>{
      if(!event.isPrimary||event.button!==0)return
      button.setPointerCapture(event.pointerId)
      press(button,event.clientX)
    }
    button.onpointerup=event=>{if(event.isPrimary)release(button)}
    button.onpointercancel=button.onblur=()=>cancel(button)
    button.onkeydown=e=>{
      if(e.key===' '||e.key==='Enter'){
        e.preventDefault()
        if(!e.repeat)press(button)
      }
    }
    button.onkeyup=e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();release(button)}
    }
    button.onclick=e=>{if(e.detail===0){press(button);release(button,260)}}
  }).catch(()=>{})
}
window.addEventListener('resize',()=>{if(!sky.hidden)magic.size()})
window.addEventListener('pagehide',()=>{cancel(current);magic.clear();rest()})
