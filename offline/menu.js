'use strict'
const $=s=>document.querySelector(s)
const home=$('main'),parents=$('#parents'),cinema=$('#cinema'),film=$('video'),music=$('audio')
const packaged=!(location.pathname.startsWith('/offline/')&&['squishycastle.com','localhost','127.0.0.1'].includes(location.hostname))
const statusLine=$('#ready')
const read=(key,source='localStorage')=>{try{return JSON.parse(window[source].getItem(key))}catch{return null}}
const write=(key,value,source='localStorage')=>{try{window[source].setItem(key,JSON.stringify(value))}catch{}}
const playing=read('squishy-castle-garden-v1')
if(playing?.cleared||playing?.board?.some(x=>x>=0))$('#start span').textContent='Continue'
for(let i=0;i<22;i++){
 const dot=document.createElement('i')
 dot.style.cssText='left:'+((i*31+3)%99)+'%;top:'+((i*67+23)%94)+'%;animation-delay:-'+(i*1.38)+'s'
 $('.sparkles').append(dot)
}
let loud=!!read('castle-offline-music'),dismissal,screening=0
music.volume=.41
function sound(){
 $('#music').setAttribute('aria-pressed',String(loud))
 if(loud&&cinema.hidden&&!document.hidden)music.play().catch(()=>{})
 else music.pause()
}
$('#music').onclick=()=>{loud=!loud;write('castle-offline-music',loud);sound()}
function reveal(){
 screening++
 clearTimeout(dismissal);film.pause();cinema.hidden=true;home.inert=false;sound()
}
async function playFilm(id){
 try{await film.play()}
 catch(error){
  if(id!==screening||cinema.hidden||document.hidden)return
  if(error.name!=='NotAllowedError'){reveal();return}
  film.muted=true
  try{await film.play()}catch{if(id===screening&&!document.hidden)reveal()}
 }
}
function intro(replay=false){
 parents.close()
 if(!replay&&(read('castle-saw-intro','sessionStorage')||matchMedia('(prefers-reduced-motion: reduce)').matches)){reveal();return}
 write('castle-saw-intro',true,'sessionStorage')
 cinema.hidden=false;home.inert=true;music.pause();film.muted=!replay&&(playing?.muted||read('castle-offline-music')===false);film.volume=.45
 film.src='./intro.webm'
 dismissal=setTimeout(reveal,16000)
 playFilm(++screening)
}
$('#movie').onclick=()=>intro(true)
film.onended=reveal;film.onerror=reveal
$('[data-skip]').onclick=reveal
cinema.onclick=e=>{if(e.target===film)reveal()}
$('[data-parent]').onclick=()=>parents.showModal()
$('#back').onclick=()=>parents.close()
if(typeof window.squishyExit==='function'){$('#exit').hidden=false;$('#exit').onclick=()=>window.squishyExit()}
window.addEventListener('keydown',e=>{
 if(!cinema.hidden&&['Escape',' ','Enter'].includes(e.key)){e.preventDefault();reveal()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause();else if(!cinema.hidden)playFilm(screening);sound()})
window.addEventListener('pagehide',()=>{film.pause();music.pause()})
window.addEventListener('pageshow',e=>{if(e.persisted)reveal()})
if(packaged)statusLine.textContent='Ready for offline play.'
else if('serviceWorker' in navigator){
 statusLine.textContent='Preparing offline play…'
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async reg=>{
  const pending=reg.installing
  if(pending)pending.addEventListener('statechange',()=>{if(pending.state==='redundant'&&!reg.active)statusLine.textContent='Reconnect to finish saving the game.'})
  await navigator.serviceWorker.ready
  statusLine.textContent='Ready for offline play.'
 }).catch(()=>statusLine.textContent='Reconnect to finish saving the game.')
}else statusLine.textContent='This browser needs a connection to play.'
let promptEvent
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 if(packaged||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)return
 promptEvent=e
 navigator.serviceWorker?.ready.then(()=>{if(promptEvent)$('#install').hidden=false})
})
$('#install').onclick=async()=>{if(!promptEvent)return;const e=promptEvent;promptEvent=null;$('#install').hidden=true;await e.prompt()}
window.addEventListener('appinstalled',()=>{$('#install').hidden=true;promptEvent=null})
intro()
document.documentElement.dataset.gameReady='true'

