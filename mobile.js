'use strict'
let updateTouchControls
if(touchDevice){
 document.body.classList.add('touch')
 const ui=document.createElement('section')
 ui.id='pad'
 ui.hidden=true
 ui.innerHTML=`
 <nav>
  <button id="view">Ansicht</button>
  <button id="light">Nacht</button>
  <button id="full" aria-label="Vollbild">⛶</button>
 </nav>
 <div id="stick" aria-label="Bewegen und lenken"><b></b></div>
 <div id="actions">
  <button id="enter" class="primary">Einsteigen</button>
  <div><button id="pace">Tempo</button><button id="flight">Fliegen</button></div>
  <div><button id="brake">Bremse</button><button id="down">Sinken</button><button id="up">Springen</button></div>
 </div>`
 document.body.append(ui)
 const get=id=>document.getElementById(id)
 const stick=get('stick'),held=new Map()
 let moveId,lookId,x,y,mode
 function drag(e){
  const r=stick.getBoundingClientRect(),radius=r.width*.33
  let a=e.clientX-r.left-r.width/2,b=driving?0:e.clientY-r.top-r.height/2
  const length=hypot(a,b),scale=1/max(radius,length)
  const amount=clamp((length/radius-.12)/.88,0,1)
  pad.left=-a/max(1,length)*amount
  pad.forward=-b/max(1,length)*amount
  pad.run=!driving&&!flying&&amount>.95
  stick.firstChild.style.transform='translate('+a*scale*radius+'px,'+b*scale*radius+'px)'
 }
 stick.onpointerdown=e=>{
  if(moveId!=null)return
  moveId=e.pointerId
  stick.setPointerCapture(moveId)
  drag(e)
 }
 stick.onpointermove=e=>{if(moveId===e.pointerId)drag(e)}
 screen3.onpointerdown=e=>{
  if(lookId!=null||e.pointerType==='mouse')return
  e.preventDefault()
  lookId=e.pointerId;x=e.clientX;y=e.clientY
  screen3.setPointerCapture(lookId)
 }
 screen3.onpointermove=e=>{
  if(lookId!==e.pointerId)return
  rotateCamera((e.clientX-x)*1.6,(e.clientY-y)*1.6)
  x=e.clientX;y=e.clientY
 }
 function release(id){
  if(id===moveId){
   moveId=null;pad.left=pad.forward=0;pad.run=false
   stick.firstChild.style.transform=''
  }
  if(id===lookId)lookId=null
  const item=held.get(id)
  if(item){
   held.delete(id)
   item.button.classList.remove('down')
   pad.held.delete(item.code)
  }
 }
 function reset(){
  if(moveId!=null)release(moveId)
  lookId=null
  for(const id of held.keys())release(id)
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  window.addEventListener(event,e=>release(e.pointerId))
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 for(const id of ['up','down','brake']){
  const button=get(id)
  button.onpointerdown=e=>{
   if(!driving&&!flying){
    if(id==='up'){
     lastSpace=-Infinity
     onkeydown({code:'Space',timeStamp:e.timeStamp})
     keys.delete('Space')
     lastSpace=-Infinity
    }
    return
   }
   const code=id==='brake'?'Space':driving?(id==='up'?'KeyW':'KeyS'):(id==='up'?'Space':'ShiftLeft')
   if(pad.held.has(code))return
   button.setPointerCapture(e.pointerId)
   held.set(e.pointerId,{code,button})
   pad.held.add(code)
   button.classList.add('down')
  }
 }
 // Secondary fingers don't reliably generate click events. Activate on release
 // so fullscreen also receives a user gesture and a cancelled tap does nothing.
 function action(id,run){
  const el=get(id)
  el.onpointerdown=e=>{
   if(e.button!==0)return
   el.setPointerCapture(e.pointerId)
   el.classList.add('down')
  }
  el.onlostpointercapture=()=>el.classList.remove('down')
  el.onpointerup=e=>{
   if(el.hasPointerCapture(e.pointerId)&&el.contains(document.elementFromPoint(e.clientX,e.clientY)))run()
  }
  el.onclick=e=>{if(e.detail===0&&!e.pointerType)run()}
 }
 action('enter',()=>{change();updateTouchControls()})
 action('flight',()=>{toggleFlight();updateTouchControls()})
 action('light',()=>{toggleNight();updateTouchControls()})
 action('pace',()=>{if(driving)fastDrive=!fastDrive;else flightMode=(flightMode+1)%flightSpeeds.length;next=0})
 action('view',()=>{thirdPerson=!thirdPerson})
 action('map-layer',()=>villageMap.toggle())
 get('full').hidden=!document.fullscreenEnabled
 action('full',async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{get('full').hidden=true}
 })
 updateTouchControls=()=>{
  const state=driving?'drive':flying?'fly':'walk'
  if(state!==mode){
   for(const id of held.keys())release(id)
   if(state==='drive'||mode==='drive'){pad.forward=0;pad.run=false}
   else pad.run=state==='walk'&&hypot(pad.forward,pad.left)>.95
   mode=state
  }
  ui.hidden=false
  if(!get('help').dataset.failed)get('help').style.display='none'
  get('view').hidden=get('flight').hidden=driving
  get('pace').hidden=get('down').hidden=!driving&&!flying
  get('brake').hidden=!driving
  get('enter').hidden=driving?abs(speed)>=.6:!canEnter()
  get('enter').textContent=driving?'Aussteigen':'Einsteigen'
  get('light').textContent=nightMode.value?'Tag':'Nacht'
  get('flight').textContent=flying?'Flug beenden':'Fliegen'
  get('up').textContent=driving?'Gas':flying?'Steigen':'Springen'
  get('down').textContent=driving?'Rückwärts':'Sinken'
 }
}
