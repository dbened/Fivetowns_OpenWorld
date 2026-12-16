from pathlib import Path
from playwright.sync_api import sync_playwright
import time, json, zipfile, tempfile
base=Path(__file__).resolve().parents[1]
folder=base/'data'/'checks'
errors=[]
def check(page):
 p=page
 result={}
 p.on('pageerror',lambda error:errors.append(str(error)))
 p.on('console',lambda msg:errors.append(msg.text[:600]) if msg.type=='error' else None)

 p.context.set_offline(True)
 p.wait_for_function('typeof last !== "undefined" && last>0',timeout=90000)
 result['load']=p.evaluate('performance.now()')
 result['stats']=p.evaluate('()=>[renderer.info.memory,renderer.info.render,houses.length,trees.length,levels.length]')
 result['roads']=p.evaluate("""()=>{
  const bad={},roadNames=new Set()
  let samples=0
  for(const [a,b,c,d,name,width] of streets){
   if(!name||width<3.6)continue
   const n=Math.ceil(Math.hypot(c-a,d-b)*2)
   for(let j=0;j<n;j++){
    const x=a+(c-a)*j/n,z=b+(d-b)*j/n
    if(Math.max(Math.abs(x),Math.abs(z))>975)continue
    samples++;roadNames.add(name)
    if(blocked(x,z,1.04)||roofY(x,z)>height(x,z)+2){
     const key=name+' '+Math.round(x/10)*10+','+Math.round(z/10)*10
     bad[key]=(bad[key]||0)+1
    }
   }
  }
  return {samples,names:roadNames.size,bad}
 }""")
 result['walk']=p.evaluate('''()=>{
  const {x,z}=person
  const run=n=>{while(n-->0)step(.01)}
  keys.add('KeyW');run(200)
  const distance=hypot(person.x-x,person.z-z)
  person.x=x;person.z=z;keys.clear()
  return [distance,canEnter()]
 }''')
 assert result['walk'][0]>5 and result['walk'][1]
 result['spawn']=p.evaluate("""()=>[blocked(person.x,person.z,.37),touches(person.x,person.z,driver,1.33),blocked(driver.x,driver.z,1)]""")
 p.mouse.click(450,300)
 p.wait_for_timeout(160)
 p.mouse.move(640,291)
 result['mouse']=p.evaluate('()=>[!!document.pointerLockElement,yaw,pitch]')
 p.keyboard.press('e')
 assert p.evaluate('driving')
 p.keyboard.down('w')
 p.wait_for_function('speed>6',timeout=15000)
 p.keyboard.up('w')
 p.keyboard.down('Space')
 p.wait_for_function('speed===0')
 p.wait_for_timeout(180)
 p.screenshot(path=folder/'driving.jpg',quality=93)
 result['drive']=p.evaluate('()=>[driver.x,driver.z,speed]')
 p.keyboard.up('Space')
 p.keyboard.press('e')
 assert not p.evaluate('driving')
 p.keyboard.press('CapsLock')
 result['sprint']=p.evaluate("sprint")
 p.keyboard.press('Space')
 p.wait_for_function("jump>0")
 p.wait_for_function("jump===0")
 p.keyboard.press('Space')
 p.keyboard.press('Space')
 assert p.evaluate('flying')
 p.keyboard.down('Space')
 p.wait_for_timeout(140)
 # check deterministic motion with fixed physics steps, independently of refresh rate
 result['flight']=p.evaluate("""()=>{
  keys.clear();const press=key=>keys.add(key),run=n=>{while(n-->0)step(.01);keys.clear()}
  press('Space');run(700)
  const h=airY
  const cycle=()=>onkeydown({code:'CapsLock',repeat:false})
  cycle();press('KeyW');yaw=0;let start=person.z;run(100);let fast=start-person.z
  cycle();press('KeyW');start=person.z;run(100);let turbo=start-person.z
  cycle()
  press('ShiftLeft');press('KeyW');start=person.z;run(100)
  return [fast,start-person.z,h-airY,turbo]
 }""")
 p.keyboard.up('Space')
 p.keyboard.press('Space')
 p.keyboard.press('Space')
 result['fall']=p.evaluate("""()=>{
  const mode=flying
  for(let i=0;i<500;i++)step(.01)
  return [mode,airY,vy]
 }""")
 result['route']=p.evaluate("""()=>{
  let markers=[],end
  driving=true
  Object.assign(driver,{x:-132,z:211,a:.3})
  speed=0
  for(const [a,b] of [[-137,195],[-141,184],[-147,170],[-151,165],[-155,155],[-163,138],[-171,121],[-181,97]]){
   for(let i=0;i<960;i++){
    const dx=driver.x-a,dz=driver.z-b
    if(Math.hypot(dx,dz)<1.5)break
    const err=Math.atan2(dx,dz)-driver.a
    keys.clear()
    if(speed<7.8)keys.add('KeyW')
    if(Math.abs(err)>.009)keys.add(err>0?'KeyA':'KeyD')
    step(.01)
    if(!speed&&i>8)break
   }
   markers.push([driver.x,driver.z,speed])
   if(!speed)break
  }
  keys.clear()
  return markers
 }""")
 result['wall']=p.evaluate("""()=>{
  Object.assign(driver,{x:-132,z:211,a:-Math.PI/2});speed=0;keys.add('KeyW')
  for(let i=0;i<450;i++)step(.01)
  keys.clear()
  return [driver.x,driver.z,speed]
 }""")
 assert len(result['route'])==8 and result['route'][-1][1]<100
 assert not result['roads']['bad'] and result['mouse'][0], (result['roads'],result['mouse'])
 result['landings']=p.evaluate('''()=>{
  keys.clear();driving=false;flying=false;speed=0
  const locations=[[-201,239],[-104,539],[33,13],[-117,133],[-190,232],[439,274]]
  const tested=[]
  for(const [x,z] of locations){
   Object.assign(person,{x,z});airY=115;vy=0
   for(let i=0;i<600;i++)step(.01)
   tested.push([surface(x,z),airY??height(x,z)])
  }
  return tested
 }''')
 assert all(abs(a-b)<.001 for a,b in result['landings'])
 result['exits']=p.evaluate('''()=>{
  let count=0,stuck=0
  for(const [a,b,c,d,name,width] of streets){
   if(!name||width<3.6||Math.max(Math.abs(a),Math.abs(b))>965)continue
   const angle=Math.atan2(a-c,b-d)
   for(const flip of [0,Math.PI]){
    Object.assign(driver,{x:a,z:b,a:angle+flip})
    driving=true;speed=0;airY=null;flying=false
    change();count++
    if(driving||!canEnter())stuck++
   }
  }
  return {count,stuck}
 }''')
 result['views']={}
 for name,x,z,h,angle,tilt in [
   ('sonne',-140,122,1.68,-1.96,.14),
   ('marketEast',-150,160,1.68,-.58,.04),
   ('dionysius',-156,244,6,1.19,.33),
   ('hilltop',-203,255,1.68,-.44,.35),
   ('schloss',84,17,28,1.15,-.48),
   ('schlossWest',-19,-7,16,-1.69,-.28),
   ('kapelle',-84,551,3, .97,.29),
   ('lake',-193,692,15,0,-.40),
   ('pitch',-363,794,55, .81,-.51),
   ('panorama',-103,369,82,.375,-.51),
   ('ground',-139,146,1.68,1.03,-.05),
   ('energy',335,-193,36,0,-.53),
   ('carSide',-127,216,1.68,.78,-.19)]:
  p.evaluate('''([x,z,h,angle,tilt])=>{
   driving=false;flying=h>2;airY=flying?h+height(x,z)-1.68:null
   Object.assign(driver,{x:-132,z:211,a:.3})
   person.x=x;person.z=z;yaw=angle;pitch=tilt;next=0
  }''',[x,z,h,angle,tilt])
  result['views'][name]=p.evaluate('''()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve([renderer.info.render.calls,renderer.info.render.triangles]))))''')
  p.screenshot(path=folder/(name+'.jpg'),quality=92)
 result['errors']=errors
 print(json.dumps(result,ensure_ascii=True),flush=True)
 (folder/'qa.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
 assert not errors
 assert result['spawn']==[False]*3 and result['drive'][1]<210 and result['sprint']
 assert all(abs(a-b)<.01 for a,b in zip(result['flight'],[32,13,10,72]))
 assert result['fall'][0]==False and result['wall'][2]==0
with tempfile.TemporaryDirectory(dir=folder) as temp:
 with zipfile.ZipFile(base/'Fuenfstetten.zip') as archive:archive.extractall(temp)
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader','--disable-background-networking'])
  try:
   p=b.new_page(viewport={'width':1180,'height':685})
   p.context.set_offline(True)
   p.goto((Path(temp)/'index.html').as_uri(),timeout=90000)
   check(p)
  finally:b.close()

