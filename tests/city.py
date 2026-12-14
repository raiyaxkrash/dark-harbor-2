from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,sys
root=Path(__file__).resolve().parents[1]
errors=[]
out=root/'tests'/'views'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 for mobile in [False,True]:
  if 'quick' in sys.argv and mobile:break
  p=b.new_page(viewport=dict(width=412,height=880) if mobile else dict(width=1536,height=932),device_scale_factor=1.5 if mobile else 1,is_mobile=mobile,has_touch=mobile,reduced_motion="reduce")
  p.on('pageerror',lambda e: (errors.append(str(e)),print(e,e.stack,flush=True)))
  p.on('console',lambda msg:print(msg.text[:240],flush=True) if msg.type in ('error','warning') else None)
  p.goto((root/'index.html').as_uri())
  p.evaluate("()=>{selectCase(0);s.elapsed=(16*60+38-clockTime()+1440)%1440;enter()}")
  print(p.evaluate('()=>[city.length,flat,new Set(terrain.map(p=>p.type.i)).size,frame().m,relief?.renderer.info.render]'),flush=True)
  def shot(name,action=''):
   if action:p.evaluate('()=>{'+action+'}')
   p.wait_for_timeout(175)
   p.screenshot(path=str(out/(('phone-' if mobile else 'desktop-')+name+'.jpg')),quality=91)
   print(name,flush=True)
  shot('city')
  assert not p.evaluate('flat')
  shot('port','districtZoom(5)')
  shot('station','locate(0)')
  shot('street',"districtZoom(1);zoomMap(1)")
  shot('hospital',"locate(city.find(o=>o.name==='Приёмный покой').id)")
  shot('works',"districtZoom(3)")
  shot('industrial',"labelsOn=false;districtZoom(3);zoomMap(1);glide(-27,39)")
  shot('residential',"districtZoom(2);zoomMap(1);glide(18,38)")
  shot('old-town',"districtZoom(8);zoomMap(1);glide(0,39)")
  p.evaluate("labelsOn=true")
  shot('theatre',"locate(city.find(o=>o.name==='Городской театр').id)")
  shot('beacon',"s.elapsed+=215;locate(city.find(o=>o.name==='Маяк').id)")
  shot('night',"districtZoom(0);zoomMap(1)")
  shot('plan',"switchView();fly(centreX,centreZ,1)")
  p.close()
 b.close()
assert not errors,errors
