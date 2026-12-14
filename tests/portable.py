from pathlib import Path
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from hashlib import sha256
import json
root=Path(__file__).resolve().parents[1]
one='data-edition="1"' in (root/'index.html').read_text(encoding="utf-8-sig")
name='Dark-Harbor'+('' if one else '-II')
target=root/('Тёмная гавань'+('' if one else ' II')+'.html')
with ZipFile(root/(name+'.zip')) as archive:
 assert archive.testzip() is None
 for entry in archive.namelist():
  assert archive.read(entry)==(root/entry.split('/',1)[1]).read_bytes(),entry
 for item in ['index.html','TEAM.cmd','mesh.js','survey.js','guide.js','quick.js','quick.css','episodes.js','routes.js','server.py','README.md','assets/tape0.mp3']:
  assert name+'/'+item in archive.namelist()
errors=[]
with sync_playwright() as pw:
 for flat in [False,True]:
  b=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-webgl'] if flat else ['--enable-unsafe-swiftshader'])
  p=b.new_page(viewport={'width':1366,'height':865},reduced_motion='reduce')
  p.on("pageerror",lambda e: errors.append(str(e)))
  p.on("requestfailed",lambda req:errors.append(req.url[:80]))
  p.goto(target.as_uri())
  data=p.evaluate("""()=>{selectCase(0);s.rank=3;enter();return city.map(o=>[o.id,o.name,o.address,o.phone,o.district,o.index,o.use])}""")
  assert len(data)==1024
  assert sha256(json.dumps(data,ensure_ascii=False).encode()).hexdigest()=='ab3616262cdbd35d0698af5e192689a5815da50b687de3950d134071271adc2d'
  assert p.evaluate("flat")==flat
  assert p.evaluate("new Set(terrain.map(p=>p.type.i)).size===60&&new Set(city.map(o=>o.text)).size===1024")
  assert p.evaluate("cases.length")== (9 if one else 27)
  assert p.evaluate("""()=>{let view=frame();return terrain.every(p=>{
   let {angle,tilt:t}=flat?{angle:0,tilt:90}:cameraForLot(p);orbit=angle;tilt=t;cam={x:p.x,z:p.z,power:25};let f=frame();
   let [x,y]=f.xy(p.x,p.z,flat?0:p.ground+p.h*.7);return buildingAt(f,x,y)===p.id
  })}""")
  p.evaluate("()=>{cam={x:centreX,z:centreZ,power:1};orbit=0;tilt=54;showMap()}")
  def click(action):p.locator('[data-do="'+action+'"]:visible').last.click(timeout=6500)
  for level in [1,2,3]:
   click("zoomin")
   assert p.evaluate("frame().level")==level
  click("center")
  click('atlas')
  for query in ['Климов','Вокзальная, 1','210000','Вокзал']:
   p.locator('#lookup').fill(query)
   assert p.locator('[data-do="locate:0"]').count()
  click('locate:0')
  assert p.evaluate('frame().level===3&&aim===0')
  click('labels')
  xy=p.evaluate("""()=>{let p=terrain[0],f=frame(),r=f.viewport.getBoundingClientRect(),[x,y]=f.xy(p.x,p.z,flat?0:p.ground+p.h*.66);return [x+r.left,y+r.top]}""")
  p.mouse.move(*xy)
  p.wait_for_function('hover===0')
  p.mouse.click(*xy)
  assert p.evaluate("s.seen.includes(0)")
  click("doc:ticket")
  assert p.locator('.backpage').count()
  click('close')
  click('journal')
  click('inventory')
  assert p.locator('.recordlist details').count()==1
  click('close')
  click('labels')
  p.evaluate("""async()=>{const clips=await Promise.all(tapes.slice(0,cases.length).map(src=>new Promise((resolve,reject)=>{let a=new Audio();a.onloadedmetadata=()=>resolve(a.duration);a.onerror=reject;a.src=src})));if(clips.some(d=>d<1))throw Error('tapes')}""")
  if not flat:
   click('plane')
   assert p.evaluate('flat')
  p.close()
  m=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,reduced_motion='reduce')
  m.on('pageerror',lambda e:errors.append(str(e)))
  m.goto(target.as_uri())
  m.evaluate('()=>{selectCase(0);enter()}')
  def tap(action):m.locator('[data-do="'+action+'"]:visible').last.tap(timeout=6500)
  tap('areas');tap('district:5')
  assert m.evaluate("frame().level===1")
  dev=m.context.new_cdp_session(m)
  def touch(kind,pts):
   dev.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=k) for k,(x,y) in enumerate(pts)]))
  z=m.evaluate('cam.power')
  touch("touchStart",[(152,403),(243,403)])
  touch("touchMove",[(65,403),(335,403)])
  touch("touchEnd",[])
  assert m.evaluate("cam.power")>z*1.8
  tap('atlas')
  m.locator('#lookup').fill('210000');tap('locate:0')
  assert m.evaluate('aim===0&&frame().level===3')
  tap('city:0')
  assert m.locator('dialog[open] [data-do="doc:ticket"]').is_visible()
  assert m.evaluate("document.body.scrollWidth<=innerWidth")
  b.close()
assert not errors,errors
print('ZIP, recordings, all address IDs and names, hit tests, WebGL, 2D, mobile pinch, search and visit OK')
