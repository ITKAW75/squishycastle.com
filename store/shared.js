export const api='https://wgkhaaqfmxrmdfllslth.supabase.co/functions/v1/collection'
const publicKey='sb_publishable_dW0NVqV67w4m8GtcUTUe7Q_eZkD1OYZ'
export const support='support@SquishyCastle.com'
export async function request(body=null,path=''){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),14000)
 try{
 const result=await fetch(api+path,{signal:abort.signal,headers:{apikey:publicKey,...(body?{'Content-Type':'application/json'}:{})},method:body?'POST':'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',body:body?JSON.stringify(body):undefined})
 const info=await result.json()
 if(!result.ok||info.error)throw new Error(info.error||'offline')
 return info
 }finally{clearTimeout(timeout)}
}
export const number=id=>String(id).padStart(3,'0')
export const readPicks=s=>{
 const out=new Map()
 for(const set of s.split(',').slice(0,44)){
  if(!/^\d{1,2}x\d{1,2}$/.test(set))continue
  const [id,qty]=set.split('x').map(Number)
  if(id>0&&id<=44&&qty>0&&qty<=99)out.set(id,qty)
 }
 return out
}
export const toPicks=map=>Array.from(map,([id,qty])=>id+'x'+qty).join(',')
export const joinUrl=map=>'grown-ups/#picks='+toPicks(map)
export const icon=(id,c='')=>'<svg aria-hidden="true" class="'+c+'"><use href="#'+id+'"/></svg>'
export const total=map=>Array.from(map.values()).reduce((a,b)=>a+b,0)
export const stepper=(id,name,q)=>'<div class="stepper" data-id="'+id+'"><button data-change="-1" aria-label="Decrease '+name+'">−</button><span class="qty">'+q+'</span><button data-change="1" aria-label="Increase '+name+'" '+(q===99?'disabled':'')+'>+</button></div>'
