const fs=require('fs'),T=require('../three.js'),assert=require('node:assert/strict')
const s=fs.readFileSync('game.js','utf8'),part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
eval(fs.readFileSync('world.js','utf8')+';const [houses,roads,H,trees]=world;let onkeydown,onkeyup,onblur;'+part('const {sin','let ground')+part('const cells','for(let [pos,col]')+part('const driver','screen3.onclick')+part('function step','scene.traverse')+`
let time=0
function press(code){onkeydown({code,timeStamp:time});onkeyup({code});time+=120}
function run(n){while(n--){step(.01);time+=10}}
function toggle(){press('Space');press('Space')}
yaw=.3;keys.add('KeyW');press('CapsLock');let start=person.z;run(30)
assert(start-person.z>3);keys.clear()
toggle();assert(flying);keys.add('Space');run(200);let y=airY
assert(y>20);keys.clear();keys.add('KeyW');start=person.z;run(50)
assert(start-person.z>15);assert.equal(y,airY)
press('CapsLock');keys.add('ShiftLeft');start=person.z;run(20);assert(start-person.z<2.7&&start-person.z>2.4);assert(airY<y);keys.clear()
let [a,u,v,w,q]=[...roofs.values()][0][0]
person.x=a[0]+(u+w)/3;person.z=a[1]+(v+q)/3;airY=100
toggle();run(600);assert(!flying);assert.equal(airY,surface(person.x,person.z))
console.log('roof',airY)
person.x=-133.6;person.z=214.1;airY=50;run(500);assert.equal(airY,null)
press('Space');run(20);assert(jump>0);run(100);press('KeyE');assert(driving);toggle();assert(!flying);console.log('OK')
`)

