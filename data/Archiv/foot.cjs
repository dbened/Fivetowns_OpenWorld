const fs=require('fs'),s=fs.readFileSync('game.js','utf8')
eval(fs.readFileSync('world.js','utf8')+';const [houses,roads,H,trees]=world;'+s.slice(s.indexOf('const {sin'),s.indexOf('function height'))+s.slice(s.indexOf('const cells'),s.indexOf('let seed'))+s.slice(s.indexOf('const driver'),s.indexOf('onkeydown'))+s.slice(s.indexOf('function step'),s.indexOf('let last=0')).split('scene.traverse')[0]+`
for(let h of houses)for(let [t,p] of h)if(!t)p.forEach(([x,z],i)=>{let [a,b]=p[(i+1)%p.length];segment(x,z,a,b)})
for(let [x,z] of trees)if(!blocked(x,z,3)&&!streets.some(s=>dist(x,z,s)<s[5]/2+2))segment(x,z,x,z,.23)
keys.add('KeyW');yaw=.3
for(let i=0;i<50;i++)step(.01)
console.log(person)
sprint=true
for(let i=0;i<50;i++)step(.01)
console.log(person)
yaw=Math.PI/2
for(let i=0;i<500;i++)step(.01)
console.log(person,blocked(person.x-.07,person.z,.36))
`)

