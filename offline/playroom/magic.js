import './stamps.js'

const tau=Math.PI*2
const rand=(a,b)=>a+Math.random()*(b-a)
const limit=(n,a,b)=>Math.max(a,Math.min(b,n))
const rainbow=['#ff599b','#ffaa40','#ffdf33','#72dc65','#39c9ff','#9d74ff']
const art=new Map()
export function stamp(fx) {
  if (!art.has(fx)) art.set(fx,window.makeSquishyStamp(fx))
  return art.get(fx)
}

export function makeMagic(canvas,button,reduced){
  const c=canvas.getContext('2d')
  const bits=[]
  let scale=1,dirty=false
  const style=fx=>{
    if(/^(ice|mint|leaf|confetti|petal|cloud|heart|dream|bubble|axie|peach)$/.test(fx))return 'float'
    if(/^(wish|rainbow|spiral|moon|crystal|lily|shell)$/.test(fx))return 'orbit'
    if(/^(star|bolt|silver|gem|fire|sun|gold)$/.test(fx))return 'ray'
    return 'bounce'
  }
  function size(){
    scale=Math.min(devicePixelRatio||1,2,2200/Math.max(innerWidth,innerHeight))
    canvas.width=Math.round(canvas.clientWidth*scale)
    canvas.height=Math.round(canvas.clientHeight*scale)
    c.setTransform(scale,0,0,scale,0,0)
  }
  function burst(toy,power=1,drip=false,source=button){
    const box=source.getBoundingClientRect()
    const s=Math.min(box.width,box.height)
    const x=box.left+box.width/2,y=box.top+box.height*.52
    const kind=style(toy.fx),quiet=reduced.matches
    const many=quiet?5:drip?2:Math.round(15*power)
    const angle0=rand(-.18,.18)
    const radius=source===button?limit(s*.105,24,57):limit(s*.25,14,36)
    if(quiet) bits.length=0
    for(let i=0;i<many;i++){
      let angle=angle0+(i+.5)*tau/many
      if(kind==='bounce') angle=rand(-1.23,1.23)
      if(drip)angle=rand(-1.45,1.45)
      const hue=/^(wish|rainbow|confetti)$/.test(toy.fx)?rainbow[i%6]:toy.color
      const turn=i%2?1:-1
      const life=quiet?.6:rand(.95,1.48)
      const b={x,y,s,kind,quiet,hue,stamp:stamp(toy.fx),angle,turn,age:quiet?0:-rand(0,.085),
        life,speed:rand(.69,1.16)*Math.sqrt(power),rot:rand(-.35,.35),r:radius*rand(.72,1.32),phase:rand(0,tau),glint:false}
      bits.push(b)
      if(!quiet) {
        for(let n=0;n<(drip?1:2);n++){
          bits.push({...b,glint:true,speed:rand(.62,1.45),angle:angle+rand(-.17,.17),
            life:life*rand(.42,.86),r:radius*rand(.19,.48),rot:rand(-.7,.7)})
        }
      }
    }
    if(bits.length>128)bits.splice(0,bits.length-128)
  }
  function draw(dt){
    if(!dirty&&!bits.length)return false
    c.clearRect(0,0,canvas.width/scale,canvas.height/scale)
    dirty=!!bits.length
    for(let j=bits.length-1;j>=0;j--){
      const b=bits[j],t=(b.age+=dt)/b.life
      if(t>=1){bits.splice(j,1);continue}
      if(t<0)continue
      let a=b.angle
      let dist=.22+b.speed*(1-(1-t)**3)*.52
      if(b.quiet)dist=.438
      else if(b.kind==='orbit'){a+=t*1.83;dist=.25+(1-(1-t)**4)*(.26+b.speed*.073)}
      let dx=dist*Math.sin(a),dy=-dist*Math.cos(a)
      if(!b.quiet) {
        if(b.kind==='bounce'){
          dx=Math.sin(a)*(.19+t*b.speed*.66)
          dy=-Math.cos(a)*(.18+2.08*b.speed*t)+2.13*t*t
        }else if(b.kind==='float'){
          dx+=.061*Math.sin(8*t+b.phase)*t
          dy-=.3*t*t
        }else if(b.kind==='ray')dy+=.19*t*t
      }
      const px=b.x+dx*b.s,py=b.y+dy*b.s
      const opacity=limit((1-t)*3.35,0,1)*limit(t*14,0,1)
      const r=b.r*(.66+.46*Math.sin(Math.PI*t))*(b.quiet?.83:1)
      c.save()
      c.translate(px,py)
      c.globalAlpha=opacity
      if(b.glint){
        c.rotate(b.rot+.9*t)
        c.fillStyle=b.hue
        for(let pass=0;pass<2;pass++){
          const d=r*(pass?.44:.69)
          c.beginPath();c.moveTo(0,-d)
          c.quadraticCurveTo(.13*d,-.14*d,.8*d,0);c.quadraticCurveTo(.1*d,.13*d,0,d)
          c.quadraticCurveTo(-.13*d,.1*d,-.8*d,0);c.quadraticCurveTo(-.16*d,-.09*d,0,-d)
          c.fill();c.fillStyle='#fff'
        }
      }else{
        if(!b.quiet && (b.kind==='ray'||b.kind==='orbit')){
          c.save()
          c.rotate(a+(b.kind==='orbit'?1.15:0))
          const trail=c.createLinearGradient(0,0,0,1.75*r)
          trail.addColorStop(0,b.hue+'cb');trail.addColorStop(1,b.hue+'00')
          c.fillStyle=trail
          c.beginPath();c.moveTo(-r*.18,0);c.lineTo(0,r*1.75);c.lineTo(r*.18,0);c.closePath();c.fill()
          c.restore()
        }
        c.rotate(b.rot+(b.quiet?0:.31*Math.sin(5*t+b.phase)))
        c.drawImage(b.stamp,-r*.5,-r*.5,r,r)
      }
      c.restore()
    }
    return dirty
  }
  return {size,draw,burst,clear(){bits.length=0;draw(0)}}
}

