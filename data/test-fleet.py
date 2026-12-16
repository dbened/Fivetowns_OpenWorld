from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-background-networking'])
 p=b.new_page(viewport={'width':1024,'height':620})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
 p.context.set_offline(True)
 p.goto((root/'index.html').as_uri())
 p.wait_for_timeout(1200)
 if errors:raise RuntimeError(errors[:2])
 p.wait_for_function('typeof last !== "undefined" && last>0',timeout=45000)
 def snap(name):
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
  p.screenshot(path=root/'data'/'checks'/('fleet-'+str(name)+'.jpg'),quality=92)
 snap('start')
 print(p.evaluate('''()=>fleet.map(v=>{driver=v;return [v.name,carBlocked(v.x,v.z,v.a),roofY(v.x,v.z)-height(v.x,v.z)]})'''),flush=True)
 for i in [1,2,3,0]:
  p.evaluate('''i=>{const v=fleet[i];driving=false;speed=0;airY=null;flying=false;keys.clear()
    const d=v.id===3?2.1:-(v.r+.7)
    person.x=v.x+d*cos(v.a);person.z=v.z-d*sin(v.a);next=0
  }''',i)
  p.keyboard.press('e')
  assert p.evaluate('driving && driver.id=== '+str(i))
  p.evaluate('look=1.07')
  snap(i)
  assert p.evaluate("document.getElementById('mode').textContent.startsWith(driver.name)")
  p.evaluate('look=0')
  snap(str(i)+'rear')
  p.keyboard.press('CapsLock')
  result=p.evaluate('''()=>{const {x,z,a}=driver;keys.add('KeyW')
   for(let j=0;j<90;j++){if(j===65)keys.add('KeyD');step(.01)}
   const vel=speed
   keys.clear();keys.add('Space');for(let j=0;j<120;j++)step(.01);keys.clear()
   const result=[hypot(driver.x-x,driver.z-z),driver.a-a,vel,speed,fastDrive]
   Object.assign(driver,{x,z,a});return result}''')
  p.keyboard.press('e')
  print(i,result,p.evaluate('[driving,canEnter()]'),flush=True)
  assert result[0]>2 and result[1]<0 and result[2]>0 and result[3]==0 and result[4]
  assert p.evaluate('!driving && canEnter()')
 assert not errors,errors[:2]
 b.close()
