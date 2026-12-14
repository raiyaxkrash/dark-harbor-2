from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,sys,os,json,urllib.request,urllib.error
root=Path(__file__).resolve().parents[1]
one='data-edition="1"' in (root/'index.html').read_text(encoding='utf8')
errors=[]
def page(b):
 p=b.new_page(viewport={'width':1366,'height':810},reduced_motion='reduce')
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(12000)
 return p
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 p=page(b)
 p.goto((root/'index.html').as_uri())
 p.evaluate('flat=true')
 p.locator('[data-do="style:city"]').click()
 assert p.evaluate("cases.length")== (9 if one else 27)
 for n in range(9 if one else 27):
  result=p.evaluate("""n=>{
  const check=(v,m)=>{if(!v)throw Error('case '+n+' '+m)};
  const click=a=>{const el=(dlg.open?dlg:app).querySelector('[data-do="'+a+'"]');check(el&&!el.disabled,'missing '+a+' '+dlg.innerText.slice(0,200));el.click()};
  click('overview');click('open:'+n);click('rank:3');click('start');
  check(s.rank===3&&!s.timed&&allowance()===0,'settings');check(document.querySelectorAll('.route').length===1,'early reveal');
  check(city.length===1024&&districts.length===16&&new Set(city.map(o=>o.name)).size===1024&&new Set(city.map(o=>o.address)).size===1024,'addresses');
  let counts=[c.profiles.length,c.people.length-c.profiles.length,docs().length,c.places.length,c.profiles.length-1,c.facts.length,c.charges.length+1+c.issues.length];
  let low=[[3,4,12,8,1,5,4],[5,7,20,15,3,10,6],[8,10,35,25,5,15,8],[10,15,50,35,7,25,12]][c.grade];
  let high=[[4,6,18,12,2,8,5],[7,10,30,20,4,15,8],[10,15,50,35,7,25,12],[15,25,80,50,10,40,15]][c.grade];
  check(counts.every((v,i)=>v>=low[i]&&v<=high[i]),'range '+counts);
  check(new Set(docs().map(r=>r.d[0])).size===docs().length,'duplicated keys');
  check(new Set(c.people.map(w=>w.name)).size===c.people.length,'duplicate contacts');
  let queue=new Set([0]);for(let i of queue){
    let loc=c.places[i],o=loc.site;check(o.name===loc[0],'mapping');
    if(i===0)click('city:'+o.id);else{
     let found=city.filter(u=>u.indexText.includes(o.phone));check(found.length===1&&found[0]===o,'lookup');cityVisit(o.id)
    }
    for(const [id,title,sub,body,puzzle] of loc[4]){
     click('doc:'+id);if(puzzle){
      let f=dlg.querySelector('form');f.requestSubmit();check(dlg.querySelector('#puzzle-error').textContent,'empty code');
      if(n<2||n>=9){[...puzzle[0]].forEach((num,j)=>{for(let k=0;k<Number(num);k++)click('roll:'+j+':1')})}
      else if(n===2){for(const z of puzzle[0])click('letter:'+z)}
      else if(n===5)click('square:'+puzzle[0]);
      else {click('option:0:'+puzzle[0].slice(0,2));click('option:1:'+puzzle[0].slice(2))}
      check(f.elements.code.value===puzzle[0],'puzzle code');f.requestSubmit()
     }
     check(!!dlg.querySelector('.paper'),'unreadable '+id);
     for(const dest of loc.routes){let v=placeBy(dest);if([v.name,v.address,v.phone,v.roster[0].name].some(t=>dlg.innerText.includes(t)))queue.add(dest)}
     click('place:'+i)
    }
    if(i<4){click('scene:'+i);click('find:'+i);let slides=dlg.querySelectorAll('input'),code=100+((current*139+i*53)%899);
     slides[0].value=25+code%46;slides[1].value=22+code%61;slides[1].dispatchEvent(new Event('input'));
     click('stamp:'+i+':'+code%3);check(s.lab.includes(i),'lab')
    }
    click('close');
  }
  check(queue.size===c.places.length,'dead end: '+queue.size+' of '+c.places.length);
  for(let round of [false,true])for(let i=0;i<c.people.length;i++){
    meet(i);if(dlg.querySelector('[data-do="direct:'+i+'"]'))click('direct:'+i);
    click('tone:'+i+':1');
    for(let [q,[label,body,lock]] of Object.entries(dialogue(i))){
     if(!!lock!==round||q==='r'||q==='h')continue;
     if(!lock)click('question:'+i+':'+q);
     else{let f=dlg.querySelector('#proofdoc');f.value=lock;check(f.value===lock,'lock '+i+' '+lock);click('present:'+i);if(!s.logs.includes('t'+i+q))click('question:'+i+':'+q)}
     check(s.logs.includes('t'+i+q),'missing reply')
    }
    click('close')
  }
  let evidence=records();for(const [i,f] of c.facts.entries()){
   for(let ids of f.combos)check(ids.every(k=>evidence.find(x=>x.id===k)),'missing source '+ids);
   pile=f.combos[(n+i)%f.combos.length].map(id=>'d'+id);deduce();click('checkIdea');check(s.links.includes(i),'deduction '+i);
  }
  click('threads');dlg.querySelector('[data-pin="p0"]').click();dlg.querySelector('[data-pin="p1"]').click();check(dlg.querySelector('.threads path'),'string');click('close');
  for(let j=0;j<4;j++){let o=city.find(o=>o.caseId===n&&o.step===j);cityVisit(o.id);click('inspect:'+o.id);check(s.side===j+1,'side '+j);click('close')}
  for(let [id] of trails[n][2]){cityVisit(id);click('inspect:'+id);click('close')}
  check(s.trail===3,'trail');click('trail');click('extra:'+trails[n][5]);check(s.extra,'extra');click('close');
  click('office');click('order');for(let j of [0,1,2,3])click('event:'+j);click('checkSeq');check(s.chron,'chron');
  click('verdict');let m=c.charges.length;
  function set(key,index,value){let el=dlg.querySelector('[data-list="'+key+'"][data-pos="'+index+'"]');el.value=value;check(el.value===String(value),'form '+key+index);el.dispatchEvent(new Event('change'))}
  set('answers',m,(c.primary+1)%c.profiles.length);click('submit');check(s.judgment==='Ошибочное обвинение','incorrect');click('verdict');
  set('answers',m,c.primary);click('submit');check(s.judgment==='Неполное раскрытие','partial');click('verdict');set('proof',m,c.keyMap['s'+c.primary]);
  c.charges.forEach((v,i)=>{set('answers',i,v.answer);set('proof',i,v.fact)});
  c.issues.forEach((v,i)=>{set('answers',m+i+1,v.answer);set('proof',m+i+1,v.fact)});
  let sel=dlg.querySelector('#decision');sel.value=n===26?3:n%4;sel.dispatchEvent(new Event('change'));
  click('submit');check(s.solved&&!s.hints&&s.ending===(n===26?4:n%4),'ending '+s.ending);
  click('home');return counts
  }""",n)
  print(n+1,result,flush=True)
 p.reload()
 assert p.evaluate('cases.every((_,i)=>loadCase(i).solved)')
 p.evaluate("""()=>{selectCase(0);s=fresh();s.timed=true;s.rank=3;enter();s.deadline=Date.now()-1;tick();if(!s.failed)throw Error('timer');showMenu();localStorage.setItem(key(1),JSON.stringify({started:true,notes:[{id:'fred',text:'memo'}],read:['mask'],seen:[0],asked:['4-0']}));selectCase(1);if(!s.logs.includes('t0o0')||s.notes[0].text!=='memo'||s.read[0]!=='mask')throw Error('migration')}""")
 assert not errors,errors
 p.close()
 server=subprocess.Popen([sys.executable,'server.py'],cwd=root,stdout=subprocess.PIPE,env={**os.environ,'HARBOR_TEST':'1'})
 try:
  origin=server.stdout.readline().decode().strip()
  a,d=page(b),page(b)
  a.goto(origin)
  a.evaluate("async()=>{flat=true;selectCase(cases.length-1);enter();await createRoom()}")
  a.wait_for_function('room.length>0')
  url=a.evaluate('invite')
  d.goto(url)
  d.wait_for_function('room.length>0')
  a.evaluate("""()=>{closeModal();visit(c.places.length-1);readDoc('m0');talk(0,'o0');s.finds.push(1);s.lab.push(1);s.city.push(1023);pile=['dm0','p0'];hypothesis='shared';saveIdea();editWire('line:p0:p1',true);save()}""")
  d.wait_for_function("s.logs.includes('t0o0')&&s.read.includes('m0')&&s.lab.includes(1)&&s.city.includes(1023)&&s.wire['line:p0:p1']?.v&&s.notes[0]?.pack.length===2&&s.seen.includes(c.places.length-1)")
  d.evaluate("()=>{editWire('line:p0:p1',false);editWire('atp1',[200,100])}")
  a.wait_for_function("s.wire['atp1']?.v[0]===200&&!s.wire['line:p0:p1'].v")
  assert a.evaluate("loadCase(cases.length-1).read.length===0")
  api=origin+'/api/room/'+a.evaluate('room')
  for i in range(5):
   try:
    with urllib.request.urlopen(api,json.dumps({'player':'bot'+str(i),'data':{}}).encode()) as res: assert i<4
   except urllib.error.HTTPError as e: assert i==4 and e.code==409
  print('coop, board, hypotheses, notes, limit OK',flush=True)
 finally:
  server.terminate();server.wait()
 b.close()
assert not errors,errors
print('ALL OK')

