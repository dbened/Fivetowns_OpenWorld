'use strict'
const fleet=[
 {name:'Auto',x:-132,z:211,a:.3,span:1.21,r:1,h:1.65,limits:[19,36],power:[6,10],turn:.27,rate:1.35,cam:7},
 {name:'Motorrad',x:-136.74,z:208.6,a:-.105,span:.72,r:.43,h:1.27,limits:[24,43],power:[8,13],turn:.41,rate:1.65,cam:5.2},
 {name:'Sportwagen',x:-138.6,z:199.8,a:.29,span:1.34,r:1.02,h:1.29,limits:[28,55],power:[10,16],turn:.29,rate:1.45,cam:7.3},
 {name:'Bus',x:-129.02,z:224.8,a:3.415,span:3.37,r:1.26,h:3.24,limits:[14,24],power:[3.8,5.4],turn:.118,rate:.73,cam:12}
]
fleet.forEach((v,i)=>{
 v.id=i
 const n=Math.ceil(v.span/v.r)
 v.discs=Array.from({length:2*n+1},(_,k)=>(k-n)*v.span/n)
})
let driver=fleet[0]
const person={x:-133.6,z:214.1},keys=new Set()
let mapOpen=false,thirdPerson=false,driving=false,yaw=.11,pitch=-.085,jump=0,vy=0,speed=0,look=0
function touches(x,z,p,r){
 for(const d of p.discs)if(hypot(x-p.x+d*sin(p.a),z-p.z+d*cos(p.a))<r)return true
 return false
}
const flightSpeeds=[13,32,72],flightNames=['Normalflug','Schnellflug','Turboflug']
let flightMode=0,fastDrive=false
let flying=false,sprint=false,lastSpace=-Infinity,airY=null
function nearbyVehicle(){
 if(flying||airY!==null||jump>0)return
 let best,nearest=2.61
 for(const v of fleet){
  const u=sin(v.a),w=cos(v.a)
  const d=clamp((person.x-v.x)*u+(person.z-v.z)*w,-v.span,v.span)
  const dx=v.x+u*d-person.x,dz=v.z+w*d-person.z
  const gap=hypot(dx,dz)-v.r
  if(gap>=nearest)continue
  let clear=true
  for(let i=1;i<=6;i++){
   const x=person.x+dx*i/7,z=person.z+dz*i/7
   if(blocked(x,z,.14)||fleet.some(o=>o!==v&&touches(x,z,o,o.r+.1))){clear=false;break}
  }
  if(clear){nearest=gap;best=v}
 }
 return best
}
function canEnter(){return !!nearbyVehicle()}
function change(){
 if(flying||airY!==null)return
 lastSpace=-Infinity
 if(!driving){
  const chosen=nearbyVehicle()
  if(!chosen)return
  driver=chosen;boom=driver.cam;next=0
  driving=true;fastDrive=false;look=0;pitch=-.25;jump=vy=0
  wheelAngle=chaseLag=chaseSpeed=bodyLean=0
 }else if(abs(speed)<.6){
  const exits=driver.id===3?[-3.37,1.16,0,3.37]:[0,-driver.span,driver.span]
  for(const t of exits)for(const d of driver.id===3?[2.06,-2.06]:[-driver.r-.8,driver.r+.8]){
   let x=driver.x+d*cos(driver.a)+t*sin(driver.a),z=driver.z-d*sin(driver.a)+t*cos(driver.a)
   if(!fleet.some(o=>touches(x,z,o,o.r+.4))&&!blocked(x,z,.4)&&!blocked(x-d*cos(driver.a)*.5,z+d*sin(driver.a)*.5,.38)&&roofY(x,z)<=height(x,z)+.12){
    Object.assign(person,{x,z});next=0;driving=false;speed=0;yaw=driver.a;pitch=-.08;return
   }
  }
 }
}
function toggleFlight(){
 if(driving)return
 flying=!flying;flightMode=0
 airY??=height(person.x,person.z)+jump
 if(flying)airY=max(airY,surface(person.x,person.z)+1)
 vy=jump=0
 lastSpace=-Infinity
 next=0
}
onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='KeyN'){toggleNight();next=0;return}
 if(e.code==='KeyM'||(mapOpen&&e.code==='Escape')){
  e.preventDefault();villageMap.toggle();return
 }
 keys.add(e.code)
 if(e.code==='KeyV'&&!driving){thirdPerson=!thirdPerson;next=0}
 if(e.code==='KeyE')change()
 if(e.code==='CapsLock'){
  if(driving)fastDrive=!fastDrive
  else if(flying)flightMode=(flightMode+1)%flightSpeeds.length
  else sprint=!sprint
  next=0
 }
 if(e.code==='Space'&&!driving){
  if(e.timeStamp-lastSpace<=320){
   toggleFlight()
  }else{
   lastSpace=e.timeStamp
   if(!flying&&airY===null&&!jump)vy=5.8
   else if(!flying&&airY!==null&&vy===0&&abs(airY-surface(person.x,person.z))<.01)vy=5.8
  }
 }
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();lastSpace=-Infinity}
screen3.onclick=e=>{if(!touchDevice&&e.pointerType!=='touch')screen3.requestPointerLock?.()}
let lastLook=-Infinity
onmousemove=e=>{
 if(!document.pointerLockElement&&(!e.buttons||!screen3.contains(e.target)))return
 rotateCamera(e.movementX,e.movementY)
}
function rotateCamera(dx,dy){
 if(driving){look-=dx*.003;lastLook=performance.now()}
 else yaw-=dx*.003
 pitch=clamp(pitch-dy*.003,-1.3,driving?.1:1.3)
}
let wheelAngle=0,chaseLag=0,chaseSpeed=0,bodyLean=0
function carBlocked(x,z,a,contact){
 for(const d of driver.discs){
  const px=x+d*sin(a),pz=z+d*cos(a)
  if(blocked(px,pz,driver.r,true,contact))return true
  for(const other of fleet){
   if(other===driver||abs(px-other.x)>7||abs(pz-other.z)>7)continue
   if(touches(px,pz,other,driver.r+other.r))return true
  }
 }
 return false
}
const pad={forward:0,left:0,run:false,held:new Set()}
function pressed(code){return keys.has(code)||pad.held.has(code)}
function step(dt){
 let f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyA')-keys.has('KeyD')
 f=clamp(f+pad.forward+Number(pad.held.has('KeyW'))-Number(pad.held.has('KeyS')),-1,1)
 s=clamp(s+pad.left,-1,1)
 if(driving){
  const limit=driver.limits[+fastDrive]
  const acceleration=f<0?6:driver.power[+fastDrive]
  // Ease back to the normal limit when switching modes at speed.
  if(speed>limit)speed=max(limit,speed-dt*(f<0?12:7))
  else speed=clamp(speed+dt*f*acceleration,-7,limit)
  speed=Math.sign(speed)*max(0,abs(speed)-dt*(pressed('Space')?19:f?.45:3))
  // Direct steering input. Only the visuals ease into the turn.
  const turnRate=s*clamp(speed*driver.turn,-driver.rate,driver.rate)
  wheelAngle+=(s*.27-wheelAngle)*(1-Math.exp(-11*dt))
  let turn=turnRate*dt
  const mid=driver.a+turn/2,a=driver.a+turn
  const x=driver.x-speed*dt*sin(mid),z=driver.z-speed*dt*cos(mid)
  const normal={x:0,z:0}
  if(carBlocked(x,z,a,normal)){
   // Only a steering input pointing away from the contact can free the car.
   const dir=Math.sign(speed)
   const away=s*(sin(driver.a)*normal.z-cos(driver.a)*normal.x)
   if(away<.32||f!==dir||!dir||pressed('Space')){
    speed=turn=0
   }else{
    // Roll the trailing axle along its own heading, never sideways along the wall.
    speed=dir*min(abs(speed),2)
    turn=dir*s*abs(speed)*driver.turn*dt
    const heading=driver.a+turn,offset=driver.span*dir
    const px=driver.x+offset*(sin(driver.a)-sin(heading))
    const pz=driver.z+offset*(cos(driver.a)-cos(heading))
    let travel=speed*dt,accepted=false
    for(let i=0;i<=5;i++){
     const sx=px-travel*sin(driver.a),sz=pz-travel*cos(driver.a)
     if(!carBlocked(sx,sz,heading)){
      Object.assign(driver,{x:sx,z:sz,a:heading})
      accepted=true
      break
     }
     travel=i===4?0:travel*.5
    }
    if(!accepted)speed=turn=0
   }
  }else Object.assign(driver,{x,z,a})
  // Integrate the camera's angular offset in the same substeps as the car.
  chaseLag=(chaseLag+turn)*Math.exp(-4.4*dt)
  chaseSpeed+=(abs(speed)-chaseSpeed)*(1-Math.exp(-3*dt))
  bodyLean+=(clamp(-.0025*speed*turnRate,-.04,.04)-bodyLean)*(1-Math.exp(-6*dt))
  if(abs(speed)>1&&performance.now()-lastLook>900)look*=Math.exp(-dt*2)
 }else{
  const shift=pressed('ShiftLeft')||keys.has('ShiftRight')
  let v=dt*(flying?flightSpeeds[flightMode]:(sprint||pad.run)?11:2.6)/max(1,hypot(f,s))
  let x=person.x-v*(f*sin(yaw)+s*cos(yaw)),z=person.z-v*(f*cos(yaw)-s*sin(yaw))
  if(airY!==null){
   function clear(a,b){
    if(max(abs(a),abs(b))>984||surface(a,b)>airY+.35)return false
    // At low altitude respect walls and trunks while leaving high overflight clear.
    if(airY<height(a,b)+1.4&&blocked(a,b,.31)&&!blocked(person.x,person.z,.31))return false
    return true
   }
   if(clear(x,person.z))person.x=x
   if(clear(person.x,z))person.z=z
   const groundY=height(person.x,person.z),floorY=surface(person.x,person.z)
   if(flying)airY=clamp(airY+dt*10*(Number(pressed('Space'))-Number(shift)),floorY,240)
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
  function free(x,z){
   if(fleet.some(v=>touches(x,z,v,v.r+.33)))return false
   if(!blocked(x,z,.36))return true
   // Landing close to a wall must not trap the player inside the safety radius.
   if(!blocked(person.x,person.z,.36))return false
   return roofY(x,z)<=height(x,z)+.15&&!blocked(x,z,.012)
  }
  if(free(x,person.z))person.x=x
  if(free(person.x,z))person.z=z
  vy-=15*dt;jump=max(0,jump+dt*vy);if(!jump)vy=0
 }
}

let last=0,next=0,boom=7
function motionLabel(mps){
 const mode=driving?driver.name+(fastDrive?' · Schnellfahrt':' · Normalfahrt')
  :flying?flightNames[flightMode]:airY!==null&&vy<0?'Freier Fall':jump>0?'Sprung':(sprint||pad.run)?'Sprint':'Zu Fuß'
 const altitude=flying?' · '+Math.round(airY-height(person.x,person.z))+' m':''
 return mode+' · '+Math.round(mps*3.6)+' km/h'+altitude
}
function updateControls(){
 if(touchDevice)return updateTouchControls()
 const items=[]
 if(!document.pointerLockElement)items.push(['Umsehen','Mausklick'])
 if(driving){
  items.push(['Fahren','WASD'],['Tempo wechseln','Feststelltaste'],['Bremsen','Leertaste'],[driver.id===1?'Absteigen':'Aussteigen','E im Stand',true])
 }else{
  if(flying){
   items.push(['Fliegen','WASD'],['Steigen','Leertaste'],['Sinken','Shift'],['Tempo wechseln','Feststelltaste'],['Fallen','2× Leertaste'])
  }else{
   items.push(['Laufen','WASD'],['Sprint','Feststelltaste'],['Springen','Leertaste'],['Flug starten','2× Leertaste'])
   const vehicle=nearbyVehicle()
   if(vehicle)items.push([vehicle.id===1?'Aufsteigen · Motorrad':'Einsteigen · '+vehicle.name,'E',true])
  }
  items.push(['Ansicht','V'])
 }
 items.push(['Karte','M'],[nightMode.value?'Tag':'Nacht','N'])
 const help=document.getElementById('help')
 const html=items.map(([action,key,context])=>
  '<span'+(context?' class="context"':'')+'><strong>'+action+'</strong><kbd>'+key+'</kbd></span>'
 ).join('')
 if(help.innerHTML!==html)help.innerHTML=html
}
function loop(now){
 let dt=min(.08,(now-last)/1000);last=now
 const frameTime=dt
 const beforeX=person.x,beforeZ=person.z,beforeY=airY??(height(beforeX,beforeZ)+jump)
 while(dt>0){step(min(dt,.014));dt-=.014}
 animateFleet(frameTime)
 const afterY=airY??(height(person.x,person.z)+jump)
 const mps=driving?abs(speed):frameTime>0?hypot(person.x-beforeX,person.z-beforeZ,afterY-beforeY)/frameTime:0
 const modeEl=document.getElementById('mode'),labelText=motionLabel(mps)
 if(modeEl.textContent!==labelText)modeEl.textContent=labelText
 let {x,z,a}=driver
 avatar.visible=false
 if(driving){
  const angle=a-chaseLag+look,vx=sin(angle)*cos(pitch),vz=cos(angle)*cos(pitch)
  const distance=driver.cam+chaseSpeed*.045
  let range=distance
  for(let d=.55;d<distance;d+=.21){
   const px=x+d*vx,pz=z+d*vz
   if(blocked(px,pz,.19,true)||fleet.some(v=>v!==driver&&touches(px,pz,v,v.r+.14))||height(px,pz)>height(x,z)+driver.h-.32-d*sin(pitch)){
    range=max(.4,d-.24);break
   }
  }
  boom=min(range,boom+(range-boom)*(1-Math.exp(-7*frameTime)))
  const px=x+boom*vx,pz=z+boom*vz
  const lift=max(0,3.8-boom)*.59
  camera.position.set(px,max(height(px,pz)+.33,height(x,z)+driver.h-.05-boom*sin(pitch)+lift),pz)
  const ahead=min(1.6,chaseSpeed*.09)*clamp((boom-3)/4,0,1)*cos(pitch)
  camera.lookAt(x-ahead*sin(a+look),height(x,z)+driver.h*.55,z-ahead*cos(a+look))
 }else{
  x=person.x;z=person.z
  if(thirdPerson)followPlayer(frameTime,afterY,x-beforeX,z-beforeZ,now)
  else{
   camera.position.set(x,afterY+1.68,z)
   camera.rotation.set(pitch,yaw,0,'YXZ')
  }
 }
 if(now>next){
  next=now+160
  let best=12,label='Fünfstetten'
  for(let s of streets)if(s[4]){let d=dist(x,z,s);if(d<best){best=d;label=s[4]}}
  document.getElementById('street').textContent=label
  updateControls()
 }
 villageMap.draw()
 updateScene()
 renderer.render(scene,camera)
 requestAnimationFrame(loop)
}
Promise.all(pending).then(()=>requestAnimationFrame(loop)).catch(e=>{
 document.getElementById('help').textContent=e.message
 console.error(e)
})



