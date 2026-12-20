// Only share the public page. Never include a private link, query or game state.
const share=document.querySelector('[data-share]')
if(share){
  const status=document.querySelector('.notice')
  const url=document.querySelector('link[rel=canonical]').href
  const title=document.title
  share.hidden=false
  share.addEventListener('click',async()=>{
    status.textContent=''
    if(navigator.share){
      try{await navigator.share({title,url});return}
      catch(error){if(error.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);status.textContent='Link copied!'}
    catch{
      status.textContent=url
      getSelection()?.selectAllChildren(status)
    }
  })
}
const picture=document.querySelector('.picture')
for(const option of document.querySelectorAll('.thumbs a')){
  option.addEventListener('click',event=>{
    if(event.altKey||event.metaKey||event.shiftKey||event.ctrlKey)return
    event.preventDefault()
    const photo=picture.querySelector('img')
    photo.src=picture.href=option.href
    photo.alt=option.dataset.alt
    for(const item of document.querySelectorAll('.thumbs a'))item.removeAttribute('aria-current')
    option.setAttribute('aria-current','true')
  })
}
const toy=document.querySelector('.toy')
if(toy)prepareSqueeze().catch(()=>{}) // The static portrait stays visible if WebGL and Canvas fail.
async function prepareSqueeze(){
  const image=toy.querySelector('img'),prompt=document.querySelector('.stamp')
  const [{makeModel}]=await Promise.all([import('../store/foam.js'),image.decode()])
  const model=makeModel(toy.querySelector('canvas'))
  model.set(image)
  model.draw(0,0,0,0,0)
  image.hidden=true
  toy.querySelector('canvas').hidden=false
  toy.disabled=false
  prompt.hidden=false
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let target=0,depth=0,x=0,frame=0,last=0,timer
  function draw(t){
    const step=Math.min(60,t-(last||t-18));last=t
    depth=reduced.matches?target:target+(depth-target)*(1-Math.exp(-step/(target?69:365)))
    if(Math.abs(depth-target)<.002)depth=target
    model.draw(depth,x,-.48,x*depth*.21,0)
    if(depth!==target)frame=requestAnimationFrame(draw)
  }
  function press(value){
    clearTimeout(timer);cancelAnimationFrame(frame)
    target=value;last=0;prompt.textContent=value?'Let go!':'Squeeze me!'
    frame=requestAnimationFrame(draw)
  }
  for(const button of [toy,prompt]){
    button.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      button.setPointerCapture(e.pointerId)
      const bounds=toy.getBoundingClientRect()
      x=button===prompt?0:Math.max(-.85,Math.min(.85,(e.clientX-bounds.left-bounds.width/2)/(bounds.width*.42)))
      press(1)
    }
    button.onpointerup=()=>{timer=setTimeout(()=>press(0),130)}
    button.onpointercancel=button.onblur=()=>press(0)
    button.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat){x=0;press(1)}}}
    button.onkeyup=e=>{if(e.key===' '||e.key==='Enter')press(0)}
    button.onclick=e=>{if(e.detail===0){x=0;press(1);timer=setTimeout(()=>press(0),320)}}
  }
}
