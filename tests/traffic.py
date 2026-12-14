"""Regression checks for idle traffic, including actual pixels near a moving car."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 for mobile,motion in [(False,'reduce'),(True,'no-preference')]:
  page=browser.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=810),
                        reduced_motion=motion,is_mobile=mobile,has_touch=mobile)
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('console',lambda e: errors.append(e.text[:400]) if e.type=='error' and 'WebGL' in e.text else None)
  page.goto(url)
  page.evaluate("""()=>{
   selectCase(0);s.elapsed+=16*60+38-clockTime();enter();
   if(flat)throw Error('WebGL unavailable');
   const r=relief.renderer,render=r.render;window.rebuilds=0;
   r.render=function(...args){if(r.getRenderTarget())rebuilds++;return render.apply(this,args)};
   window.roadShot=()=>{
    const f=frame(),cv=document.querySelector(flat?'.traffic':'.relief');
    const copy=document.createElement('canvas');copy.width=cv.width;copy.height=cv.height;
    const g=copy.getContext('2d',{willReadFrequently:true});g.drawImage(cv,0,0);
    // Compare the rendered road at the position of a passenger car, away from trains.
    const areas=[];
    roadTraffic(trafficSeconds,(x,z,a,c,bus,train)=>{
     if(train||bus)return;
     let [u,v]=f.xy(x,z,flat?0:altitude(x,z)+.9);
     if(u<25||v<25||u>f.w-25||v>f.h-25)return;
     areas.push([Math.round(u*cv.width/f.w)-10,Math.round(v*cv.height/f.h)-10])
    });
    if(!areas.length)throw Error('No visible cars');
    let read=()=>areas.map(([x,y])=>g.getImageData(x,y,20,20).data);
    const before=read();
    window.changed=()=>{
     g.clearRect(0,0,cv.width,cv.height);g.drawImage(cv,0,0);
     return read().some((bytes,i)=>bytes.some((v,j)=>Math.abs(v-before[i][j])>12))
    };
    return trafficSeconds
   }
  }""")
  def idle():
   start=page.evaluate('roadShot()')
   page.wait_for_function('t=>trafficSeconds>t+.45',arg=start,timeout=5000)
   assert page.evaluate('changed()'),(mobile,motion,'frozen car pixels')
  page.evaluate('districtZoom(0)')
  page.wait_for_timeout(850)
  count=page.evaluate('rebuilds')
  idle()
  assert page.evaluate('rebuilds')==count
  page.evaluate('watch()')
  page.wait_for_function('!cityRAF',timeout=2000)
  page.locator('[data-do="traffic"]').click()
  page.evaluate('closeModal()')
  frozen=page.evaluate('trafficSeconds')
  page.wait_for_timeout(250)
  assert page.evaluate('trafficSeconds')==frozen
  page.evaluate('watch()')
  page.locator('[data-do="traffic"]').click()
  page.evaluate('closeModal()')
  idle()
  page.evaluate('switchView()')
  idle()
  page.evaluate('switchView();showMap()')
  idle()
  page.evaluate('showMenu()')
  page.wait_for_function('!cityRAF',timeout=2000)
  page.evaluate('selectCase(0);enter()')
  idle()
  print(motion,'mobile' if mobile else 'desktop','idle car pixels, cache, pause, 2D/3D, menu OK',flush=True)
  page.close()
 browser.close()
assert not errors,errors
