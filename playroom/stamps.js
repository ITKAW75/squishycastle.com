// One small enamel charm for each kind of magic. Build once and reuse per burst.
window.makeSquishyStamp = function makeSquishyStamp(fx, variant = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')
  c.translate(64, 64)
  c.lineJoin = c.lineCap = 'round'
  const flip = variant % 2 === 1
  const pi = Math.PI, tau = 2 * pi
  const white = '#fff', rose = '#c02c68', grape = '#7737bc', ocean = '#157dcc'
  function local(x, y, size, angle, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(size, size)
    draw()
    c.restore()
  }
  function path(...points) {
    c.beginPath()
    c.moveTo(...points[0])
    for (const p of points.slice(1)) {
      if (p.length === 2) c.lineTo(...p)
      else if (p.length === 4) c.quadraticCurveTo(...p)
      else c.bezierCurveTo(...p)
    }
  }
  function fill(color) {
    c.fillStyle = color
    c.fill()
  }
  function stroke(color, width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function shape(color, ...points) {
    path(...points)
    fill(color)
  }
  function circle(x, y, r, ry = r, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, r, ry, angle, 0, tau)
  }
  function spot(color, ...args) {
    circle(...args)
    fill(color)
  }
  function glint(x, y, r, color = white) {
    local(x, y, r, 0, () => {
      shape(color, [0,-1.2], [.15,-.19, .94,0], [.15,.19, 0,1.2], [-.15,.19, -.94,0], [-.15,-.19, 0,-1.2])
    })
  }
  function gloss(x, y, size = 1) {
    spot('#ffffffec', x, y, 5*size, 10*size, .72)
    spot(white, x-6*size, y+13*size, 2.6*size)
  }
  function glaze(colors, top = -45, bottom = 45) {
    const gradient = c.createLinearGradient(-12, top, 12, bottom)
    colors.forEach((color, i) => gradient.addColorStop(i/(colors.length-1), color))
    return gradient
  }
  function enamel(edge, color, rim = 13, width = 6) {
    c.closePath()
    if (rim) stroke(white, rim)
    stroke(edge, width)
    fill(color)
  }
  function heart(edge, color) {
    path([0,45], [-94,-12,-27,-75,0,-29], [27,-75,94,-12,0,45])
    enamel(edge, color)
    gloss(-29, -25)
    glint(28, -9, 10)
  }
  function star(r, inner, points = 5, angle = 0) {
    c.beginPath()
    for (let i=0; i<2*points; i++) {
      const a = i*pi/points+angle
      const d = i%2 ? inner : r
      c.lineTo(Math.sin(a)*d, -Math.cos(a)*d)
    }
    c.closePath()
  }
  function starCandy() {
    star(46, 24)
    stroke(white, 21)
    stroke('#cf761b', 13)
    const gold = glaze(['#ffffbb','#ffe844','#ffab12','#ff832b'])
    stroke(gold, 6)
    fill(gold)
    shape('#fff691', [0,-37], [0,4], [-29,-10], [-10,-14])
    gloss(-11, -14, .75)
    glint(16, 13, 9)
  }
  function diamond(top, mid, low, edge) {
    path([-46,-13], [-27,-38], [27,-38], [46,-13], [0,44])
    enamel(edge, glaze([top,mid,low]))
    shape(low, [-46,-13], [0,44], [-18,-13])
    shape('#fff7', [-46,-13], [-27,-38], [-18,-13])
    shape('#fff8', [-18,-13], [0,-38], [18,-13])
    shape('#fff4', [46,-13], [0,44], [18,-13])
    path([-45,-13],[45,-13])
    stroke('#ffffffaa', 3)
    path([-27,-38], [-18,-13], [0,44], [18,-13], [27,-38])
    stroke('#ffffff77', 2)
    glint(-26,-16,14)
  }
  function ice(mint) {
    function branches() {
      c.beginPath()
      for(let i=0;i<6;i++){
        c.moveTo(0,0)
        c.lineTo(0,-43)
        c.moveTo(-12,-34)
        c.lineTo(0,-23)
        c.lineTo(12,-34)
        c.rotate(pi/3)
      }
    }
    branches()
    stroke(white, 22)
    stroke(mint ? '#0e967f' : ocean, 15)
    stroke(mint ? '#55ffd2' : '#65ddff', 8.5)
    stroke('#eaffff', 3.5)
    star(17, 11, 6)
    enamel(mint ? '#0e967f' : '#3caaff', white, 0, 4)
    spot(mint ? '#2cdba4' : '#45c6ff', 0, 0, 6)
  }
  function ball(edge, color) {
    circle(0,0,45)
    enamel(edge, color)
    circle(0,0,41)
    stroke('#ffffff88', 3)
    path([-28,28],[-4,46,21,27])
    stroke('#fff6',6)
    gloss(-23,-22,1.25)
    glint(29,2,10)
  }
  function leaf() {
    path([-28,31], [-60,-16, -11,-35, 41,-42], [43,17, 17,51, -28,31])
    enamel('#268845',glaze(['#f4ff75','#a4e945','#56c735','#1caa54']))
    path([-40,44],[-9,9, 22,-18])
    stroke('#268845',8)
    stroke('#f8ffc8',3)
    path([-14,14],[-13,-7])
    stroke('#efff9d',4)
    path([0,2],[23,-1])
    stroke('#efff9d',4)
    gloss(-17,-17,.8)
  }
  function rainbow() {
    c.beginPath()
    c.arc(0,22,31,pi,tau)
    stroke(white, 46)
    stroke('#8b49bf', 39)
    stroke('#ff5691',32)
    c.lineCap='butt'
    for (const [i, hue] of ['#ffef65','#69ed97','#65d8ff','#ab79ff'].entries()) {
      c.beginPath()
      c.arc(0,22,38-6*i, pi,tau)
      stroke(hue,6.5)
    }
    c.lineCap='round'
    for(const x of [-31,31]) {
      local(x, 26, 1, 0, () => {
        path([-12,13],[-25,13,-24,-5,-13,-5],[-12,-19,8,-21,11,-7],
          [26,-6,25,13,12,13])
        enamel('#9764cb',glaze([white,white,'#e4d5ff'],-12,15),8,4)
      })
    }
    glint(0,-33,12)
  }
  function flower(center) {
    c.beginPath()
    for(let i=0;i<5;i++) {
      c.moveTo(0,0)
      c.bezierCurveTo(-54,-28,-6,-68,5,-39)
      c.quadraticCurveTo(31,-46,0,0)
      c.rotate(tau/5)
    }
    enamel('#c53876',glaze(['#ffd3db','#ff91c1','#fb4f94']))
    for(let i=0;i<5;i++) {
      spot('#fff9',-13,-32,4,8,.52)
      c.rotate(tau/5)
    }
    circle(0,0,15)
    enamel('#e17f22','#ffda3d',0)
    spot(white,-4,-5,4)
    if(center)glint(16,4,8)
  }
  function drop(edge,color) {
    path([0,-48],[-9,-20,-36,-7,-36,15],[-36,58,36,58,36,15],[36,-7,9,-20,0,-48])
    enamel(edge,color)
    gloss(-18,2)
    glint(15,19,10)
  }

  if (flip) c.scale(-1,1)
  switch (fx) {
    case 'heart':
      heart(rose,glaze(['#ffd4e8','#ff79aa','#f92972','#f11867']))
      break
    case 'ice':
      ice(false)
      break
    case 'fire':
      path([-2,-49],[20,-37,26,-18,23,-7],[36,-11,35,-19],[63,22,30,48,0,48],
        [-35,48,-55,19,-36,-16],[-35,-4,-23,-3],[-30,-21,-1,-26,-2,-49])
      enamel('#ca361d',glaze(['#fffa9d','#ffaa2e','#ff7616','#fc3939']))
      shape('#ffec57',[-2,40],[-39,38,-23,-1,-4,-16],[-4,-4,14,1,11,13],[20,9,20,5],[36,28,13,41,-2,40])
      shape('#fffbd7',[0,39],[-19,35,-4,19,-1,10],[4,19,18,35,0,39])
      glint(-10,-21,9)
      break
    case 'gold':
      starCandy()
      break
    case 'gem':
      path([-7,-45],[0,-13,7,-6,42,3],[8,12,1,19,-7,46],[-14,19,-21,11,-48,3],[-21,-7,-15,-12,-7,-45])
      enamel(grape,glaze(['#ffe6ff','#e39cff','#aa5dff','#6b4ae6']))
      glint(-7,3,21)
      glint(33,-28,18,grape)
      glint(33,-28,12,'#fff39d')
      break
    case 'leaf':
      leaf()
      break
    case 'bubble':
      ball('#00a2c2',glaze(['#83ffe8','#d7fffbb0','#5ecffe99','#53f7fd']))
      spot('#fff9',12,-26,12,5,.5)
      break
    case 'bolt':
      path([0,-48],[37,-48],[14,-10],[41,-10],[-18,48],[-5,10],[-40,10])
      enamel('#d67416',glaze(['#fffcad','#ffff49','#ffb310','#ff9e14']),16,8)
      path([-24,0],[0,-37],[19,-37])
      stroke(white,6)
      break
    case 'moon':
      path([17,-44],[-46,-53,-66,24,-16,43],[9,54,36,43,44,16],[6,29,-22,-16,17,-44])
      enamel('#6558ba',glaze(['#fffa9f','#ffdb73','#fdab4d']))
      gloss(-27,-22)
      local(26,-16,.4,.23,starCandy)
      break
    case 'berry':
      path([0,-27],[-77,-61,-38,41,0,46],[38,41,77,-61,0,-27])
      enamel('#b32453',glaze(['#ffbaa5','#ff506a','#ed1e49']))
      path([0,-31],[-17,-48,-32,-37],[-24,-30],[-33,-21],[-10,-22],[-2,-11],[10,-22],[29,-20],[21,-31],[30,-40],[8,-37],[1,-48])
      enamel('#32823f','#9bdc4b',0,5)
      for(const x of [-23,0,23])spot('#fff4a0',x,0,3,5)
      for(const x of [-12,12])spot('#fff4a0',x,17,3,5)
      spot('#fff4a0',0,31,3,4)
      gloss(-32,-13,.72)
      break
    case 'sun':
      star(49,31,10)
      enamel('#ef761b','#ffb61e')
      circle(0,0,29)
      enamel('#fa840d',glaze(['#fffdda','#fff664','#ffc627']),0)
      gloss(-14,-12)
      glint(9,12,11)
      break
    case 'rainbow':
      rainbow()
      break
    case 'pearl':
      ball('#d97b98',glaze(['#fffceb','#ffdde7','#f699c0','#b296ff']))
      spot('#fff9',-7,-9,16)
      glint(11,-13,14)
      break
    case 'mint':
      local(0,0,.89,.31,()=>ice(true))
      glint(31,-36,12,'#0a9c81')
      glint(31,-36,8)
      break
    case 'star':
    case 'wish':
      for (const [i,color] of (fx==='wish'?['#ff5f93','#ffdd5c','#71eaa7','#6ddfff','#ad6eff']:['#ff992d','#ffea55','#ffbd19']).entries()) {
        const y = -4+i*(fx==='wish'?6:11)
        path([12,y-14],[-14,y-10,-44,y+27])
        stroke(white,fx==='wish'?11:14)
        stroke(color,fx==='wish'?7:10)
      }
      local(12,-12,.74,.19,starCandy)
      if(fx==='wish')glint(12,-13,16)
      break
    case 'cloud':
      path([-27,31],[-54,31,-56,0,-32,-8],[-34,-37,9,-49,22,-16],[43,-22,60,18,30,30],[-27,31])
      enamel('#9363d8',glaze(['#fff','#faf4ff','#bb9aff']))
      glint(25,-26,15,'#ffc924')
      gloss(-16,-15,.85)
      star(10,5)
      fill('#be87ff')
      break
    case 'petal':
      flower(true)
      break
    case 'honey':
      drop('#cf7308',glaze(['#fffcc1','#ffe340','#ffac0d','#ff7f00']))
      break
    case 'cocoa':
      for (const [x,y,r] of [[-38,-36,7],[33,-30,9]]) {
        circle(x,y,r)
        enamel('#814121','#d88948',10,4)
      }
      path([-27,-6],[-44,-41,-22,-9,-14,-20],[-10,-24,-15,-49,3,-44],[20,-38,3,-10,23,-8],[45,-8,60,23,28,28],[20,32,14,48,0,46],[-23,42,-12,23,-28,30],[-42,33,-51,9,-27,-6])
      enamel('#713321',glaze(['#fdb571','#ad5c31','#733320']))
      gloss(-11,-5)
      glint(17,15,10,'#ffe69d')
      break
    case 'confetti':
      for(const [x,y,a,color,edge] of [[-27,-16,-.49,'#fa568d','#bc1b68'],[23,-23,.61,'#4bcff9','#3585e3'],[7,27,1.06,'#ffe446','#ea9320']]) {
        local(x,y,1,a,()=>{
          path([0,-14],[0,14])
          stroke(white,29)
          stroke(edge,23)
          stroke(color,16)
          stroke('#fff8',4)
        })
      }
      glint(-20,20,13,grape)
      break
    case 'spray':
      drop(ocean,glaze(['#9effff','#5ce0ff','#208fff']))
      for(const x of [-1,1]){
        local(38*x,-28,.31,x*.6,()=>drop(ocean,'#56cfff'))
      }
      break
    case 'shell':
      path([0,41],[-45,6,-52,-8,-42,-20],[-36,-28,-27,-24],[-26,-39,-13,-34],[-4,-49,11,-34],[26,-40,29,-24],[45,-28,46,-11],[50,3,31,20,0,41])
      enamel('#d4507e',glaze(['#ffeace','#ff8d99','#ff777b']))
      for(const x of [-36,-22,0,22,36]){
        path([0,29],[x,-34+Math.abs(x)*.55])
        stroke('#fff8c8',4)
      }
      local(0,29,.35,0,()=>ball('#b172ca',glaze(['#fff','#ffe1f2','#df99ff'])))
      break
    case 'seed':
      path([-48,-8],[0,-45],[48,-8],[42,55,-42,55,-48,-8])
      enamel('#328449','#7ed943')
      shape('#f9ffd9',[-43,-11],[0,-44],[43,-11],[36,41,-36,41,-43,-11])
      shape('#ff5476',[-38,-16],[0,-44],[38,-16],[32,29,-32,29,-38,-16])
      for(const x of [-21,0,21])spot('#60263b',x,x===0?-10:-15,3.7,6,x*-.022)
      glint(-27,10,10)
      break
    case 'cherry':
      path([-27,17],[-1,-10,7,-43],[25,-32,28,21])
      stroke(white,15)
      stroke('#428249',9)
      local(-19,-33,.33,.98,leaf)
      for(const x of [23,-23]) {
        local(x,x===23?13:22,.58,0,()=>ball('#bd2860',glaze(['#ffc2d4','#ff315f','#cb2564'])))
      }
      glint(26,-10,11)
      break
    case 'paw':
      for(const x of [-39,-15,15,39]) {
        const y=Math.abs(x)>20?-9:-31
        circle(x,y,10,14,x*.015)
        enamel('#c75f24',glaze(['#fff495','#ff9e37'],y-14,y+14),10,5)
        spot(white,x-2,y-5,3.4)
      }
      path([0,36],[-53,60,-39,8,0,-5],[39,8,53,60,0,36])
      enamel('#c75f24',glaze(['#ffe890','#ff8b24'],0,38))
      gloss(-13,15,.7)
      break
    case 'peach':
      local(0,7,.91,0,()=>heart('#de5857',glaze(['#ffef92','#ffa569','#f75678'])))
      local(11,-32,.36,.37,leaf)
      break
    case 'crystal':
      diamond('#ffcbff','#c56bff','#812be7','#7336b9')
      break
    case 'silver':
      star(48,14,4)
      enamel('#5271bd',glaze(['#fff','#bbe8ff','#89a0fa']))
      shape(white,[0,-39],[0,0],[-37,0],[-9,-10])
      shape('#6c9bf5',[0,39],[0,0],[37,0],[9,10])
      glint(30,-30,12,'#729aff')
      glint(30,-30,8)
      break
    case 'axie':
      ball('#bf64b8',glaze(['#7effff','#ffe0fc99','#fb98d6','#ce97ff']))
      local(0,3,.55,0,()=>heart(rose,glaze(['#ffd4e8','#ff6092','#ee3186'])))
      break
    case 'spiral':
      c.beginPath()
      for(let i=0;i<=120;i++){
        const a=i*.10, r=4+i*.34
        c.lineTo(-Math.sin(a)*r,Math.cos(a)*r)
      }
      stroke(white,23)
      stroke(ocean,17)
      stroke('#58d7ff',11)
      stroke('#dcfcff',4)
      glint(28,29,16)
      break
    case 'lily':
      path([0,3],[-15,-41],[-74,-26,-43,54,11,40],[53,33,62,-22,14,-42])
      enamel('#238353',glaze(['#d5ff75','#85db45','#3fbd58']))
      local(10,8,.55,.21,()=>flower(false))
      glint(-27,-5,10)
      break
    default:
      starCandy()
  }
  return canvas
}
