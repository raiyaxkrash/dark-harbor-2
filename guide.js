'use strict';
// Rebuild the notebook from the shared evidence. No private routes or new save fields.
let guidePref;
try { guidePref=localStorage.getItem('harbor.guide') } catch {}
function guided(){return guidePref==null?s.rank!==3:guidePref==='on'}
const planButton=(text='Ход дела')=>btn('plan',icon('list',17)+text,'textbtn plan-link');
function spokenRefs(t){
 if(t.who==null)return [];
 const refs=[];
 for(const [to,p] of c.places.entries()){
  const o=p.site,query=[o.phone,o.address].find(q=>{
   const start=t.text.indexOf(q);
   return start!==-1&&!/\d/.test(t.text[start-1]||'')&&!/\d/.test(t.text[start+q.length]||'')
  });
  if(query)refs.push({to,query,text:t.text})
 }
 return refs
}
function notebook(rows=records()){
 const sources=[];
 for(const t of rows){
  const refs=t.who==null?c.places[sourceOf(c,t.id)]?.leadRefs[t.id]||[]:spokenRefs(t);
  for(const [n,ref] of refs.entries())sources.push({...ref,id:t.id,title:t.title,action:'follow:'+t.id+':'+n})
 }
 return sources
}
function reportCount(){
 const total=1+c.charges.length+c.issues.length;
 let answers=0,proof=0;
 for(let i=0;i<total;i++){
  if(Number.isInteger(s.answers[i]))answers++;
  if(s.links.includes(s.proof[i]))proof++
 }
 return {total,answers,proof}
}
function caseWork(){
 const rows=records(),found=new Set(rows.map(t=>t.id)),refs=notebook(rows);
 const routes=new Map();
 for(const r of refs)if(!routes.has(r.to))routes.set(r.to,r);
 const leads=[...routes.values()].filter(r=>!s.seen.includes(r.to));
 const visits=[...s.seen].reverse().map(i=>{
  const p=c.places[i],docs=p[4].filter(d=>!found.has(d[0]));
  const people=p.actors.filter(k=>!found.has('t'+k+'a')&&!found.has('t'+k+'o0'));
  return {i,p,docs,people}
 });
 const possible=c.facts.flatMap((f,i)=>{
  if(s.links.includes(i))return [];
  const combo=f.combos.find(ids=>ids.every(id=>found.has(id)));
  return combo?[combo]:[]
 });
 return {rows,refs,leads,visits,possible}
}
function nextMove(work){
 const {visits,leads,possible}=work;
 if(s.solved)return ['end','Разбор дела','Дело раскрыто. Можно перечитать развязку.'];
 if(!s.seen.includes(0))return ['place:0','Выехать · '+placeBy(0).name,placeBy(0).address+'. Начните с документов на месте и расспросите очевидцев.'];
 const report=['verdict','Заполнить отчёт','Выберите ответ и вывод из журнала для каждого вопроса. Перед отправкой сверьте свои доводы.'];
 const timeline=['order','Восстановить события','Расставьте четыре события по времени. Сверяйтесь с журналом.'];
 const complete=s.links.includes(c.keyMap['s'+c.primary])&&[...c.charges,...c.issues].every(q=>s.links.includes(q.fact));
 if(complete&&(s.chron||s.read.length>=4))return s.chron?report:timeline;
 const compare=['reviewEvidence','Сопоставить улики','В журнале есть материалы об одном эпизоде. Сравните их и проверьте свою версию.'];
 if(!s.links.length&&possible.length)return compare;
 const open=visits.find(v=>v.docs.some(d=>!d[4])||v.people.length);
 if(open){
  const doc=open.docs.find(d=>!d[4]);
  if(doc)return ['doc:'+doc[0],'Изучить · '+doc[1],open.p[0]+'. Проверьте имена, время и записи на обороте.'];
  const k=open.people[0];
  return ['meet:'+k,'Опросить · '+c.people[k].name,open.p[0]+'. Спросите, что произошло. Показания сохранятся в журнале.']
 }
 if(!s.chron&&s.read.length>=4&&s.links.length>=4&&visits.length>=c.places.length/2)return timeline;
 if(possible.length)return compare;
 if(leads.length){
  const r=leads[0];
  return [r.action,'Найти · '+r.query,'Из записи «'+r.title+'». '+r.text]
 }
 const locked=visits.find(v=>v.docs.length);
 if(locked)return ['doc:'+locked.docs[0][0],'Открыть · '+locked.docs[0][1],'Остался закрытый материал. Найдите код по собранным записям.'];
 if(!s.chron&&s.read.length>=4)return ['order','Восстановить события','Сверьте время по документам и расставьте события по порядку.'];
 if(!s.links.length)return ['persons','Сверить показания','Попросите уточнить алиби. Предъявите собеседнику запись другого человека или документ.'];
 return report
}
function nextCard(move){
 const [action,title,why]=move;
 return '<section class="next-card"><div class="overline">'+(s.solved?'Итог':'Что делать дальше')+'</div><p>'+esc(why)+'</p>'+btn(action,esc(title)+icon('arrow',17),'primary wide')+'</section>'
}
function refreshGuide(){
 const panel=app.querySelector('.guide-panel'),strip=app.querySelector('.guide-strip');
 if(mode!=='map'||!panel||!strip)return;
 const on=guided(),move=on?nextMove(caseWork()):null;
 panel.innerHTML='<div class="sectiontitle">'+planButton()+btn('brief','Сводка','textbtn')+'</div>'+(on?nextCard(move):'');
 strip.innerHTML=planButton()+(on?btn(move[0],'<span>'+esc(move[1])+'</span>'+icon('arrow',16),'quick-move','title="'+esc(move[1])+'"'):btn('brief','Сводка','textbtn'))
}
function casePlan(){
 const work=caseWork(),{leads,visits,refs,rows,possible}=work,rc=reportCount();
 const on=guided(),pending=visits.filter(v=>v.docs.length||v.people.length);
 const line=(action,img,title,detail)=>btn(action,icon(img,18)+'<span>'+esc(title)+'<small>'+esc(detail)+'</small></span>'+icon('arrow',16),'entry');
 const grouped=(items,render,title)=>items.slice(0,3).map(render).join('')+(items.length>3?'<details><summary>'+title+' · '+(items.length-3)+'</summary>'+items.slice(3).map(render).join('')+'</details>':'');
 const lead=r=>line(r.action,'search',r.query,'Из записи «'+r.title+'» · '+r.text);
 openModal(heading('Дело № '+number(current)+' · '+c.title,'Ход дела')+'<p class="task">'+esc(c.task)+'</p>'+
 (on?nextCard(nextMove(work)):'')+
 '<div class="officebar">'+btn('guideToggle',on?'Скрыть рекомендации':'Показывать следующий шаг','textbtn')+btn('hint','Сюжетные наводки · '+(allowance()-s.hints),'textbtn')+'</div>'+
 '<div class="overline">Куда идти'+(leads.length?' · новых адресов '+leads.length:'')+'</div>'+
 (!s.seen.includes(0)?line('place:0','pin',placeBy(0).name,placeBy(0).address+' · первый адрес'):'')+
 grouped(leads,lead,'Остальные зацепки')+
 grouped(pending,v=>line('place:'+v.i,'pin',v.p[0],[v.docs.length?'Не прочитано · '+v.docs.length:'',v.people.length?'Осталось опросить · '+v.people.length:''].filter(Boolean).join('  /  ')),'Другие посещённые места')+
 (s.seen.includes(0)&&!pending.length&&!leads.length?'<p class="muted">Новых адресов в записях нет. Сравните материалы и проверьте показания повторно.</p>':'')+
 (refs.length?'<details><summary>Все зацепки и источники · '+refs.length+'</summary>'+refs.map(r=>line(r.action,s.seen.includes(r.to)?'check':'search',r.query+(s.seen.includes(r.to)?' · посещено':''),r.text)+btn(testimony(r.id)?'statement:'+r.id:'view:'+r.id,'Источник · '+esc(r.title),'textbtn source-link')).join('')+'</details>':'')+
 '<div class="overline">Как довести дело до конца</div>'+
 line('journal','doc','Изучить материалы · '+rows.length,'Документы и ответы попадают сюда автоматически.')+
 line('persons','person','Проверить показания','Спросите об алиби. Предъявите документ или чужой ответ, чтобы открыть новый вопрос.')+
 line('reviewEvidence','link','Проверить версии · выводов '+s.links.length,on&&possible.length?'Уже можно сделать новый вывод. Сравните записи об одном событии.':'Выберите от 2 до 7 документов или показаний. Нажмите «Проверить».')+
 line('order','time',s.chron?'Хронология подтверждена':'Восстановить хронологию',s.read.length<4?'Сначала изучите четыре документа. Прочитано · '+s.read.length:'Расставьте события от раннего к позднему.')+
 line(s.solved?'end':'verdict','flag',s.solved?'Разбор дела':'Составить отчёт','Ответов '+rc.answers+' из '+rc.total+' · приложено выводов '+rc.proof+' из '+rc.total+'. Можно заполнять по частям.')+
 '<p class="muted">Обыск с конвертом, поручение и скрытый след дают дополнительные материалы. Для раскрытия дела они необязательны.</p>'+btn('close','На карту','secondary wide'),'archive case-plan')
}
function followLead(id,n){
 const row=records().find(t=>t.id===id),r=row&&notebook([row])[n];
 if(!r||!r.text.includes(r.query))return casePlan();
 atlas(true,r.query);
 const o=placeBy(r.to);
 dlg.querySelector('#lookup').blur();
 dlg.querySelector('.atlas-controls').insertAdjacentHTML('beforebegin','<section class="lead-hit"><small>По записи «'+esc(r.title)+'»</small><p>'+esc(r.text)+'</p><b>'+esc(o.name)+' · '+esc(o.address)+'</b><div class="row">'+btn('city:'+o.id,'Выехать сюда'+icon('arrow',16),'primary grow')+btn('locate:'+o.id,'На карте','secondary')+'</div></section>');
 dlg.querySelector('#lookup').addEventListener('input',()=>dlg.querySelector('.lead-hit')?.remove(),{once:true});
 dlg.querySelector('#district').addEventListener('change',()=>dlg.querySelector('.lead-hit')?.remove())
}
function leadLink(id,n,ref){
 return btn('follow:'+id+':'+n,icon('search',15)+(s.seen.includes(ref.to)?'Вернуться · ':'Найти · ')+esc(ref.query),'textbtn source-link')
}
function afterReading(){
 if(!guided())return '';
 const move=nextMove(caseWork());
 return '<div class="after-read">'+btn(move[0],'Дальше · '+esc(move[1])+icon('arrow',16),'primary wide')+'</div>'
}
function documentGuide(i,id){
 const refs=c.places[i].leadRefs[id];
 return '<div class="officebar doc-tools">'+(refs?.length?btn('turn',icon('search',16)+'Зацепки на обороте · '+refs.length,'textbtn'):'')+planButton()+'</div>'
}
function interviewGuide(k,q,ok){
 const t=ok&&testimony('t'+k+q),refs=t?spokenRefs(t):[];
 return (t?'<div class="saved">'+icon('check',16)+'Показания записаны в журнал</div>'+refs.map((r,n)=>leadLink(t.id,n,r)).join(''):'')+
 (guided()&&ok?'<p class="instruction">'+(t?'Уточните детали или предъявите запись из другого источника. Галочкой отмечены заданные вопросы.':'Начните с вопроса без замка. Закрытые темы откроются, если предъявить подтверждение. Нажим может снизить доверие.')+'</p>':'')+planButton()
}
function proofCount(){return pile.filter(id=>id.startsWith('d')).length}
function compareHelp(){
 const count=proofCount(),out=dlg.querySelector('#compareHelp'),check=dlg.querySelector('[data-do="checkIdea"]');
 check.textContent='Проверить · '+count;
 check.disabled=count<2||count>7;
 const rows=new Map(records().map(t=>['d'+t.id,t]));
 const message=count>7?'Для одной проверки оставьте до семи материалов.':count<2?'Выберите '+(count?'ещё один источник':'два документа или показания')+' об одном событии. Карточка человека сама по себе ничего не доказывает.':'Сверьте записи и нажмите «Проверить». Подтверждённый вывод попадёт в журнал и в список обоснований отчёта.';
 out.innerHTML='<p class="instruction">'+message+'</p>'+(pile.length?'<div class="chosen-records">'+pile.filter(id=>rows.has(id)).map(id=>{
  const t=rows.get(id);return '<details><summary>'+esc(t.title)+'</summary><p>'+esc(t.text)+'</p></details>'
 }).join('')+'</div>':'')+(!count&&guided()&&caseWork().possible.length?btn('example',icon('bulb',16)+(s.links.length?'С какого материала начать сравнение?':'Показать пример на моих уликах'),'textbtn sample'):'')+
 (rows.size<2?planButton('Где искать материалы?'):'')
}
// Keep the full list and search available. Only previously read sources enter this selection.
function narrowComparison(ids){
 const pool=dlg.querySelector('.cardpool'),field=dlg.querySelector('#findCard');
 const rows=records(),anchor=rows.find(t=>t.id===ids[0]);
 const terms=t=>new Set((t.title+' '+t.text).toLowerCase().match(/[а-яё]{5,}|[0-9]{2,}/g)||[]);
 const words=terms(anchor),score=t=>[...terms(t)].filter(w=>words.has(w)).length;
 const others=rows.filter(t=>!ids.includes(t.id)).sort((a,b)=>score(b)-score(a)).slice(0,4);
 const candidates=new Set([...ids,...others.map(t=>t.id)].map(k=>'d'+k));
 const all=()=>{for(const el of pool.children)el.hidden=false;dlg.querySelector('.all-cards')?.remove()};
 for(const el of pool.children)el.hidden=!candidates.has(el.dataset.do.slice(5));
 field.insertAdjacentHTML('beforebegin',btn('allCards','Показать все карточки','textbtn all-cards'));
 dlg.querySelector('.all-cards').onclick=all;
 field.addEventListener('input',all,{once:true})
}
function suggestComparison(){
 const ids=caseWork().possible[0];
 if(!ids)return casePlan();
 pile=(s.links.length?ids.slice(0,1):ids).map(id=>'d'+id);
 deduce();
 if(s.links.length)narrowComparison(ids);
 dlg.querySelector('#compareHelp .instruction').textContent=s.links.length?'Одна запись уже выбрана. Из короткого списка ниже подберите независимое подтверждение. Сравните имена, время и место.':'Для примера выбраны связанные записи. Раскройте их, сравните детали и нажмите «Проверить».';
 dlg.querySelector('#compareHelp details').open=true
}
function updateReport(){
 const box=dlg.querySelector('#report-count');if(!box)return;
 const {total,answers,proof}=reportCount();
 box.innerHTML='<b>Ответы '+answers+'/'+total+'　·　Выводы '+proof+'/'+total+'</b><p>'+(s.chron?'Хронология подтверждена.':'Осталось восстановить хронологию.')+' '+(!s.links.length?'Пока нет выводов. Откройте «Проверить материалы» и сопоставьте два источника.':answers===total&&proof===total?'Все поля заполнены. Проверьте, что каждый вывод подтверждает выбранный ответ.':'К каждому ответу приложите вывод из журнала. Черновик сохраняется.')+'</p>';
 dlg.querySelectorAll('.reportrow').forEach(row=>{
  const [answer,proof]=row.querySelectorAll('select');
  row.classList.toggle('filled',answer.value!==''&&proof.value!=='');
  const preview=row.querySelector('.report-preview'),fact=proof.value!==''&&c.facts[+proof.value];
  preview.textContent=[answer.selectedIndex>0?answer.selectedOptions[0].textContent:'',fact?fact.body:''].filter(Boolean).join(' — ')
 });
 refreshGuide()
}
dlg.addEventListener('close',refreshGuide);
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-do]');if(!target||target.disabled)return;
 const [action,id,n]=target.dataset.do.split(':');
 switch(action){
 case 'plan':casePlan();break;
 case 'statement':{
  const t=s.logs.includes(id)&&testimony(id);
  if(t)openModal(heading('Показания',c.people[t.who].name)+'<div class="quote"><b>'+esc(t.title)+'</b><p>'+esc(t.text)+'</p></div>'+spokenRefs(t).map((r,n)=>leadLink(t.id,n,r)).join('')+btn('meet:'+t.who,'Спросить ещё','secondary wide')+planButton());
  break
 }
 case 'guideToggle':guidePref=guided()?'off':'on';try{localStorage.setItem('harbor.guide',guidePref)}catch{}refreshGuide();casePlan();break;
 case 'follow':followLead(id,+n);break;
 case 'turn':{const el=dlg.querySelector('.backpage');el.open=true;el.scrollIntoView({block:'start'});el.querySelector('button')?.focus({preventScroll:true});break}
 case 'reviewEvidence':if(!hypothesis)pile=[];deduce();break;
 case 'example':suggestComparison();break;
 }
});
