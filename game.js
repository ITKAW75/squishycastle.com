'use strict'
const frames={"toys":[[2,13,296,273],[302,19,296,262],[611,2,278,296],[902,12,296,275],[2,319,296,261],[302,307,296,285],[602,332,296,236],[915,302,270,296],[2,610,296,279],[305,602,290,296],[602,620,296,260],[902,612,296,275],[2,905,296,289],[302,918,296,263],[602,911,296,277],[902,930,296,239],[2,14,258,233],[264,4,258,254],[526,11,258,239],[788,9,258,244],[2,270,258,246],[264,275,258,235],[526,265,258,256],[788,265,258,256],[2,545,258,219],[264,532,258,245],[526,532,258,245],[788,532,258,246],[2,809,258,216],[264,803,258,227],[526,806,258,222],[788,796,258,241]],"foes":[[2,21,264,226],[270,20,264,227],[538,36,264,196],[2,283,264,238],[270,284,264,235],[538,296,264,212],[15,2,221,248],[254,14,248,223],[520,2,219,248],[5,254,242,248],[254,266,248,224],[515,254,230,248]]}
// All voices share a D major pentatonic scale, so neighboring toys harmonize.
const SFX = (() => {
  let ctx, volume, reelVolume, timer, muted = false, paused = false;
  let beat = 0, nextBeat = 0, shot = 0;
  const last = Object.create(null);
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const ready = () => !!ctx && !muted && !paused && ctx.state === 'running';

  // Note, attack pitch ratio, overtone ratio & strength, decay, answering note.
  const toys = {
    pink:    [71, 0.72, 2,    0.21, 0.28, 74],
    frost:   [78, 1.02, 3.02, 0.28, 0.57, 81],
    fire:    [62, 1.62, 3,    0.35, 0.21, 69],
    gold:    [74, 1.00, 2.76, 0.30, 0.62, 69],
    glitter: [81, 0.95, 2.02, 0.25, 0.32, 86],
    leaf:    [66, 1.16, 4,    0.24, 0.25, 71],
    bubble:  [69, 0.44, 2,    0.13, 0.22, 76],
    storm:   [59, 1.32, 2.98, 0.39, 0.42, 66],
    moon:    [64, 0.99, 1.50, 0.31, 0.74, 71],
    berry:   [74, 0.63, 3,    0.19, 0.21, 71],
    sunny:   [69, 1.04, 2,    0.34, 0.45, 78],
    rainbow: [76, 0.82, 1.50, 0.24, 0.49, 81],
    pearl:   [71, 1.01, 3.52, 0.20, 0.64, 78],
    mint:    [76, 1.28, 4,    0.12, 0.26, 74],
    star:    [78, 0.91, 2.66, 0.29, 0.46, 86],
    dream:   [66, 0.96, 1.51, 0.34, 0.81, 74],
    blossom: [74, 0.92, 2.01, 0.18, 0.56, 78],
    honey:   [64, 0.84, 1.04, 0.37, 0.45, 69],
    cocoa:   [57, 1.14, 2,    0.33, 0.51, 64],
    vanilla: [78, 1.09, 3.5,  0.16, 0.29, 76],
    splash:  [59, 0.55, 1.50, 0.29, 0.70, 66],
    coral:   [69, 1.01, 2.51, 0.27, 0.68, 64],
    melon:   [62, 1.42, 4.01, 0.23, 0.30, 66],
    scoop:   [76, 1.00, 3.01, 0.26, 0.41, 69],
    marmalade: [71, 0.76, 2.04, 0.36, 0.47, 66],
    peach:   [66, 0.87, 2,    0.14, 0.36, 69],
    crystal: [81, 1.00, 2.69, 0.23, 0.77, 78],
    silver:  [76, 1.03, 3.85, 0.15, 0.52, 83],
    axolotl: [74, 0.48, 1.98, 0.16, 0.31, 81],
    narwhal: [64, 0.69, 2.5,  0.22, 0.78, 76],
    frog:    [54, 1.92, 3.01, 0.36, 0.27, 62],
    unicorn: [78, 0.81, 1.5,  0.31, 0.72, 83]
  };

  function voice(freq, level, t, length, bend = 1, attack = 0.012, output = volume) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.frequency.setValueAtTime(freq * bend, t);
    if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(length * 0.42, 0.086));
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.004, t + length);
    env.gain.linearRampToValueAtTime(0, t + length + 0.02);
    osc.connect(env);
    env.connect(output);
    osc.start(t);
    osc.stop(t + length + 0.025);
  }

  function toy(type, gesture) {
    if (!ready()) return;
    const firing = gesture === 'shoot', landing = gesture === 'place';
    if (!allow(gesture, firing ? 0.125 : 0.07)) return;
    const [note, bend, partial, strength, decay, reply] = toys[type] || toys.pink;
    const t = ctx.currentTime + 0.005;
    const freq = hz(firing && ++shot % 3 === 0 ? reply : note);
    const peak = firing ? 0.065 : 0.145;
    const len = decay * (firing ? 0.8 : 1.25);
    voice(freq, peak, t, len, bend);
    voice(freq * partial, peak * strength, t, len * 0.54, bend);
    if (!firing) {
      // A soft rubbery thunk under a placed toy and a matching two-note call.
      if (landing) voice(hz(note - 24), 0.18, t, 0.25, 1.78);
      voice(hz(reply), peak * 0.65, t + (landing ? 0.10 : 0.075), len, Math.sqrt(bend));
    }
  }

  function allow(event, gap) {
    if (!ready() || ctx.currentTime - (last[event] ?? -100) < gap) return false;
    last[event] = ctx.currentTime;
    return true;
  }

  function tune(notes, spacing, level = 0.14, decay = 0.65, bend = 1) {
    if (!ready()) return;
    const start = ctx.currentTime + 0.006;
    notes.forEach((note, i) => {
      const t = start + i * spacing;
      voice(hz(note), level, t, decay, bend);
      voice(hz(note + 12), level * 0.17, t, decay * 0.55, bend);
    });
  }

  let spinning = false, rolling = null, stopped = 0, wood;
  // Twelve overlapping wooden resonances with rounded attacks and silent ends.
  // The short seamless loop can coast down without ever producing a click.
  function makeRoll() {
    const rate = ctx.sampleRate, loop = ctx.createBuffer(1, Math.round(rate * 1.5), rate);
    const data = loop.getChannelData(0);
    const notes = [151, 167, 146, 157, 171, 144, 152, 161, 140, 158, 171, 147];
    notes.forEach((f, k) => {
      const start = Math.round(k * rate / 8);
      const size = 0.17 * rate;
      for (let i = 0; i < size; i++) {
        const t = i / rate, u = i / size, a = 2 * Math.PI * f * t;
        const env = Math.sin(Math.PI * u) ** 2 * Math.exp(-3.8 * u) * (k % 3 ? 3 : 3.8);
        data[(start + i) % data.length] += env * (Math.sin(a) + 0.22 * Math.sin(2.13 * a));
      }
    });
    return loop;
  }
  function hushRoll() {
    if (!rolling) return;
    const t = ctx.currentTime;
    rolling.level.gain.setTargetAtTime(0, t, 0.013);
    rolling.src.stop(t + 0.09);
    rolling = null;
  }
  function spinRoll(active, progress) {
    if (!spinning || (stopped & 4) || !active || !ready() || progress >= 1) {
      hushRoll();
      return;
    }
    const p = Math.max(0, progress), now = ctx.currentTime;
    const rate = 0.88 + 0.16 * Math.min(1, p * 8) - 0.28 * p ** 4;
    const gain = stopped & 2 ? 0.022 : stopped & 1 ? 0.037 : 0.058;
    if (!rolling) {
      const src = ctx.createBufferSource(), level = ctx.createGain();
      src.buffer = wood ??= makeRoll();
      src.loop = true;
      src.playbackRate.value = rate;
      level.gain.value = 0;
      src.connect(level);
      level.connect(reelVolume);
      src.start(now, 3 * p % wood.duration);
      rolling = {src, level};
    }
    rolling.src.playbackRate.setTargetAtTime(rate, now, 0.05);
    rolling.level.gain.setTargetAtTime(gain, now, 0.044);
  }
  function spinStart() {
    if (spinning) return;
    spinning = true;
    stopped = 0;
    spinRoll(true, 0);
  }
  function spinStop(index) {
    const bit = 1 << index;
    if (!spinning || (stopped & bit)) return;
    stopped |= bit;
    if (index === 2) hushRoll();
    if (!ready()) return;
    // Each drum settles with a small, descending rubbery plop.
    const t = ctx.currentTime + 0.003, f = hz([57, 54, 50][index]);
    voice(f, 0.104, t, 0.34, 1.28, 0.025, reelVolume);
    voice(f * 2, 0.018, t, 0.21, 1.12, 0.032, reelVolume);
  }
  function spinEnd(won) {
    hushRoll();
    if (!spinning) return;
    spinning = false;
    if (!won || !ready()) return;
    // Soft mallets on a low D major chord. Leave room for the final plop.
    const t = ctx.currentTime + 0.17;
    [50, 54, 57, 62].forEach((n, i) => {
      voice(hz(n), 0.066 - i * 0.005, t + i * 0.085, 0.80, 1, 0.041, reelVolume);
    });
    nextBeat = t + 0.97;
  }

  // A sparse music-box phrase with room for the toys to answer.
  const melody = [
    66, 0, 69, 71, 74, 0, 0, 0,   71, 0, 69, 0, 64, 0, 0, 0,
    62, 0, 66, 0, 69, 0, 71, 0,   66, 0, 64, 0, 62, 0, 0, 0,
     0, 0,  0,  0,  0, 0, 0, 0,   69, 0, 74, 0, 76, 0, 0, 0,
    74, 0, 71, 69, 66, 0, 64, 0,   62, 0,  0, 0,  0, 0, 0, 0
  ];
  const bass = [50, 52, 47, 50, 0, 45, 47, 50];
  function music() {
    if (!ready() || spinning) return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + 0.055;
    if (nextBeat > now + 0.18) return;
    const low = bass[beat >> 3], high = melody[beat];
    if (low && beat % 8 === 0) voice(hz(low), 0.065, nextBeat, 2.8, 1, 0.14);
    if (low && beat % 8 === 4) voice(hz(low + 7), 0.043, nextBeat, 1.8, 1, 0.09);
    if (high) {
      voice(hz(high), 0.046, nextBeat, 1.4, 1, 0.033);
      voice(hz(high) * 2.003, 0.006, nextBeat, 0.72);
    }
    beat = (beat + 1) % melody.length;
    nextBeat += 0.38;
    if (beat === 0) nextBeat += 6.08;
  }

  function mix() {
    if (!ctx) return;
    const quiet = paused || muted;
    volume.gain.setTargetAtTime(quiet ? 0 : 0.46, ctx.currentTime, 0.018);
    reelVolume.gain.setTargetAtTime(quiet ? 0 : 0.24, ctx.currentTime, 0.018);
    if (quiet) {
      hushRoll();
      clearInterval(timer);
      timer = null;
    } else if (timer == null) {
      nextBeat = ctx.currentTime + 0.44;
      timer = setInterval(music, 100);
    }
  }

  function compressorFor(threshold) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = threshold;
    compressor.knee.value = 10;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.18;
    return compressor;
  }

  function unlock() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        // Separate dynamics keep the reels from changing the music or toy sounds.
        const mixOut = ctx.createGain();
        mixOut.connect(ctx.destination);
        volume = ctx.createGain();
        volume.gain.value = 0;
        volume.connect(compressorFor(-18)).connect(mixOut);

        reelVolume = ctx.createGain();
        reelVolume.gain.value = 0;
        const warmth = ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.value = 610;
        warmth.Q.value = -3;
        const trim = ctx.createGain();
        trim.gain.value = 0.5;
        reelVolume.connect(warmth).connect(compressorFor(-28)).connect(trim).connect(mixOut);
        mix();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      clearInterval(timer);
      timer = null;
      ctx = null;
    }
  }

  return {
    unlock,
    spinStart, spinRoll, spinStop, spinEnd,
    mute(value) { muted = !!value; mix(); },
    pause(value) { paused = !!value; mix(); },
    select: type => toy(type, 'select'),
    place: type => toy(type, 'place'),
    shoot: type => toy(type, 'shoot'),
    pop() { if (allow('pop', 0.16)) tune([62], 0, 0.105, 0.20, 1.9); },
    pair() { if (allow('pair', 0.45)) tune([69, 74, 78], 0.095, 0.12, 0.74); },
    start() { tune([62, 66, 69, 74], 0.11); },
    hurt() { if (allow('hurt', 0.35)) tune([59, 54], 0.14, 0.155, 0.41, 1.2); },
    win() { tune([62, 66, 69, 71, 74, 78, 81], 0.14, 0.15, 1.04); },
    lose() { tune([69, 66, 64, 62], 0.25, 0.12, 0.92, 1.04); },
    reward() { tune([74, 78, 81, 86], 0.09, 0.11, 0.85); },
    tap() { if (allow('tap', 0.08)) tune([69], 0, 0.1, 0.15, 0.62); }
  };
})();

