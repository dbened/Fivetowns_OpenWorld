from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':960,'height':540})
 p.on('pageerror',lambda e: print(e,e.stack,flush=True))
 p.goto(Path('index.html').resolve().as_uri())
 p.wait_for_timeout(2300)
 p.screenshot(path='data/view.jpg')
 print(p.evaluate('''()=>[houses.length,n,last,renderer.info.render,blocked(-132,211,1)]'''))
 p.keyboard.press('Space')
 p.keyboard.press('e')
 print(p.evaluate("""()=>{let run=(key,k)=>{keys.add(key);while(k--)step(.01);keys.clear();return [speed,driver.x,driver.z,driver.a]};return [driving,run('KeyW',140),run('KeyA',20),run('Space',60)]}"""))
 p.wait_for_timeout(500)
 p.screenshot(path='data/car.jpg')
 p.keyboard.press('e')
 print(p.evaluate('()=>[driving,person,blocked(...houses[0][0][1][0].slice(0,2),1)]'))
 print(p.evaluate("""()=>{
 let out=[]
 keys.add('KeyW');yaw=0
 for(let k=0;k<50;k++)step(.01)
 out.push(person.z)
 keys.add('ShiftLeft');vy=5.8
 for(let k=0;k<50;k++)step(.01)
 out.push(person.z,jump)
 yaw=-Math.PI/2
 for(let k=0;k<500;k++)step(.01)
 out.push(person.x,jump,blocked(person.x+.05,person.z,.36))
 keys.clear()
 driver.a=-Math.PI/2;driving=true;keys.add('KeyW')
 for(let k=0;k<500;k++)step(.01)
 return [...out,driver.x,speed]
 }"""))
 b.close()


