"""Diagnostic overlay. Cyan new, red previous, yellow cadastral road-use limits."""
from road_profiles import *
from PIL import ImageFont
Path('data/checks').mkdir(exist_ok=True)
atlas=Atlas()
old=road_field(original_roads())[:,:,0];new=road_field(roads_data())[:,:,0]
for label,x,z in [('town',-145,150),('northwest',-510,-106),('east',290,53),('bril',-182,-195),('bend',-325,140)]:
 X,Z=np.meshgrid(np.arange(-500,500)*.20+x,np.arange(-360,360)*.20+z)
 base=atlas.sample(X,Z).astype('f')
 for f,c in [(sh.contains_xy(atlas.road,X,Z),[255,209,59]),(old,[255,34,41]),(new,[0,247,255])]:
  if f.shape!=X.shape:f=ndi.map_coordinates(f,[2*Z+1999.5,2*X+1999.5],order=1)>=128
  base[ndi.binary_dilation(f)^f]=c
 out=Image.new('RGB',(1000,802),'#17232b')
 out.paste(Image.fromarray(base.astype('uint8')))
 draw=ImageDraw.Draw(out)
 for x0,c,title in [(24,'#ff6161','Bisheriger Fahrbahnrand'),(340,'#00f7ff','Neuer Fahrbahnrand'),(636,'#ffd13b','ALKIS-Verkehrsfläche')]:
  draw.line((x0,745,x0+36,745),c,4)
  draw.text((x0+48,734),title,c,font=ImageFont.load_default(size=18))
 draw.text((24,769),'© Bayerische Vermessungsverwaltung, DOP20 und ALKIS (bearbeitet), CC BY 4.0   |   © OpenStreetMap-Mitwirkende, ODbL','#dae4e9',font=ImageFont.load_default(size=15))
 out.save('data/checks/'+label+'-fit.png')