const W=1672, H=941, END=306, SAVE='squishy-castle-garden-v1'
const toys=[
 // sound, name, spell, color, tray shade, base damage, seconds per shot, reach, special
 ['pink','Rosie','Heart sparks','#ff549a','#ffd6e3',1.5,1.02,346,'heart'],
 ['frost','Frost','Slow snowflakes','#50cfff','#cbeeff',1.12,1.16,327,'ice'],
 ['fire','Ember','Fiery splashes','#ff7235','#ffdbc1',1.67,1.36,314,'fire'],
 ['gold','Goldie','Big golden stars','#ffbf0e','#ffefae',2.48,1.64,354,'gold'],
 ['glitter','Glimmer','Quick glitter','#b675ff','#edd6ff',.88,.6,312,'gem'],
 ['leaf','Sprout','Speedy leaves','#80d73f','#dcf8b4',1.23,.85,332,'leaf'],
 ['bubble','Bubbles','Bouncy bubbles','#35e0ec','#c6faf7',1.5,1.13,352,'bubble'],
 ['storm','Zippy','Jumping lightning','#ffbf12','#fff0a8',1.45,1.13,338,'bolt'],
 ['moon','Luna','Sleepy moons','#9e8aff','#e2d5ff',2.14,1.38,382,'moon'],
 ['berry','Berry','Double berries','#ff4760','#ffdbdf',1.19,1.04,342,'berry'],
 ['sunny','Sunny','Sun bursts','#ff9d21','#ffe6a7',2.2,1.34,340,'sun'],
 ['rainbow','Prism','Rainbow showers','#ff73cb','#ffe0f8',1.9,1.13,352,'rainbow'],
 ['pearl','Pearl','Pearl splashes','#ffabcb','#ffe2d7',2.65,1.64,364,'pearl'],
 ['mint','Minty','Dragon frost','#37cfac','#bcf7e0',1.53,1.04,345,'mint'],
 ['star','Twinkle','Shooting stars','#ffc21a','#fff2b0',2.3,1.22,366,'star'],
 ['dream','Puff','Sleepy clouds','#cca1ff','#ecdeff',1.58,.99,340,'cloud'],
 ['blossom','Petal','Flower showers','#ff87c4','#ffe2ef',1.68,1,365,'petal'],
 ['honey','Buzz','Honey drops','#ffb81a','#ffecb0',1.42,.87,354,'honey'],
 ['cocoa','Cocoa','Chocolate splashes','#cc7545','#f7d9bc',2.86,1.56,366,'cocoa'],
 ['vanilla','Swirl','Sprinkle twins','#ff99b7','#fff2d8',1.51,1.08,338,'confetti'],
 ['splash','Splash','Whale spouts','#46c7ff','#c0f6ff',2.48,1.26,368,'spray'],
 ['coral','Coral','Pearl ripples','#ff788c','#ffded6',2.69,1.38,385,'shell'],
 ['melon','Melon','Bouncing seeds','#7fc328','#e2ffb3',1.63,.88,355,'seed'],
 ['scoop','Scoop','Frosty cherries','#ff5077','#ffccdb',1.82,1.04,384,'cherry'],
 ['marmalade','Pip','Lucky paws','#ff802b','#ffdc9b',1.56,.76,345,'paw'],
 ['peach','Peach','Peach hearts','#ff9870','#ffdfd3',2.07,1.02,386,'peach'],
 ['crystal','Gem','Violet prisms','#b46eff','#e7d4ff',2.61,1.22,370,'crystal'],
 ['silver','Sterling','Silver beams','#86adff','#dbeaff',3.05,1.36,400,'silver'],
 ['axolotl','Axie','Bubble hearts','#ffa1d8','#ffdeed',2.51,1.16,393,'axie'],
 ['narwhal','Tide','Icy spirals','#16aaff','#cef2ff',2.66,1.26,390,'spiral'],
 ['frog','Hopper','Lily leaps','#71e83c','#d5ffab',1.92,.88,379,'lily'],
 ['unicorn','Wish','Rainbow comets','#ff7ad7','#f2d4ff',3.08,1.32,406,'wish']
].map(([key,name,magic,color,shade,dmg,rate,range,fx],id)=>({key,name,magic,color,shade,dmg,rate,range,fx,id}))
const bonds=[
 [1,2,'Frostfire','Slows a whole group','#80f5ff'],
 [0,4,'Glitter hearts','Hearts jump to a friend','#ff8bd2'],
 [3,5,'Golden bloom','Sends sparks faster','#fae834'],
 [6,7,'Bubble zap','Bubbles stun a group','#77f8ff'],
 [8,10,'Eclipse','Bigger, brighter hits','#e0aeff'],
 [9,13,'Berry burst','Three sparks at once','#ff80aa'],
 [12,15,'Pearl clouds','Pushes visitors back','#f6cbff'],
 [11,14,'Star shower','Splashes rainbow light','#ffda63'],
 [16,17,'Honey garden','Sticky flowers slow a group','#ffbb4b'],
 [18,19,'Cookie dough','Bounces to two more friends','#fda37e'],
 [20,21,'Tidal wave','Washes a group backwards','#4de6ff'],
 [22,23,'Melon ice','Freezes three visitors','#9bffb0'],
 [24,25,'Peach paws','Fires twice as fast','#ff9e5a'],
 [26,27,'Mirror magic','Beams reach across the lawn','#bca4ff'],
 [28,29,'Ocean hugs','A wave of sleeping bubbles','#91f0ff'],
 [30,31,'Wishing pond','Rainbow bursts jump twice','#ffd577']
].map(([a,b,name,desc,color],i)=>({a,b,name,desc,color,i}))
function buddy(id){
 const b=bonds.find(b=>b.a===id||b.b===id)
 return {id:id===b.a?b.b:b.a,b}
}
const species=[
 // health, speed, drawing size
 [1,92,103], [1.22,106,107], [1.64,75,112], [.86,126,92], [2.18,67,112], [8.8,70,174],
 [.94,145,104],[1.78,83,111],[7,86,163],[9,69,164],[12,57,176],[10.4,72,168]
]
const waves=[
 // layout, toughness, spawn interval, unlocks
 ['0020000',5.6,2.16,[6]],
 ['0010020010',7.6,1.84,[7]],
 ['102001320010',9.4,1.68,[8,10]],
 ['0301221301002',11.3,1.57,[9]],
 ['03102410302140',13.1,1.56,[13]],
 ['3301214040133120',14.8,1.51,[12,15]],
 ['01304213021400324',16.2,1.45,[11,14]],
 ['210320143012305',17.5,1.44,[]],
 // Blossom Bend
 ['60600126016026',10.3,1.55,[16]],
 ['70602167027106',11.7,1.52,[17]],
 ['360271306671406',13.2,1.43,[18]],
 ['17626034167621406',13.8,1.36,[19]],
 ['66012760321647608',13.9,1.33,[]],
 // Shell Shore
 ['730262076170603',12.8,1.43,[20]],
 ['2230716702447106',14.2,1.41,[21]],
 ['16417361362047106',15.1,1.38,[22]],
 ['770236610437142636',16.1,1.32,[23]],
 ['722130467176061709',16.4,1.27,[]],
 // Honey Hills
 ['4607331642261076',14.6,1.34,[24]],
 ['71260416637701244',16,1.32,[25]],
 ['067676432174361064',16.6,1.27,[26]],
 ['2667237141063472260',17.3,1.24,[27]],
 ['76040136672147160a',17.5,1.23,[]],
 // Starlight Pass
 ['367124710326617400',14.8,1.26,[28]],
 ['6614077332604121676',15.3,1.25,[29]],
 ['14664477306126703616',15.6,1.23,[30]],
 ['246071637424710267026',15.9,1.2,[31]],
 ['67031421667347021376b',16,1.18,[]]
]
const levels=['Rainbow Meadow','Blossom Bend','Shell Shore','Honey Hills','Starlight Pass']
const starts=[0,8,13,18,23,28]
const boss=id=>id===5||id>=8
const foeAt=ch=>parseInt(ch,16)
const levelOf=w=>starts.slice(1).findIndex(n=>n>w)
let stage=0, rosters={}
const firstPlots=[
 [604,491],[838,437],[1072,398],[1306,411],
 [370,714],[604,710],[838,693],[1072,633],[1306,640]
]
let plots=[]
function setStage(wave,team){
 g.wave=wave
 stage=levelOf(wave)
 const xy=stage?boards[stage].wide:firstPlots
 plots=xy.map(([x,y],i)=>({x,y,i,id:g.unlocked.includes(team?.[i])?team[i]:null,cd:0,press:0,cheer:0,stuck:0,bond:null,twin:false}))
 linkUp()
}
function moveStage(wave){
 const old=plots.map(p=>p.id)
 rosters[stage]=old
 setStage(wave,rosters[levelOf(wave)]||old)
}
function remount(){
 mountMap()
 if(ready)scheduleFit()
 setupPlots();renderTray();updateHud()
}
const path=[[236,506],[306,532],[407,566],[543,584],[650,581],[745,560],[835,529],[939,491],[1034,466],[1130,457],[1210,460],[1310,477],[1410,503],[1520,524],[1600,531],[1780,521]]
function road(x){
 let i=1
 while(i<path.length-1&&path[i][0]<x)i++
 const [x0,y0]=path[i-1], [x1,y1]=path[i]
 return y0+(x-x0)*(y1-y0)/(x1-x0)
}
const lim=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const dist=(a,b)=>{const p=physical(a),q=physical(b);return Math.hypot(p.x-q.x,p.y-q.y)}
let g={wave:0,cleared:0,phase:'ready',hearts:5,muted:false,unlocked:[0,1,2,3,4,5],tray:[0,1,2,3,4,5],pick:0,armed:false,help:true}
let age=0, waveTime=0, sent=0, seq=0, spawnAt=0, assist=0, castleHit=0, cheer=0, tapCd=0
let enemies=[],shots=[],bits=[],links=[],reward=[],modal='',notice=null,drag=null
function readGame(){
 let data
 try {data=JSON.parse(localStorage.getItem(SAVE))}catch{}
 if(data&&Number.isInteger(data.wave)&&data.wave>=0&&data.wave<waves.length&&Array.isArray(data.board)&&[9,11].includes(data.board.length)){
  g.wave=data.version?data.wave:(data.cleared===8?8:data.wave);rosters=data.rosters||{}
  g.cleared=lim(data.cleared|0,0,waves.length)
  g.unlocked=[0,1,2,3,4,5,...waves.slice(0,g.cleared).flatMap(w=>w[3])]
  if(Array.isArray(data.tray)&&new Set(data.tray).size===6&&data.tray.length===6&&data.tray.every(id=>g.unlocked.includes(id)))g.tray=data.tray
  g.muted=!!data.muted;g.help=!!data.help;g.pick=g.tray.includes(data.pick)?data.pick:g.tray[0]
  setStage(g.wave,data.board)
 }else setStage(0,[0,null,null,4,3,null,null,1,null])
 SFX.mute(g.muted)
 linkUp()
}
function save(){
 try{localStorage.setItem(SAVE,JSON.stringify({version:2,rosters,wave:g.wave,cleared:g.cleared,board:plots.map(p=>p.id),muted:g.muted,help:g.help,tray:g.tray,pick:g.pick}))}catch{}
}
function linkUp(){
 links=[]
 plots.forEach(p=>{p.bond=null;p.twin=false})
 for(const p of plots)if(p.id!==null)for(const q of plots){
  if(q.i<=p.i||q.id===null||dist(p,q)>(stage?304:286))continue
  if(p.id===q.id){p.twin=q.twin=true;continue}
  const match=buddy(p.id)
  if(q.id===match.id){
   links.push({p,q,b:match.b})
   p.bond=q.bond=match.b
  }
 }
}
function tell(title,color='#984fc5',duration=2,icons=[]){
 notice={title,color,left:duration,duration,icons}
}
function plant(plot,id,from=null){
 if(!plot||!g.unlocked.includes(id))return
 const old=plot.id
 if(from===plot||old===id){squeeze(plot);return}
 if(from){from.id=old;from.press=.48;from.stuck=0;from.cd=.28}
 plot.id=id;plot.cd=.24;plot.press=.56;plot.stuck=0;plot.cheer=.3
 linkUp()
 g.help=false;g.armed=false
 SFX.place(toys[id].key)
 spray(plot,38,toys[id].color,13,'spark')
 const bond=plot.bond||from?.bond
 if(bond){
  SFX.pair()
  tell(bond.name+'!',bond.color,2.1,[bond.a,bond.b])
  for(let p of plots)if(p.bond===bond){p.cheer=1.7;spray(p,62,bond.color,10,'spark')}
 }else if(plot.twin)tell('Twin power!',toys[id].color,1.55,[id,id])
 else notice=null
 save();renderTray()
}
function squeeze(p){
 if(p.id==null)return
 p.press=.5;p.stuck=0
 if(p.cheer<=0){p.cheer=1.15;p.cd=0}
 g.armed=false
 spray(p,60,toys[p.id].color,7,'spark')
 SFX.place(toys[p.id].key)
 renderTray()
}
function prepare(){
 g.phase='ready';Reel.reset();g.hearts=5;g.armed=false
 shots=[];enemies=[];bits=[];castleHit=0;notice=null;waveTime=0;sent=0
 plots.forEach(p=>{p.stuck=p.cd=p.cheer=p.press=0})
 remount();save()
}
function makeFoe(id,x,number){
 const [hp,speed,size]=species[id]
 const health=waves[g.wave][1]*hp*(1-.12*assist)
 return {id,lane:laneFor(number),n:++seq,x,y:road(x),hp:health,full:health,speed,size,tag:0,slow:0,stun:0,freeze:0,hit:0,pushed:0,curse:false}
}
function queueX(i){return stage?1390+((i*53)%152):[1350,1478,1606][i]}
function initialCount(){return stage?Math.max(3,stage+1):3}
// A Home Screen app already owns its viewport. In a regular mobile tab,
// the first Play tap can opt into fullscreen. Never force re-entry on exit.
const screenMode=(()=>{
 const root=document.documentElement
 const home=matchMedia('(display-mode: standalone)')
 const immersive=matchMedia('(display-mode: fullscreen)')
 const installed=()=>navigator.standalone===true||home.matches||immersive.matches
 const current=()=>document.fullscreenElement||document.webkitFullscreenElement
 const begin=root.requestFullscreen||root.webkitRequestFullscreen
 const end=document.exitFullscreen||document.webkitExitFullscreen
 const supported=()=>!!(begin&&end&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true))
 let used=false,pending=false,previous=false
 function sync(){
  const full=!!current()
  const button=panel.querySelector('[data-do="fullscreen"]')
  if(button){
   button.hidden=!full&&(installed()||!supported())
   button.textContent=full?'Exit full screen':'Full screen'
   button.disabled=pending
  }
  root.classList.toggle('ios-app',navigator.standalone===true)
  if(previous&&!full)interrupt()
  previous=full
  scheduleFit()
 }
 function interrupt(){
  drag=null;hover=-1;frameAt=0
  if(!modal&&ready&&g.phase==='play')showModal('pause')
 }
 async function toggle(manual=true){
  if(pending)return
  used=true
  const leave=!!current()
  if(!leave&&(installed()||!supported()))return
  pending=true
  try{
   if(leave)await end.call(document)
   else if(root.requestFullscreen)await begin.call(root,{navigationUI:'hide'})
   else await begin.call(root)
  }catch{
   // Fullscreen can be refused by a browser or an embedding page.
   if(manual)$('live').textContent='Full screen is unavailable in this browser. You can keep playing.'
  }finally{pending=false;sync()}
 }
 function start(){
  if(used)return
  used=true
  if(!current()&&!installed()&&(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0))toggle(false)
 }
 function init(){
  for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,sync)
  for(const m of [home,immersive])m.addEventListener?.('change',sync)
  window.addEventListener('pagehide',interrupt)
  window.addEventListener('blur',()=>{if(!pending)interrupt()})
  sync()
 }
 return {init,start,toggle,sync}
})()


