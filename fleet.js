'use strict'
// All models face local -Z. Rigid parts share buffers by material.
const fleetModels=(()=>{
 const black=0x20262d,metal=0xa8b1b8,glass=0x243b4b,white=0xe7e6db,red=0xc51e2b
 const materials=new Map()
 function mat(c){
  if(typeof c==='object')return c
  if(!materials.has(c))materials.set(c,new T.MeshPhongMaterial({color:c,side:T.DoubleSide,shininess:c===glass?85:27,specular:c===glass?0x63899a:0x282828}))
  return materials.get(c)
 }
 function model(type){
  const root=new T.Group(),axles=[],rider=new T.Group()
  const frontLight=new T.MeshStandardMaterial({color:0xfff8dd,emissive:0xfff0d7})
  const tail=new T.MeshStandardMaterial({color:0xad0c0c,emissive:0xff1606})
  function put(g,c,x,y,z,parent=root){
   const mesh=new T.Mesh(g,mat(c));mesh.position.set(x,y,z);parent.add(mesh)
   mesh.castShadow=mesh.receiveShadow=true;return mesh
  }
  function box(x,y,z,w,h,d,c,parent=root){return put(new T.BoxGeometry(w,h,d),c,x,y,z,parent)}
  function oval(x,y,z,w,h,d,c,parent=root){
   const m=put(new T.SphereGeometry(1,16,10),c,x,y,z,parent);m.scale.set(w,h,d);return m
  }
  function rod(a,b,r,c,parent=root){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a))
   const mid=new T.Vector3(...a).addScaledVector(v,.5)
   const m=put(new T.CylinderGeometry(r,r,v.length(),10),c,...mid.toArray(),parent)
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  }
  function wheel(x,z,r,w){
   const pivot=new T.Group(),spin=new T.Group()
   root.add(pivot);pivot.position.set(x,r,z);pivot.add(spin)
   axles.push({pivot,spin,r,front:z<0})
   const disc=(radius,width,c)=>put(new T.CylinderGeometry(radius,radius,width,28),c,0,0,0,spin).rotation.z=PI/2
   disc(r,w,0x15191e);disc(r*.72,w+.015,metal);disc(r*.62,w+.021,0x303337);disc(r*.22,w+.045,metal)
   for(let j=0;j<5;j++)box(0,0,0,w+.03,r*1.35,r*.094,metal,spin).rotation.x=j*PI/5
   joinParts(spin)
  }
  // Loft a body from cross-sections [z, half width, sill, shoulder, top].
  function hull(rows,c){
   const coords=[],idx=[]
   for(const [z,w,b,s,t] of rows){
    const base=coords.length/3
    for(const [x,y] of [[-w*.92,b],[-w,s],[-w*.78,t],[w*.78,t],[w,s],[w*.92,b]])coords.push(x,y,z)
    if(base)for(let j=0;j<6;j++){
     const a=base+j,b=base+(j+1)%6;idx.push(a-6,b-6,b,a-6,b,a)
    }
   }
   const end=coords.length/3-6
   for(let j=1;j<5;j++)idx.push(0,j,j+1,end,end+j+1,end+j)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(idx);g.computeVertexNormals()
   put(g,c,0,0,0)
  }
  if(type==='bus'){
   const blue=0x185477,gold=0xf6b63c
   box(0,1.63,0,2.4,2.55,8.35,white)
   box(0,.66,0,2.42,.65,8.39,blue)
   box(0,1.06,0,2.43,.11,8.4,gold)
   box(0,2.93,0,2.34,.13,8.22,blue)
   box(0,3.08,.32,1.63,.24,2.8,0xc0c7ca)
   for(let j=0;j<10;j++)box(0,3.21,j*.18-.51,1.28,.025,.065,0x505b61)
   for(const s of [-1,1]){
    box(s*1.204,1.99,0,.03,1.31,8.24,black)
    for(let i=0;i<7;i++){
     const z=-3.48+i*1.16
     if(s>0&&(i===0||i===4)){
      box(1.223,1.49,z,.037,2.28,1.13,black)
      for(const d of [-.27,.27])box(1.25,1.53,z+d,.021,2.04,.46,glass)
     }else{
      box(s*1.224,1.99,z,.026,1.18,1.092,glass)
      box(s*1.241,2.34,z,.014,.032,1.1,black)
     }
    }
    for(const z of [-2.49,2.5]){
     box(s*1.218,.62,z,.035,.61,1.04,black)
     wheel(s*1.11,z,.475,.264)
    }
    rod([s*1.17,2.53,-3.94],[s*1.47,2.53,-4.26],.039,black)
    box(s*1.47,2.3,-4.26,.15,.46,.21,black)
    box(s*.87,.75,-4.212,.44,.187,.055,frontLight)
    box(s*1.01,.86,4.217,.156,.52,.06,tail)
   }
   box(0,2.04,-4.19,2.27,1.59,.05,black)
   box(0,1.91,-4.225,2.17,1.23,.03,glass)
   box(0,2.07,4.19,2.17,1.19,.04,glass)
   for(let j=0;j<6;j++)box(0,1.26+j*.055,4.21,1.66,.025,.04,black)
   for(const z of [-4.25,4.236]){
    const ctx=makeCanvas(512,80)
    ctx.fillStyle='#11191e';ctx.fillRect(0,0,512,80);ctx.fillStyle='#ffbc40'
    ctx.font='bold 54px Arial';ctx.textAlign='center';ctx.fillText('5   Fünfstetten',256,59)
    put(new T.PlaneGeometry(1.95,.3),new T.MeshBasicMaterial({map:texture(ctx.canvas)}),0,2.67,z).rotation.y=z<0?PI:0
   }
  }else if(type==='sport'){
   hull([[-2.25,.84,.16,.41,.5],[-1.65,.99,.17,.64,.72],[-1.06,1,.16,.68,.77],[.6,.96,.16,.66,.76],[1.39,1.02,.16,.74,.87],[2.12,.94,.22,.68,.77]],red)
   hull([[-1.17,.9,.61,.697,.71],[-.34,.845,.67,.84,1.228],[.5,.85,.67,.84,1.24],[1.57,.85,.69,.8,.849]],glass)
   box(0,1.238,.09,1.34,.061,.9,red)
   box(0,.155,-2.14,1.85,.075,.36,black)
   box(0,.31,-2.257,1.17,.22,.037,black)
   box(0,.49,2.13,1.72,.23,.06,black)
   box(0,.98,1.92,1.9,.065,.285,black)
   for(const s of [-1,1]){
    wheel(s*.887,-1.43,.354,.266);wheel(s*.889,1.405,.37,.295)
    rod([s*.651,1.24,-.35],[s*.857,.73,-1.12],.046,red)
    rod([s*.66,1.24,.52],[s*.85,.814,1.5],.083,red)
    box(s*.617,.889,1.89,.063,.21,.19,black)
    box(s*.634,.493,-2.222,.409,.076,.109,frontLight).rotation.z=s*.16
    box(s*.605,.648,2.145,.58,.087,.033,tail)
    box(s*.971,.397,.72,.041,.32,.39,black).rotation.x=.31
    box(s*.958,.179,0,.135,.076,2.28,black)
    oval(s*1.03,.857,-.58,.133,.067,.108,red)
    oval(s*.661,.318,2.172,.119,.078,.057,metal)
   }
  }else{
   const orange=0xf1791c
   wheel(0,-.743,.326,.15);wheel(0,.719,.338,.205)
   oval(0,.617,.022,.222,.242,.31,black)
   oval(0,.888,-.153,.234,.197,.366,orange)
   oval(0,.852,.345,.216,.091,.39,black)
   box(0,.886,.687,.315,.113,.36,orange).rotation.x=-.19
   box(0,.939,.875,.264,.07,.044,tail)
   oval(0,.957,-.611,.166,.171,.12,black)
   oval(0,.957,-.691,.133,.127,.069,frontLight)
   rod([-.421,1.111,-.454],[.421,1.111,-.454],.034,black)
   for(const s of [-1,1]){
    rod([s*.108,.32,-.744],[s*.108,1.096,-.478],.043,metal)
    rod([s*.13,.33,.717],[s*.14,.541,0],.047,black)
    rod([s*.129,.33,.688],[s*.156,.82,.39],.035,orange)
    rod([s*.202,.453,.16],[s*.242,.541,.74],.066,metal)
    rod([s*.324,1.12,-.45],[s*.384,1.267,-.49],.013,black)
    oval(s*.38,1.27,-.49,.082,.046,.039,black)
    for(let i=0;i<5;i++)box(s*.212,.567+i*.035,-.044,.049,.016,.28,metal)
    rod([s*.129,.95,.27],[s*.267,.686,-.059],.106,0x344c61,rider)
    rod([s*.267,.686,-.059],[s*.245,.396,.211],.084,0x344c61,rider)
    oval(s*.25,.369,.135,.089,.073,.164,black,rider)
    rod([s*.192,1.347,.004],[s*.309,1.108,-.123],.081,0xc45327,rider)
    rod([s*.309,1.108,-.123],[s*.336,1.119,-.446],.062,black,rider)
   }
   oval(0,1.17,.137,.244,.359,.176,0xc45327,rider).rotation.x=-.46
   oval(0,1.583,-.121,.177,.201,.198,white,rider)
   oval(0,1.586,-.223,.169,.103,.15,black,rider)
   joinParts(rider);root.add(rider);rider.visible=false
  }
  joinParts(root);scene.add(root)
  return {root,axles,tail,frontLight,rider}
 }
 return [null,model('bike'),model('sport'),model('bus')]
})()
function animateFleet(dt){
 for(const v of fleet){
  const active=v===driver&&driving
  const m=fleetModels[v.id],root=m?m.root:car
  const {x,z,a}=v,u=sin(a),w=cos(a)
  const slope=(dx,dz)=>Math.atan((height(x+dx,z+dz)-height(x-dx,z-dz))/(2*hypot(dx,dz)))
  const tilt=active?(v.id===1?clamp(-bodyLean*10,-.39,.39):bodyLean):0
  root.position.set(x,height(x,z)+.006,z)
  root.rotation.set(-slope(u*v.span,w*v.span),a,slope(w,-u)+tilt,'YXZ')
  if(!m){
   if(v===driver)animateVehicle(dt)
   else{
    brakes.emissiveIntensity=.16
    for(const {pivot} of wheels)pivot.rotation.y=0
   }
   continue
  }
  m.rider.visible=active
  m.frontLight.emissiveIntensity=nightMode.value&&v===driver?1.8:.22
  m.tail.emissiveIntensity=active&&(keys.has('Space')||keys.has('KeyS')&&speed>0)?1.7:nightMode.value?.55:.13
  for(const wheel of m.axles){
   if(active)wheel.spin.rotation.x-=speed*dt/wheel.r
   if(wheel.front)wheel.pivot.rotation.y=active?wheelAngle:0
  }
 }
 vehicleFootprint.set(driver.x,-driver.z,cos(driver.a),sin(driver.a))
 vehicleSize.set(driver.r/1,driver.span/1.21)
}
