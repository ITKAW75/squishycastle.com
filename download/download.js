'use strict'
const film=document.querySelector('video')
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData)film.play().catch(()=>{})
for(const button of document.querySelectorAll('a[download]'))button.addEventListener('click',()=>{
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&film.paused)film.play().catch(()=>{})
})