function launch(){
 if(g.phase!=='ready'||modal)return
 screenMode.start()
 g.phase='play';Reel.reset();g.armed=false;g.help=false;notice=null
 const [pattern,hp,gap]=waves[g.wave]
 for(let i=0;i<initialCount();i++)enemies.push(makeFoe(foeAt(pattern[i]),queueX(i)-(stage===1&&i===0?180:0),i))
 sent=initialCount();spawnAt=gap*(stage?1.12:.86)
 SFX.start();updateHud();renderTray();save()
}
function finish(won){
 Reel.endWave(won)
 g.phase=won?'win':'lost'
 drag=null;notice=null
 reward=[];shots=[]
 if(won){
  SFX.win()
  reward=waves[g.wave][3].filter(id=>!g.unlocked.includes(id))
  g.unlocked.push(...reward)
  g.cleared=Math.max(g.cleared,g.wave+1)
  const final=g.wave===waves.length-1
  const next=final?0:g.wave+1
  const newStage=levelOf(next)!==stage
  if(newStage){moveStage(next);remount()}else g.wave=next
  assist=0
  if(reward.length){
   for(const id of reward){g.tray.pop();g.tray.unshift(id)}
   g.pick=reward[0]
  }
  save()
  showModal(final?'victory':newStage?'levelWin':'reward')
 }else{
  SFX.lose()
  assist=Math.min(4,assist+1)
  showModal('retry')
 }
}
function hurt(e,damage){
 if(e.hp<=0)return
 e.hp-=damage;e.hit=.235
 if(e.hp<=0){
  SFX.pop()
  spray(e,22,['#ff916b','#ffefdc','#54f1ac','#df80ff','#ffad48','#ffcb38','#ffe8f2','#ff9a9a'][e.id]||'#ffd42e',boss(e.id)?27:10,'puff')
 }
}
function closest(e,limit){
 return enemies.filter(f=>f!==e&&f.hp>0&&dist(e,f)<limit).sort((a,b)=>dist(e,a)-dist(e,b))[0]
}
function send(p,e,scale=1){
 const t=toys[p.id], x=p.x,y=p.y-65
 const end=physical(e), length=Math.hypot(end.x-x,end.y-34-y)
 shots.push({t,e,p,x,y,sx:x,sy:y,progress:0,life:length/850+.086,dmg:t.dmg*scale*(p.twin?1.15:1)*(p.bond?1.22:1),bond:p.bond?.i,trail:0})
}
function cast(p){
 const t=toys[p.id], bond=p.bond?.i
 const targets=enemies.filter(e=>e.hp>0&&e.x<W+28&&dist(p,e)<(bond===13?630:t.range)).sort((a,b)=>a.x-b.x)
 if(!targets.length)return
 p.cd=t.rate*(bond===2?.62:bond===12?.5:1)*(p.cheer>0?.65:1)/Reel.multiplier(p)
 p.press=.32
 const howMany=bond===5||bond===11?3:([9,11,19,28].includes(p.id)?2:1)
 for(let i=0;i<Math.min(howMany,targets.length);i++)send(p,targets[i],i===0?1:.78)
 SFX.shoot(t.key)
}
function hitShot(s){
 let {e,t,dmg,bond:b}=s
 if(e.hp<=0){e=closest(e,128);if(!e)return}
 const f=t.fx
 if(b===4)dmg*=1.65
 if(['honey','cherry','spiral'].includes(f)||b===8)e.slow=1.7
 if(b===11)e.stun=Math.max(e.stun,.6)
 if(b===13)dmg*=1.14
 if(['axie','seed'].includes(f))e.stun=Math.max(e.stun,.23)
 if(f==='ice'||f==='mint'||b===0)e.slow=Math.max(e.slow,1.85)
 if(f==='moon'||f==='cloud'||f==='bubble') e.stun=Math.max(e.stun,.29)
 if(b===3)e.stun=Math.max(e.stun,.48)
 if(b===6&&e.pushed<=0){e.x=Math.min(W,e.x+44);e.pushed=1.15}
 hurt(e,dmg)
 spray(e,28,t.color,4,'spark')
 if(['fire','sun','pearl','petal','cocoa','spray','shell','crystal','wish'].includes(f)||[0,3,7,8,10,14,15].includes(b)){
  const radius=b===7||b===14?188:b===0||b===10||b===15?145:114
  shock(e,b===0?'#b0faff':t.color,radius)
  for(const k of enemies)if(k!==e&&k.hp>0&&dist(e,k)<radius){
   hurt(k,dmg*(b===7?.77:.49))
   if(b===0||b===8)k.slow=1.68
   if(b===3)k.stun=Math.max(k.stun,.37)
  }
 }
 if(b===10||b===14)for(const k of enemies)if(dist(e,k)<173&&k.hp>0){
  if(b===14)k.stun=Math.max(k.stun,.56)
  else if(k.pushed<=0){k.x=Math.min(W,k.x+62);k.pushed=1.25}
 }
 if(b===9||b===15){
  let next=e
  for(const k of enemies.filter(k=>k!==e&&k.hp>0&&dist(e,k)<260).slice(0,2)){
   ray(next,k,t.color);hurt(k,dmg*.66);next=k
  }
 }else if(f==='bolt'||f==='lily'||f==='silver'||b===1){
  const other=closest(e,222)
  if(other){ray(e,other,t.color);hurt(other,dmg*.68)}
 }
}
function tapEnemy(e){
 if(tapCd>0||e.hp<=0)return
 tapCd=.22
 SFX.tap();hurt(e,1.8)
 spray(e,42,'#fff6a8',6,'spark')
}
function step(dt){
 if(modal)return
 age+=dt;castleHit-=dt;cheer-=dt;tapCd-=dt
 if(notice&&(notice.left-=dt)<=0)notice=null
 for(const p of plots){p.press-=dt;p.cheer-=dt;p.stuck-=dt;p.cd-=dt}
 moveBits(dt)
 if(g.phase!=='play')return
 waveTime+=dt;Reel.update(dt)
 const [pattern,hp,gap]=waves[g.wave]
 if(sent<pattern.length&&waveTime>=spawnAt){
  const id=foeAt(pattern[sent++])
  enemies.push(makeFoe(id,1744,sent-1))
  spawnAt+=gap*(id===4?1.22:1)
 }
 for(const e of enemies){
  e.hit-=dt;e.slow-=dt;e.stun-=dt;e.pushed-=dt
  if(e.hp<=0)continue
  const hop=(e.id===6||e.id===8)?1+.33*Math.sin(waveTime*6+e.n):1
  const move=e.stun>0||Reel.frozen()?0:(e.slow>0?.53:1)*hop
  e.x-=e.speed*move*dt;e.y=road(e.x)
  if((e.id===3||e.id===4||e.id===11)&&!e.curse&&e.x<1220){
   e.curse=true
   const p=plots.filter(p=>p.id!==null&&p.stuck<=0).sort((a,b)=>dist(e,a)-dist(e,b))[0]
   if(p&&dist(e,p)<330){p.stuck=2.2;ray(e,p,'#b891ff')}
  }
  if(e.x<=END){
    g.hearts=Math.max(0,g.hearts-(boss(e.id)?3:1));e.hp=0;castleHit=.65
    spray(null,0,'#ff7294',11,'heart');SFX.hurt();updateHud()
    if(!g.hearts){finish(false);return}
  }
 }
 for(const p of plots)if(p.id!==null&&p.stuck<=0&&p.cd<=0)cast(p)
 for(const s of shots){
   s.progress+=dt/s.life;s.trail-=dt
   const r=Math.min(1,s.progress)
   s.x=s.sx+(s.e.x-s.sx)*r
   s.y=s.sy+(s.e.y-32-s.sy)*r-64*Math.sin(Math.PI*r)
   if(s.trail<=0){s.trail=.045;trail(s)}
   if(r>=1)hitShot(s)
 }
 shots=shots.filter(s=>s.progress<1)
 enemies=enemies.filter(e=>e.hp>0)
 if(sent===pattern.length&&!enemies.length){
  if(g.phase==='play'){Reel.endWave(true);g.phase='cheering';cheer=.86;SFX.pair();shots=[]}
 }
}
function tick(dt){
 step(dt)
 if(!modal&&g.phase==='cheering'&&cheer<=0)finish(true)
}

