const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('play.js','utf8').split('function loop')[0]
let onkeydown,onkeyup,onblur,onmousemove
const screen3={},height=()=>0,surface=height,blocked=()=>false,roofY=height
const {abs,hypot,sin,cos,min,max}=Math,clamp=(x,l,h)=>max(l,min(x,h))
eval(src+`
let time=0
function tap(code){onkeydown({code,timeStamp:time+=100});onkeyup({code})}
function run(n){for(let i=0;i<n;i++)step(.01)}
const toggle=()=>tap('CapsLock')
toggle();assert(sprint)
tap('KeyE');assert(driving)
keys.add('KeyW');run(500);assert(Math.abs(speed-19)<.01)
toggle();run(300);assert(Math.abs(speed-36)<.01)
toggle();run(1);assert(speed>35);run(300);assert(Math.abs(speed-19)<.01)
toggle();keys.clear();keys.add('Space');run(300);keys.clear()
tap('KeyE');assert(!driving);tap('KeyE');assert(!fastDrive);tap('KeyE')
tap('Space');tap('Space');assert(flying)
yaw=0;keys.add('KeyW')
for(const expected of [13,32,72,13]){
 const z=person.z;run(100);assert(abs(z-person.z-expected)<.001);toggle()
}
assert(sprint);console.log('OK: drive limits, slowdown, re-entry, sprint and all flight speeds')
`)
