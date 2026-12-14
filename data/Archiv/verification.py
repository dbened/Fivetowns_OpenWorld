from pathlib import Path
src=Path('data/qa.py').read_text(encoding="utf8")
start=src.index(" result['spawn']=")
src=src[:start]+""" result['walk']=p.evaluate('''()=>{
  const {x,z}=person
  const run=n=>{while(n-->0)step(.01)}
  keys.add('KeyW');run(200)
  const distance=hypot(person.x-x,person.z-z)
  person.x=x;person.z=z;keys.clear()
  return [distance,canEnter()]
 }''')
 assert result['walk'][0]>5 and result['walk'][1]
"""+src[start:]
start=src.index(" result['views']={}")
src=src[:start]+""" result['landings']=p.evaluate('''()=>{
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
"""+src[start:]
Path('data/qa.py').write_text(src,encoding='utf8')