// Distances along each lane are normalized so changing orientation never changes combat.
const boards=[null]
const gate=[394,580], rear=[549,380], front=[474,439], side=[680,389]
const baseWide=[[666,448],[893,441],[1118,455],[1354,440],[430,712],[660,698],[889,694],[1118,685],[1354,695],[1551,675],[1553,441]]
const baseTall=[[584,627],[576,800],[590,991],[577,1190],[159,512],[167,673],[160,848],[145,1028],[145,1206],[858,1176],[855,716]]
const a=[gate,[462,614],[648,602],[826,520],[1050,523],[1220,577],[1427,560],[1676,475]]
const b=[rear,[664,313],[892,279],[1106,326],[1310,293],[1520,294],[1677,336]]
const c=[gate,[525,624],[694,626],[930,595],[1176,627],[1390,609],[1680,620]]
const d=[rear,[698,385],[889,471],[1095,491],[1325,414],[1522,463],[1680,476]]
const e=[gate,[500,620],[675,562],[847,478],[1015,499],[1142,600],[1346,625],[1680,614]]
const f=[rear,[670,306],[862,291],[1017,376],[1102,489],[1313,510],[1504,415],[1680,343]]
const h=[gate,[488,623],[658,636],[845,615],[1028,661],[1145,742],[1400,731],[1650,670]]
const v1=[front,[444,500],[361,570],[312,745],[329,967],[351,1119],[325,1398]]
const v2=[side,[744,500],[701,697],[704,886],[763,1067],[690,1398]]
const v3=[front,[499,531],[509,686],[457,879],[501,1030],[483,1398]]
const v4=[[265,386],[212,491],[293,604],[293,805],[178,904],[89,1120],[80,1398]]
const v5=[side,[767,503],[770,697],[694,936],[787,1195],[886,1398]]
boards.push(
 {wide:[[670,468],[881,433],[1102,456],[1331,432],[402,704],[676,707],[897,708],[1120,708],[1348,704],[1551,671],[1554,433]],
  tall:[[577,636],[564,820],[551,996],[536,1191],[154,509],[148,674],[153,858],[152,1044],[144,1224],[848,1211],[848,727]],
  lanes:[a,b],vertical:[v1,v2],tone:'rgba(255,165,187,.035)'},
 {wide:[[667,265],[904,396],[1078,430],[1288,398],[414,708],[659,534],[834,555],[1006,707],[1245,558],[1429,546],[1550,408]],
  tall:[[614,659],[600,836],[616,1008],[613,1198],[145,515],[151,688],[138,875],[145,1049],[133,1218],[846,1199],[849,689]],
  lanes:[c,b,d],vertical:[v1,v2,v3],tone:'rgba(39,193,246,.13)'},
 {wide:[[651,463],[860,413],[1141,435],[1316,442],[385,708],[593,710],[828,707],[949,580],[1188,704],[1446,566],[1475,381]],
  tall:[[600,679],[587,842],[597,1023],[598,1196],[215,683],[404,751],[417,1030],[243,1056],[251,1221],[844,1206],[847,704]],
  lanes:[e,b,f,h],vertical:[v1,v2,v3,v4],tone:'rgba(255,141,45,.15)'},
 {wide:[[656,494],[868,401],[1099,274],[1213,402],[456,711],[734,711],[871,573],[1034,620],[1236,709],[1478,563],[1443,385]],
  tall:[[598,649],[631,854],[595,1010],[608,1187],[213,671],[416,706],[385,866],[237,1019],[250,1185],[845,1113],[849,783]],
  lanes:[e,b,f,h,d],vertical:[v1,[[673,374],[746,505],[707,642],[537,803],[420,947],[441,1168],[512,1400]],v3,v4,v5],tone:'rgba(85,57,187,.24)'}
)
function mirrored(){return stage===2||stage===4}
function flipPt(a){return mirrored()?[W-a[0],a[1]]:a}
function laneFor(i){return stage?(i+g.wave-starts[stage])%(stage+1):0}
// Build a constant-speed lookup for each smooth path.
function samplePath(pts){
 const samples=[{x:pts[0][0],y:pts[0][1],len:0}]
 for(let i=0;i<pts.length-1;i++){
  const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c
  for(let j=1;j<=40;j++){
   const t=j/40
   function value(k){
    const m=(c[k]-a[k])*.5,n=(d[k]-b[k])*.5
    return (2*t**3-3*t*t+1)*b[k]+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*c[k]+(t**3-t*t)*n
   }
   const x=value(0),y=value(1),last=samples.at(-1)
   samples.push({x,y,len:last.len+Math.hypot(x-last.x,y-last.y)})
  }
 }
 let idx=1
 return Array.from({length:501},(_,i)=>{
  const target=samples.at(-1).len*i/500
  while(samples[idx].len<target&&idx<samples.length-1)idx++
  const l=samples[idx-1],r=samples[idx],v=(target-l.len)/(r.len-l.len)
  return {x:l.x+(r.x-l.x)*v,y:l.y+(r.y-l.y)*v}
 })
}
for(const map of boards.slice(1)){
 map.L=map.lanes.map(samplePath)
 map.P=map.vertical.map(samplePath)
}
function travel(obj,portrait){
 const path=(portrait?boards[stage].P:boards[stage].L)[obj.lane??0]
 const index=Math.max(0,(obj.x-END)*500/(W-END))
 const i=Math.min(499,index|0),k=index-i,a=path[i],b=path[i+1]
 return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}
}
function physical(obj){
 return !stage||obj.i!=null||obj.lane==null?obj:travel(obj,false)
}
function displayOnMap(obj){
 if(obj.i!=null){
  const [x,y]=vertical?boards[stage].tall[obj.i]:flipPt([obj.x,obj.y])
  return {...obj,x,y}
 }
 const {x,y}=travel(obj,vertical)
 return {...obj,x:mirrored()&&!vertical?W-x:x,y}
}
function mountMap(){
 const el=$('routes')
 field.dataset.level=stage+1
 el.hidden=!stage
 if(!stage)return
 const map=boards[stage], paths=vertical?map.P:map.L
 const width=vertical?56:stage>=3?46:52
 const mirroredMap=mirrored()&&!vertical
 // The roads continue beyond the first enemy spawn location.
 const out=vertical?0:Math.round(W*.76)
 el.width=viewW+out;el.height=viewH+(vertical?H:0)
 el.style.width=el.width/viewW*100+'%'
 el.style.height=el.height/viewH*100+'%'
 el.style.left=mirroredMap?-out/viewW*100+'%':'0'
 el.style.pointerEvents='none'
 const c=el.getContext('2d')
 if(mirroredMap){c.translate(el.width,0);c.scale(-1,1)}
 c.save();c.lineJoin='round';c.lineCap='round'
 let seed=713*stage
 function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Layer the outer grass, shaded bank and warm pebble path across all joins.
 const track=new Path2D()
 for(const path of paths){
  const head=path[0]
  if(vertical){
   if(head.x===474){track.moveTo(474,420);track.lineTo(474,456)}
   else if(head.x>500){track.moveTo(606,377);track.lineTo(683,390)}
   else{track.moveTo(320,373);track.lineTo(263,385)}
  }else if(head.x===394){track.moveTo(394,555);track.lineTo(394,590)}
  else {track.moveTo(504,387);track.lineTo(552,381)}
  for(let i=1;i<=500;i+=2)track.lineTo(path[i].x,path[i].y)
  const end=path.at(-1)
  if(vertical)track.lineTo(end.x,el.height+10);else track.lineTo(el.width+10,end.y)
 }
 // Clip each path to the castle wall, so a side lane disappears behind its garden.
 const edge=vertical?'M260 329 L264 371 L261 381 L248 397 L256 419 L290 437 L357 451 L417 444 L469 441 L532 443 L580 450 L650 437 L681 420 L682 402 L657 382 L646 341 Z':'M177 374 L575 296 L491 353 L533 363 L545 382 L563 410 L554 441 L554 500 L586 542 L509 573 L448 575 L351 583 L289 601 L180 579 Z'
 const outer=new Path2D(edge);outer.rect(-50,-50,el.width+100,el.height+100);c.clip(outer,'evenodd')
 for(const [extra,color] of [[9,'#728a3233'],[5,'#a4914166'],[1,'#e7a973'],[0,'#ffcf99'],[-9,'#ffdaa6']]){
  c.lineWidth=width+extra;c.strokeStyle=color;c.stroke(track)
 }
 for(const path of paths){
  for(let t=0;t<390;t++){
   const j=6+Math.floor(r()*486),{x,y}=path[j]
   c.fillStyle=r()>.5?'#fff5ca55':'#d9914a20';c.beginPath()
   c.ellipse(x+38*r()-19,y+38*r()-19,1+r()*3,1+r()*2,0,0,tau);c.fill()
  }
  for(let j=38;j<483;j+=65+Math.floor(40*r())){
   const {x,y}=path[j],size=6+8*r()
   for(let k=0;k<3;k++){
    c.beginPath();c.ellipse(x,y-k,size,size*.56,-.18,0,tau)
    c.fillStyle=['#c1845288','#e7ac81','#ffecd4'][k];c.fill()
   }
  }
 }
 c.restore();c.globalCompositeOperation='source-atop';c.fillStyle=map.tone;c.fillRect(0,0,el.width,el.height)
}
function gardenMagic(){
 const [cx,cy]=vertical?front:flipPt(gate)
 const [vx,vy]=vertical?[791,116]:flipPt([1391,108])
 for(let j=0;j<7;j++){
  const t=(fxTime*.53+j/7)%1
  ctx.globalAlpha=(1-t)*.76;disk(vx+Math.sin(j*2)*t*65,vy-188*t*(1-t),4,'#ffb544')
 }
 ctx.globalAlpha=1
 for(let j=0;j<28;j++){
  const q=fxTime*(.047+.02*(j%3))+j*.392
  const x=(viewW*(j*.61803%1)+70*sin(q*3.4)+90)%viewW,y=(q%1)*(vertical?1370:755)
  const k=(sin(q*6.28-1.57)+1)*.5
  ctx.globalAlpha=.85*k
  if(stage===1||stage===3){
   ctx.save();ctx.translate(x,y);ctx.rotate(q*6);oval(0,0,5,10,stage===1?'#ffe3f2':'#ffe181');ctx.restore()
  }else{glow(x,y,18,stage===4?'#ffdd96':'#e0ffff',.72);shine(x,y,9*k,'#fff')}
 }
 ctx.globalAlpha=1
 if(castleHit>0)glow(cx,cy-60,202,'#ff87a7',castleHit)
 if(cheer>0){glow(cx,cy-65,210,'#ffe69a',cheer*.63);shine(cx,cy-38,33*cheer,'#fff')}
}

