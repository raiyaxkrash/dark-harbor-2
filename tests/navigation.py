"""Exercise continuous map gestures and compare cached pixels with an exact redraw."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    for mobile in [False, True]:
        page = browser.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=810),
                                reduced_motion='reduce', is_mobile=mobile, has_touch=mobile)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda e: errors.append(e.text[:400]) if e.type=='error' and 'WebGL' in e.text else None)
        page.goto(url)
        result = page.evaluate("""()=>{
          function check(ok,msg){if(!ok)throw Error(msg)}
          selectCase(0);s.elapsed+=16*60+38-clockTime();trafficPaused=true;enter();
          check(!flat,'WebGL unavailable');
          const r=relief.renderer,render=r.render,cv=r.domElement;
          let passes=0;
          r.render=function(...args){if(r.getRenderTarget())passes++;return render.apply(this,args)};
          const copy=document.createElement('canvas');copy.width=cv.width;copy.height=cv.height;
          const g=copy.getContext('2d',{willReadFrequently:true});
          function pixels(){
            g.drawImage(cv,0,0);return g.getImageData(0,0,cv.width,cv.height).data
          }
          function compare(msg){
            const a=pixels();plot();const b=pixels();let total=0;
            for(let i=0;i<a.length;i+=4)total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
            check(total/(a.length*.75)<1.5,msg)
          }
          function move(x,y){
            const f=frame(),[u,v]=f.world(f.w/2+x,f.h/2+y);cam.x=u;cam.z=v;plot(true)
          }
          let count=0;
          for(let i=0;i<3;i++){
            if(i===1)districtZoom(0);
            if(i===2)zoomMap(1);
            orbit=-33;tilt=40;plot();passes=0;
            for(let j=0;j<12;j++)move(3,-1);
            count+=passes;check(passes===0,'rebuilding during short pans');compare('misaligned pan');
            orbit+=38;tilt=52;plot(true);compare('incorrect rotation');
            cam.power*=1.08;plot(true);plot();
            move(350,137);check(passes>0,'cache not renewed');plot()
          }
          switchView();districtZoom(0);
          const base=document.querySelector('.plan-base'),initial=base.cache;
          for(let j=0;j<12;j++)move(3,-1);
          check(initial===base.cache,'repainting 2D terrain');plot();
          const rect=base.getBoundingClientRect(),v=frame().viewport.getBoundingClientRect();
          check(rect.left<=v.left&&rect.top<=v.top&&rect.right>=v.right&&rect.bottom>=v.bottom,'2D gap');
          move(350,137);check(initial!==base.cache,'2D cache not renewed');
          switchView();plot();check(!flat,'return from 2D');
          return {panRebuilds:count,addresses:terrain.length}
        }""")
        print('mobile' if mobile else 'desktop',result,flush=True)
        page.close()
    browser.close()
assert not errors,errors
