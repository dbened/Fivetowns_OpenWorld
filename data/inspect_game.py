"""Headless Edge visual checks. Only inspect the local game and write local test results."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import time,sys,json,traceback
base=Path(__file__).resolve().parents[1]
folder=base/'data'/'checks'
folder.mkdir(exist_ok=True)
views=[
 ('start',None),('market',[-151,165,1.68,.37,-.03]),('hill',[-114,269,16,1.15,.025]),
 ('above',[-115,366,142,.22,-.74]),('east',[537,270,5,1.48,-.04]),
 ('church',[-171,262,2, .85,.43]),('fields',[-332,-360,34,-2.61,-.3])]
def inspect(browser,html):
 page=browser.new_page(viewport={'width':1056,'height':610},device_scale_factor=1)
 errors=[]
 def error(e):
  if len(errors)<8:
   errors.append(str(e)[:1600])
   print(errors[-1],flush=True)
 page.on('pageerror',error)
 page.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
 try:
  page.goto(html.as_uri(),timeout=90000)
  page.wait_for_function('typeof last !== "undefined" && last>0',timeout=20000)
  print(page.evaluate('()=>[document.title,performance.now(),renderer.info.memory,renderer.info.render]'),flush=True)
  for name,position in views:
   if position:
    page.evaluate("""([x,z,h,a,tilt])=>{flying=h>2;airY=h+height(x,z)-1.68;person.x=x;person.z=z;yaw=a;pitch=tilt;next=0;if(!flying)airY=null}""",position)
   page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
   page.screenshot(path=folder/(name+'.jpg'),quality=91,timeout=30000)
  print('views complete',len(errors),'errors',flush=True)
 finally:
  page.close()
def run():
 files=[base/'index.html']+[base/n for n in ('engine.js','ground.js','geometry.js','facades.js','buildings.js','play.js','collision.js','landmarks.js','vehicle.js','flora.js','vegetation.js','land.js')]
 stamp=0
 end=time.time()+min(6600,float(sys.argv[1]) if len(sys.argv)>1 else 0)
 with sync_playwright() as pw:
  while True:
   t=max(f.stat().st_mtime for f in files)
   if t>stamp:
    time.sleep(2)
    stamp=t
    print(time.strftime('%H:%M:%S'),flush=True)
    b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader','--disable-background-networking'])
    try:inspect(b,files[0])
    except Exception:traceback.print_exc()
    finally:b.close()
   if time.time()>end or (folder/'stop').exists():break
   time.sleep(8)
if __name__=='__main__':run()