const $=id=>document.getElementById(id), ctx=$('scene').getContext('2d')
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos, rand=Math.random
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?.25:1
// Keep the simulation in the same coordinates as the wide map on both screens.
let vertical=false, viewW=W, viewH=H
const tallPlots=[[570,710],[717,866],[757,1048],[584,1223],[191,531],[144,716],[279,865],[304,1058],[141,1223]]
const tallRoad=[[466,470],[509,479],[538,468],[575,423],[608,382],[655,349],[689,340],[732,358],[779,410],[825,475],[880,537],[930,567],[981,574],[1030,551],[1090,493],[1154,421],[1212,378],[1270,358],[1320,361],[1405,407],[1510,463]]
function actor(obj){
 if(stage)return displayOnMap(obj)
 if(!vertical)return obj
 if(obj.i!=null){
  const [x,y]=tallPlots[obj.i]
  return {...obj,x,y}
 }
 const y=473+(obj.x-END)*.634
 let i=1
 while(i<tallRoad.length-1&&tallRoad[i][0]<y)i++
 const [a,u]=tallRoad[i-1],[b,v]=tallRoad[i]
 return {...obj,x:u+(v-u)*(y-a)/(b-a),y}
}
function mappedShot(s){
 if(!stage&&!vertical)return s
 const a=actor(s.p),b=actor(s.e),r=Math.min(1,s.progress)
 return {...s,x:a.x+(b.x-a.x)*r,y:a.y-65+(b.y+33-a.y)*r-sin(Math.PI*r)*60}
}
function spray(obj,d,c,n,k){
 const a=obj?actor(obj):stage&&!vertical?{x:flipPt(gate)[0],y:531}:vertical?{x:473,y:426}:{x:300,y:463}
 burst(a.x,a.y-d,c,n,k)
}
function shock(e,c,r){const a=actor(e);ring(a.x,a.y-20,c,r)}
let margin=0,pixel=1,aspect=1,hover=-1,fxTime=0
function pathOval(x,y,rx,ry){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau)
}
function oval(x,y,rx,ry,c){pathOval(x,y,rx,ry);ctx.fillStyle=c;ctx.fill()}
function disk(x,y,r,c){oval(x,y,r,r,c)}
function line(c,w,x1,y1,x2,y2){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath()
 ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
}
function shine(x,y,r,color,a=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(a)
 ctx.beginPath();ctx.moveTo(0,-r*1.18)
 for(let i=0;i<4;i++){
  ctx.quadraticCurveTo(.1*r,-.1*r,(i%2?1.18:.88)*r,0)
  ctx.rotate(tau/4)
 }
 ctx.fillStyle=color;ctx.fill();ctx.restore()
}
function glow(x,y,r,c,strength=1){
 const fill=ctx.createRadialGradient(x,y,0,x,y,r)
 fill.addColorStop(0,c);fill.addColorStop(1,c+'00')
 ctx.save();ctx.globalAlpha*=strength;disk(x,y,r,fill);ctx.restore()
}
function heart(x,y,r,c){
 ctx.beginPath()
 ctx.moveTo(x,y+r)
 ctx.bezierCurveTo(x-2.2*r,y-.4*r,x-.6*r,y-1.58*r,x,y-.68*r)
 ctx.bezierCurveTo(x+.6*r,y-1.58*r,x+2.2*r,y-.4*r,x,y+r)
 ctx.fillStyle=c;ctx.fill()
}
function star(x,y,r,c,a=0){
 ctx.beginPath()
 for(let i=0;i<10;i++){
  const ang=a+tau*i/10, d=(i%2?.54:1)*r
  ctx.lineTo(x+sin(ang)*d,y-cos(ang)*d)
 }
 ctx.closePath();ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=r*.18;ctx.lineJoin='round';ctx.stroke();ctx.fill()
}
function flake(x,y,r,c){
 for(let i=0;i<6;i++){
  let a=i*tau/6,u=cos(a),v=sin(a)
  line(c,r*.21,x,y,x+u*r,y+v*r)
  for(const k of [-1,1])line(c,r*.14,x+.5*u*r,y+.5*v*r,x+(.78*u+k*.25*v)*r,y+(.78*v-k*.25*u)*r)
 }
}
function sprite(c,type,id,x,y,size,sx=1,sy=1,a=0){
 const [l,t,w,h]=frames[type][id], m=size/Math.max(w,h)
 c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy)
 c.drawImage(type==='toys'?$(id<16?'toySheet':'newToys'):$(id<6?'foeSheet':'newFoes'),l,t,w,h,-w*m/2,-h*m,w*m,h*m)
 c.restore()
}
function shadow(x,y,r,amount=.33){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.27)
 const sh=ctx.createRadialGradient(0,0,1,0,0,r)
 sh.addColorStop(0,'rgba(65,47,33,'+amount+')')
 sh.addColorStop(.59,'rgba(65,47,33,'+amount*.65+')')
 sh.addColorStop(1,'rgba(64,40,33,0)')
 disk(0,0,r,sh);ctx.restore()
}
function drawPad(p,over){
 const {x,y}=actor(p)
 const pulse=.5+.5*sin(fxTime*2.55+p.i*.54)
 const s=(over?1.15:1)*(vertical?1.1:1)
 ctx.save();ctx.translate(x,y-6);ctx.scale(s*Math.sqrt(aspect),s/Math.sqrt(aspect))
 const glowUp=over||drag||g.armed
 const pairHere=(g.armed||drag?.moving)&&plots.some(q=>q!==drag?.from&&q.id===buddy(drag?.id??g.pick).id&&dist(p,q)<=(stage?304:286))
 if(glowUp)glow(0,-3,77,'#fffcb2',.58+pulse*.25)
 oval(0,6,65,29,'#5787235e')
 oval(0,0,64,30,over?'#ffe08b':'#a0d64a')
 oval(0,-1,61,27,glowUp?'#cdf286':'#b4df5f')
 oval(0,0,53,22,over?'#fffdb4':'#91c33b')
 pathOval(0,-1,61,28)
 ctx.lineWidth=5;ctx.setLineDash([12,10]);ctx.lineCap='round';ctx.strokeStyle=glowUp?'#ffffff':'#ffffed'
 ctx.stroke();ctx.setLineDash([])
 const lift=pulse*3-7
 for(let i=0;i<2;i++){
  let c=i?'#fffff9':'#61962f', cy=lift+(1-i)*4
  line(c,11,-17,cy,17,cy);line(c,11,0,cy-16,0,cy+16)
 }
 if(glowUp){shine(-52,6,6+pulse*3,'#fff');shine(50,-21,11-pulse*4,'#fff')}
 if(pairHere){heart(46,-26,15,'#fff');heart(46,-26,12,'#ff6998');shine(41,-31,4,'#fff')}
 ctx.restore()
}
function drawToy(p,over){
 const {x,y,id,i}=actor(p),t=toys[id]
 const an=fxTime*2.65+i*1.96
 const held=drag?.from===p&&!drag.moving
 const press=held?.185:p.press<=0?0:Math.sin(p.press*17)*Math.min(1,p.press*4)*.13
 const bounce=sin(an)*.022
 const lifted=over&&!drag?5:0
 const h=y-lifted-3
 const factor=(stage?(vertical?123:116):vertical?139:(i>=4?141:134))/Math.sqrt(aspect)*(over?1.055:1)*(p.twin?1.045:1)
 shadow(x+4,y-1,factor*.65,.44)
 if(p.bond||p.cheer>0||over){
  const c=p.bond?.color||t.color
  glow(x,h-45,118,c,.74)
  ctx.save()
  if(p.bond){ctx.shadowBlur=18*pixel;ctx.shadowColor=c}
  pathOval(x,h-6,factor*.5*aspect,19)
  ctx.lineWidth=6;ctx.strokeStyle=c;ctx.stroke()
  ctx.strokeStyle='#ffffe3';ctx.lineWidth=2;ctx.stroke()
  ctx.restore()
 }
 if(drag?.from===p&&drag.moving)ctx.globalAlpha=.4
 sprite(ctx,'toys',id,x,h,factor,(1+press-bounce)*aspect,1-press+bounce,.028*sin(an*.74))
 ctx.globalAlpha=1
 if(p.stuck>0){bubble(x,h-52,78,'#c095fa');return}
 for(let j=0;j<(p.bond?6:3);j++){
  const phase=an*.79+j*2.3
  const radius=(j?8:13)*Math.max(0,sin(phase))
  if(radius<1)continue
  const px=x+((j%2?-1:1)*(.28+.19*sin(j+an*.19)))*factor*aspect
  const py=h-factor*(.55+.28*cos(j+1.33+an*.25))
  glow(px,py,radius*1.7,p.bond?.color||'#fff5a8',.83)
  shine(px,py,radius,'#fff',.05*sin(phase))
 }
}
function drawBond({p,q,b}){
 p=actor(p);q=actor(q)
 const y1=p.y-38,y2=q.y-38
 ctx.save()
 ctx.shadowBlur=10*pixel;ctx.shadowColor=b.color
 for(let k=0;k<2;k++){
  ctx.beginPath();ctx.moveTo(p.x,y1)
  ctx.quadraticCurveTo((p.x+q.x)/2,(y1+y2)/2+35,q.x,y2)
  ctx.strokeStyle=k?'#ffffe9':b.color;ctx.lineWidth=k?3:8;ctx.stroke()
 }
 ctx.restore()
 for(let i=0;i<3;i++){
  const a=(fxTime*.31+i/3)%1
  shine(p.x+(q.x-p.x)*a,y1+(y2-y1)*a+70*a*(1-a),8,'#fff')
 }
}
function drawEnemy(e,wait=false){
 e=actor(e)
 const {x,id}=e,y=e.y+17,size=e.size*(stage?.89:1)/Math.sqrt(aspect)
 const w=fxTime*(wait?3.5:8.1)+e.n*3.3
 const skip=Math.max(0,sin(w))*motion*(wait?4:id===6||id===8?31:11)
 const recoil=e.hit>0?.115*sin(13.36*e.hit):0
 const sway=.033*sin(w)
 shadow(x+4,y,size*.61,.38)
 if(e.slow>0||e.stun>0){
  glow(x,y-27,size*.7,e.stun>0?'#fff4ac':'#99edff')
  if(e.stun>0)star(x+sin(w)*18,y-size*.9,15,'#ffd029',w)
  else flake(x-36,y-16,16,'#0fc5f4')
 }
 sprite(ctx,'foes',id,x,y-skip,size,(mirrored()&&!vertical?-1:1)*aspect*(1-.02*sin(w)+recoil),1+.03*sin(w)-recoil,sway+recoil)
 if(boss(id)&&e.hp<e.full){
  oval(x,y+12,58,8,'#ac4c3b')
  line('#8f3457',14,x-53,y+12,x+53,y+12);line('#ffe2a1',8,x-53,y+12,x-53+106*e.hp/e.full,y+12)
 }
}
function bubble(x,y,r,c){
 oval(x,y,r,r,c+'44');ctx.lineWidth=3;ctx.strokeStyle=c;ctx.stroke()
 ctx.beginPath();ctx.arc(x,y,r*.81,3.64,4.28);ctx.strokeStyle='white';ctx.lineCap='round';ctx.lineWidth=r*.14;ctx.stroke()
 disk(x+r*.48,y+r*.64,r*.07,'#fff')
}
function projectile(s){
 s=mappedShot(s)
 const {x,y,t}=s, c=t.color, r=17
 glow(x,y,32,c)
 if(s.bond!=null){const b=bonds[s.bond];glow(x,y,37,b.color,.53);shine(x+18,y-14,9,'#fff')}
 ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.shadowBlur=6*pixel;ctx.shadowColor='#fff'
 switch(t.fx){
  case 'petal':case 'lily':for(let i=0;i<5;i++){ctx.rotate(tau/5);disk(0,-11,9,c)}disk(0,0,8,'#ffed70');break
  case 'honey':case 'cocoa':case 'seed':disk(0,0,16,'#fff2bb');disk(0,0,13,c);shine(-6,-5,6,'#fff');break
  case 'spray':case 'spiral':case 'axie':case 'shell':bubble(0,0,18,c);bubble(-13,-13,8,c);if(t.fx==='axie')heart(0,0,10,c);else shine(0,0,13,'#fff');break
  case 'paw':oval(0,6,15,11,c);for(let i=-1;i<=1;i++)disk(12*i,-11+Math.abs(i)*5,5,c);break
  case 'crystal':case 'silver':shine(0,0,24,c);shine(0,0,16,'#fff');shine(-13,-11,10,c);shine(15,7,10,'#fff');break
  case 'peach':case 'heart':heart(0,0,r+2,'#fff');heart(0,0,r-1,c);shine(-6,-8,5,'#fff');break
  case 'ice':case 'mint':disk(0,0,19,c);flake(0,0,r,'white');break
  case 'fire':ctx.rotate(.33);ctx.beginPath();ctx.moveTo(2,-27);ctx.bezierCurveTo(1,-11,-18,-8,-15,6);ctx.bezierCurveTo(-11,24,13,19,15,6);ctx.quadraticCurveTo(17,-4,2,-27);ctx.fillStyle='#ff6427';ctx.fill();disk(0,4,11,'#ffb21f');shine(0,2,10,'#fff795');break
  case 'wish':case 'confetti':case 'rainbow':star(0,0,21,'#ff60c6',fxTime*4);star(0,0,16,'#fff36f',fxTime*4);star(0,0,11,'#8befff',fxTime*4);shine(0,0,7,'#fff');break
  case 'star':star(0,0,15,'#fff151',fxTime*3);shine(0,0,13,'#fff');shine(-16,-12,7,'#ffff9a');shine(13,14,5,'#ffb821');break
  case 'leaf':ctx.rotate(fxTime*4);oval(0,0,12,20,c);line('white',3,0,-12,0,14);break
  case 'bubble':case 'pearl':bubble(0,0,19,c);shine(4,3,8,'#fff');break
  case 'moon':disk(0,0,17,c);disk(5,-4,13,'#fce7ff');shine(8,-5,9,'#fff');break
  case 'sun':for(let i=0;i<8;i++){ctx.rotate(tau/8);line(c,4,14,0,19,0)}disk(0,0,12,'#fff093');break
  case 'bolt':ctx.fillStyle='#fff680';ctx.strokeStyle='#f0a20b';ctx.lineWidth=3;ctx.beginPath()
   for(const [x,y] of [[4,-22],[-13,2],[-2,2],[-6,21],[14,-4],[3,-4]])ctx.lineTo(x,y)
   ctx.closePath();ctx.stroke();ctx.fill();break
  case 'gem':shine(0,0,23,c);shine(0,0,15,'#fff');shine(14,-8,9,'#fff');break
  case 'cherry':case 'berry':disk(0,0,15,c);oval(4,-14,9,4,'#aaff7b');shine(-6,-5,7,'#fff');break
  case 'cloud':disk(-10,3,10,'#eedbff');disk(0,-3,13,'#fff');disk(10,3,10,'#fff3ff');break
  default:star(0,0,18,c,fxTime*4);star(0,0,10,'#fff8aa',fxTime*4)
 }
 ctx.restore()
}
function bit(o){if(bits.length<260)bits.push({...o,life:o.max})}
function burst(x,y,c,n,kind){
 for(let j=0;j<n;j++){
  const a=tau*(j+rand())/n,v=58+rand()*160
  bit({x,y,c:j%3?c:'#fffddd',kind,vx:sin(a)*v,vy:cos(a)*v-68,r:4+rand()*11,max:.4+rand()*.45})
 }
}
function trail(s){
 s=mappedShot(s)
 const colors=['#fa77bc','#ffe53e','#72f0e3','#b479ff']
 bit({x:s.x,y:s.y,c:['rainbow','confetti','wish'].includes(s.t.fx)?colors[Math.floor(rand()*4)]:s.t.color,kind:'trail',vx:rand()*40-20,vy:rand()*45-15,r:7+rand()*7,max:.24})
}
function ray(e,f,c){e=actor(e);f=actor(f);bit({x:e.x,y:e.y-41,tx:f.x,ty:f.y-31,c,kind:'ray',max:.26})}
function ring(x,y,c,r){bit({x,y,c,kind:'ring',r,max:.42})}
function moveBits(dt){
 for(const b of bits){
  b.life-=dt
  if(b.vx!=null){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=190*dt}
 }
 bits=bits.filter(b=>b.life>0)
}
function effects(){
 for(const b of bits){
  const k=b.life/b.max, r=b.r*(.24+.76*k),c=b.c
  ctx.globalAlpha=Math.min(k*1.5,1)
  if(b.kind==='ray'){
   line(c,10,b.x,b.y,b.tx,b.ty);line('white',4,b.x,b.y,b.tx,b.ty)
  }else if(b.kind==='ring'){
   pathOval(b.x,b.y,b.r*(1-k),.44*b.r*(1-k))
   ctx.strokeStyle=c;ctx.lineWidth=6*k;ctx.stroke()
  }else if(b.kind==='trail'){glow(b.x,b.y,r*1.8,c);shine(b.x,b.y,r*.72,'#fff')}
  else if(b.kind==='heart')heart(b.x,b.y,r,c)
  else if(b.kind==='star')star(b.x,b.y,r*1.3,c,b.life*4)
  else if(b.kind==='puff'&&b.r>9){disk(b.x,b.y,r,c);disk(b.x-r*.24,b.y-r*.24,r*.25,'#fff')}
  else{shine(b.x,b.y,r,c,b.life);shine(b.x,b.y,r*.5,'#fff')}
 }
 ctx.globalAlpha=1
}
function scenery(){
 if(stage){gardenMagic();return}
 // Little reflections in the lake, drifting sparks over the island and glints on castle trim.
 const sparkle=vertical?[[309,290],[473,429],[558,191],[438,153],[614,318],[661,277],[183,206],[799,267],[351,357],[936,752],[110,966],[347,470],[222,256],[724,1512],[114,1420],[517,245]]:[[91,355],[295,468],[381,191],[236,167],[443,258],[657,292],[924,260],[1123,284],[1415,288],[1530,751],[209,773],[304,174],[150,301],[833,292],[1039,311],[440,803],[1596,401],[1225,273]]
 for(let j=0;j<sparkle.length;j++){
  const [x,y]=sparkle[j],k=sin(fxTime*1.7+4.6*j)
  if(k>.4){
   glow(x,y,25*k,'#fffacf',.58)
   shine(x,y,(j<5?14:9)*k,'white',.06*k)
  }
 }
 for(let j=0;j<8;j++){
  const t=(fxTime*.48+j*.131)%1, x=(vertical?789:1345)+sin(j)*t*56, y=(vertical?117:137)-233*t*(1-t)
  ctx.globalAlpha=(1-t)*.88;disk(x,y,3+2*(1-t),'#ff944b');disk(x-1,y-1,2,'#ffed68')
 }
 ctx.globalAlpha=1
 if(castleHit>0)glow(vertical?471:301,417,204,'#ff87a7',castleHit)
 if(cheer>0){glow(vertical?471:299,407,236,'#fff2a4',cheer*.58);shine(vertical?473:300,vertical?429:466,29*cheer,'white')}
}
function callout(){
 if(!notice)return
 const {title,left,duration,icons,color}=notice
 ctx.save()
 ctx.globalAlpha=lim(left*3,0,1)
 ctx.font='37px Lilita, sans-serif'
 const w=ctx.measureText(title).width+172
 ctx.translate(viewW/2,(vertical?525:198)+Math.min(.3,duration-left)*14)
 ctx.scale(Math.sqrt(aspect),1/Math.sqrt(aspect))
 ctx.beginPath();ctx.roundRect(-w/2,-39,w,78,40);ctx.fillStyle='#fffdf1';ctx.fill()
 ctx.lineWidth=6;ctx.strokeStyle=color;ctx.stroke()
 ctx.fillStyle='#623d7d';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,0,2)
 if(icons.length){sprite(ctx,'toys',icons[0],-w/2+43,27,58);sprite(ctx,'toys',icons[1],w/2-43,27,58)}
 ctx.restore()
}
function draw(){
 fxTime=age*motion
 ctx.clearRect(-margin,0,viewW+2*margin,viewH);scenery()
 const nearest=drag?.moving?whichPlot(drag,122)?.i:hover
 if(g.armed||drag?.moving){
  const id=drag?.id??g.pick
  const pair=buddy(id).id
  for(const p of plots)if(p.id===pair){
   const k=.5+.5*sin(fxTime*4),a=actor(p)
   glow(a.x,a.y-75,118,'#fff8c1',.85)
   heart(a.x,a.y-154-k*8,15,'#ff77a1')
  }
 }
 for(let p of plots)if(p.id==null)drawPad(p,nearest===p.i)
 for(let l of links)drawBond(l)
 for(let p of plots.slice(0,4))if(p.id!=null)drawToy(p,nearest===p.i)
 if(g.phase==='ready'){
  for(let i=initialCount()-1;i>=0;i--){
   const x=queueX(i)-(stage===1&&i===0?180:0),id=foeAt(waves[g.wave][0][i])
   drawEnemy({x,y:road(x),id,lane:laneFor(i),n:i,size:species[id][2]},true)
  }
 }else for(let e of enemies)drawEnemy(e)
 for(let p of plots.slice(4))if(p.id!=null)drawToy(p,nearest===p.i)
 effects()
 for(const s of shots)projectile(s)
 callout()
 if(drag?.moving){
  const {x,y,id}=drag
  shadow(x,y+33,98)
  glow(x,y-35,140,toys[id].color)
  sprite(ctx,'toys',id,x,y+29,160,aspect,1,-.1)
 }
}

