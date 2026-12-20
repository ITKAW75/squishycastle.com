(() => {
  'use strict'
  const key='squishy-castle-garden-v1'
  const fragment=location.hash
  history.replaceState(null,'',location.pathname)
  const button=document.getElementById('copy')
  const status=document.getElementById('status')
  function decline(message){
    button.hidden=true
    document.getElementById('title').textContent='Your save is safe'
    status.textContent=message
  }
  function canCopy(){
    try{
      if(localStorage.getItem(key)===null)return true
      decline('There’s already a game saved on SquishyCastle.com. We kept it and left your Verdant Isles progress where it was.')
    }catch{
      decline('This browser can’t save your progress right now. Check that storage is available, then try again.')
    }
    return false
  }
  let incoming
  try{
    if(/^#v1\.[a-zA-Z0-9_-]{4,2048}$/.test(fragment)){
      const data=atob(fragment.slice(4).replace(/-/g,'+').replace(/_/g,'/'))
      incoming=normalizeCastleSave(JSON.parse(data))
    }
  }catch{}
  if(!incoming)return decline('We couldn’t read a complete game from that link. Nothing changed.')
  if(!canCopy())return
  const count=incoming.cleared
  status.textContent='Your Verdant Isles game has '+count+(count===1?' wave':' waves')+' cleared out of 28. Copy your progress and team to this browser on SquishyCastle.com?'
  button.hidden=false
  button.onclick=()=>{
    if(!canCopy())return
    try{
      const saved=JSON.stringify(incoming)
      localStorage.setItem(key,saved)
      if(localStorage.getItem(key)!==saved)throw Error()
    }catch{
      return decline('We couldn’t save the copy here. Please check your browser storage and try again.')
    }
    location.replace('../play/')
  }
})()