// Short pitch bends with a restrained number of voices, even under fast repeated taps.
export function makeSounds(){
  let ac,gain,next=0
  function init(){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    if(!ac){
      ac=new Audio()
      gain=ac.createGain()
      gain.gain.value=.25
      gain.connect(ac.destination)
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{})
  }
  function play(toy,squeeze){
    if(!ac)return
    const now=ac.currentTime
    if(now<next)return
    next=now+(squeeze?.054:.11)
    const notes=[71,78,62,74,81,66,69,59,64,74,69,76,71,76,78,66,74,64,57,78,59,69,62,76,71,66,81,76,74,64,54,78]
    const note=notes[toy.id]-12
    function tone(midi,wait,length,curve,amount){
      const f=440*2**((midi-69)/12),t=now+.008+wait
      const o=ac.createOscillator(),env=ac.createGain()
      o.frequency.setValueAtTime(f*curve,t)
      o.frequency.exponentialRampToValueAtTime(f,t+.073)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(amount,t+.021)
      env.gain.exponentialRampToValueAtTime(.0001,t+length)
      o.connect(env).connect(gain)
      o.start(t);o.stop(t+length+.01)
    }
    if(squeeze) tone(44+toy.id%5,0,.24,1.48,.5)
    else{
      tone(note,0,.4,.56,.51)
      tone(note+[4,7,5,9][toy.id%4],.092,.38+.025*(toy.id%6),.9,.27)
      tone(note-12,.01,.25,1.48,.22)
    }
  }
  // A soft, short pickup/drop, through the same mute and volume controls.
  let nextPearl=0
  function pearl(drop=false){
    if(!ac||ac.currentTime<nextPearl)return
    const t=ac.currentTime+.006, o=ac.createOscillator(), e=ac.createGain()
    nextPearl=t+.14
    o.frequency.setValueAtTime(drop?350:206,t)
    o.frequency.exponentialRampToValueAtTime(drop?178:312,t+.12)
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.25,t+.024)
    e.gain.exponentialRampToValueAtTime(.0001,t+.24)
    o.connect(e);e.connect(gain);o.start(t);o.stop(t+.25)
  }
  return {init,play,pearl,quiet(value){if(ac)gain.gain.setTargetAtTime(value?0:.25,ac.currentTime,.015)}}
}
