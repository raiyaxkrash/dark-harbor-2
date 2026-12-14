'use strict';
// Quick cases have an independent save slot. Opening one never loads a timed game.
const quickPrefix=firstEdition?'harbor.quick.I.':'harbor.quick.II.';
const quickCache=new Map();
let quickMenu=true,episodeIndex=-1,episodeState;
try{
 quickMenu=localStorage.getItem(quickPrefix+'mode')!=='city';
 const last=Number(localStorage.getItem(quickPrefix+'last'));
 if(quickMenu&&episodes[last])volume=Math.floor(last/3)
}catch{}
function quickLoad(i){
 if(quickCache.has(i))return quickCache.get(i);
 try{
  const a=JSON.parse(localStorage.getItem(quickPrefix+i));
  if(a&&[0,1,2,3].includes(a.step)&&[0,1,2,3].includes(a.opened)&&Number.isInteger(a.layout))
   return a
 }catch{}
 return {step:0,opened:0,layout:Math.floor(Math.random()*8),missed:false,started:false,solved:false}
}
function quickSave(){
 quickCache.set(episodeIndex,episodeState);
 try{localStorage.setItem(quickPrefix+episodeIndex,JSON.stringify(episodeState));localStorage.setItem(quickPrefix+'last',String(episodeIndex))}
 catch{if(storageOK){storageOK=false;toast('Игра сохранится до закрытия страницы')}}
}
function gameModes(){
 return '<div class="game-modes" role="group" aria-label="Режим игры">'+
 btn('style:short',icon('time',17)+'Быстрая игра','','aria-pressed="'+quickMenu+'"')+
 btn('style:city',icon('map',17)+'С картой','','aria-pressed="'+!quickMenu+'"')+'</div>'
}
function quickOverview(){
 openModal(heading('Быстрая игра · по три сцены','Выбери дело')+
 '<input type="search" id="caseSearch" placeholder="Номер, название или жанр" aria-label="Поиск дел"><div class="progressgrid">'+
 cases.map((r,i)=>{
  const t=quickLoad(i);
  return btn('short:'+i,'<span class="mini">'+cover(i)+'</span><span><b>'+number(i)+'　'+r.title+'</b><small>'+r.genre+' · '+(t.step===3?'Раскрыто':t.started?'Продолжить · сцена '+(t.step+1):'3 сцены')+'</small></span>'+icon(t.step===3?'check':'arrow',18),'entry')
 }).join('')+'</div>','archive');
 const field=dlg.querySelector('#caseSearch');
 field.oninput=()=>{const q=field.value.trim().toLowerCase().replaceAll('ё','е');dlg.querySelectorAll('.progressgrid button').forEach(el=>el.style.display=el.textContent.toLowerCase().replaceAll('ё','е').includes(q)?'':'none')}
}
function quickInstructions(){
 openModal(heading('Быстрая игра','Как играть')+'<p>Выбери дело. В каждой сцене нажми на две зацепки в любом порядке. Прочитай, что удалось узнать, и выбери одну из двух версий.</p><p>Если ошибёшься, игра подскажет, что проверить. Штрафов и таймера нет. После трёх сцен ты узнаешь развязку.</p><p>Прогресс сохраняется сам. Для большой игры, старых сохранений и командного режима выбери «С картой» в главном меню.</p>'+btn('close','Понятно','primary wide'))
}
function startQuick(i,replay=false){
 if(!episodes[i])return;
 cancelAnimationFrame(rainId);closeModal();mode='quick';volume=Math.floor(i/3);
 episodeIndex=i;episodeState=quickLoad(i);
 if(replay&&episodeState.step===3)episodeState={started:true,solved:true,step:0,opened:0,missed:false,layout:Math.floor(Math.random()*8)};
 episodeState.started=true;quickSave();document.title=cases[i].title+' — Быстрая игра';renderQuick(true)
}
function quickRecap(){
 const r=cases[episodeIndex],t=episodeState;
 openModal(heading(r.title,'Мои находки')+episodes[episodeIndex].scenes.map(([loc,setup,a,first,b,second,q,right],j)=>{
  const mask=j<t.step?3:j===t.step?t.opened:0;
  if(!mask)return '';
  return '<section class="quote"><b>'+r.places[loc][0]+'</b>'+(mask&1?'<p>'+esc(first)+'</p>':'')+(mask&2?'<p>'+esc(second)+'</p>':'')+
  (j<t.step?'<div class="saved">'+icon('check',16)+esc(right)+'</div>':'')+'</section>'
 }).join('')+btn('close','Назад к делу','secondary wide'))
}
function quickClue(row,idx){
 const raw=row[2+idx*2],w=/^[0-3] /.test(raw)?cases[episodeIndex].people[+raw[0]]:null;
 const title=w?raw.slice(2):raw,detail=esc(row[3+idx*2]),face=w?actorPic(w):'<span class="quick-seal">'+icon(idx?'search':'doc',23)+'</span>';
 if(!(episodeState.opened&(1<<idx)))return btn('discover:'+idx,face+'<span>'+esc(title)+'</span>'+icon('arrow',18),'quick-clue sealed');
 return '<div class="quick-clue opened">'+face+'<div><small>'+icon('check',14)+esc(w?w.name:title)+'</small><p>'+(w?'«'+detail.replace(/\.$/,'')+'»':detail)+'</p></div></div>'
}
function quickChoices(row){
 const t=episodeState,swap=(t.layout>>t.step)&1;
 return '<section class="quick-choices"><h3>'+esc(row[6])+'</h3>'+
 (t.missed?'<div class="retry" role="status">'+esc(row[9])+'</div>':'')+
 [0,1].map(n=>{
  const wrong=(n^swap)===1;
  return btn('decide:'+n,icon(t.missed&&wrong?'x':'arrow',18)+'<span>'+esc(row[7+(n^swap)])+'</span>','quick-option',t.missed&&wrong?'disabled':'')
 }).join('')+'</section>'
}
function quickFinish(){
 const i=episodeIndex,next=cases.map((_,n)=>(i+1+n)%cases.length).find(n=>!quickLoad(n).solved);
 return '<div class="quick-end"><div class="quick-stamp">'+icon('check',24)+'Дело раскрыто</div><h2>'+cases[i].title+'</h2><p>'+esc(episodes[i].ending)+'</p>'+
 (next!==undefined?btn('short:'+next,'Следующее дело · '+esc(cases[next].title)+icon('arrow',18),'primary wide'):btn('home','Все дела раскрыты · в меню','primary wide'))+
 '<div class="quick-links">'+btn('shortReplay',icon('reset',16)+'Сыграть ещё раз','textbtn')+btn('home','Все дела','textbtn')+'</div></div>'
}
function renderQuick(newScene=false,keyboard=false){
 const t=episodeState,i=episodeIndex,r=cases[i],done=t.step===3,row=episodes[i].scenes[t.step];
 const header='<header class="quick-head">'+btn('home',icon('back',20)+'Дела','textbtn')+'<strong>'+r.title+'</strong>'+btn('recap',icon('note',17)+'Находки','textbtn',t.step||t.opened?'':'disabled')+'</header>';
 const last=t.step&&!done?'<div class="quick-confirm">'+icon('check',16)+'<span>Верно · '+esc(episodes[i].scenes[t.step-1][7])+'</span></div>':'';
 const scene=done?quickFinish():'<section class="quick-work"><div class="quick-progress"><small>Сцена '+(t.step+1)+' из 3</small>'+[0,1,2].map(n=>'<i class="'+(n<=t.step?'lit':'')+'"></i>').join('')+'</div>'+
 '<h2>'+r.places[row[0]][0]+'</h2><p class="quick-story">'+esc(row[1])+'</p>'+
 '<div class="quick-prompt">'+(t.opened===3?'Обе зацепки найдены':t.opened?'Открой вторую зацепку':'Нажми на обе зацепки')+'</div>'+
 '<div class="quick-evidence">'+quickClue(row,0)+quickClue(row,1)+'</div>'+(t.opened===3?quickChoices(row):'')+'</section>';
 app.innerHTML='<main class="quick-game">'+header+'<div class="quick-spread"><section class="quick-cover">'+cover(i)+'<div class="quick-caption"><span>ДЕЛО № '+number(i)+'　/　'+r.genre+'</span><h1>'+r.title+'</h1>'+last+'</div></section><div class="quick-content" aria-live="polite">'+scene+'</div></div></main>';
 if(newScene){window.scrollTo(0,0);app.querySelector('.quick-content').classList.add('arrive')}
 else{
  const next=app.querySelector('.quick-choices')||app.querySelector('.sealed');
  if(next&&next.getBoundingClientRect().bottom>innerHeight-12)next.scrollIntoView({block:'end'});
 }
 if(keyboard)app.querySelector('.sealed,.quick-option:not(:disabled),.quick-end .primary')?.focus()
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-do]');if(!button||button.disabled||!button.isConnected)return;
 const [action,value]=button.dataset.do.split(':'),k=+value;
 if(action==='style'){
  quickMenu=value==='short';
  try{localStorage.setItem(quickPrefix+'mode',quickMenu?'short':'city')}catch{}
  showMenu();return
 }
 if(action==='short')return startQuick(k);
 if(mode!=='quick')return;
 const t=episodeState;
 if(action==='recap')return quickRecap();
 if(action==='shortReplay')return startQuick(episodeIndex,true);
 if(t.step>=3||![0,1].includes(k))return;
 if(action==='discover'){
  t.opened|=1<<k;quickSave();renderQuick(false,e.detail===0)
 }else if(action==='decide'&&t.opened===3){
  const correct=k===((t.layout>>t.step)&1);
  if(correct){t.step++;t.opened=0;t.missed=false;if(t.step===3)t.solved=true}
  else t.missed=true;
  quickSave();renderQuick(correct,e.detail===0)
 }
});
