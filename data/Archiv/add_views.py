from pathlib import Path
src=Path('data/qa.py').read_text(encoding="utf8")
src=src.replace(' p.set_offline if False else None','')
src=src.replace(" result['errors']=errors",""" assert len(result['route'])==8 and result['route'][-1][1]<100
 assert not result['roads']['bad'] and result['mouse'][0]
 result['views']={}
 for name,x,z,h,angle,tilt in [
   ('sonne',-140,122,1.68,-1.96,.14),
   ('marketEast',-150,160,1.68,-.58,.04),
   ('dionysius',-156,244,6,1.19,.33),
   ('hilltop',-203,255,1.68,-.44,.35),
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
 result['errors']=errors""")
Path('data/qa.py').write_text(src,encoding='utf8')

