import os,sys,json,subprocess,random,math,concurrent.futures,colorsys
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'lib')
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from pyproj import Transformer
tr=Transformer.from_crs(4326,25830,always_xy=True)
groups={}
for f in json.load(open('export.geojson'))['features']:
 g=f['geometry']
 if f['properties'].get('sport')!='tennis' or g['type']!='Polygon':continue
 p=np.array(tr.transform(*zip(*g['coordinates'][0][:-1]))).T
 d=np.roll(p,1,0)-p
 u=d[np.argmax(np.linalg.norm(d,axis=1))]
 u=u/np.linalg.norm(u)
 if u[1]<0:u=-u
 v=np.array([u[1],-u[0]])
 a,b=p@u,p@v
 L,W=np.ptp(a),np.ptp(b)
 if not (29<L<40 and 14<W<21 and 1.77<L/W<2.32):continue
 c=u*(a.min()+a.max())/2+v*(b.min()+b.max())/2
 key=tuple(map(int,np.round(c/100)*100))
 groups.setdefault(key,[]).append((f,c,u,v,L,W))
keys=list(groups)
random.Random(42).shuffle(keys)
keys.sort(key=lambda k:-min(4,len(groups[k])))
keys=keys[:55]
print(len(groups),sum(len(groups[k]) for k in keys),flush=True)
Path('pnoa').mkdir(exist_ok=True)
def tile(k):
 x,y=k
 dest=Path(f'pnoa/{x}-{y}.jpg')
 if not dest.exists() and 'fetch' in sys.argv:
  url=f'https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25830&BBOX={x-75},{y-75},{x+75},{y+75}&WIDTH=1000&HEIGHT=1000&FORMAT=image/jpeg'
  subprocess.run(['curl','-fsSL','--max-time','25','--retry','1',url,'-o',str(dest)])
 return dest
if 'fetch' in sys.argv:
 with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(tile,keys))
pics=[]
for k in keys:
 try:im=Image.open(tile(k)).convert('RGB')
 except:continue
 for f,c,u,v,L,W in groups[k]:
  o=(c-k-8*v+16*u)*[1,-1]/.15+500
  z=im.transform((120,240),Image.Transform.AFFINE,(v[0]/1.125,-u[0]/1.125,o[0],-v[1]/1.125,u[1]/1.125,o[1]),Image.Resampling.BICUBIC)
  col=tuple(map(int,np.median(np.asarray(z)[65:175,30:90].reshape(-1,3),0)))
  pics.append((z,col,f))
sheet=Image.new('RGB',(1000,190*((len(pics)+9)//10)))
for i,(z,col,f) in enumerate(pics):
 x,y=i%10*100,i//10*190
 sheet.paste(z.resize((90,180)),(x,y))
 ImageDraw.Draw(sheet).text((x,y),str(i),fill='white',stroke_width=2,stroke_fill='black',font_size=14)
print(len(pics))
sheet.save('revision.jpg',quality=90)
rows=[
[120,121,119,117,55,118,59,58,76,77],
[170,171,172,73,88,14,9,100,105,106],
[185,81,78,79,183,184,182,112,111,65],
[25,26,27,30,50,62,126,150,151,189],
[116,51,80,174,84,124,123,122,92,93],
[82,198,2,1,161,162,107,108,109,6],
[138,137,158,159,110,140,142,7,8,97],
[33,34,32,31,35,36,39,40,69,70],
[67,68,71,72,54,153,154,66,156,155],
[10,11,12,13,48,49,101,102,147,148]]
ids=sum(rows,[])
assert len(set(ids))==len(ids)==100
out=Path('mosaico');out.mkdir(exist_ok=True)
poster=Image.new('RGB',(1400,2760),'#f6f4eb')
draw=ImageDraw.Draw(poster)
def label(x,y,t,size,bold=False,anchor='ls'):
 font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial'+(' Bold' if bold else '')+'.ttf',size)
 draw.text((x,y),t,font=font,fill='#20251f',anchor=anchor)
label(55,112,'Madrid',92,True)
label(1345,108,'100 pistas de tenis',49,False,'rs')
features=[]
for j,i in enumerate(ids):
 z,col,f=pics[i]
 x=55+j%10*130;y=160+j//10*250
 poster.paste(z,(x,y))
 f['properties'].update(fila=j//10+1,columna=j%10+1,color='#%02x%02x%02x'%col)
 features.append(f)
assert len(set(f['id'] for f in features))==100
label(55,2710,'Ortofotos PNOA · Sistema Cartográfico Nacional (IGN)    /    Geometrías © colaboradores de OpenStreetMap',20)
label(1345,2710,'16 × 32 m por imagen',20,True,'rs')
poster.save(out/'Madrid-100.jpg',quality=97,subsampling=0)
json.dump(dict(type='FeatureCollection',features=features),open(out/'Madrid-100.geojson','w'),ensure_ascii=False)