// A spin rolls three drums, then lights one line of three friends.
// The power is chosen once per spin. No wagers, purchases or losing combinations.
const Reel=(()=>{
  const stops=[2.25,2.625,3], duration=stops[2], showFor=1.15
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
  const powers=[
    {id:0,name:'Heart Hug!',icon:'heart'},
    {id:1,name:'Freeze!',icon:'snowflake'},
    {id:11,name:'Rainbow Blast!',icon:'rainbow'},
    {id:14,name:'Star Burst!',icon:'star'},
    {id:7,name:'Super Speed!',icon:'bolt'}
  ]
  const lines=[[0,0,0],[1,1,1],[2,2,2],[0,1,2],[2,1,0]]
  // The power symbols can visit the reels before their toys join the collection.
  const initial=()=>[[4,0,2],[1,14,5],[7,11,3]]
  let button,screen,face,lamps,label
  let phase='idle',shown=initial(),target,columns=[],line,prize,chosen,elapsed=0
  let speed=0,freeze=0,pulse=0,waiting=null
  let lastPct=-1,active=false,freezeUI=false,lastLight=-1,dirty=false,shineTime=0
  function init(){
    if(button)return
    button=document.createElement('button')
    button.id='reel'
    button.type='button'
    button.hidden=true
    button.innerHTML='<span class="machine"><span class="lights"></span>'+
      '<span class="glass"><canvas width="756" height="630" aria-hidden="true"></canvas></span>'+
      '<span class="launch"><span class="spinFace">'+
      '<svg class="swirl" viewBox="0 0 68 62" aria-hidden="true">'+
      '<path d="M57 29a23 23 0 1 0 -3 15" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>'+
      '<path d="M62 7Q66 5 66 11L62 33Q61 38 56 35L36 24Q31 20 38 18Z" fill="currentColor"/></svg>'+
      '<span class="resultBadge">'+icon('star')+'</span><span class="spinText">Spin</span></span></span>'+
      '<i class="twink t1"></i><i class="twink t2"></i><i class="twink t3"></i><i class="twink t4"></i></span>'
    $('dock').append(button)
    label=button.querySelector('.spinText')
    screen=button.querySelector('canvas')
    face=screen.getContext('2d')
    face.imageSmoothingQuality='high'
    face.scale(3,3)
    const strip=button.querySelector('.lights')
    for(let i=0;i<30;i++)strip.append(document.createElement('i'))
    lamps=Array.from(strip.children)
    button.onclick=spin
    button.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()}
    reset()
  }
  function layout(){
    if(!button)return
    const phone=document.body.classList.contains('portrait')
    const topN=phone?7:10,sideN=15-topN
    lamps.forEach((l,i)=>{
      const n=i%15, sign=i<15?1:-1, across=n<topN
      const u=across?n/(topN-1):(n-topN)/(sideN-1)
      l.style.left=(50+sign*(across?(u-.5)*(phone?77:83):(phone?45.6:47)))+'%'
      l.style.top=(50+sign*(across?(phone?-46.4:-45.2):(u-.5)*(phone?80:70)))+'%'
    })
    // The board leaves space for the controls before a wave starts.
    dirty=true
  }
  function randomItem(list){return list[Math.floor(Math.random()*list.length)]}
  function makeBoard(winner,pool){
    // Distribute distinct non-winning toys and avoid accidental extra winning lines.
    const bag=pool.filter(id=>id!==winner)
    const result=[]
    for(let x=0;x<3;x++){
      const c=[]
      for(let y=0;y<3;y++){
        const used=result.flat().concat(c)
        c.push(line[x]===y?winner:randomItem(bag.filter(id=>!c.includes(id)&&used.filter(z=>z===id).length<2)))
      }
      result.push(c)
    }
    return result
  }
  function spin(){
    if(!active||modal||g.phase!=='play'||phase!=='idle')return
    const options=powers.filter(p=>(p.icon!=='heart'||g.hearts<5)&&(p.icon!=='bolt'||plots.some(t=>t.id!==null)))
    const pool=[...new Set([...g.unlocked,...powers.map(p=>p.id)])]
    chosen=randomItem(options)
    line=randomItem(lines)
    target=makeBoard(chosen.id,pool)
    columns=shown.map((old,x)=>{
      const strip=old.slice().reverse()
      for(let n=0;n<14+x*3;n++)strip.push(randomItem(pool.filter(id=>!strip.slice(-2).includes(id))))
      return strip.concat(target[x].slice().reverse())
    })
    phase='rolling';elapsed=0
    SFX.spinStart();repaint()
  }
  function reset(){
    if(!button)return
    SFX.spinEnd(false)
    phase='idle';prize=chosen=null;line=null;waiting=null;speed=freeze=pulse=elapsed=shineTime=0;freezeUI=false
    shown=initial();columns=[]
    active=g.phase==='play'
    game.classList.toggle('battle',active)
    button.hidden=!active
    button.classList.remove('frozen')
    layout();repaint()
  }
  function endWave(won){
    if(!active||phase==='done')return
    if(phase==='rolling'&&won){shown=target;shineTime=showFor;showBadge(chosen)}
    if(phase==='rolling')SFX.spinEnd(false)
    phase='done';elapsed=0;repaint()
  }
  function pause(value){
    freezeUI=value
    if(phase==='rolling')SFX.spinRoll(!value,elapsed/duration)
    if(button)button.classList.toggle('frozen',value)
  }
  function meter(){
    const percent=phase==='rolling'?Math.floor(100*elapsed/duration):100
    if(percent!==lastPct){
      button.style.setProperty('--turn',percent+'%')
      lastPct=percent
    }
    const msg=phase==='rolling'?Math.max(1,Math.ceil(duration-elapsed))+'':phase==='idle'?'Spin':''
    if(label.textContent!==msg)label.textContent=msg
  }
  function repaint(){
    if(!button)return
    button.disabled=phase!=='idle'
    button.dataset.state=phase
    const msg=phase==='idle'?'Spin for a surprise power':phase==='rolling'?'Spinning':phase==='done'?'Wave over':prize.name
    button.setAttribute('aria-label',msg)
    meter();dirty=true;lastLight=-1
    if(active)frame()
  }
  function lights(){
    const time=quiet?0:age
    if(!quiet&&lastLight>=0&&time-lastLight<.045)return
    lastLight=time
    const win=shineTime>0
    const rolling=phase==='rolling'
    for(let i=0;i<lamps.length;i++){
      const k=quiet?.8:.5+.5*Math.cos((i/15-time*(rolling?.62:.22))*Math.PI*2)
      lamps[i].style.opacity=(win?.85+.15*k:.38+.62*k).toFixed(2)
    }
  }
  function tile(x,y,id,win,dim,scale=1){
    const [,,w,h]=frames.toys[id]
    const size=60*scale
    face.save()
    face.translate(x,y)
    if(win){
      face.fillStyle='#ffe264'
      face.beginPath();face.roundRect(-40,-34,80,68,15);face.fill()
      face.strokeStyle='#fffcc9';face.lineWidth=4;face.stroke()
    }
    if(dim)face.globalAlpha=.48
    face.fillStyle='#8b478525'
    face.beginPath();face.ellipse(1,24,26,5,0,0,Math.PI*2);face.fill()
    sprite(face,'toys',id,0,size*h/Math.max(w,h)/2,size)
    face.restore()
  }
  function paint(){
    const rolling=phase==='rolling', win=shineTime>0
    face.clearRect(0,0,252,210)
    const bg=face.createLinearGradient(0,0,0,210)
    bg.addColorStop(0,'#ffe0e7');bg.addColorStop(.25,'#fffaf2')
    bg.addColorStop(.63,'#fffdf7');bg.addColorStop(1,'#ffe6ee')
    face.fillStyle=bg;face.fillRect(0,0,252,210)
    for(let x=0;x<3;x++){
      const cx=42+84*x, moving=rolling&&elapsed<stops[x]
      face.save()
      face.beginPath();face.rect(84*x,0,84,210);face.clip()
      if(moving&&!quiet){
        const strip=columns[x],length=strip.length-3,t=elapsed/stops[x]
        // Ease in, roll at a readable speed, coast to a stop on a complete row.
        const start=.12,end=.60
        const fraction=t<start?t*t/(2*start):t<end?t-start/2:end-start/2+(t-end)*(1-(t-end)/(2*(1-end)))
        const offset=length*fraction/((1+end-start)/2)
        for(let n=Math.floor(offset);n<=Math.ceil(offset)+2;n++){
          if(n>=0&&n<strip.length)tile(cx,175+(offset-n)*70,strip[n],false,false)
        }
      }else{
        const col=rolling&&!moving?target[x]:shown[x]
        const since=rolling?elapsed-stops[x]:100
        const settle=quiet||since<0||since>.32?0:Math.sin(since*22)*Math.exp(-since*8)
        for(let y=0;y<3;y++){
          const lit=(win||rolling&&!moving)&&line?.[x]===y
          const pulse=win&&lit&&!quiet?.06+.065*Math.sin(shineTime*6+x*.9):0
          tile(cx,35+70*y+7*settle,col[y],lit,win&&!lit,1+pulse+.05*settle)
        }
      }
      face.restore()
    }
    face.fillStyle='#c490bc66'
    for(let i=1;i<3;i++){
      face.fillRect(84*i-1.4,0,2.8,210)
      if(!rolling||quiet)face.fillRect(0,i*70-1,252,2)
    }
    if(win&&line){
      // Join the winning tiles at their borders without covering the faces.
      for(let x=1;x<3;x++){
        const cy=35+(line[x]+line[x-1])*35
        face.beginPath();face.arc(x*84,cy,6,0,Math.PI*2)
        face.fillStyle='#fffde5';face.fill()
        face.strokeStyle='#ffaf05';face.lineWidth=2.5;face.stroke()
      }
      for(let x=0;x<3;x++){
        const k=quiet?1:1+.22*Math.cos(shineTime*6+2*x)
        for(const dir of [-1,1]){
          face.save();face.translate(42+x*84+dir*29,35+line[x]*70-dir*21);face.scale(k,k)
          face.beginPath();face.moveTo(0,-10);face.lineTo(2,-2);face.lineTo(8,0);face.lineTo(2,2);face.lineTo(0,10)
          face.lineTo(-2,2);face.lineTo(-8,0);face.lineTo(-2,-2);face.closePath()
          face.fillStyle='#fff';face.fill();face.restore()
        }
      }
    }
  }
  function frame(){
    if(!active||freezeUI)return
    if(phase==='rolling')SFX.spinRoll(true,elapsed/duration)
    meter();lights()
    if(dirty||phase==='rolling'||shineTime>0){paint();dirty=false}
  }
  function showBadge(power){
    const badge=button.querySelector('.resultBadge')
    badge.dataset.icon=power.icon
    badge.innerHTML=icon(power.icon)
  }
  function grant(){
    prize=chosen
    const {id,name,icon:kind}=prize,color=toys[id].color
    phase='won';elapsed=0;shown=target;shineTime=showFor
    showBadge(prize)
    for(const p of plots)if(p.id!=null){
      p.stuck=0;p.press=.38;spray(p,48,color,4,kind==='star'?'star':'spark')
    }
    if(kind==='heart'){
      g.hearts=Math.min(5,g.hearts+2);updateHud();spray(null,0,color,16,'heart')
    }else if(kind==='snowflake'){
      freeze=3.6
      for(const e of enemies)if(e.hp>0)spray(e,45,'#aef5ff',5,'spark')
    }else if(kind==='rainbow'||kind==='star'){
      // Hold a burst won between groups for the next visitor on the lawn.
      if(!burstVisitors(kind))waiting=kind
    }else if(kind==='bolt'){
      speed=6.5;pulse=0
      for(const p of plots)p.cd=0
    }
    SFX.spinEnd(true);tell(name,color,1.9,[id,id]);repaint()
  }
  function burstVisitors(kind){
    const group=enemies.filter(e=>e.hp>0&&(kind==='rainbow'||e.x<W+60))
    if(!group.length)return false
    if(kind==='star'){
      cheer=.8
      for(const p of plots){p.cheer=Math.max(p.cheer,2.15);p.stuck=0}
      for(const e of group){
        e.stun=Math.max(e.stun,1.24)
        hurt(e,Math.min(5.4+g.wave*.68,waves[g.wave][1]*.93))
        spray(e,55,'#ffdb3f',9,'star')
      }
    }else{
      for(const e of group){
        for(const color of ['#ff67ba','#ffdb3f','#65e79c','#76ceff','#c591ff'])spray(e,44,color,2,'star')
        hurt(e,e.hp)
      }
    }
    return true
  }
  function update(dt){
    if(!active||g.phase!=='play'||modal)return
    // A quicker roll can finish before Super Speed expires. Refresh, never stack.
    if(waiting!==null&&burstVisitors(waiting))waiting=null
    if(freeze>0){
      freeze=Math.max(0,freeze-dt)
      for(const e of enemies)e.slow=Math.max(e.slow,.12)
    }
    if(speed>0){
      speed=Math.max(0,speed-dt);pulse-=dt
      if(pulse<=0){
        pulse=1
        for(const p of plots)if(p.id!=null)spray(p,54,'#e5ff91',3,'spark')
      }
    }
    if(phase==='rolling'){
      const before=elapsed
      elapsed+=dt
      stops.forEach((stop,i)=>{if(before<stop&&elapsed>=stop)SFX.spinStop(i)})
      if(elapsed>=duration)grant()
    }else if(phase==='won'){
      shineTime-=dt
      if(shineTime<=0){shineTime=0;phase='idle';repaint()}
    }
  }
  return {init,layout,reset,update,repaint,frame,pause,endWave,
    multiplier:()=>speed>0?1.85:1,
    frozen:()=>freeze>0}
})()

