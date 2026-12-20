// A rounded, textured gel surface. Depth follows the actual outline of the selected toy.
const vertex = `
  attribute vec3 position;
  varying vec2 uv;
  varying vec3 light;
  uniform mediump vec3 pressure;
  uniform vec2 motion;
  void main() {
    float q=pressure.z;
    vec2 p=(position.xy-.5)*2.;
    float depth=position.z;
    uv=position.xy;
    float d=distance(p,pressure.xy);
    float indent=exp(-d*d*3.8);
    float z=depth*(1.-.33*q*indent);
    // Compress against the plinth and displace the gel towards the free sides.
    float band=max(0.,1.-p.y*p.y);
    float x=p.x*(1.+q*(.09+.175*band)) + q*(p.x-pressure.x)*indent*.18;
    float y=p.y+(1.-p.y)*q*(.255+.072*indent);
    x+=(.045*q*pressure.x+motion.x*.095)*(1.-p.y)-motion.x*z*.19;
    y+=.035*q*band*pressure.y-motion.y;
    light=vec3(p.x-.36*motion.x,p.y+q*indent*.28,z);
    gl_Position=vec4(x*.735,-y*.735,-z*.12,1.);
  }`
const fragment = `
  precision mediump float;
  uniform sampler2D image;
  varying vec2 uv;
  varying vec3 light;
  uniform mediump vec3 pressure;
  void main(){
    vec4 c=texture2D(image,uv);
    if(c.a<.002) discard;
    vec3 n=normalize(vec3(light.xy,light.z+.28));
    vec3 h=normalize(vec3(-.52,-.68,1.));
    float spec=pow(max(0.,dot(n,h)),35.);
    float rim=pow(1.-abs(n.z),2.);
    float s=spec*(.15+pressure.z*.2)+.35*rim;
    c.rgb=mix(c.rgb,vec3(c.a),s);
    gl_FragColor=c;
  }`

function surface(gl) {
  const program = gl.createProgram()
  function compile(type,src) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER,vertex)
  compile(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const grid=60, row=grid+1
  const triangles=[]
  for(let y=0;y<grid;y++) for(let x=0;x<grid;x++){
    const k=y*row+x
    triangles.push(k,k+1,k+row,k+row,k+1,k+row+1)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  const point=gl.getAttribLocation(program,'position')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point,3,gl.FLOAT,false,0,0)
  const touch=gl.getUniformLocation(program,'pressure')
  const motion=gl.getUniformLocation(program,'motion')
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  const stencil=document.createElement('canvas')
  stencil.width=stencil.height=row
  const mask=stencil.getContext('2d',{willReadFrequently:true})
  return {
    set(input) {
      mask.clearRect(0,0,row,row)
      mask.drawImage(input,0,0,row,row)
      const alpha=mask.getImageData(0,0,row,row).data
      // Two-pass distance to the nearest transparent edge supplies the height field.
      const distance=new Float32Array(row*row)
      for(let k=0;k<distance.length;k++) {
        if (alpha[4*k+3]<80 || k%row===0 || k%row===grid || k<row || k>=row*grid) continue
        distance[k]=Math.min(distance[k-1]+1,distance[k-row]+1,distance[k-row-1]+1.41,distance[k-row+1]+1.41)
      }
      const points=new Float32Array(row*row*3)
      for(let k=distance.length-1;k>=0;k--) {
        if(distance[k]) distance[k]=Math.min(distance[k],distance[k+1]+1,distance[k+row]+1,distance[k+row+1]+1.41,distance[k+row-1]+1.41)
        const t=Math.min(1,distance[k]/(grid*.42))
        points.set([k%row/grid,Math.floor(k/row)/grid,Math.sqrt(t*(2-t))],k*3)
      }
      gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input)
    },
    render(q,x,y,tilt,bounce){
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform3f(touch,x,y,q)
      gl.uniform2f(motion,tilt,bounce)
      gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0)
    }
  }
}

// Let browsers without WebGL keep the same press, release and magic interactions.
function simple(canvas){
  const ctx=canvas.getContext('2d')
  let src
  return {
    set(input){src=input},
    render(q,x,y,tilt,bounce){
      const w=canvas.width,u=w*.735
      ctx.clearRect(0,0,w,w)
      ctx.save()
      ctx.translate(w/2,w/2+u*(.5-bounce*.5))
      ctx.rotate(.055*tilt)
      const wide=u*(1+.225*q),high=u*(1-.265*q)
      ctx.drawImage(src,-wide/2+x*q*4,-high,wide,high)
      ctx.restore()
    }
  }
}

export function makeModel(canvas) {
  const source=document.createElement('canvas')
  source.width=source.height=320
  const ink=source.getContext('2d')
  let model, last=[0,0,0,0,0]
  function setup(){
    try{
      const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true})
      if(gl) model=surface(gl)
    } catch {
      const replacement=canvas.cloneNode()
      canvas.replaceWith(replacement)
      canvas=replacement
    }
    model ||= simple(canvas)
  }
  setup()
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
  canvas.addEventListener('webglcontextrestored',()=>{model=null;setup();model.set(source);model.render(...last)})
  return {
    set(sheet){
      const scale=306/Math.max(sheet.naturalWidth,sheet.naturalHeight), w=sheet.naturalWidth*scale,h=sheet.naturalHeight*scale
      ink.clearRect(0,0,320,320)
      ink.drawImage(sheet,(320-w)/2,(320-h)/2,w,h)
      model.set(source)
    },
    draw(q,x,y,tilt,bounce){
      last=[q,x,y,tilt,bounce]
      model.render(...last)
    }
  }
}
