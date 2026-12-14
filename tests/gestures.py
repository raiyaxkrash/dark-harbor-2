"""Exercise the actual wheel and pointer handlers, including the end of gestures."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=1366,height=810),reduced_motion='no-preference')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:400]) if e.type=='error' else None)
    page.goto(url)
    page.evaluate("""()=>{
      selectCase(0);s.elapsed+=16*60+38-clockTime();enter();
      if(flat)throw Error('3D unavailable');
      const r=relief.renderer,render=r.render,context=HTMLCanvasElement.prototype.getContext;
      window.localPaints=0;window.uploads=0;window.staticFrames=[];
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        if(name==='2d'&&this.width>2000&&this.height>2000)localPaints++;
        return context.call(this,name,...args)
      };
      const init=r.initTexture;r.initTexture=function(tex){
        if(tex.image instanceof ImageBitmap)uploads++;return init.call(this,tex)
      };
      r.render=function(scene,camera){
        const target=r.getRenderTarget();
        if(target){
          let signs=0,tiles=0;
          scene.traverseVisible(obj=>{
            if(obj.name.startsWith('street-ground-'))tiles++;
            if(obj.name.startsWith('street-sign-'))signs++
          });
          staticFrames.push({signs,tiles,width:target.width,samples:target.samples})
        }
        return render.apply(this,arguments)
      };
      districtZoom(0)
    }""")
    page.wait_for_timeout(850)
    rect=page.locator('.plan').bounding_box()
    x,y=round(rect['width']*.52),round(rect['height']*.51)
    page.mouse.move(rect['x']+x,rect['y']+y)
    before=page.evaluate('p=>frame().world(...p)',[x,y])
    for delta in [-100,-100,-100,-100,-100]:
        page.mouse.wheel(0,delta)
        page.wait_for_timeout(18)
    page.wait_for_function('!wheelRAF && frame().m>16')
    page.wait_for_function('staticFrames.some(f=>f.tiles&&f.signs&&f.samples>0)',timeout=10000)
    after=page.evaluate('p=>frame().world(...p)',[x,y])
    assert max(abs(a-b) for a,b in zip(before,after))<.2, (before,after)
    assert page.evaluate('staticFrames.some(f=>!f.samples)')
    for j in range(3):
        page.mouse.move(rect['x']+x+200,rect['y']+y+60)
        page.mouse.down()
        page.mouse.move(rect['x']+x-220,rect['y']+y-60,steps=14)
        page.mouse.up()
        page.wait_for_timeout(185)
    page.wait_for_function('staticFrames.at(-1).samples>0 && staticFrames.at(-1).tiles>0')
    page.evaluate('focusLot(0)')
    page.wait_for_timeout(850)
    page.wait_for_function('staticFrames.at(-1).signs>0 && staticFrames.at(-1).tiles>0')
    assert page.evaluate('!flat&&localPaints===0&&uploads>0&&staticFrames.at(-1).width>=relief.renderer.domElement.width')
    print('Wheel anchor, three drags, restored quality, worker and street signs OK',flush=True)
    browser.close()
assert not errors, errors