const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const thumb=(id,cls='')=>'<canvas width="235" height="222" class="'+cls+'" data-toy="'+id+'" role="img" aria-label="'+toys[id].name+'"></canvas>'
const panel=$('panel'), game=$('game'), field=$('field'), tray=$('tray')
function paintToys(box){
 for(const c of box.querySelectorAll('[data-toy]')){
  const id=Number(c.dataset.toy), [x,y,w,h]=frames.toys[id], size=218
  const context=c.getContext('2d')
  context.imageSmoothingQuality='high'
  sprite(context,'toys',id,117.5,110+size*h/Math.max(w,h)/2,size)
 }
}
let leafPage=0, ready=false, previousFocus=null, backTo='', lastMeter=-1,frameAt=0
// A single rectangle for the artwork, paths, effects and all touch coordinates.
// The view can change during loading, a spin, a pause or a toolbar transition.
let resizeFrame=0, layoutKey=''
function scheduleFit(){
 if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;fit()})
}
// Only scenery can cross the safe area. The interactive board keeps the
// same camera, coordinate space and aspect ratio at every screen size.
function backdrop(){
 const cv=$('fringe')
 const plate=$(stage?(vertical?'glade':'garden'):(vertical?'tallLand':'land'))
 if(!plate.naturalWidth||!ready)return
 const r=field.getBoundingClientRect(), frame=cv.getBoundingClientRect()
 if(!frame.width||!frame.height)return
 const dpr=Math.min(devicePixelRatio||1,3,3000/Math.max(frame.width,frame.height))
 const w=cv.width=Math.round(frame.width*dpr),h=cv.height=Math.round(frame.height*dpr)
 const c=cv.getContext('2d',{alpha:false})
 c.imageSmoothingQuality='high'
 const flip=stage&&mirrored()&&!vertical
 if(flip){c.translate(w,0);c.scale(-1,1)}
 // Draw the center without warping. Only extend the outer garden if a
 // tablet, split view or ultrawide window exceeds the painted panorama.
 function spans(offset,length,extent,screen,source,art){
  const first=Math.round(offset*screen/extent)
  const last=Math.round((offset+length)*screen/extent)
  const start=Math.floor((art-source)/2),end=start+source
  const scale=(last-first)/source
  return [[0,start,Math.min(0,first-Math.round(start*scale)),first],
          [start,end,first,last],
          [end,art,last,Math.max(screen,last+Math.round((art-end)*scale))]]
 }
 const xs=spans(flip?frame.right-r.right:r.left-frame.left,r.width,frame.width,w,viewW,plate.naturalWidth)
 const ys=spans(r.top-frame.top,r.height,frame.height,h,viewH,plate.naturalHeight)
 for(const [l,u,x,x1] of xs)for(const [t,v,y,y1] of ys){
  if(x>=w||y>=h||x1<=0||y1<=0)continue
  c.drawImage(plate,l,t,u-l,v-t,x,y,x1-x,y1-y)
 }
 cv.style.filter=getComputedStyle(plate).filter
 $('tint').style.backgroundColor=stage?boards[stage].tone:'transparent'
}
function fit(){
 const w=game.clientWidth,h=game.clientHeight
 if(!w||!h)return
 const key=[w,h,game.offsetTop,game.offsetLeft,$('screen').clientWidth,$('screen').clientHeight,innerWidth,innerHeight,stage,devicePixelRatio,ready].join('/')
 if(key===layoutKey)return
 layoutKey=key
 const wasVertical=vertical
 vertical=h>w
 viewW=vertical?H:W;viewH=vertical?W:H
 const phone=vertical&&w/h<.69
 const unit=vertical?(phone?Math.min(w/1090,h/1635):Math.min(w/1370,h/1080)):Math.min(w/W,h/H)
 document.documentElement.style.fontSize=unit+'px'
 document.body.classList.toggle('vertical',vertical)
 document.body.classList.toggle('portrait',phone)
 const reelScale=lim(.8+(h/unit-H)/290,.8,1)
 game.style.setProperty('--wide-reel',reelScale+'rem')
 // The lowest path on the later boards needs room above the spin control.
 const reserve=vertical?(phone?427:269):254*reelScale+24
 const clearY=vertical?1280:(stage?784:754)
 const scale=Math.min(w/viewW,h/viewH,(h-reserve*unit)/clearY)
 const fw=viewW*scale,fh=viewH*scale
 const space=Math.max(0,h-reserve*unit-clearY*scale)
 const top=Math.max(0,Math.min((h-fh)*.5,space))
 field.style.width=fw+'px'
 field.style.height=fh+'px'
 field.style.left=(w-fw)/2+'px'
 field.style.top=top+'px'
 // Moving or turning the board cancels only the unfinished gesture.
 if(drag){
  const id=drag.pid
  drag=null
  if(game.hasPointerCapture?.(id))game.releasePointerCapture(id)
 }
 hover=-1
 if(wasVertical!==vertical){
  bits=[]
  if(ready)remount()
 }
 Reel.layout()
 backdrop()
 const density=Math.min(2,window.devicePixelRatio||1)
 const canvas=$('scene')
 pixel=lim(scale*density,.7,1.52)
 // Keep the outer characters whole as they arrive in landscape.
 margin=vertical?0:156
 canvas.style.left=-margin/viewW*100+'%'
 canvas.style.width=(viewW+2*margin)/viewW*100+'%'
 const cw=Math.round((viewW+2*margin)*pixel),ch=Math.round(viewH*pixel)
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 ctx.setTransform(canvas.width/(viewW+2*margin),0,0,canvas.height/viewH,0,0)
 ctx.translate(margin,0)
 ctx.imageSmoothingQuality='high'
 aspect=1
 if(ready){draw();Reel.repaint()}
}
function soundIcon(){
 $('sound').innerHTML=icon(g.muted?'silent':'speaker')
 $('sound').setAttribute('aria-label',g.muted?'Turn sound on':'Mute')
}
function updateHud(){
 $('wave').innerHTML='Wave '+(g.wave+1-starts[stage])+' <small>/ '+(starts[stage+1]-starts[stage])+'</small>'
 $('levelName').textContent='Level '+(stage+1)+'  ▾'
 $('banner').classList.toggle('playing',g.phase==='play')
 $('hearts').innerHTML=Array.from({length:5},(_,i)=>'<svg aria-hidden="true" class="'+(i>=g.hearts?'gone':'')+'"><use href="#heart"/></svg>').join('')
 $('hearts').setAttribute('aria-label',g.hearts+' hearts left')
 const play=g.phase==='play'
 $('go').hidden=play;$('meter').hidden=!play
 lastMeter=-1
 soundIcon()
}
function progress(){
 if(g.phase!=='play')return
 const n=waves[g.wave][0].length
 const value=Math.round(100*(sent-enemies.length)/n)
 if(value!==lastMeter){lastMeter=value;$('meter').firstElementChild.style.width=value+'%'}
}
function setupPlots(){
 $('spots').innerHTML=plots.map(actor).map(p=>'<button data-spot="'+p.i+'" class="spot" style="left:'+p.x/viewW*100+'%;top:'+(p.y-19)/viewH*100+'%"></button>').join('')
}
function renderTray(){
 const focus=document.activeElement?.dataset.slot
 tray.innerHTML=g.tray.map((id,i)=>{
  const t=toys[id]
  return '<button class="pick '+(g.pick===id?'chosen ':'')+(g.pick===id&&g.armed?'armed':'')+'" aria-label="'+t.name+', '+t.magic+'" aria-pressed="'+(id===g.pick)+'" data-slot="'+i+'" style="--shade:'+t.shade+'">'+thumb(id)+'<span>'+t.name+'</span></button>'
 }).join('')
 paintToys(tray)
 if(focus!==undefined)tray.children[focus]?.focus({preventScroll:true})
 $('count').textContent=g.unlocked.length+' / '+toys.length
 for(const p of plots)$('spots').children[p.i].setAttribute('aria-label',(p.id==null?'Place '+toys[g.pick].name:'Squish '+toys[p.id].name+(g.armed?' or place '+toys[g.pick].name:''))+' at spot '+(p.i+1))
}
function choose(id,makeNoise=true){
 if(!g.unlocked.includes(id))return
 if(!g.tray.includes(id)){g.tray.pop();g.tray.unshift(id)}
 g.armed=true;g.pick=id
 if(makeNoise)SFX.select(toys[id].key)
 notice=null
 renderTray();save()
}
function hitPlot(p){
 if(p.id===null||g.armed)plant(p,g.pick)
 else squeeze(p)
}
function whichPlot(pt,r=94){
 let nearest, min=Infinity
 for(const p of plots){
  const a=actor(p), d=Math.hypot((pt.x-a.x)/Math.sqrt(aspect),(pt.y-a.y+(p.id===null?10:51)/Math.sqrt(aspect))*.93*Math.sqrt(aspect))
  if(d<min&&d<r){nearest=p;min=d}
 }
 return nearest
}
function point(e){
 const b=field.getBoundingClientRect()
 return {x:(e.clientX-b.left)*viewW/b.width,y:(e.clientY-b.top)*viewH/b.height}
}
function pointerDown(e){
 if(e.button!==0||e.isPrimary===false||modal||drag||!ready||g.phase==='cheering')return
 const slot=e.target.closest('[data-slot]'), area=field.contains(e.target)
 if(!slot&&!area)return
 const pt=point(e)
 const p=area?whichPlot(pt):null
 let enemy=null
 if(!slot&&!(p&&g.armed)&&g.phase==='play')enemy=enemies.find(e=>{const k=actor(e);return Math.hypot(k.x-pt.x,k.y-24-pt.y)<k.size*.63})
 const from=p?.id!=null?p:null
 drag={...pt,pid:e.pointerId,x0:pt.x,y0:pt.y,id:slot?g.tray[slot.dataset.slot]:from?.id??g.pick,from,p,slot:!!slot,enemy,moving:false}
 game.setPointerCapture?.(e.pointerId)
 if(from)from.press=.37
}
function pointerMove(e){
 if(modal)return
 const pt=point(e)
 if(!drag){hover=e.pointerType==='mouse'&&field.contains(e.target)?whichPlot(pt)?.i:-1;return}
 if(drag.pid!==e.pointerId)return
 Object.assign(drag,pt)
 if((drag.slot||drag.from)&&!drag.moving&&Math.hypot(pt.x-drag.x0,pt.y-drag.y0)>24){
  drag.moving=true
  if(drag.slot)choose(drag.id)
  else SFX.select(toys[drag.id].key)
 }
}
function pointerUp(e){
 if(!drag||e.pointerId!==drag.pid||modal)return
 const d=drag,pt=point(e)
 drag=null;hover=-1
 if(d.moving){
  const p=whichPlot(pt,139)
  if(p)plant(p,d.id,d.from)
  else if(d.from&&e.clientY>=tray.getBoundingClientRect().top){
   d.from.id=null;linkUp();SFX.pop();renderTray();save()
  }
 }else if(d.slot)choose(d.id)
 else if(d.enemy&&d.enemy.hp>0)tapEnemy(d.enemy)
 else if(d.p)hitPlot(d.p)
 else if(vertical?(pt.x>256&&pt.x<684&&pt.y<460&&pt.y>110):stage?Math.hypot(pt.x-flipPt(gate)[0],pt.y-434)<195:(pt.x<477&&pt.y<542&&pt.y>114)){
  SFX.reward();cheer=.65;burst(vertical?473:stage?flipPt(gate)[0]:300,405,'#ff7ca9',12,'heart')
 }else if(Math.hypot(pt.x-(vertical?790:stage?flipPt([1390,0])[0]:1350),pt.y-154)<112){
  SFX.pop();burst(vertical?790:stage?flipPt([1390,0])[0]:1350,132,'#ffac32',10,'star')
 }else if(g.phase==='ready'&&(vertical?pt.y>1080&&pt.x>290&&pt.x<515:pt.x>1290&&Math.abs(pt.y-road(pt.x)+25)<70)){
  SFX.pop();burst(pt.x,pt.y,'#fff6bc',6,'puff')
 }else{
  g.armed=false;renderTray()
  SFX.tap();burst(pt.x,pt.y,'#fffac7',4,'spark')
 }
}
const closeButton='<button class="round custard" data-do="close" aria-label="Close">'+icon('close')+'</button>'
function green(text,action='next'){return '<button class="go green" data-do="'+action+'">'+icon('play')+text+'</button>'}
async function openPlayroom(){
 const dialog=$('toyRoom'),actor=$('detail').dataset.id
 const trigger=panel.querySelector('[data-do="playroom"]')
 if(dialog.open||trigger.disabled)return
 trigger.disabled=true
 try {
  await import('./playroom/room.js')
  if(modal!=='book'||!trigger.isConnected)return
  SFX.pause(true)
  dialog.onclose=()=>{
   SFX.pause(document.hidden||modal==='pause')
   trigger.focus({preventScroll:true})
  }
  dialog.showModal()
  dialog.querySelector('squishy-playroom').open(Number(actor)||0,g.unlocked)
 }catch{
  if(dialog.open)dialog.close()
  SFX.pause(document.hidden)
  $('live').textContent='Playroom could not load. Please try again.'
 }finally{trigger.disabled=false}
}
function bookDetail(id){
 const t=toys[id],{id:pal,b}=buddy(id)
 panel.querySelectorAll('.tile').forEach(el=>el.classList.toggle('look',Number(el.dataset.id)===id))
 const detail=$('detail')
 detail.innerHTML=thumb(id)+'<h2>'+t.name+'</h2><p>'+t.magic+'</p>'+
  '<div class="pairNote"><div>'+thumb(pal)+' + '+toys[pal].name+'</div><p>'+b.name+' · '+b.desc+'</p></div>'+green('Choose','choose')
 detail.dataset.id=id;paintToys(detail)
}
function showModal(name,page=Math.floor(g.pick/16)){
 Reel.pause(true)
 if(!modal)previousFocus=document.activeElement
 drag=null;hover=-1;backTo=modal;modal=name;notice=null
 SFX.pause(name==='pause')
 $('overlay').hidden=false
 for(const id of ['hud','dock','field'])$(id).inert=true
 panel.className='custard '+name
 let title,body=''
 if(name==='book'){
  leafPage=page
  title='My squishies'
  const cards=toys.slice(page*16,page*16+16).map(t=>{
   const i=t.id,open=g.unlocked.includes(i),w=waves.findIndex(w=>w[3].includes(i))
   const l=levelOf(w),label=l>stage?'Level '+(l+1):'Wave '+(w-starts[l]+1)
   return '<button data-id="'+i+'" class="tile '+(open?'':'locked')+'" style="--shade:'+t.shade+'" aria-label="'+(open?t.name:'Unlock in level '+(l+1)+' wave '+(w-starts[l]+1))+'" '+(open?'':'disabled')+'>'+thumb(i)+(open?t.name:icon('lock')+label)+'</button>'
  }).join('')
  body=closeButton+'<button class="toRoom" data-do="playroom"><img alt="" src="../favicon.webp">Playroom</button><div class="gridBody"><div><div class="grid">'+cards+'</div>'+
   '<div class="paging"><button data-do="page" aria-label="Other page">‹</button><span>'+(page+1)+' / 2</span><button data-do="page" aria-label="Other page">›</button></div></div><div id="detail"></div></div>'
 }else if(name==='levels'){
  title='Choose a level'
  body=closeButton+'<div class="levelList">'+levels.map((name,l)=>{
   const open=g.cleared>=starts[l]
   return '<button class="levelRow '+(stage===l?'now':'')+'" data-level="'+l+'" '+(open?'':'disabled')+'>'+thumb([0,16,20,24,31][l])+'<span>'+(l+1)+' · '+name+'</span>'+(open?icon(g.cleared>=starts[l+1]?'star':'play'):icon('lock'))+'</button>'
  }).join('')+'</div>'
 }else if(name==='levelWin'){
  title='Level '+stage+' clear!'
  body='<div class="prizeRow">'+thumb([0,16,20,24,31][stage])+'</div><h2>'+levels[stage]+'</h2><p class="mid">'+(stage+1)+' paths to guard</p>'+green('Level '+(stage+1))
 }else if(name==='pause'){
  title='Squishy Castle'
  body=closeButton+'<a class="home round custard" href="../" title="Squishy Castle home" aria-label="Return to the Squishy Castle page"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 10 11 2Q12 1 13 2L22 10Q24 12 21 13H20V20Q20 22 18 22H15V14H9V22H6Q4 22 4 20V13H3Q0 12 2 10Z"/></svg></a><div class="story">'+thumb(0)+'<b>›</b><b class="target">+</b>'+thumb(1)+'<b>+</b>'+thumb(2)+'</div>'+
   '<p class="wideLine">Pick a squishy and tap a + spot.<br>Put Frost beside Ember for Frostfire!<br>Tap Spin to get a surprise power.<br>Star Burst stuns visitors and boosts your team!</p>'+
   '<div class="actionRow">'+(g.phase==='play'?'<button class="soft" data-do="retry">Restart wave</button>':'')+green('Resume','close')+'</div>'+
   '<button type="button" class="grownups" data-do="grownups" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>For grown-ups</button>'
 }else if(name==='reward'){
  title=reward.length>1?'New friends!':reward.length?'New friend!':'Wave clear!'
  const ids=reward.length?reward:[g.pick]
  body='<div class="prizeRow">'+ids.map(i=>'<div><div class="gift">'+thumb(i)+icon('basket')+'</div><h2>'+toys[i].name+'</h2></div>').join('')+'</div>'+
    (reward.length?'<p>'+ids.map(id=>toys[id].magic).join(' &amp; ')+'</p>':'')+green('Next wave')
 }else if(name==='retry'){
  title='One more try?'
  body='<div class="prizeRow">'+thumb(0)+thumb(4)+'</div><p>Put more squishies on the + spots.<br>Your friends are ready to help!</p>'+green('Try again')
 }else if(name==='victory'){
  title='Castle saved!'
  body='<div class="prizeRow">'+icon('star').replace('<svg','<svg class="star"')+thumb(3)+icon('star').replace('<svg','<svg class="star"')+'</div>'+
  '<h2>All 5 levels clear!</h2><p class="mid">You collected all 32 squishies.</p>'+green('Play again')
 }
 if(name==='pause'){
  const at=body.indexOf('<button type="button" class="grownups"')
  const main=at<0?body:body.slice(0,at)
  body=main+'<div class="pauseExtras">'+(at<0?'':body.slice(at))+'<button type="button" hidden data-do="fullscreen">Full screen</button></div>'
 }
 panel.innerHTML='<h1 id="heading">'+title+'</h1>'+body
 if(name==='pause')screenMode.sync()
 if(name==='book'){
  const id=g.unlocked.find(i=>Math.floor(i/16)===page)
  if(id!=null)bookDetail(Math.floor(g.pick/16)===page?g.pick:id)
  else $('detail').innerHTML=thumb(16)+'<h2>More friends!</h2><p>Find them in levels 2 to 5.</p>'
 }
 paintToys(panel)
 panel.querySelector('.go')?.focus({preventScroll:true,focusVisible:false})
}
function hideModal(){
 modal='';backTo='';$('overlay').hidden=true
 Reel.pause(false)
 for(const id of ['hud','dock','field'])$(id).inert=false
 SFX.pause(false);previousFocus?.focus({preventScroll:true,focusVisible:false})
}
function closeCurrent(){
 const current=modal
 if(!current)return
 hideModal()
 if(current==='retry'||current==='victory'||current==='levelWin'||current==='reward'){
  prepare()
  if(reward.length){choose(reward[0],false);SFX.reward()}
  else SFX.tap()
 }else SFX.tap()
}
// Keep the paused wave and spin intact. Only load the gallery after the handoff.
function setupStorePreview(){
 const viewer=$('storeViewer')
 if(!viewer)return
 const handoff=viewer.querySelector('.handoff')
 const message=viewer.querySelector('.loadMessage')
 const preview=viewer.querySelector('[data-do="store"]')
 let loading
 const back=()=>{if(viewer.open)viewer.close()}
 viewer.querySelector('[data-do="stay"]').onclick=back
 preview.onclick=()=>{
  if(!viewer.open||$('storeFrame'))return
  const frame=document.createElement('iframe')
  frame.id='storeFrame'
  frame.title='Squishy Castle toy collection'
  frame.src='../store/'
  frame.referrerPolicy='no-referrer'
  frame.hidden=true
  preview.disabled=true
  message.hidden=false
  message.textContent='Opening the preview…'
  viewer.appendChild(frame)
  loading=setTimeout(()=>{
   frame.remove()
   preview.disabled=false
   message.textContent='The preview could not open. Please try again later.'
  },12000)
 }
 window.addEventListener('message',event=>{
  const frame=$('storeFrame')
  if(!viewer.open||!frame||event.origin!==location.origin||event.source!==frame.contentWindow)return
  if(event.data==='castle:close-preview')back()
  if(event.data==='castle:preview-ready'&&frame.hidden){
   clearTimeout(loading)
   handoff.hidden=true
   frame.hidden=false
   frame.focus()
  }
 })
 viewer.addEventListener('close',()=>{
  clearTimeout(loading)
  $('storeFrame')?.remove()
  handoff.hidden=false
  preview.disabled=false
  message.hidden=true
  panel.querySelector('[data-do="grownups"]')?.focus({preventScroll:true})
 })
}
function inputEvents(){
 screenMode.init()
 setupStorePreview()
 window.addEventListener('pointerdown',()=>SFX.unlock(),{capture:true})
 game.addEventListener('pointerdown',pointerDown)
 game.addEventListener('pointermove',pointerMove)
 game.addEventListener('pointerup',pointerUp)
 const cancelled=e=>{if(drag?.pid===e.pointerId){drag=null;hover=-1}}
 game.addEventListener('pointercancel',cancelled)
 game.addEventListener('lostpointercapture',cancelled)
 game.addEventListener('contextmenu',e=>e.preventDefault())
 game.addEventListener('dragstart',e=>e.preventDefault())
 game.addEventListener('click',e=>{
  if(e.detail!==0||modal)return
  const q=e.target.closest('[data-spot],[data-slot]')
  if(!q)return
  if(q.dataset.spot!==undefined)hitPlot(plots[q.dataset.spot])
  else choose(g.tray[q.dataset.slot])
 })
 $('banner').onclick=()=>{if(!modal&&g.phase!=='cheering'){showModal('levels');SFX.tap()}}
 $('banner').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();$('banner').click()}}
 $('library').onclick=()=>{if(g.phase!=='cheering'){SFX.tap();showModal('book')}}
 $('go').onclick=launch
 $('hold').onclick=()=>{if(g.phase!=='cheering')showModal('pause')}
 $('sound').onclick=()=>{g.muted=!g.muted;SFX.mute(g.muted);soundIcon();SFX.tap();save()}
 $('overlay').onclick=e=>{
  const el=e.target.closest('button')
  if(!el){
   if(e.target===$('overlay')&&['pause','book','levels'].includes(modal))closeCurrent()
   return
  }
  if(el.dataset.id!==undefined&&!el.disabled){
   const id=Number(el.dataset.id);bookDetail(id);SFX.select(toys[id].key)
  }
  if(el.dataset.level!=null&&!el.disabled){
   const l=Number(el.dataset.level)
   if(l===stage){closeCurrent();return}
   hideModal();assist=0
   const resume=g.cleared<starts[l+1]&&g.cleared>=starts[l]?g.cleared:starts[l]
   moveStage(resume);prepare();SFX.reward();return
  }
  switch(el.dataset.do){
   case 'grownups':if(modal==='pause')$('storeViewer')?.showModal();break
   case 'playroom':openPlayroom();break
   case 'page':showModal('book',1-leafPage);SFX.tap();break
   case 'close':case 'next':closeCurrent();break
   case 'fullscreen':screenMode.toggle();break
   case 'retry':hideModal();prepare();SFX.tap();break
   case 'choose':{const id=Number($('detail').dataset.id);hideModal();choose(id);break}
  }
 }
 window.addEventListener('keydown',e=>{
  if($('toyRoom').open||$('storeViewer')?.open)return
  SFX.unlock()
  if(e.key==='Escape'){
   if(modal)closeCurrent()
   else if(g.phase!=='cheering')showModal('pause')
  }else if(!modal&&/^[1-6]$/.test(e.key))choose(g.tray[Number(e.key)-1])
  else if(!modal&&e.code==='Space'&&!e.repeat&&!e.target.closest('button')){
   e.preventDefault()
   if(g.phase==='play')$('reel').click();else launch()
  }
 })
 document.addEventListener('visibilitychange',()=>{
  drag=null;frameAt=0
  if(!document.hidden)scheduleFit()
  if(document.hidden&&!modal&&g.phase==='play')showModal('pause')
  SFX.pause(document.hidden||modal==='pause'||$('toyRoom').open)
 })
}
function loop(now){
 const dt=frameAt?lim((now-frameAt)/1000,0,.09):0
 frameAt=now
 if(!modal&&!document.hidden){
  const parts=Math.max(1,Math.ceil(dt/.022))
  for(let i=0;i<parts;i++)tick(dt/parts)
  progress();draw();Reel.frame()
  if(notice&&$('live').textContent!==notice.title)$('live').textContent=notice.title
 }
 requestAnimationFrame(loop)
}
async function init(){
 // Subscribe before any asynchronous decoding. Safari may deliver viewport
 // changes in several steps as the browser controls and safe areas settle.
 window.addEventListener('resize',scheduleFit)
 window.addEventListener('orientationchange',scheduleFit)
 window.addEventListener('pageshow',scheduleFit)
 window.visualViewport?.addEventListener('resize',scheduleFit)
 if('ResizeObserver' in window)new ResizeObserver(scheduleFit).observe(game)
 fit()
 await Promise.all(['land','tallLand','toySheet','foeSheet','garden','glade','newToys','newFoes'].map(k=>$(k).decode()))
 readGame();Reel.init();remount()
 inputEvents();ready=true;fit();requestAnimationFrame(loop)
}
init()
