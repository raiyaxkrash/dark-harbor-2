from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1440,'height':870},reduced_motion='reduce')
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',e,e.stack[:380],flush=True)))
 p.set_default_timeout(6000)
 p.goto((root/'index.html').as_uri())
 def click(a):p.locator('[data-do="'+a+'"]:visible').last.click()
 def snap(n):p.wait_for_timeout(200);p.screenshot(path=str(root/'tests'/('open-'+n+'.jpg')),quality=82)
 click('style:city');click('overview');click('open:9');click('rank:3');click('start')
 print(p.evaluate('[c.people.length,c.profiles.length,c.places.length,docs().length,c.facts.length,c.charges.length,city.length,flat]'),flush=True)
 snap('map');click('areas');click('district:1');snap('district')
 p.evaluate('locate(108)');p.wait_for_timeout(250)
 a=p.evaluate('()=>{let {x,z,h,ground}=terrain[108],f=frame(),r=f.viewport.getBoundingClientRect(),[a,b]=f.xy(x,z,ground+h*.66);return [r.left+a,r.top+b]}')
 p.mouse.move(*a);snap('street');p.mouse.click(*a)
 assert p.evaluate('s.seen.includes(0)')
 click('doc:ex0');snap('file');click('close')
 click('atlas');p.locator('#lookup').fill('Немова');snap('search');p.locator('#directory .listing .entry').first.click();click('close')
 p.evaluate("""()=>{flat=true;showMap();let k=c.profiles[2].whoId;talk(k,'a');talk(k,'b');let d=c.profiles[2];readDoc(d.b);talk(k);dlg.querySelector('#proofdoc').value=d.b;present(k);if(!s.logs.includes('t'+k+'c'))throw Error('retraction')}""")
 snap('talk');click('close')
 p.evaluate("""()=>{for(const [i,p] of c.places.entries()){
 visit(i);for(let d of p[4]){readDoc(d[0]);if(d[4]){let form=dlg.querySelector('#puzzle');form.elements.code.value=d[4][0];form.requestSubmit()}}}
 for(let k=0;k<c.people.length;k++){for(let [q,[label,body,lock]] of Object.entries(dialogue(k))){if(lock){talk(k);let field=dlg.querySelector('#proofdoc');if(field){field.value=lock;present(k)}}else talk(k,q)}}
 for(let [j,f] of c.facts.entries()){pile=f.combos[0].map(id=>'d'+id);deduce();checkIdea();if(!s.links.includes(j))throw Error('fact '+j+JSON.stringify(f))}
 if(s.hints!==0)throw Error('hints');
 }""")
 snap('deduce')
 p.evaluate("""()=>{let m=c.charges.length;verdict();s.answers[m]=0;submit();if(s.judgment!=='Ошибочное обвинение')throw Error('incorrect');s.answers[m]=c.primary;verdict();submit();if(s.judgment!=='Неполное раскрытие')throw Error('partial');
 sequence=[0,1,2,3];order();dlg.querySelector('[data-do="checkSeq"]').click();
 c.issues.forEach((v,j)=>{s.answers[m+j+1]=v.answer;s.proof[m+j+1]=v.fact});s.proof[m]=c.keyMap['s'+c.primary];c.charges.forEach((v,i)=>{s.answers[i]=v.answer;s.proof[i]=v.fact});verdict()}""")
 snap('verdict');click('submit')
 assert p.evaluate('s.solved')
 click('close');click('threads');snap('board');click('close');click('plane')
 p.set_viewport_size(dict(width=390,height=844));snap('mobile')
 assert not errors,errors
 print('REFERENCE OK')
 b.close()
