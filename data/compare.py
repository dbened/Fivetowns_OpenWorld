from PIL import Image,ImageDraw
import json
v=json.loads(open('detail-data.js').read()[14:].strip().rstrip(';'))
a=Image.open('data/high/32629_5410.tif').crop((1680,2240,2880,3440))
g=ImageDraw.Draw(a)
for arr in v['arrays']:
 for p in arr:
  g.polygon([((x+600)*5-1680,(z+400)*5-2240) for x,z,h in p],outline='#14ffff')
for x,z in v['markers']:
 u=(x+600)*5-1680;w=(z+400)*5-2240
 g.ellipse([u-2,w-2,u+2,w+2],fill='#ffff00')
a.resize((720,720)).save('data/compare.jpg',quality=93)
