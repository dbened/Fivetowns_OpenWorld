"""Compare repeatable offline views in Edge. Times are local to the test machine."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
out=root/'data'/'checks'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader','--disable-background-networking'])
 p=b.new_page(viewport={'width':1056,'height':610})
 p.on('pageerror',lambda e: print(e))
 p.on('console',lambda m: print(m.text[:900]) if m.type=='error' else None)
 p.context.set_offline(True)
 p.goto((root/'index.html').as_uri())
 p.wait_for_function('typeof last !== "undefined" && last>0',timeout=90000)
 for name,pos in [('start',None),('market',[-150,160,1.68,-.58,.04]),('high',[-103,369,82,.375,-.51]),('lane',[-139,146,1.68,1.03,-.05])]:
  if pos:p.evaluate('''([x,z,h,a,t])=>{flying=h>2;airY=flying?h+height(x,z)-1.68:null;person.x=x;person.z=z;yaw=a;pitch=t;next=0}''',pos)
  print(name,p.evaluate('''async()=>{let samples=[],lastT;
   for(let i=0;i<16;i++){let t=await new Promise(requestAnimationFrame);if(i>3)samples.push(t-lastT);lastT=t}
   return [renderer.info.render.calls,renderer.info.render.triangles,Math.round(samples.sort((a,b)=>a-b)[6]),renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}'''),flush=True)
  p.screenshot(path=out/(sys.argv[1]+name+'.jpg'),quality=92)
 for name,pos in [('yards',[273,61,1.68,-.93,-.1]),('yardsHigh',[294,113,55,.04,-.85]),('yardsWest',[-220,196,3,.6,-.26]),('yardsEast',[471,392,17,-.6,-.7])]:
  p.evaluate('''([x,z,h,a,t])=>{flying=h>2;airY=flying?h+height(x,z)-1.68:null;person.x=x;person.z=z;yaw=a;pitch=t;next=0}''',pos)
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
  p.screenshot(path=out/(sys.argv[1]+name+'.jpg'),quality=92)
 p.set_viewport_size({'width':1920,'height':1080})
 print('Drive 1080p',p.evaluate('''async()=>{
  driving=true;flying=false;airY=null;pitch=-.25;keys.add('KeyW')
  let times=[],prev
  for(let i=0;i<100;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=10)times.push(now-prev)
   prev=now
   if(speed>9)keys.delete('KeyW')
   else keys.add('KeyW')
  }
  times.sort((a,b)=>a-b)
  return {median:times[45],p90:times[81],speed}
 }'''),flush=True)
 print('Flight 1080p',p.evaluate('''async()=>{
  driving=false;keys.clear();flying=true;flightMode=2
  person.x=-106;person.z=385;airY=height(person.x,person.z)+49
  yaw=.18;pitch=-.55;keys.add('KeyW')
  const times=[]
  let prev
  for(let i=0;i<150;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=10)times.push(now-prev)
   prev=now
  }
  keys.clear();times.sort((a,b)=>a-b)
  return {median:times[70],p90:times[126],p99:times[138],distance:385-person.z}
 }'''),flush=True)
 b.close()
