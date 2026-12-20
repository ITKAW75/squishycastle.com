import {catalog} from '../catalog.js'
import {request,stepper,readPicks,total,support} from '../shared.js'
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.hash.slice(1))
let picks=readPicks(params.get('picks')||''),manage=params.has('manage'),key=params.get('manage')||'',busy=false,pass
if(manage)history.replaceState(null,'',location.pathname)
const date=iso=>new Date(iso).toLocaleDateString('en-US',{month:'long',year:'numeric',day:'numeric'})
const status=(s,focus=false)=>{$('status').textContent=s;if(focus)$('status').focus()}
function display(which){
 for(const section of document.querySelectorAll('section'))section.hidden=section.id!==which
 status('')
 window.scrollTo(0,0)
}
const errors={
 conflict:'We couldn’t add this email. If you joined before, use your private link. For help, contact '+support+'.',
 name:'Please enter your name using letters, spaces, periods, apostrophes or hyphens.',
 email:'Please double-check your email address.',
 phone:'Check the phone number and call permission, or clear the phone field.',
 invalid:'Check your selections and required fields, then try again.',
 link:'This link is incomplete, expired or no longer active. Please use your full private link or contact '+support+'.',
 limit:'Too many requests. Please wait ten minutes before trying again.',
 ticket:'Please try again in a moment.',
 offline:'The list is unavailable right now. Please try again here in a moment.'
}
async function attempt(fn){
 if(busy)return
 busy=true
 const els=[...document.querySelectorAll('button:enabled,input:enabled,select:enabled')]
 els.forEach(b=>b.disabled=true)
 status('Please wait…')
 try{await fn()}catch(e){status(errors[e.message]||errors.offline,true)}
 finally{els.forEach(b=>b.disabled=false);busy=false}
}
function ticket(){
 pass=request(null,'?start=1').then(r=>({value:r.ticket,at:Date.now()})).catch(()=>null)
}
async function ready(){
 let t=await pass
 if(!t||Date.now()-t.at>3500000){ticket();t=await pass}
 if(!t)throw Error('offline')
 await new Promise(r=>setTimeout(r,Math.max(0,1650-(Date.now()-t.at))))
 return t.value
}
const idKey='castle-gate-stop'
let blocked=false
try{blocked=sessionStorage.getItem(idKey)==='1'}catch{}
if(top!==window){status('Open the interest list in a separate tab to continue.')}
else display(blocked?'blocked':'gate')
$('check').onsubmit=e=>{
 e.preventDefault()
 const yr=Number($('year').value),age=new Date().getFullYear()-yr
 $('year').value=''
 if(age<0||age>120)return status('Please check the year.',true)
 if(age<18){
  try{sessionStorage.setItem(idKey,'1')}catch{}
  display('blocked');return
 }
 if(manage)attempt(async()=>{
  if(!/^[0-9a-f]{64}$/.test(key))throw Error('link')
  const data=await request({action:'read',key})
  picks=new Map(data.items.map(i=>[i.id,i.qty]))
  editor(data)
 })
 else{
  ticket()
  key=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
  editor()
 }
}
function editor(data){
 if(manage){
  $('title').textContent='Manage your list'
  $('intro').textContent='Joined '+date(data.joined)+' · Expires '+date(data.expires)+'. Contact details are hidden. For changes to your email or phone, contact '+support+'.'
  $('contact').hidden=true
  for(const el of $('contact').querySelectorAll('input'))el.required=false
  $('save').textContent='Save my changes'
  $('leave').hidden=false
 }
 $('ask').hidden=true
 render();display('editor')
}
function render(){
 const n=total(picks)
 $('rows').innerHTML=Array.from(picks,([id,qty])=>{
 const name=catalog[id-1].name
 return '<div class="row"><div class="pick">'+name+'<button class="drop" aria-label="Remove '+name+'" data-drop="'+id+'">Remove</button></div>'+stepper(id,name,qty)+'</div>'
 }).join('')||'<p>Choose at least one design to save a list.</p>'
 $('units').textContent=n+' squish'+(n===1?'y':'ies')
 $('which').innerHTML=catalog.filter(d=>!picks.has(d.id)).map(d=>'<option value="'+d.id+'">'+d.name+' · '+(d.type==='friend'?'Castle Crew':'Lava League')+'</option>').join('')
 document.querySelector('.addrow').hidden=picks.size===catalog.length
}
$('add').onclick=()=>{
 const id=Number($('which').value)
 if(!busy&&id){picks.set(id,1);render()}
}
$('rows').onclick=e=>{
 const b=e.target.closest('button')
 if(!b||busy)return
 const id=Number(b.dataset.drop||b.parentElement.dataset.id)
 const n=b.dataset.drop?0:Math.min(99,picks.get(id)+Number(b.dataset.change))
 if(n)picks.set(id,n);else picks.delete(id)
 render()
 if(e.detail===0)(document.querySelector('[data-id="'+id+'"] [data-change="'+b.dataset.change+'"]:enabled')||$('which')).focus()
}
function phone(){
 const has=!!$('phone').value.trim()
 $('voiceRow').hidden=!has
 $('voice').required=has
 if(!has)$('voice').checked=false
}
$('phone').oninput=phone
$('phone').onchange=phone
$('join').onsubmit=e=>{
 e.preventDefault()
 if(!picks.size)return status('Add at least one design to save.',true)
 if(!manage){phone();if(!$('join').reportValidity())return}
 const data={action:'save',key,items:Array.from(picks,([id,qty])=>({id,qty})),adult:$('adult').checked}
 if(!manage)Object.assign(data,{name:$('person').value,email:$('email').value,phone:$('phone').value,voice:$('voice').checked,consent:$('adult').checked,website:$('website').value})
 attempt(async()=>{
  if(!manage)data.ticket=await ready()
  const saved=await request(data)
  $('join').reset()
  $('result').textContent=manage?'Changes saved':'You’re on the list'
  if($('receipt'))$('receipt').hidden=manage
  manage=true
  picks=new Map(saved.items.map(it=>[it.id,it.qty]))
  $('summary').textContent=Array.from(picks,([id,q])=>catalog[id-1].name+' × '+q).join('  ·  ')
  $('link').value=location.origin+location.pathname+'#manage='+key
  $('expiry').textContent='Your signup expires '+date(saved.expires)+'. Save your private link now. You’ll need it to change your list or leave.'
  $('copy').textContent='Copy private link'
  $('edit').onclick=()=>editor(saved)
  try{sessionStorage.removeItem('castle-store-picks-1')}catch{}
  history.replaceState(null,'',location.pathname);display('thanks')
 })
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='Link copied'}
 catch{$('link').select();$('copy').textContent='Select and copy the link above'}
}
$('leave').onclick=()=>{$('leave').hidden=true;$('ask').hidden=false;$('cancel').focus()}
$('cancel').onclick=()=>{$('leave').hidden=false;$('ask').hidden=true;$('leave').focus()}
$('remove').onclick=()=>attempt(async()=>{
 await request({action:'leave',key})
 key='';$('link').value='';picks.clear();$('rows').replaceChildren();$('summary').textContent=''
 display('gone')
})
// Avoid restoring a contact form or private key from the back-forward cache.
addEventListener('pagehide',()=>{$('join').reset();$('link').value='';key=''})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
