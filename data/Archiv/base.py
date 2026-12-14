import pyproj,xml.etree.ElementTree as ET
from PIL import Image
import numpy as np
tr=pyproj.Transformer.from_crs(4326,25832)
osm=ET.parse('data/osm.xml')
nodes={n.get('id'):tr.transform(float(n.get('lat')),float(n.get('lon'))) for n in osm.findall('node')}
for w in osm.findall('way'):
 t={a.get('k'):a.get('v') for a in w.findall('tag')}
 pts=[nodes[a.get('ref')] for a in w.findall('nd')]
 if t.get('highway') and min(np.linalg.norm(np.array(pts)-[629406,5410362],axis=1))<100:print(t.get('name'),t['highway'],(np.array(pts)-[629000,5410000]).round().astype(int).tolist()[:18])
