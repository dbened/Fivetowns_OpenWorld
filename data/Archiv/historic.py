from pathlib import Path
src=Path('buildings.js').read_text(encoding="utf8")
src=src.replace('  const home=code===1000||code>=3000,garage=!home',"""  // The palace occupies two adjoining cadastral solids carrying different use codes.
  const palace=house.some(([t,p])=>t===0&&p.some(([x,z])=>abs(x-41.25)<.03&&abs(z-12.33)<.03))
  const home=palace||code===1000||code>=3000,garage=!home""")
src=src.replace('const wall=church||chapel||inn?', 'const wall=church||chapel||palace||inn?')
src=src.replace('const style={roofColor,inn,','const style={palace,roofColor,inn,')
src=src.replace('  for(const w of ww){\n   const a=w.pt',"""  if(palace)Object.assign(style,{frame:7,shutter:0,door:8})
  for(const w of ww){
   const a=w.pt""")
src=src.replace('  const levels=clamp(Math.round((eave-bottom)/3),1,3)',"""  const levels=style.palace?3:clamp(Math.round((eave-bottom)/3),1,3)
  if(style.palace&&eave-bottom>8&&l>2){
   for(const s of [.19,l-.19])block(largeTrim,s,(eave+bottom)*.5,.04,.36,.19,eave-bottom,0xe6d6b7)
   block(largeTrim,l/2,eave-.36,.07,l,.19,.2,0xdfd1b3)
  }""")
src=src.replace('const rise=clamp((eave-bottom)/levels,2.65,3.38)','const rise=clamp((eave-bottom)/levels,2.65,style.palace?4.3:3.38)')
src=src.replace('if(attic&&(!home','if(attic&&(style.palace||!home')
src=src.replace('if(church&&min(...p.map(v=>v[2]))>=37)continue',"""if(church&&min(...p.map(v=>v[2]))>=37)continue
   if(chapel&&min(...p.map(v=>v[2]))>16.5&&abs(p[0][0]+98)<3)continue""")
src=src.replace('   if(!flatRoof&&!church){',"""   if(palace)roofColor.set(code===1000?0x574e4b:0xc66841)
   if(!flatRoof&&!church){""")
src=src.replace('  const [x,z]=array[0][0]','  const [x,z]=array[0][0]\n  if(x>0&&x<54&&z>-45&&z<56)continue')
Path('buildings.js').write_text(src,encoding='utf8')

