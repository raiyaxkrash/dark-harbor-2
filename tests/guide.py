"""Exercise the case notebook, evidence links and guided path on both editions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-webgl'])
    for mobile in [False,True]:
        page=browser.new_page(viewport=dict(width=360,height=800) if mobile else dict(width=1366,height=810),
                              reduced_motion='reduce',is_mobile=mobile,has_touch=mobile)
        page.set_default_timeout(9000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(url)
        def click(action, scope=None):
            if scope is None: scope='dialog' if page.locator('dialog[open]').count() else '#app'
            target=page.locator(scope+' [data-do="'+action+'"]:visible').first
            if mobile: target.tap()
            else: target.click()
            assert page.evaluate("""()=>!dlg.open||dlg.querySelector('.modal-body').scrollWidth<=dlg.querySelector('.modal-body').clientWidth+1"""),action
        click('style:city');click('overview');click('open:0');click('start')
        click('plan')
        assert page.evaluate("caseWork().refs.length===0&&!dlg.querySelector('[data-do^=\"follow:\"]')")
        click('place:0');click('doc:stops');click('turn')
        click('follow:stops:0')
        assert page.locator('#lookup').input_value()=='210065'
        click('city:'+str(page.evaluate('placeBy(5).id')),'.lead-hit')
        click('doc:track');click('reviewEvidence');click('example')
        assert page.evaluate("pile.includes('dstops')&&pile.includes('dtrack')&&!s.links.length")
        click('checkIdea');click('plan')
        assert page.evaluate("s.links.length===1&&!s.hints&&!caseWork().leads.some(r=>r.to===5)")
        click('guideToggle');click('close')
        assert not page.locator('.quick-move').count()
        page.reload();click('overview');click('open:0');click('start')
        assert page.evaluate('!guided()&&s.read.includes("track")&&s.links.length===1')
        click('plan');click('guideToggle');click('close')
        click('threads')
        for card in ['dstops','dtrack']:
            page.locator('[data-pin="'+card+'"]').click()
        click('deduce')
        assert page.evaluate("pile.includes('dstops')&&pile.includes('dtrack')")
        click('empty');click('take:p0');click('take:p6')
        assert page.locator('[data-do="checkIdea"]').is_disabled()
        click('close');click('plan');click('doc:ticket');click('turn');click('follow:ticket:0')
        assert page.locator('#directory .listing').count()==1
        click('city:'+str(page.evaluate('placeBy(1).id')),'.lead-hit')
        click('doc:memo');click('plan');click('reviewEvidence');click('example')
        assert page.evaluate("proofCount()===1&&dlg.querySelectorAll('.cardpool button:not([hidden])').length<=6")
        second=page.evaluate("caseWork().possible[0][1]")
        click('take:d'+second);click('checkIdea')
        assert page.evaluate('s.links.length===2&&!s.hints')
        click('close');click('verdict')
        page.locator('[data-list="answers"]').first.select_option(index=1)
        page.locator('[data-list="proof"]').first.select_option(index=1)
        assert page.evaluate("reportCount().answers===1&&reportCount().proof===1&&dlg.querySelector('.report-preview').textContent.length>10")
        click('close');click('journal');click('plan');click('order')
        for j in range(4):click('event:'+str(j))
        click('checkSeq');click('plan')
        assert page.evaluate("s.chron&&!s.hints")
        print('Notebook, visit, evidence, board, report and reload OK',mobile,flush=True)
        if not mobile:
            count=page.evaluate("""()=>{
              for(let n=0;n<cases.length;n++){
                selectCase(n);s=fresh();let done=false;
                const check=(v,m)=>{if(!v)throw Error('case '+(n+1)+' '+m)};
                check(!caseWork().refs.length&&nextMove(caseWork())[0]==='place:0','premature reveal');
                for(let step=0;step<350;step++){
                  const w=caseWork(),a=nextMove(w)[0],[cmd,id]=a.split(':');
                  if(cmd==='place')s.seen.push(+id);
                  else if(cmd==='doc'){check(s.seen.includes(sourceOf(c,id)),'unseen document');s.read.push(id)}
                  else if(cmd==='meet'){
                    check(s.seen.some(i=>c.places[i].actors.includes(+id)),'unknown witness');
                    s.logs.push('t'+id+(dialogue(+id).a?'a':'o0'))
                  }else if(cmd==='order'){check(s.read.length>=4,'early timeline');s.chron=true}
                  else if(cmd==='follow'){
                    const ref=w.refs.find(r=>r.action===a);
                    check(ref&&ref.text.includes(ref.query)&&w.rows.some(t=>t.id===ref.id),'unearned lead');
                    check(!s.seen.includes(ref.to),'duplicate trip');s.seen.push(ref.to)
                  }else if(cmd==='reviewEvidence'){
                    const ids=w.possible[0];
                    check(ids&&ids.every(id=>w.rows.some(t=>t.id===id)),'unavailable comparison');
                    s.links.push(c.facts.findIndex(f=>f.combos.includes(ids)))
                  }else if(cmd==='verdict'){
                    check(s.chron&&s.links.includes(c.keyMap['s'+c.primary])&&[...c.charges,...c.issues].every(q=>s.links.includes(q.fact)),'missing proof');
                    check(met(c.profiles[c.primary].whoId),'unavailable suspect');done=true;break
                  }else throw Error(a)
                }
                check(done,'route cycle')
              }
              return cases.length
            }""")
            print('Guided route simulation OK',count,flush=True)
        page.close()
    browser.close()
assert not errors,errors
