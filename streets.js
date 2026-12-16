'use strict'
{
 const streetFurniture=new Batch(solid,96,225),hedges=new Batch(solid,144,370)
 const rng=randomSource(211)
 const junctions=new Map()
 for(const [name,w,p,mat,type] of roads){
  if(!name||!['residential','unclassified','tertiary'].includes(type))continue
  p.forEach(([x,z],i)=>{
   const key=x+','+z
   let item=junctions.get(key)
   if(!item)junctions.set(key,item={x,z,arms:[],names:new Set()})
   item.names.add(name)
   for(let j of [i-1,i+1])if(p[j]){
    const a=Math.atan2(p[j][1]-z,p[j][0]-x)
    item.arms.push({a,name,w})
   }
  })
 }
 // Legible labels are placed at the nearest clear corner, not on the road centre.
 const used=new Set()
 for(const {arms,names,x,z} of junctions.values()){
  if(names.size<2||Math.max(abs(x),abs(z))>965||arms.length<3)continue
  for(const {name,a,w} of arms){
   if(used.has(name))continue
   let origin
   const u=cos(a),v=sin(a)
   for(const margin of [1.05,1.56,2.1])for(const side of [-1,1]){
    if(origin)break
    const px=x+u*5.2-v*side*(w*.5+margin),pz=z+v*5.2+u*side*(w*.5+margin)
    if(blocked(px,pz,.52)||streets.some(s=>dist(px,pz,s)<s[5]/2+.48))continue
    origin=[px,pz]
   }
   if(!origin)continue
   used.add(name)
   const [px,pz]=origin,y=height(px,pz)
   const width=clamp(.092*name.length+.24,1.05,2.45)
   streetFurniture.box(px,pz,y+1.31,u,v,.068,.068,2.73,0x939998)
   streetFurniture.box(px,pz,y+2.56,u,v,width+.035,.065,.331,0xeaece7)
   for(const s of [-1,1]){
    const m=labelPlane(name,px-v*s*.034,pz+u*s*.034,y+2.56,width,.30,u*s,v*s,'#ffffff','#15487b',.59)
    m.material.side=T.FrontSide
   }
   segment(px,pz,px,pz,.055,'sign')
  }
 }
 // Public transport stops and benches, retaining the actual stop locations.
 const emblem=makeCanvas(256)
 for(const [r,c] of [[127,'#f3d23b'],[117,'#177340'],[101,'#ffe34b']]){
  emblem.fillStyle=c;emblem.beginPath();emblem.arc(128,128,r,0,PI*2);emblem.fill()
 }
 emblem.font='bold 176px Arial';emblem.textAlign='center';emblem.fillStyle='#136339';emblem.fillText('H',128,189)
 const stops=new Batch(canvasMaterial(emblem.canvas,true),128,260)
 for(const [[x,z]] of features.stop){
  if(max(abs(x),abs(z))>980)continue
  const road=streets.filter(s=>s[4]).reduce((a,b)=>dist(x,z,a)<dist(x,z,b)?a:b)
  const a=Math.atan2(road[3]-road[1],road[2]-road[0]),u=cos(a),v=sin(a)
  const y=height(x,z)
  streetFurniture.box(x,z,y+1.5,u,v,.081,.081,3.05,0x777e81)
  function pt(t,h){return [x-v*t,z+u*t,y+h]}
  stops.quad(pt(-.32,2.57),pt(.32,2.57),pt(.32,3.21),pt(-.32,3.21),0xffffff,[[0,0],[1,0],[1,1],[0,1]])
  streetFurniture.box(x,z,y+1.72,u,v,.09,.38,.53,0xe3e1d5)
  segment(x,z,x,z,.074,'sign')
  if(z<120||x>500){
   const side=Math.sign((x-road[0])*(-v)+(z-road[1])*u)||1
   const px=x-v*side*.73+u*1.72,pz=z+u*side*.73+v*1.72
   const py=height(px,pz)
   if(!blocked(px,pz,.8)){
    for(let i=0;i<4;i++)streetFurniture.box(px+v*(i-1.5)*.122,pz-u*(i-1.5)*.122,py+.45,u,v,1.76,.11,.056,0x996543)
    for(const i of [-1,1])streetFurniture.box(px+u*i*.63,pz+v*i*.63,py+.19,u,v,.085,.38,.5,0x424e4b)
    streetFurniture.box(px-v*side*.21,pz+u*side*.21,py+.75,u,v,1.79,.075,.29,0x996543)
    segment(px-u*.83,pz-v*.83,px+u*.83,pz+v*.83,.24)
   }
  }
 }
 stops.flush()
 for(const line of features.fence){
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[a,b]=line[i],len=hypot(a-x,b-z),n=Math.ceil(len/2.5),u=(a-x)/len,v=(b-z)/len
   for(let j=0;j<n;j++){
    const px=x+u*(j+.5)*len/n,pz=z+v*(j+.5)*len/n
    if(max(abs(px),abs(pz))>993)continue
    const py=height(px,pz)
    streetFurniture.box(px-u*len/n*.5,pz-v*len/n*.5,py+.65,u,v,.092,.092,1.79,0x4e5e52)
    for(const dh of [.43,.91,1.42])streetFurniture.box(px,pz,py+dh,u,v,len/n,.046,.039,0x627166)
   }
  }
 }
 // Match linear shrubs only where the OSM lines remain clear of access lanes.
 for(const line of features.hedge){
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[a,b]=line[i],len=hypot(a-x,b-z),n=Math.ceil(len/1.1),u=(a-x)/len,v=(b-z)/len
   for(let j=0;j<n;j++){
    const px=x+u*(j+.5)*len/n,pz=z+v*(j+.5)*len/n
    if(max(abs(px),abs(pz))>993||blocked(px,pz,.32)||streets.some(s=>dist(px,pz,s)<s[5]/2+.38))continue
    const h=1.38+rng()*.26
    hedges.box(px,pz,height(px,pz)+h*.4,u,v,len/n+.18,.89+rng()*.25,h,new T.Color().setHSL(.244,.39,.204+rng()*.04))
   }
  }
 }
 const stones=new Batch(solid,80,74,false)
 for(const [x,z,X,Z] of localDetail.edges){
  const len=hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
  const a=height(x,z),b=height(X,Z)
  if(abs(a-b)>.19*len||blocked((x+X)/2,(z+Z)/2,.23))continue
  function p(t,w,h){
   return [x+dx*t-dz*w,z+dz*t+dx*w,a+(b-a)*t/len+h]
  }
  const tone=0.62+rng()*.19
  const top=rgb(0xb9b5ac).clone().multiplyScalar(tone)
  const A=p(.004,-.08,.055),B=p(len-.004,-.08,.055)
  const C=p(len-.004,.09,.056),D=p(.004,.09,.056)
  const E=p(0,-.106,.034),F=p(len,-.106,.034)
  stones.quad(A,B,C,D,top)
  stones.quad(E,F,B,A,0xada99f)
  stones.quad(p(0,-.106,-.06),p(len,-.106,-.06),F,E,0x6a665e)
  stones.quad(D,C,p(len,.09,-.06),p(0,.09,-.06),0x766f64)
  for(const t of [0,len])stones.quad(p(t,-.106,-.04),p(t,.09,-.04),p(t,.09,.052),p(t,-.08,.052),0x585852)
 }
 stones.flush();streetFurniture.flush();hedges.flush()
}
// Short blades, generated only in nearby measured grass cells. Reuse a single vertex buffer.
const grassPatch=(()=>{
 const bits=Uint8Array.from(atob(coverData.grass),c=>c.charCodeAt(0))
 const limit=46000,positions=new Float32Array(limit*9),colors=new Uint8Array(limit*9)
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
 const col=new T.BufferAttribute(colors,3,true).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setAttribute('color',col)
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const grass=new T.Mesh(g,mat);grass.frustumCulled=false;scene.add(grass)
 let cx=-1e6,cz=-1e6
 return function(x,y,z){
  mat.color.set(nightMode.value?0x405479:0xffffff)
  grass.visible=y-height(x,z)<13
  if(!grass.visible||hypot(cx-x,cz-z)<4)return
  cx=floor(x);cz=floor(z)
  let k=0
  for(let a=cx-22;a<=cx+22;a++)for(let b=cz-22;b<=cz+22;b++){
   const key=a+1000+(b+1000)*2000
   if(abs(a)>999||abs(b)>999||!(bits[key>>3]&(128>>(key%8))))continue
   const r=randomSource(key*37),density=clamp((22-hypot(a-cx,b-cz))*.16,0,1)
   if(!density)continue
   for(let i=0;i<9;i++){
    const x=a+r(),z=b+r(),py=height(x,z)-.024
    const h=.042+r()*.091,shade=.48+r()*.54
    for(let j=0;j<3;j++){
     let angle=r()*PI,u=.015*cos(angle),v=.015*sin(angle)
     if(k>=limit*9)break
     positions.set([x-u,py,z-v,x+u,py,z+v,x-v*3,py+h*density,z+u*3],k)
     colors.set([14*shade,22*shade,4*shade,14*shade,22*shade,4*shade,53*shade,74*shade,15*shade],k)
     k+=9
    }
   }
  }
  g.setDrawRange(0,k/3);pos.needsUpdate=col.needsUpdate=true
 }
})()
