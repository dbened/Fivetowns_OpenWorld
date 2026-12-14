from pathlib import Path
src=Path('data/previous.js').read_text(encoding='utf8')
def between(a,b):return src[src.index(a):src.index(b,src.index(a))]
physics=between('// Spatial index','let seed')+between('const roofs=','let batches=')
control=src[src.index('const driver='):]
control=control.replace('scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})','')
control=control[:control.index(' let sx=Math.round')]+""" updateScene()
 renderer.render(scene,camera)
 requestAnimationFrame(loop)
}
Promise.all(pending).then(()=>requestAnimationFrame(loop)).catch(e=>{
 document.getElementById('help').textContent=e.message
 console.error(e)
})
"""
Path('collision.js').write_text("'use strict'\n"+physics,encoding='utf8')
Path('play.js').write_text("'use strict'\n"+control,encoding='utf8')
Path('vehicle.js').write_text("'use strict'\n"+between('const car=','const driver=')+'car.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})',encoding='utf8')

