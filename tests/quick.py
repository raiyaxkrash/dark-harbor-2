"""Run a short case by its visible controls, then cover both choices in every scene."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-webgl'])
 for width,height in [(1366,800),(360,740)]:
  mobile=width<600
  p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
  p.set_default_timeout(10000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(url)
  def choose(label):
   scope=p.locator('dialog[open]') if p.locator('dialog[open]').count() else p
   button=scope.get_by_role('button',name=label).first
   if mobile:button.tap()
   else:button.click()
  choose('Ночной экспресс')
  assert p.get_by_text('Вокзал',exact=True).is_visible()
  choose('Проверить расписание')
  assert not p.locator('.quick-option').count()
  p.reload()
  choose('Ночной экспресс')
  assert p.locator('.opened').count()==1
  choose('Поговорить с проводником')
  choose('На станцию Маячный')
  assert p.locator('.retry').is_visible()
  choose('На разъезд Сосны')
  assert p.locator('.quick-confirm').is_visible()
  choose('Находки')
  assert p.locator('dialog .quote').count()==1
  choose('Назад к делу')
  choose('Спросить Белову');choose('Заглянуть в будку');choose('У маяка')
  choose('Сверить платёжки');choose('Прочитать записку Веры');choose('Скрывалась от угроз')
  assert p.locator('.quick-stamp').is_visible()
  choose('Следующее дело')
  assert p.get_by_text('Городской театр',exact=True).is_visible()
  choose('Дела')
  choose('С картой')
  assert p.evaluate("!loadCase(0).started&&quickLoad(0).solved")
  choose('Ночной экспресс');choose('Начать расследование')
  assert p.locator('.plan').is_visible()
  choose('К списку дел');choose('Быстрая игра')
  choose('Все расследования')
  p.locator('#caseSearch').fill('Ночной экспресс')
  assert p.locator('.progressgrid button:visible').count()==1
  choose('Ночной экспресс')
  assert p.locator('.quick-stamp').is_visible()
  choose('Сыграть ещё раз')
  assert p.locator('.sealed').count()==2
  count=p.evaluate("""()=>{
   const assert=(ok,m)=>{if(!ok)throw Error(m)};
   const tap=a=>{const el=app.querySelector('[data-do="'+a+'"]');assert(el&&!el.disabled,a);el.click()};
   const old=localStorage.getItem(key(0));
   assert(cases.length===episodes.length,'episode count');
   for(const [i,ep] of episodes.entries()){
    if(i>0){tap('home');volume=Math.floor(i/3);showMenu();tap('short:'+i)}
    assert(ep.scenes.length===3&&ep.ending.length>60,'story '+i);
    for(const [j,row] of ep.scenes.entries()){
     assert(row.length===10&&row.slice(1).every(Boolean)&&row[7]!==row[8],'data '+i);
     assert(cases[i].places[row[0]][0]===app.querySelector('h2').textContent,'location');
     assert(!app.querySelector('.quick-option')&&!app.querySelector('.plan'),'early reveal');
     tap('discover:'+(j%2));tap('discover:'+(1-j%2));
     const options=Array.from(app.querySelectorAll('.quick-option')).map(el=>el.textContent);
     const correct=options.indexOf(row[7]);assert(correct>=0&&options.includes(row[8]),'options');
     tap('decide:'+(1-correct));
     assert(app.querySelector('.retry').textContent===row[9]&&quickLoad(i).step===j,'mistake');
     assert(document.body.scrollWidth<=innerWidth,'overflow '+i+' '+j);
     tap('decide:'+correct);assert(quickLoad(i).step===j+1,'step');
    }
    assert(app.querySelector('.quick-end p').textContent===ep.ending&&quickLoad(i).solved,'ending '+i)
   }
   assert(old===localStorage.getItem(key(0)),'classic save changed');
   return cases.length
  }""")
  p.reload()
  assert p.locator('.card').last.get_attribute('data-do')=='short:'+str(count-1)
  print(width,'px, quick play, resume, replay, classic save, both answers in',count*3,'scenes OK',flush=True)
  p.close()
 browser.close()
assert not errors,errors
