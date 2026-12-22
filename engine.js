'use strict'
// UTM East is +x, South is +z, vertical coordinates are metres above 500 m.
const T=THREE,{houses,roads,features}=land,{trees}=survey
const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,2300)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const screen3=renderer.domElement
document.body.append(screen3)
function resize(){
 const width=document.body.clientWidth,height=document.body.clientHeight
 if(!width||!height)return
 camera.aspect=width/height
 camera.updateProjectionMatrix()
 const pixelBudget=touchDevice?1400000:2350000
 const ratio=Math.min(touchDevice?2:1.5,devicePixelRatio,Math.sqrt(pixelBudget/(width*height)))
 renderer.setDrawingBufferSize(width,height,ratio)
}
new ResizeObserver(resize).observe(document.body)
window.addEventListener('resize',resize)
resize()
const {sin,cos,hypot,abs,min,max,floor,PI}=Math,clamp=(n,a,b)=>max(a,min(n,b))
function randomSource(seed){
 return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
}
const sun=new T.DirectionalLight(0xffefd8,2.64)
scene.background=new T.Color(0xd3e0e6)
scene.fog=new T.FogExp2(0xcddde7,.00134)
const ambientSky=new T.HemisphereLight(0xd9eaff,0xe3c7ac,1.39)
const nightMode={value:0}
scene.add(sun,sun.target,ambientSky)
function toggleNight(){
 const dark=!nightMode.value
 nightMode.value=Number(dark)
 sun.intensity=dark?0:2.64
 ambientSky.color.set(dark?0x97baff:0xd9eaff)
 ambientSky.groundColor.set(dark?0x63759a:0xe3c7ac)
 ambientSky.intensity=dark?.56:1.39
 scene.fog.color.set(dark?0x182940:0xcddde7)
 scene.fog.density=dark?.0028:.00134
 scene.background.set(dark?0x182940:0xd3e0e6)
 renderer.shadowMap.needsUpdate=!dark
 setVehicleNight(dark)
}
renderer.shadowMap.enabled=!touchDevice
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:300})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.048
sun.shadow.bias=-.00015
const lighting=new T.Vector3(-45,95,89)
const levels=[]
function track(mesh,x,z,range,near=0){
 levels.push({mesh,x,z,range,near})
}
let shadowCarX=null,shadowCarZ=null,shadowAngle=null
function updateScene(){
 const {x,y,z}=camera.position
 const sx=Math.round(x/8)*8,sz=Math.round(z/8)*8
 if(sun.target.position.x!==sx||sun.target.position.z!==sz||shadowCarX!==driver.x||shadowCarZ!==driver.z||shadowAngle!==driver.a){
  renderer.shadowMap.needsUpdate=!nightMode.value
  shadowCarX=driver.x;shadowCarZ=driver.z;shadowAngle=driver.a
 }
 sun.target.position.set(sx,height(sx,sz),sz)
 sun.position.copy(sun.target.position).add(lighting)
 sky.position.copy(camera.position)
 grassPatch(x,y,z)
 for(const m of levels){
  const ds=(m.x-x)**2+(m.z-z)**2
  m.mesh.visible=ds<=m.range*m.range&&ds>=m.near*m.near
 }
 for(const tile of terrainTiles){
  const ds=(tile.x-x)**2+(tile.z-z)**2
  tile.mesh.visible=ds<1550*1550
  const index=tile.index[ds<150**2?0:ds<355**2?1:2]
  if(tile.mesh.geometry.index!==index)tile.mesh.geometry.setIndex(index)
 }
}
function makeCanvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')
}
function texture(canvas,linear=false){
 const t=new T.CanvasTexture(canvas)
 if(!linear)t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 return t
}
const pending=[]
function loadImage(data,png=false){
 const img=new Image(),t=new T.Texture(img)
 if(!png)t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 pending.push(new Promise((resolve,reject)=>{
  img.onload=()=>{t.needsUpdate=true;resolve()}
  img.onerror=()=>reject(Error('Textur konnte nicht gelesen werden'))
 }))
 img.src='data:image/'+(png?'png':'jpeg')+';base64,'+data
 return t
}
// Seamless fractal noise: red = rolling clouds, green = fine aggregate, blue = soil.
function noiseField(){
 const n=512,data=new Uint8Array(n*n*4),f=randomSource(9247)
 const values=new Float32Array(n*n)
 for(let s=4;s<=n;s*=2){
  const r=Float32Array.from({length:s*s},()=>f()-.5)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x*s/n,v=y*s/n,a=floor(u),b=floor(v)
   const k=u-a,l=v-b,tx=k*k*(3-2*k),ty=l*l*(3-2*l)
   const A=b*s,B=((b+1)%s)*s,c=(a+1)%s
   const m=(r[A+a]*(1-tx)+r[A+c]*tx)*(1-ty)+(r[B+a]*(1-tx)+r[B+c]*tx)*ty
   values[y*n+x]+=m*Math.pow(4/s,.64)
  }
 }
 for(let i=0;i<values.length;i++){
  data[4*i]=clamp(128+values[i]*159,0,255)
  data[4*i+1]=floor(f()*256)
  data[4*i+2]=clamp(128+values[i]*95+(f()-.5)*95,0,255)
  data[4*i+3]=255
 }
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
 return t
}
const noiseMap=noiseField()
const sky=new T.Mesh(new T.SphereGeometry(1950,44,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{lightDir:{value:lighting.clone().normalize()},clouds:{value:noiseMap},night:nightMode},
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;
 uniform vec3 lightDir;uniform sampler2D clouds;uniform float night;
 void main(){
  vec3 d=normalize(ray);float up=max(0.,d.y);
  float glare=max(0.,dot(d,lightDir));
  vec3 color=mix(vec3(.61,.73,.81),vec3(.044,.226,.53),pow(up,.52));
  color+=vec3(.6,.5,.38)*pow(glare,11.)+vec3(1.,.88,.67)*pow(glare,550.);
  vec2 p=d.xz/(up+.07)*.3;
  float n=texture2D(clouds,p).r*.69+texture2D(clouds,p*2.7).r*.23+texture2D(clouds,p*7.9).r*.08;
  float alpha=smoothstep(.525,.754,n)*smoothstep(.01,.17,up);
  float rim=texture2D(clouds,p-lightDir.xz*.023).r;
  float backlight=clamp((n-rim)*3.5,0.,1.);
  color=mix(color,mix(vec3(.54,.62,.75),vec3(1.,.992,.96),smoothstep(.49,.79,n)+.32*backlight)+.12*glare,alpha*.96);
  if(night>.5){
   vec2 st=d.xz/(1.+up)*198.;
   vec2 cell=floor(st);
   float seed=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
   float star=smoothstep(.979,1.,seed)*(1.-smoothstep(.0,.21,length(fract(st)-.5)));
   color=mix(vec3(.009,.022,.051),vec3(.001,.003,.014),sqrt(up));
   color+=vec3(.61,.76,1.)*star*smoothstep(.02,.25,up)*(1.-alpha);
   color=mix(color,vec3(.022,.035,.063),.57*alpha);
  }
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`
}))
// Draw behind opaque geometry using the depth buffer to skip hidden sky pixels.
sky.renderOrder=5;scene.add(sky)
const H=new Int16Array(Uint8Array.from(atob(land.heights),c=>c.charCodeAt(0)).buffer)
function height(x,z){
 let u=clamp((x+1000)*.5,0,999.999),v=clamp((z+1000)*.5,0,999.999),i=floor(u)+1001*floor(v)
 u%=1;v%=1
 return (u+v<=1?H[i]*(1-u-v)+H[i+1]*u+H[i+1001]*v:H[i+1002]*(u+v-1)+H[i+1]*(1-v)+H[i+1001]*(1-u))/100
}
const terrainTiles=[]
const photoMap=loadImage(land.photo),roadMap=loadImage(land.field,true)
roadMap.anisotropy=8;photoMap.anisotropy=8

