'use strict'
// A compact hatchback. Section coordinates below are in metres from the chassis centre.
const car=new T.Group(),wheels=[],brakes=new T.MeshStandardMaterial({color:0x9d1612,emissive:0xe32b20})
scene.add(car)
let setVehicleNight
{
 const paint=new T.MeshStandardMaterial({color:0x1d626b,roughness:.27,metalness:.27,side:T.DoubleSide})
 const glass=new T.MeshStandardMaterial({color:0x12212b,roughness:.095,metalness:.48,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:0x1f2428,roughness:.52,side:T.DoubleSide})
 const rubber=new T.MeshStandardMaterial({color:0x141619,roughness:1})
 const silver=new T.MeshStandardMaterial({color:0xb8bec1,roughness:.29,metalness:.33,side:T.DoubleSide})
 const lamp=new T.MeshStandardMaterial({color:0xe1e6e3,emissive:0xfff0ce,emissiveIntensity:.3})
 const skyCanvas=makeCanvas(1024,512)
 skyCanvas.scale(4,4)
 const grad=skyCanvas.createLinearGradient(0,0,0,128)
 for(const [v,c] of [[0,'#669bc3'],[.32,'#c7e0f4'],[.49,'#eff3ed'],[.5,'#505856'],[.64,'#555753'],[1,'#716f69']])grad.addColorStop(v,c)
 skyCanvas.fillStyle=grad;skyCanvas.fillRect(0,0,256,128)
 // Paint the horizon once for the vehicle's glossy surfaces.
 const rand=randomSource(161)
 for(let x=0;x<256;){
  const width=10+rand()*19,h=4+rand()*7
  skyCanvas.fillStyle=rand()<.5?'#b3a998':'#737878'
  skyCanvas.fillRect(x,64-h,width,h+2)
  skyCanvas.fillStyle='#594a43'
  skyCanvas.beginPath();skyCanvas.moveTo(x-1,64-h)
  skyCanvas.lineTo(x+width*.5,58-h);skyCanvas.lineTo(x+width+1,64-h);skyCanvas.fill()
  skyCanvas.fillStyle='#364049'
  for(let k=x+2;k<x+width-2;k+=5)skyCanvas.fillRect(k,65-h,2,2.4)
  x+=width+rand()*16
 }
 for(let i=0;i<19;i++){
  const x=rand()*256,y=50+rand()*10
  skyCanvas.fillStyle='#34382e';skyCanvas.fillRect(x,y,1,65-y)
  for(let j=0;j<20;j++){
   skyCanvas.fillStyle=j%2?'#47553b':'#303e32'
   skyCanvas.beginPath();skyCanvas.arc(x+rand()*9-4,y+rand()*9-5,1+rand()*3,0,2*PI);skyCanvas.fill()
  }
 }
 const env=texture(skyCanvas.canvas);env.mapping=T.EquirectangularReflectionMapping
 for(const m of [glass,paint,silver]){m.envMap=env;m.envMapIntensity=m===glass?2.45:.93}
 setVehicleNight=dark=>{
  for(const m of [glass,paint,silver])m.envMapIntensity=(m===glass?2.45:.93)*(dark?.055:1)
  lamp.emissiveIntensity=dark?1.7:.3
 }
 function put(geometry,material,x=0,y=0,z=0,group=car){
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,z);group.add(mesh);mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 function box(x,y,z,w,h,d,m,group){
  return put(new T.BoxGeometry(w,h,d),m,x,y,z,group)
 }
 function slab(points,m){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  const idx=[]
  for(let i=2;i<points.length;i++)idx.push(0,i-1,i)
  g.setIndex(idx);g.computeVertexNormals();return put(g,m)
 }
 // Rounded front, sill, shoulder and rear hatch.
 const profiles=[
  [-2.08,.69,.34,.69],[-2.01,.805,.275,.78],[-1.78,.885,.231,.865],
  [-1.34,.916,.226,.92],[-1.02,.918,.213,.97],[-.42,.911,.206,.982],
  [.55,.916,.206,1.005],[1.29,.924,.225,1.045],[1.73,.887,.235,1.071],
  [1.98,.824,.287,1.055],[2.075,.756,.386,.953]]
 const rings=profiles.map(([z,w,y,top])=>[
   [-w*.9,y,z],[-w,y+.11,z],[-w*.976,top-.24,z],[-w,top-.13,z],[-w*.949,top-.028,z],
   [-w*.84,top,z],[0,top+.036,z],[w*.84,top,z],[w*.949,top-.028,z],[w,top-.13,z],
   [w*.976,top-.24,z],[w,y+.11,z],[w*.9,y,z]])
 const geo=new T.BufferGeometry(),idx=[]
 geo.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3))
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<13;j++){
  const a=i*13+j,b=i*13+(j+1)%13
  idx.push(a,a+13,b,b,a+13,b+13)
 }
 geo.setIndex(idx);geo.computeVertexNormals();put(geo,paint)
 slab(rings[0],paint);slab(rings[rings.length-1],paint)
 // Window seals, pillars and recessed glass.
 for(const s of [-1,1]){
  const side=(p,m)=>slab(p.map(([x,y,z])=>[s*x,y,z]),m)
  side([[.865,.932,-1.16],[.668,1.505,-.368],[.698,1.51,1.11],[.82,1.007,1.805]],paint)
  side([[.859,.977,-1.074],[.69,1.476,-.329],[.708,1.479,1.073],[.835,1.036,1.688]],trim)
  side([[.863,.995,-.974],[.713,1.445,-.311],[.715,1.45,.19],[.854,1.013,.216]],glass)
  side([[.849,1.016,.303],[.716,1.444,.301],[.726,1.444,1.015],[.838,1.054,1.351]],glass)
  side([[.827,1.066,1.424],[.75,1.374,1.129],[.836,1.076,1.581]],glass)
  side([[.832,.98,-1.104],[.649,1.49,-.334],[.697,1.528,-.319],[.886,.937,-1.151]],paint)
  side([[.895,.906,1.849],[.832,1.083,1.669],[.701,1.503,1.088],[.68,1.495,1.275],[.803,1.045,1.98]],paint)
  box(s*.895,.261,.003,.075,.091,1.866,trim)
  box(s*.91,.758,.235,.017,.444,.012,trim)
  for(const z of [.078,1.067])box(s*.914,.808,z,.036,.041,.199,silver)
  box(s*.907,1.013,-.814,.183,.035,.073,trim)
  const mirror=put(new T.SphereGeometry(1,16,10),paint,s*1.011,1.075,-.81)
  mirror.scale.set(.143,.073,.106)
  box(s*1.016,1.081,-.731,.173,.091,.012,silver)
  for(const z of [-1.339,1.324]){
   // Wheel wells and turning wheels share the hub pivot.
   const well=put(new T.CylinderGeometry(.397,.397,.034,32),trim,s*.92,.368,z)
   well.rotation.z=PI/2
   const pivot=new T.Group(),wheel=new T.Group()
   pivot.position.set(s*.888,.357,z);car.add(pivot);pivot.add(wheel)
   wheels.push({pivot,wheel,front:z<0})
   function disc(r,width,offset,m){
    const o=put(new T.CylinderGeometry(r,r,width,32),m,offset*s,0,0,wheel)
    o.rotation.z=PI/2;return o
   }
   disc(.347,.219,0,rubber);disc(.246,.031,.104,silver);disc(.217,.034,.107,trim)
   disc(.069,.034,.124,silver)
   for(let j=0;j<5;j++){
    const a=PI*.4*j
    box(.131*s,.139*cos(a),.139*sin(a),.019,.172,.037,silver,wheel).rotation.x=a
   }
  }
  box(.556*s,.631,-2.083,.326,.116,.044,lamp)
  box(.579*s,.845,2.079,.352,.128,.037,brakes)
  box(.618*s,.836,2.104,.168,.026,.008,lamp)
  box(.59*s,.47,2.089,.154,.034,.023,brakes)
 }
 slab([[-.87,.959,-1.155],[.87,.959,-1.155],[.69,1.522,-.342],[-.69,1.522,-.342]],trim)
 slab([[-.802,1.004,-1.104],[.802,1.004,-1.104],[.637,1.488,-.41],[-.637,1.488,-.41]],glass)
 slab([[-.829,1.042,1.961],[-.679,1.519,1.208],[.679,1.519,1.208],[.829,1.042,1.961]],trim)
 slab([[-.759,1.086,1.91],[-.63,1.458,1.343],[.63,1.458,1.343],[.759,1.086,1.91]],glass)
 box(0,1.51,.449,1.386,.066,1.61,paint)
 box(0,1.498,1.267,1.43,.049,.186,paint)
 box(0,1.469,1.364,.652,.032,.027,brakes)
 box(0,.387,-2.087,1.33,.121,.038,trim)
 box(0,.449,2.077,1.415,.12,.06,trim)
 box(0,.65,-2.082,.651,.152,.036,trim)
 box(0,.838,2.087,.608,.036,.021,silver)
 const plate=makeCanvas(512,108)
 plate.fillStyle='#eeeedd';plate.fillRect(0,0,512,108);plate.fillStyle='#254e8c';plate.fillRect(0,0,47,108)
 plate.fillStyle='white';plate.font='32px Arial';plate.fillText('D',11,96)
 plate.fillStyle='#1f262b';plate.font='bold 76px Arial';plate.fillText('DON  FT  5',76,82)
 const plateMat=new T.MeshLambertMaterial({map:texture(plate.canvas)})
 for(const s of [-1,1])put(new T.PlaneGeometry(.53,.113),plateMat,0,s===1?.66:.526,s*2.114).rotation.y=s===1?0:PI
}
// Combine rigid parts sharing a material to limit draw calls. Wheel hubs stay independent.
function joinParts(group){
 const parts=new Map()
 for(const mesh of group.children)if(mesh.isMesh){
  if(!parts.has(mesh.material))parts.set(mesh.material,[])
  parts.get(mesh.material).push(mesh)
 }
 for(const [material,meshes] of parts){
  if(meshes.length<2)continue
  const p=[],n=[],uv=[],idx=[]
  for(const mesh of meshes){
   mesh.updateMatrix()
   const g=mesh.geometry.applyMatrix4(mesh.matrix)
   const start=p.length/3,attrs=g.attributes
   for(const i of g.index.array)idx.push(start+i)
   p.push(...attrs.position.array);n.push(...attrs.normal.array)
   if(attrs.uv)uv.push(...attrs.uv.array)
   else for(let j=0;j<attrs.position.count;j++)uv.push(0,0)
   group.remove(mesh);g.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
}
joinParts(car)
for(const {wheel} of wheels)joinParts(wheel)
function animateVehicle(dt){
 for(const {wheel,pivot,front} of wheels){
  wheel.rotation.x-=speed*dt/.347
  if(front)pivot.rotation.y=driving?wheelAngle:pivot.rotation.y*Math.exp(-dt*11)
 }
 brakes.emissiveIntensity=driving&&(keys.has('Space')||keys.has('KeyS')&&speed>0)?1.45:.16
}
