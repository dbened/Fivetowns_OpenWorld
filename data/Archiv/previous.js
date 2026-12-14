'use strict'
const T=THREE,[houses,roads,H,trees,jpg]=world,scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.05,1600)
const renderer=new T.WebGLRenderer({antialias:true}),screen3=renderer.domElement
document.body.append(screen3)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.background=new T.Color(0x9acaec)
scene.fog=new T.FogExp2(0xd7e6ea,.0026)
const sun=new T.DirectionalLight(0xffefd4,2.1)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:240})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.045
sun.shadow.bias=-.0002
scene.add(sun.target)
scene.add(sun,new T.HemisphereLight(0xfffaff,0xd7d3bd,1.88))
const {sin,cos,hypot,abs,min,max,floor}=Math, clamp=(x,a,b)=>max(a,min(x,b))
function height(x,z){
 let u=clamp((x+998)/4,0,498.999),v=clamp((z+998)/4,0,498.999),i=floor(u)+500*floor(v)
 u%=1;v%=1
 return (u+v<=1?H[i]*(1-u-v)+H[i+1]*u+H[i+500]*v:H[i+501]*(u+v-1)+H[i+1]*(1-v)+H[i+500]*(1-u))/100
}
let ground=new T.PlaneGeometry(1996,1996,499,499).rotateX(-Math.PI/2)
H.forEach((v,i)=>ground.attributes.position.setY(i,v/100))
ground.computeVertexNormals()
const photo=new Image()
photo.onload=()=>{
 let c=document.createElement('canvas');c.width=c.height=4096
 let g=c.getContext('2d');g.drawImage(photo,0,0)
 g.translate(2048,2048);g.scale(2.048,2.048);g.lineCap=g.lineJoin='round'
 for(let [name,w,p] of roads){
  g.beginPath();for(let [x,z] of p)g.lineTo(x,z)
  g.lineWidth=w;g.strokeStyle=w<4?'#bfb6a83d':'#888889bb';g.stroke()
 }
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 map.repeat.setScalar(.998);map.offset.setScalar(.001)
  let material=new T.MeshLambertMaterial({map})
 // Add fine surface grain in world coordinates
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec2 q=floor(vMapUv*80000.);
  vec3 p=fract(vec3(q.xyx)*.1031);
  p+=dot(p,p.yzx+33.33);
  diffuseColor.rgb*=.88+.24*fract((p.x+p.y)*p.z);
  `)
 }
 for(let i=0;i<499;i+=50)for(let j=0;j<499;j+=50){
  let w=min(50,499-i),h=min(50,499-j)
  let tile=new T.PlaneGeometry(4*w,4*h,w,h).rotateX(-Math.PI/2)
  for(let k=0;k<(w+1)*(h+1);k++){
   let l=i+k%(w+1)+500*(j+floor(k/(w+1)))
   for(let attr of ['position','normal','uv'])tile.attributes[attr].copyAt(k,ground.attributes[attr],l)
  }
  let mesh=new T.Mesh(tile,material);mesh.receiveShadow=true;scene.add(mesh)
 }
 requestAnimationFrame(loop)
}
photo.src='data:image/jpeg;base64,'+jpg
// Spatial index for wall segments and tree trunks
const cells=new Map(),key=(x,z)=>floor(x/16)*1000+floor(z/16)
function segment(a,b,c,d,r=0){
 for(let x=floor((min(a,c)-r)/16);x<=floor((max(a,c)+r)/16);x++)
 for(let z=floor((min(b,d)-r)/16);z<=floor((max(b,d)+r)/16);z++){
  let k=x*1000+z;if(!cells.has(k))cells.set(k,[])
  cells.get(k).push([a,b,c,d,r])
 }
}
function dist(x,z,[a,b,c,d]){
 let u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 return hypot(x-a-t*u,z-b-t*v)
}
function blocked(x,z,r){
 if(max(abs(x),abs(z))>984)return true
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let list=cells.get(key(x,z)+i*1000+j)
  if(list)for(let s of list)if(dist(x,z,s)<r+s[4])return true
 }
 return false
}
let streets=[]
for(let [name,w,p] of roads)for(let i=1;i<p.length;i++)streets.push([...p[i-1],...p[i],name,w])
let seed=334,rand=()=> (seed=seed*16807%2147483647)/2147483647
// Batch by neighbourhood for frustum culling
const roofs=new Map()
function indexRoof(a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],q=c[1]-a[1],det=u*q-v*w
 if(abs(det)<.00001)return
 const triangle=[a,u,v,w,q,det,b[2]-a[2],c[2]-a[2]]
 for(let i=floor(min(a[0],b[0],c[0])/16);i<=floor(max(a[0],b[0],c[0])/16);i++)
 for(let j=floor(min(a[1],b[1],c[1])/16);j<=floor(max(a[1],b[1],c[1])/16);j++){
  const k=i*1000+j
  if(!roofs.has(k))roofs.set(k,[])
  roofs.get(k).push(triangle)
 }
}
function surface(x,z){
 let y=height(x,z)
 for(const [a,u,v,w,q,det,h1,h2] of roofs.get(key(x,z))||[]){
  const dx=x-a[0],dz=z-a[1],s=(dx*q-dz*w)/det,t=(dz*u-dx*v)/det
  if(s>=0&&t>=0&&s+t<=1)y=max(y,a[2]+s*h1+t*h2)
 }
 if(touches(x,z,driver,1.3))y=max(y,height(driver.x,driver.z)+1.65)
 return y
}
let batches=new Map(),batch
function select(x,z){
 let k=floor(x/100)*100+floor(z/100)
 if(!batches.has(k))batches.set(k,[[],[]])
 batch=batches.get(k)
}
function face(p,color,indices){
 let c=new T.Color(color)
 for(let i of indices){let [x,z,y]=p[i];batch[0].push(x,y,z);batch[1].push(c.r,c.g,c.b)}
}
for(let house of houses){
 let wall=[0xf2e5cb,0xe8dbc4,0xf5f2e7,0xf0ce9f,0xdddbd0][floor(rand()*5)]
 let roof=[0xa34b35,0x934635,0xb35434,0x605958,0x814537][floor(rand()*5)]
 for(let [type,p] of house){
  if(p.length<3)continue
  let [x,z]=p[0];select(x,z)
  if(!type){
   p.forEach(([a,b],i)=>{let [c,d]=p[(i+1)%p.length];segment(a,b,c,d)})
   continue
  }
  let y=min(...p.map(v=>v[2])),top=max(...p.map(v=>v[2]))
  let flat=p.map(([a,b,h])=>new T.Vector2(a,b))
  if(type===1){
   let [a,b]=p.reduce((m,v)=>hypot(v[0]-x,v[1]-z)>hypot(m[0]-x,m[1]-z)?v:m)
   let len=hypot(a-x,b-z)
   if(len<.01)continue
   let dx=(a-x)/len,dz=(b-z)/len
   flat=p.map(([u,v,h])=>new T.Vector2((u-x)*dx+(v-z)*dz,h))
   segment(x,z,a,b)
   // Window pairs on both sides of the plane, with the inward side hidden
   let eave=min(...p.filter(v=>v[2]>y+1).map(v=>v[2]),top)
   let count=floor(len/3.3)
   for(let h=y+1;h+1.25<eave&&h<y+11;h+=3)
   for(let i=0;i<count;i++)for(let offset of [-.025,.025]){
    let mid=len*(i+.5)/count
    let pt=(s,l)=>[x+dx*(mid+s)-dz*offset,z+dz*(mid+s)+dx*offset,h+l]
    face([pt(-.57,0),pt(.57,0),pt(.57,1.24),pt(-.57,1.24)],0x475967,[0,1,2,0,2,3])
    face([pt(-.66,-.08),pt(.66,-.08),pt(.66,0),pt(-.66,0)],0xffffff,[0,1,2,0,2,3])
   }
   p=p.map(([u,v,h])=>[u,v,h===y?min(y-1,height(u,v)-.5):h])
  }
  const triangles=T.ShapeUtils.triangulateShape(flat,[])
  if(type===2)for(const [i,j,k] of triangles)indexRoof(p[i],p[j],p[k])
  face(p,type===1?wall:top-y<.1?0x797775:roof,triangles.flat())
 }
}
for(let [pos,col] of batches.values()){
 if(!pos.length)continue
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})))
}
const trunk=new T.InstancedMesh(new T.CylinderGeometry(.13,.25,4,7),new T.MeshLambertMaterial({color:0x654435}),trees.length)
const leaf=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}),trees.length)
let obj=new T.Object3D(),n=0
for(let [x,z] of trees){
 if(blocked(x,z,3)||streets.some(s=>dist(x,z,s)<s[5]/2+2))continue
 let y=height(x,z),r=1.8+rand()*2.2
 segment(x,z,x,z,.23)
 obj.position.set(x,y+1.8,z);obj.scale.setScalar(1);obj.updateMatrix();trunk.setMatrixAt(n,obj.matrix)
 obj.position.y=y+2+r;obj.scale.set(r,r*1.35,r);obj.updateMatrix();leaf.setMatrixAt(n,obj.matrix)
 leaf.setColorAt(n++,new T.Color().setHSL(.23+rand()*.07,.38,.21+rand()*.12))
}
leaf.count=trunk.count=n;scene.add(leaf,trunk)

const car=new T.Group();scene.add(car)
function part(x,y,z,w,h,d,color,geo=new T.BoxGeometry(w,h,d)){
 let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
 mesh.position.set(x,y,z);car.add(mesh);return mesh
}
let paint=0x147889
part(0,.68,0,1.82,.74,4.12,paint)
part(0,1.29,.21,1.65,.55,2.38,0x243849)
part(0,1.59,.21,1.7,.1,2.4,paint)
part(0,.48,2.08,1.82,.18,.1,0x232627)
part(0,.74,2.07,.54,.15,.03,0xffffff)
for(let s of [-1,1]){
 part(.69*s,.88,2.07,.39,.2,.05,0xef3127)
 part(.64*s,.87,-2.07,.49,.21,.05,0xfff8d3)
 for(let z of [-.94,.18,1.35])part(.82*s,1.28,z,.07,.56,.11,paint)
 part(.96*s,1.12,-.78,.26,.12,.18,paint)
 for(let z of [-1.34,1.34])for(let [x,r,c] of [[.85,.37,0x191c21],[.88,.21,0xc0c6c7]])
 part(s*x,.38,z,0,0,0,c,new T.CylinderGeometry(r,r,.24,18)).rotation.z=Math.PI/2
}
const driver={x:-132,z:211,a:.3},person={x:-133.6,z:214.1},keys=new Set()
let driving=false,yaw=-.08,pitch=-.09,jump=0,vy=0,speed=0,look=0
function touches(x,z,p,r){
 for(let d of [-1.21,0,1.21])if(hypot(x-p.x+d*sin(p.a),z-p.z+d*cos(p.a))<r)return true
 return false
}
let flying=false,sprint=false,lastSpace=-Infinity,airY=null
function change(){
 if(flying||airY!==null)return
 lastSpace=-Infinity
 if(!driving){
  if(hypot(person.x-driver.x,person.z-driver.z)>3.6)return
  driving=true;look=0;pitch=-.25;jump=vy=0
 }else if(abs(speed)<.6){
  for(let d of [-1.8,1.8])for(let t of [0,1,-1]){
   let x=driver.x+d*cos(driver.a)+t*sin(driver.a),z=driver.z-d*sin(driver.a)+t*cos(driver.a)
   if(!blocked(x,z,.4)&&!blocked((x+driver.x)/2,(z+driver.z)/2,.38)){
    Object.assign(person,{x,z});driving=false;speed=0;yaw=driver.a;pitch=-.08;return
   }
  }
 }
}
onkeydown=e=>{
 keys.add(e.code)
 if(e.repeat)return
 if(e.code==='KeyE')change()
 if(e.code==='CapsLock')sprint=!sprint
 if(e.code==='Space'&&!driving){
  if(e.timeStamp-lastSpace<=320){
   flying=!flying
   airY??=height(person.x,person.z)+jump
   if(flying)airY=max(airY,surface(person.x,person.z)+1)
   vy=jump=0
   lastSpace=-Infinity
  }else{
   lastSpace=e.timeStamp
   if(!flying&&airY===null&&!jump)vy=5.8
  }
 }
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();lastSpace=-Infinity}
screen3.onclick=()=>screen3.requestPointerLock()
onmousemove=e=>{
 if(!document.pointerLockElement&&!e.buttons)return
 if(driving)look-=e.movementX*.003
 else yaw-=e.movementX*.003
 pitch=clamp(pitch-e.movementY*.003,-1.3,driving?.1:1.3)
}
function step(dt){
 let f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyA')-keys.has('KeyD')
 if(driving){
  speed=clamp(speed+dt*f*6,-7,19)
  speed=Math.sign(speed)*max(0,abs(speed)-dt*(keys.has('Space')?19:f?.45:3))
  let a=driver.a+s*dt*clamp(speed*.27,-1.35,1.35),x=driver.x-speed*dt*sin(a),z=driver.z-speed*dt*cos(a)
  if([-1.21,0,1.21].some(d=>blocked(x+d*sin(a),z+d*cos(a),1)))speed=0
  else Object.assign(driver,{x,z,a})
  if(abs(speed)>1)look*=Math.exp(-dt*2)
 }else{
  const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')
  let v=dt*(flying?(sprint?32:13):sprint?11:2.6)/max(1,hypot(f,s))
  let x=person.x-v*(f*sin(yaw)+s*cos(yaw)),z=person.z-v*(f*cos(yaw)-s*sin(yaw))
  if(airY!==null){
   function clear(a,b){return max(abs(a),abs(b))<=984&&surface(a,b)<=airY+.35}
   if(clear(x,person.z))person.x=x
   if(clear(person.x,z))person.z=z
   const groundY=height(person.x,person.z),floorY=surface(person.x,person.z)
   if(flying)airY=clamp(airY+dt*10*(Number(keys.has('Space'))-Number(shift)),floorY,240)
   else{
    vy-=15*dt
    airY=max(floorY,airY+vy*dt)
    if(airY===floorY){
     vy=0
     if(floorY===groundY)airY=null
    }
   }
   return
  }
  function free(x,z){return !blocked(x,z,.36)&&!touches(x,z,driver,1.33)}
  if(free(x,person.z))person.x=x
  if(free(person.x,z))person.z=z
  vy-=15*dt;jump=max(0,jump+dt*vy);if(!jump)vy=0
 }
}
scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
let last=0,next=0
function loop(now){
 let dt=min(.08,(now-last)/1000);last=now
 while(dt>0){step(min(dt,.014));dt-=.014}
 let {x,z,a}=driver
 car.position.set(x,height(x,z)+.04,z)
 let slope=(u,v)=>Math.atan((height(x+u,z+v)-height(x-u,z-v))/2)
 car.rotation.set(-slope(sin(a),cos(a)),a,slope(cos(a),-sin(a)),'YXZ')
 if(driving){
  let angle=a+look,range=7
  for(let d=.6;d<7;d+=.3)if(blocked(x+d*sin(angle),z+d*cos(angle),.28)){range=d-.3;break}
  camera.position.set(x+range*sin(angle)*cos(pitch),car.position.y+1.6-range*sin(pitch),z+range*cos(angle)*cos(pitch))
  camera.lookAt(x,car.position.y+.9,z)
 }else{
  x=person.x;z=person.z
  camera.position.set(x,(airY??(height(x,z)+jump))+1.68,z)
  camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 if(now>next){
  next=now+160
  let best=12,label='Fünfstetten'
  for(let s of streets)if(s[4]){let d=dist(x,z,s);if(d<best){best=d;label=s[4]}}
  document.getElementById('street').textContent=label
  document.getElementById('mode').textContent=driving?Math.round(abs(speed)*3.6)+' km/h':flying?(sprint?'Schnellflug · ':'Flug · ')+Math.round(airY-height(x,z))+' m':sprint?'Sprint':'Zu Fuß'
  document.getElementById('help').innerHTML=(document.pointerLockElement?'':'<strong>Klick für Mausblick</strong>　')+(driving?'WASD Fahren　Leertaste Bremsen　<strong>E Aussteigen im Stand</strong>':flying?'Leertaste ↑　Shift ↓　Feststelltaste Tempo　2× Leertaste Fallen':'Feststelltaste Sprint　Leertaste Sprung　2× Flug'+(airY===null&&hypot(x-driver.x,z-driver.z)<=3.6?'　<strong>E Einsteigen</strong>':''))
 }
 let sx=Math.round(x/4)*4,sz=Math.round(z/4)*4,sy=height(sx,sz)
 sun.target.position.set(sx,sy,sz);sun.position.set(sx-48,sy+84,sz+36)
 renderer.render(scene,camera);requestAnimationFrame(loop)
}



