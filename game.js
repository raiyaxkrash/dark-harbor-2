'use strict';
const firstEdition=document.documentElement.dataset.edition==='1';
const app=document.querySelector('#app'), dlg=document.querySelector('#dialog'), notice=document.querySelector('#notice');
const shapes={
 sound:'M11 5 6 9H3v6h3l5 4z M15 8q4 4 0 8M18 5q7 7 0 14',
 mute:'M11 5 6 9H3v6h3l5 4zM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14m0 3v.2',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 folder:'M2 7V5a1 1 0 0 1 1-1h6l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M2 10h20',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',x:'M5 5l14 14m0-14L5 19',
 check:'M4 12l5 5L20 6', plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 doc:'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6m-6 4h6',
 note:'M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4M10 8h5m-5 4h5',
 map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2',
 team:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a7 5 0 0 1 14 0v2M17 4q6 4 0 8m2 3q4 1 3 6',
 bulb:'M9 21h6m-6-4c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 link:'M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2',
 list:'M8 6h13M3 6h.1M8 12h13M3 12h.1M8 18h13M3 18h.1',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
const icon=(n,s=20)=>'<svg class="icon" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[n]+'"/></svg>';
const btn=(a,t,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-do="'+a+'" '+attrs+'>'+t+'</button>';
const ib=(a,i,t)=>btn(a,icon(i),'round','title="'+t+'" aria-label="'+t+'"');
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const number=i=>String(i+1).padStart(2,'0');
const portrait=(id)=>id>=36?'<span class="portrait cast'+(id<72?2:3)+'" style="--px:'+id%6*20+'%;--py:'+Math.floor(id%36/6)*20+'%"></span>':'<span class="portrait sheet'+Math.floor(id/12)+'" style="--px:'+id%4*100/3+'%;--py:'+Math.floor(id%12/4)*50+'%"></span>';
const cover=i=>i>=9?'<span class="art newart season'+(i<18?2:3)+'" style="background-position:'+i%3*50+'% '+Math.floor(i%9/3)*50+'%"></span>':'<span class="art sheet'+Math.floor(i/3)+' a'+i%3+'"></span>';
const brand='<div class="brand"><img src="assets/mark.svg" width="47" height="47" alt=""><div>СЕВЕРИНСК<small>ДЕТЕКТИВНОЕ БЮРО</small></div></div>';
let current=-1,c,s,place=0,mode='menu',tab='docs',chosen=[],toastTimer,zoom=1,scroll=[0,0],drag=null,muted=true,audioCtx,soundBus,rainId,temporary={},storageOK=true;
const fresh=()=>({...expandedState(),...investigatorState(),started:false,seen:[],city:[],side:0,trail:0,extra:false,read:[],asked:[],links:[],hints:0,notes:[],draft:'',answers:[],errors:0,solved:false});
const key=i=>(firstEdition?'harbor.3.':'harbor.season.2.')+i;
function loadCase(i){try{return migrate(Object.assign(fresh(),JSON.parse(localStorage.getItem(key(i)))),i)}catch{return temporary[i]||fresh()}}
function save(){if(!s)return;if(room){sendProgress();return} temporary[current]=s;try{localStorage.setItem(key(current),JSON.stringify(s))}catch{if(storageOK)toast('Хранилище недоступно. Прогресс сохранится только до закрытия страницы.');storageOK=false} sendProgress()}
function toast(t){notice.textContent=t;notice.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.classList.remove('show'),3100)}
const docs=()=>c.places.flatMap((p,i)=>p[4].map(d=>({d,i})));
const findDoc=k=>docs().find(o=>o.d[0]===k);
const asked=(p,j)=>s.asked.includes(p[5][0]+'-'+j);
const done=p=>p[4].every(d=>s.read.includes(d[0]))&&(!p[5]||p[5][3].every((q,j)=>asked(p,j)));
const hasNew=p=>p[5]&&p[5][3].some((q,j)=>q[2]&&s.read.includes(q[2])&&!asked(p,j));
function toolsBar(){return '<div class="tools">'+btn('help',icon('help')+'<span>Как играть</span>','how','aria-label="Как играть"')+ib('sound',muted?'mute':'sound',muted?'Включить звук':'Выключить звук')+(document.fullscreenEnabled?ib('full',document.fullscreenElement?'shrink':'full','Во весь экран'):'')+'</div>'}
function difficulty(i){return '<span class="difficulty d'+i+'"><i></i><i></i><i></i>'+(i===3?'<i></i>':'')+'</span>'}
function showMenu(){
 cancelAnimationFrame(rainId); closeModal(); current=-1; c=null;s=null;mode='menu';document.title=firstEdition?'Тёмная гавань — детективная игра':'Тёмная гавань II — детективная игра';
 let states=cases.map((_,i)=>quickMenu?quickLoad(i):loadCase(i));
 app.innerHTML='<main class="home"><div class="sky"></div><canvas id="rain" aria-hidden="true"></canvas><div class="wrap"><header>'+brand+toolsBar()+'</header><section class="title"><div class="eyebrow"><i></i>Тёмная гавань '+(firstEdition?'I':'II')+'　 /　'+cases.length+' дел</div><h1>ТЁМНАЯ<br>ГАВАНЬ</h1><div class="location">'+icon('pin',18)+'Северинск, 1996 год</div></section><section class="library">'+gameModes()+'<div class="shelf"><h2>Выберите дело</h2><i></i><span>Раскрыто <b>'+states.filter(t=>t.solved).length+' из '+cases.length+'</b></span>'+galleryButtons()+'</div><div class="cards">'+cases.slice(volume*3,volume*3+3).map((v,n)=>{const i=volume*3+n;
 const st=states[i];
 return btn((quickMenu?'short:':'open:')+i,cover(i)+'<span class="shade"></span><span class="tag">'+icon('folder',16)+' ДЕЛО № '+number(i)+'</span>'+(st.started?'<span class="status">'+(quickMenu&&st.step<3?'Продолжить':st.solved?'Раскрыто':'В работе')+'</span>':'')+'<span class="info"><strong>'+v.title+'</strong><span class="meta">'+(quickMenu?icon('search',15)+v.genre+'<em></em>'+(st.started&&st.step<3?'Сцена '+(st.step+1)+' из 3':'3 сцены'):difficulty(v.grade)+v.level+'<em></em>'+icon('time',15)+v.time)+'</span></span><span class="go">'+icon((quickMenu?st.step===3:st.solved)?'check':'arrow',21)+'</span>','card')
 }).join('')+'</div></section></div></main>'; rain()
}
function rain(){
 const canvas=document.querySelector('#rain');if(!canvas||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const ctx=canvas.getContext('2d');let drops=Array.from({length:165},()=>[Math.random(),Math.random(),Math.random()]),last=0;
 function frame(now){rainId=requestAnimationFrame(frame);if(now-last<33)return;last=now;
 if(canvas.width!==canvas.clientWidth||canvas.height!==canvas.clientHeight){canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight}
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.strokeStyle='rgba(190,221,226,.14)';ctx.lineWidth=.8;ctx.beginPath();
 drops.forEach(d=>{const len=6+14*d[2];d[1]+=len*.0019;d[0]-=len*.00048;if(d[1]>1||d[0]<0){d[0]=Math.random()*1.25;d[1]=0}ctx.moveTo(d[0]*w,d[1]*h);ctx.lineTo(d[0]*w-len*.38,d[1]*h+len)});ctx.stroke()}
 rainId=requestAnimationFrame(frame)
}
function texture(){
 const cv=document.createElement('canvas');cv.width=440;cv.height=340;const g=cv.getContext('2d');g.fillStyle='#f0e7d3';g.fillRect(0,0,440,340);
 for(let i=0;i<32000;i++){let size=Math.random()**7*1.6+.3;g.fillStyle='rgba(16,26,27,'+Math.random()*.73+')';g.fillRect(Math.random()*440,Math.random()*340,size,size*.8)}
 document.documentElement.style.setProperty('--ink','url('+cv.toDataURL()+')')
}
function sound(){
 if(!audioCtx){
 audioCtx=new (window.AudioContext||window.webkitAudioContext)();const a=audioCtx;
 soundBus=a.createGain();soundBus.gain.value=0;soundBus.connect(a.destination);
 const b=a.createBuffer(1,a.sampleRate*6,a.sampleRate),data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const src=a.createBufferSource(),filter=a.createBiquadFilter();filter.type='lowpass';filter.frequency.value=780;src.buffer=b;src.loop=true;src.connect(filter).connect(soundBus);src.start();
 [55,82.4,110.2,164.81,220.3].forEach((freq,i)=>{let o=a.createOscillator(),v=a.createGain(),lfo=a.createOscillator(),depth=a.createGain();o.frequency.value=freq;v.gain.value=.032/(1+i*.7);depth.gain.value=v.gain.value*.9;lfo.frequency.value=.045+.014*i;lfo.connect(depth).connect(v.gain);o.connect(v).connect(soundBus);o.start();lfo.start()})
 }
 muted=!muted;if(muted)music.pause();else music.play().catch(()=>{});audioCtx.resume();soundBus.gain.setTargetAtTime(muted?0:.095,audioCtx.currentTime,.25);updateTools()
}
function updateTools(){const bar=document.querySelector('.tools');if(bar)bar.outerHTML=toolsBar()}
document.addEventListener('fullscreenchange',updateTools);
function openModal(html,cls=''){
 pauseTape();
 dlg.className=cls;dlg.innerHTML='<div class="modal-body">'+ib('close','x','Закрыть')+html+'</div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector('.modal-body').scrollTop=0;
}
function closeModal(){pauseTape();if(dlg.open)dlg.close()}
function heading(label,title){return '<div class="eyebrow"><i></i>'+label+'</div><h2 id="modal-title">'+title+'</h2>'}
function selectCase(i){cam={x:centreX,z:centreZ,power:1};hover=-1;aim=-1;volume=Math.floor(i/3);current=i;c=cases[i];s=loadCase(i);tab='docs';chosen=[];zoom=1;scroll=[0,0];place=0;pinStart=lastThread=null;pile=[];hypothesis="";planFocus=false;orbit=0;tilt=54}
function brief(){
 openModal('<div class="banner">'+cover(current)+'</div><div class="pad">'+heading('Дело № '+number(current)+' · '+c.genre,c.title)+'<div class="date">'+icon('time',17)+c.date+' 1996 года, '+c.hour+'</div><p>'+c.brief+'</p><p class="task">'+c.task+'</p><p class="muted">'+c.intro+'</p>'+settings()+'<div class="row">'+btn('start',(s.started?'К карте':'Начать расследование')+icon('arrow'),'primary grow')+(s.solved?btn('end','Разбор','secondary'):'')+(s.started&&!room?ib('restart','reset','Начать заново'):'')+'</div></div>','brief')
}
function enter(){if(s.failed)return failure();if(!s.started&&s.timed)s.deadline=Date.now()+minutes()*60000;window.scrollTo(0,0);cancelAnimationFrame(rainId);closeModal();s.started=true;save();mode='map';document.title=c.title+' — Тёмная гавань';showMap()}
function resetAsk(){openModal(heading('Дело № '+number(current),'Начать заново?')+'<p>Все улики, ответы и заметки по делу «'+c.title+'» будут удалены из этого браузера. Остальные дела сохранятся.</p><div class="row">'+btn('brief','Отмена','secondary')+btn('reset','Начать заново','primary')+'</div>')}
let blockClick=false;
function readDoc(k,fromJournal=false){
 let {d,i}=findDoc(k);place=i;let back=fromJournal?'journal':'place:'+i;
 if(!s.read.includes(k)&&d[4]){
 openModal(heading(c.places[i][0],d[1])+'<p>'+d[4][1]+'</p><form id="puzzle">'+puzzleBoard()+'<input aria-label="Ответ" name="code" autocomplete="off" maxlength="10" inputmode="'+(/^\d/.test(d[4][0])?'numeric':'text')+'" placeholder="····"><div id="puzzle-error" role="status"></div><button class="primary wide">Проверить '+icon('arrow')+'</button></form>'+(s.rank<2?'<details><summary>Подсказка к головоломке</summary><p>'+d[4][2]+'</p></details>':'')+btn(back,icon('back')+'К осмотру','textbtn')+planButton());
 const form=dlg.querySelector('form');form.elements.code.oninput=()=>changePuzzle('input');form.onsubmit=e=>{e.preventDefault();if(form.elements.code.value.replace(/[\s:]/g,'').toUpperCase()===d[4][0]){s.read.push(k);save();refreshGuide();readDoc(k)}else dlg.querySelector('#puzzle-error').textContent='Не сходится. Проверьте записи и попробуйте ещё раз.'};return
 }
 let isNew=!s.read.includes(k);
 if(isNew){s.read.push(k);save();refreshGuide()}
 openModal(heading('Улика · '+c.places[i][0],d[1])+documentGuide(i,k)+exhibitArt(d,i)+'<article class="paper">'+photo(k)+'<div>'+d[2]+'</div>'+esc(d[3])+'<footer>СЕВЕРИНСК &nbsp; / &nbsp; '+c.date.toUpperCase()+' 1996</footer></article><div class="saved">'+icon('check',16)+(isNew?'Добавлено в журнал':'В журнале улик')+'</div>'+routeNote(i,k)+afterReading()+'<div class="row">'+btn(back,icon('back')+(fromJournal?'Журнал':'К осмотру'),'secondary grow')+btn('close',icon('map')+'На карту','secondary grow')+'</div>','document')
}
function notes(){
 openModal(heading('Дело № '+number(current),'Блокнот')+'<p class="muted">'+(room?'Записи видны всей команде. Черновик виден только вам.':'Записывайте имена, время и версии. Черновик сохранится автоматически.')+'</p><textarea maxlength="3000" rows="5" placeholder="Моя версия…" aria-label="Новая заметка">'+esc(s.draft)+'</textarea>'+btn('addNote',icon('plus',17)+'Добавить запись','primary wide')+s.notes.map((n,i)=>'<div class="quote note">'+(!room?ib('del:'+i,'trash','Удалить запись'):'')+'<small>'+esc(n.date)+'</small><p>'+esc(n.text)+'</p></div>').join(''));
 dlg.querySelector('textarea').oninput=e=>{s.draft=e.target.value;save()}
}
function hints(){openModal(heading('Помощь в расследовании','Подсказки')+'<p class="muted">Открыто '+s.hints+' из '+allowance()+'. Каждая следующая наводка конкретнее предыдущей.</p>'+c.hints.slice(0,s.hints).map((h,i)=>'<div class="quote"><b>Подсказка '+(i+1)+'</b><p>'+h+'</p></div>').join('')+(s.hints<allowance()?btn('moreHint',icon('bulb')+(s.hints?'Следующая подсказка':'Открыть подсказку'),'primary wide'):'')+planButton('Что делать дальше?')+btn('close','Вернуться к делу','secondary wide'))}
let room='',online=1,invite='',timer,sending=false,dirty=false;
const player=Math.random().toString(36).slice(2);
const shared=()=>({deadline:s.deadline,logs:s.logs,finds:s.finds,calls:s.calls,lab:s.lab,chron:s.chron,shown:s.shown,wire:s.wire,points:s.points,ending:s.ending,failed:s.failed,side:s.side,trail:s.trail,extra:s.extra,city:s.city,read:s.read,seen:s.seen,asked:s.asked,links:s.links,notes:s.notes,solved:s.solved});
function sendProgress(){if(!room)return;dirty=true;if(!sending)syncTeam()}
async function syncTeam(){
 if(!room||sending)return;
 const active=room;sending=true;dirty=false;
 try{
 const res=await fetch('/api/room/'+active,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({player,data:shared()})});
 if(res.status===409&&room===active){leaveRoom();showMenu();toast('Комната заполнена. В ней уже шесть сыщиков.');return}if(!res.ok)throw Error();const msg=await res.json();if(active!==room)return;
 let count=0;
 if(s.timed&&msg.data.deadline<s.deadline)s.deadline=msg.data.deadline;
 if(msg.data.trail>s.trail){s.trail=msg.data.trail;count++}
 if(msg.data.extra&&!s.extra){s.extra=true;count++}
 if(msg.data.side>s.side){s.side=msg.data.side;count++}
 for(const k of ['city','seen','read','asked','links','shown','calls','finds','lab','logs'])for(const item of msg.data[k])if((k!=='read'||findDoc(item))&&!s[k].includes(item)){s[k].push(item);count++}
 for(const n of msg.data.notes)if(!s.notes.some(x=>x.id===n.id)){s.notes.unshift(n);count++}
 for(let [k,obj] of Object.entries(msg.data.wire))if((s.wire[k]?.t||0)<obj.t){s.wire[k]=obj;count++}
 if(msg.data.chron&&!s.chron){s.chron=true;count++}
 if(msg.data.failed&&!s.failed){failure(msg.data.failed);count++}
 if(msg.data.solved&&(!s.solved||s.ending!==msg.data.ending)){s.solved=true;s.ending=msg.data.ending;s.points=msg.data.points;count++}
 if(count&&dlg.open&&dlg.classList.contains('threadDialog')&&!pinDrag)threads();
 if(online!==msg.online||count){online=msg.online;showMap();if(count&&dlg.open&&dlg.classList.contains('journal'))journal();if(count&&dlg.open&&dlg.classList.contains('case-plan'))casePlan();if(count&&!dlg.open)toast('Команда пополнила материалы дела')}
 }catch{if(active===room&&online){online=0;showMap();toast('Нет связи с командой. Повторяем подключение…')}}
 finally{sending=false;if(dirty&&room)syncTeam()}
}
async function joinRoom(id){
 try{
 const response=await fetch('/api/room/'+id);if(!response.ok)throw Error();
 const info=await response.json();selectCase(info.case);room=id;invite=info.invite;s=migrate(Object.assign(fresh(),info.data),current);s.read=s.read.filter(findDoc);s.started=true;history.replaceState(null,'','#room='+room);enter();timer=setInterval(syncTeam,2200)
 }catch{toast('Комната недоступна. Проверьте ссылку и запущен ли TEAM.cmd.')}
}
function leaveRoom(){clearInterval(timer);room='';online=1;if(location.hash.startsWith('#room='))history.replaceState(null,'',location.pathname)}
function team(){
 let h=heading('Совместная игра','Команда');
 if(room)h+='<p>В сети · '+online+'/6. Откройте ссылку на другом устройстве. Улики, доска, экспертизы, показания и опубликованные записи общие.</p><input readonly id="invite" aria-label="Ссылка на комнату" value="'+esc(invite)+'">'+btn('copy','Скопировать ссылку','primary wide')+'<p class="muted">Комната работает, пока запущен сервер. Сохраните ссылку для возвращения. Личные прохождения хранятся отдельно.</p>';
 else if(location.hostname.endsWith('.github.io'))h+='<p>На сайте можно расследовать дело вместе за одним экраном. Для общей комнаты на нескольких устройствах скачайте архив и запустите <b>TEAM.cmd</b> на компьютере с Python 3.10 или новее.</p><p>Откройте дело на локальном сервере, создайте комнату и поделитесь ссылкой с друзьями в своей сети.</p><a class="primary wide" href="https://github.com/raiyaxkrash/dark-harbor-2/releases/latest/download/Dark-Harbor-II.zip">Скачать игру для команды</a>';
 else if(location.protocol==='file:')h+='<p>Для игры за одним экраном просто обсуждайте улики вместе.</p><p>Чтобы подключить другие устройства, откройте <b>TEAM.cmd</b> из распакованного архива с игрой. Выберите дело в открывшемся окне браузера и нажмите «Команда» → «Создать комнату».</p><p class="muted">Понадобятся Python 3 и общая локальная сеть. Комната начнётся с чистого журнала.</p>';
 else h+='<p>Начните это дело вместе в новой комнате. Ваше личное прохождение сохранится отдельно.</p><p class="muted">Для подключения других устройств из той же сети игра должна быть запущена через TEAM.cmd.</p>'+btn('create','Создать комнату','primary wide')+'<p id="team-error"></p>';
 openModal(h+btn('close','К карте','secondary wide'))
}
async function createRoom(){
 try{const response=await fetch('/api/new/'+current+'/'+s.rank+'/'+Number(s.timed),{method:'POST'});if(!response.ok)throw Error();const r=await response.json();await joinRoom(r.id);if(room&&!s.failed)team()}
 catch{const error=dlg.querySelector('#team-error');if(error)error.textContent='Запустите игру через TEAM.cmd из папки проекта.'}
}
document.addEventListener('click',async e=>{
 const target=e.target.closest('button[data-do]');if(!target||target.disabled||blockClick&&e.detail)return;
 const [a,b,d,f]=target.dataset.do.split(':'),i=Number(b);
 switch(a){
 case 'overview':if(quickMenu&&mode==='menu')quickOverview();else overview();break;
 case 'photo':target.setAttribute('aria-expanded',String(target.classList.toggle('enlarged')));break;
 case 'roll':case 'square':case 'option':case 'letter':case 'erase':changePuzzle(a,b,d);break;
 case 'prev':case 'next':volume=(volume+(a==='next'?1:cases.length/3-1))%(cases.length/3);showMenu();break;
 case 'atlas':atlas(true);break;
 case 'directory':atlas();break;
 case 'district':districtZoom(i);break;
 case 'city':case 'inspect':cityVisit(i,a==='inspect');break;
 case 'side':sideTask();break;
 case 'trail':trail();break;
 case 'extra':trailResult(i);break;
 case 'help':if(quickMenu&&mode==='menu')quickInstructions();else help();break;
 case 'sound':sound();break;
 case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Полноэкранный режим недоступен')}break;
 case 'open':selectCase(i);brief();break;
 case 'home':leaveRoom();showMenu();break;
 case 'close':closeModal();break;
 case 'start':enter();break;
 case 'restart':resetAsk();break;
 case 'reset':{const n=current;s=fresh();save();showMenu();selectCase(n);brief();break}
 case 'brief':brief();break;
 case 'place':visit(i);break;
 case 'locations':placesList();break;
 case 'doc':case 'view':readDoc(b,a==='view');break;
 case 'talk':talk(i);break;
 case 'ask':talk(i,Number(d),f==='1');break;
 case 'journal':journal();break;
 case 'tab':tab=b;chosen=[];journal();break;
 case 'choose':{
 const body=dlg.querySelector('.modal-body'),top=body.scrollTop;
 chosen=chosen.includes(b)?chosen.filter(k=>k!==b):[...chosen.slice(-1),b];journal();dlg.querySelector('.modal-body').scrollTop=top;break}
 case 'clear':chosen=[];journal();break;
 case 'notes':notes();break;
 case 'addNote':if(s.draft.trim()){s.notes.unshift({id:player+Date.now(),date:new Date().toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),text:s.draft.trim()});s.draft='';save();notes()}else dlg.querySelector('textarea').focus();break;
 case 'del':s.notes.splice(i,1);save();notes();break;
 case 'hint':hints();break;
 case 'moreHint':if(s.hints<allowance())s.hints++;save();hints();break;
 case 'verdict':verdict();break;
 case 'submit':submit();break;
 case 'end':endCase();break;
 case 'zoomin':zoomMap(1);break;
 case 'zoomout':zoomMap(-1);break;
 case 'center':cancelAnimationFrame(flight);orbit=0;tilt=54;aim=hover=-1;fly(centreX,centreZ,1);break;
 case 'traffic':toggleTraffic();watch();break;
 case 'plane':switchView();break;
 case 'labels':labelsOn=!labelsOn;target.setAttribute('aria-pressed',String(labelsOn));hover=-1;plot();break;
 case 'north':glide(0,tilt);break;
 case 'left':case 'right':glide(orbit+(a==='left'?-22.5:22.5),tilt);break;
 case 'pitch':glide(orbit,tilt<40?51:tilt<65?73:34);break;
 case 'team':team();break;
 case 'create':await createRoom();break;
 case 'copy':{const field=dlg.querySelector('#invite');field.select();try{await navigator.clipboard.writeText(invite);target.textContent='Скопировано'}catch{target.textContent=document.execCommand('copy')?'Скопировано':'Выделено · Ctrl+C'}break}
 }
});
dlg.addEventListener('click',e=>{if(e.target===dlg)closeModal()});





