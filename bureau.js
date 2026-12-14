'use strict';
const music=new Audio('assets/nocturne.mp3'), tapes=["assets/tape0.mp3","assets/tape1.mp3","assets/tape2.mp3","assets/tape3.mp3","assets/tape4.mp3","assets/tape5.mp3","assets/tape6.mp3","assets/tape7.mp3","assets/tape8.mp3","assets/tape9.mp3","assets/tape10.mp3","assets/tape11.mp3","assets/tape12.mp3","assets/tape13.mp3","assets/tape14.mp3","assets/tape15.mp3","assets/tape16.mp3","assets/tape17.mp3","assets/tape18.mp3","assets/tape19.mp3","assets/tape20.mp3","assets/tape21.mp3","assets/tape22.mp3","assets/tape23.mp3","assets/tape24.mp3","assets/tape25.mp3","assets/tape26.mp3"];
music.loop=true;music.volume=.28;
const ranks=['Новичок','Детектив','Эксперт','Легенда'],tones=['Дружелюбно','Официально','С подозрением','Настойчиво','Провокационно'];
const weather=['Ясно','Дождь','Туман','Гроза','Снег'];
let pinStart=null,lastThread=null,pinDrag=null,sequence=[],lastMove=0;
function expandedState(){return {rank:1,timed:false,deadline:0,failed:'',elapsed:0,trust:[2,2,2,2],tone:[0,0,0,0],shown:[],calls:[],finds:[],lab:[],wire:{},events:[],chron:false,proof:[],ending:-1,points:0,tape:false,route:[],choice:0,press:0}}
const allowance=()=>[3,2,1,0][s.rank],minutes=()=>[45,90,150,240][c.grade],required=()=>[1,2,3,4][s.rank];
function overview(){
 openModal(heading('Северинск · 1996　 /　'+cases.length+' дел','Все расследования')+'<div class="atlas-controls"><input id="caseSearch" placeholder="Название, жанр или номер" aria-label="Поиск дел"><select id="sort" aria-label="Статус дела"><option>Все дела</option><option>Новые</option><option>В работе</option><option>Раскрытые</option><option>Лёгкие</option><option>Средние</option><option>Сложные</option><option>Экстремальные</option></select></div>'+ledgerSummary(),'archive');
 const filter=()=>{let q=dlg.querySelector('#caseSearch').value.toLowerCase(),k=dlg.querySelector('#sort').selectedIndex;dlg.querySelectorAll('.progressgrid button').forEach((el,i)=>{const a=loadCase(i);el.style.display=([true,!a.started,a.started&&!a.solved,a.solved,...grades.map((_,j)=>cases[i].grade===j)][k]&&(number(i)+' '+cases[i].title+' '+cases[i].genre).toLowerCase().includes(q))?'':'none'})};
 dlg.querySelector('input').oninput=dlg.querySelector('select').onchange=filter
}
function remaining(){let sec=s.deadline?Math.max(0,Math.ceil((s.deadline-Date.now())/1000)):minutes()*60;return pad(Math.floor(sec/60))+':'+pad(sec%60)}
function failure(reason){
 if(reason){s.failed=reason;save()}
 openModal(heading('Попытка закрыта',s.failed)+'<p>Материалы опечатаны. Начните дело снова, чтобы провести новое расследование.</p>'+btn('home','К списку дел','secondary wide')+(!room?btn('restart','Новая попытка','primary wide'):''))
}
function tick(){
 if(!s||!s.started||s.solved||!s.timed||s.failed)return;
 if(s.deadline<=Date.now()){failure('Время истекло');return}
 document.querySelectorAll('.timer').forEach(el=>el.textContent=remaining())
}
setInterval(tick,500);
function clockTime(){let [h,m]=c.hour.split(':').map(Number);return h*60+m+s.elapsed}
function hour(){return Math.floor(clockTime()/60)%24}
const onShift=o=>hour()>=o.hours[0]&&hour()<o.hours[1];
function sky(){let k=(current+Math.floor(clockTime()/180))%5;return k===4&&!/декабря|января|февраля/.test(c.date)?1:k}
function travel(id){
 s.elapsed+=9+id%18;
 if(id>71&&localIndex(id,current)<0&&Math.random()<.2&&!s.events.includes(id))s.events.push(id)
}
function atmosphere(){return '<div class="climate sky'+sky()+'"></div>'+btn('watch',icon('time',16)+' '+pad(hour())+':'+pad(clockTime()%60)+'　'+weather[sky()]+(s.timed&&!s.solved?'　<b class="timer">'+remaining()+'</b>':''),'watch')}
function watch(){openModal(heading('Северинск · сутки '+(1+Math.floor(clockTime()/1440)),pad(hour())+':'+pad(clockTime()%60)+'　·　'+weather[sky()])+'<p>Поездки к новым адресам сдвигают городские часы. Время на отчёт отсчитывается отдельно.</p>'+btn('traffic',trafficPaused?'Возобновить движение на карте':'Приостановить движение на карте','secondary wide')+[1,3,6,12].map(h=>btn('wait:'+h,icon('time',17)+'Пропустить '+h+' ч','entry')).join('')+btn('office','В кабинет','secondary wide'))}
function opening(o){return '<div class="shift">'+icon('time',16)+(o.hours[1]===24?'Круглосуточно':pad(o.hours[0])+':00 – '+o.hours[1]+':00')+'　·　'+(onShift(o)?'На месте':'Вне смены')+'　·　☎ '+o.phone+'</div>'}
const deskItems=[['threads','Доска','link',17,31],['close','Карта','map',50,31],['archive','Архив','folder',82,31],['phone','Телефон','person',18,70],['lab','Экспертиза','search',50,77],['tape','Кассета','sound',82,70]];
function office(){
 openModal(heading('Бюро　 /　дело № '+number(current),'Кабинет детектива')+'<div class="study">'+deskItems.map(([a,t,k,x,y])=>btn(a,icon(k,17)+t,'hot','style="left:'+x+'%;top:'+y+'%"')).join('')+'</div><div class="officebar">'+btn('watch',icon('time',17)+pad(hour())+':'+pad(clockTime()%60),'textbtn')+btn('order',icon('list',17)+'Реконструкция','textbtn')+btn('contour',icon('folder',17)+(firstEdition?'Письма':'Контур'),'textbtn')+btn('notes',icon('note',17)+'Блокнот','textbtn')+'</div>','office')
}
function pauseTape(){const a=dlg.querySelector('audio');if(a)a.pause();music.volume=.28}
dlg.addEventListener('close',pauseTape);
const backDesk=()=>btn('office',icon('back',17)+'В кабинет','secondary wide');
function tape(){
 s.tape=true;save();openModal(heading('Кассета '+number(current)+'　/　дежурная часть',c.title)+'<div class="cassette"><span>МК–60　 /　 А</span><div><i></i><b></b><i></i></div></div><audio controls preload="auto" src="'+tapes[current]+'"></audio><details><summary>Расшифровка</summary><p>'+dispatch[current]+'</p></details>'+backDesk());
 const a=dlg.querySelector('audio');a.onplay=()=>music.volume=.05;a.onpause=()=>music.volume=.28;a.play().catch(()=>{})
}
const headlines='Ревизоры задержались в порту|Театр остался без спонсора|На причале сменились весовщики|Фотокорреспонденты требуют опровержения|Последние жильцы покинули старый дом|Лыжня у станции снова открыта|Депо пересчитает выручку|Музей отменил вечерний показ|Жители спорят о времени сигнала|Старинный отель расширяет штат|Горожане получают пустые письма|Театр ищет свидетелей происшествия|Рабочие требуют показать расчётные листы|Владелец пансиона оспорил завещание|Бывший посёлок появляется из воды|Кукольный домик вернули в мастерскую|Водолазы закончили осмотр уступа|Страховщик просит прислать негативы|Торги прервали на четверть часа|На звонницу вернули рынду|Семейный альбом стал предметом спора|Лоцманы требуют независимой проверки|Редкие сорта впервые покажут публике|Дождь сорвал церемонию на площади|Буксир снова видели в гавани|В очереди за справками провели ночь|В киоски не поступил утренний выпуск'.split('|');
const rooms=[[0,1,2,3],[4,6,5,1],[3,7,2,8],[1,6,5,3],[0,2,6,3],[2,8,7,5],[2,5,3,6],[4,1,6,8],[7,2,1,6]];
const roomNo=i=>current===9?[0,6,1,2][i]:rooms[current%9][i];
const roomArt=i=>'background-position:'+roomNo(i)%3*50+'% '+Math.floor(roomNo(i)/3)*50+'%';
function roomButton(i){return i<4?btn('scene:'+i,icon('search',18)+(s.finds.includes(i)?'Осмотреть ещё раз · негатив найден':'Обыскать помещение'),'secondary wide'):''}
function scene(i){
 let x=14+(current*37+i*29)%72,y=31+(current*17+i*23)%56;
 openModal(heading('Осмотр · '+c.places[i][0],'Найдите конверт')+'<p class="muted">Ищите маленький бумажный уголок с линией сгиба. '+(s.finds.includes(i)?'Конверт уже в лаборатории.':'Увеличительное стекло поможет при осмотре.')+'</p><div class="roomphoto" style="'+roomArt(i)+'">'+(!s.finds.includes(i)?btn('find:'+i,'','scrap '+(s.rank===0?'lit':''),'aria-label="Конверт с негативом" style="left:'+x+'%;top:'+y+'%"'):'')+'</div><div class="officebar">'+btn('place:'+i,'К осмотру','textbtn')+btn('magnify','Лупа','textbtn')+btn('lab','В лабораторию','textbtn')+'</div>','archive');
 const frame=dlg.querySelector('.roomphoto');frame.onpointermove=e=>{let r=frame.getBoundingClientRect();frame.style.setProperty('--x',(e.clientX-r.left)/r.width*100+'%');frame.style.setProperty('--y',(e.clientY-r.top)/r.height*100+'%')}
}
function lab(){
 openModal(heading('Фотолаборатория　 /　'+s.lab.length+' из 4','Экспертиза')+'<p>Ищите конверты в помещениях у четырёх свидетелей. Проявите плёнку и сверьте регистрационный номер со штампом на оригинале.</p>'+c.places.slice(0,4).map((p,i)=>btn((s.finds.includes(i)?'develop:':known(i)?'scene:':'phone')+ (s.finds.includes(i)||known(i)?i:''),icon(s.lab.includes(i)?'check':s.finds.includes(i)?'doc':'search')+'<span>'+(known(i)?p[0]:'Адрес не установлен')+'<small>'+(s.lab.includes(i)?'Заключение готово':s.finds.includes(i)?'Проявить негатив':'Найти конверт')+'</small></span>'+icon('arrow',17),'entry')).join('')+backDesk())
}
function develop(i){
 const p=c.places[i],code=100+((current*139+i*53)%899),ex=25+code%46,focus=22+code%61;
 if(s.lab.includes(i))return openModal(heading('Заключение № '+code,p[4][0][1])+'<article class="paper"><div>КОНТРОЛЬНАЯ ПРОБА　 /　'+number(i)+'</div>На обороте отпечатка читается «'+c.places[4+i][0]+'». В каталоге с этим номером хранится «'+c.places[4+i][4][0][1]+'».<footer>Оттиск совпадает　·　№ '+code+'</footer></article>'+btn('place:'+(4+i),'Проверить адрес','primary wide')+btn('lab','К экспертизам','secondary wide'));
 openModal(heading('Негатив '+number(i),'Проявка и сверка')+'<div class="darkroom"><div class="roomphoto" style="'+roomArt(i)+'"><b>№ '+code+'</b></div></div><p class="muted">Добейтесь резкого изображения и правильной экспозиции по индикаторам. Выберите оттиск с номером на плёнке.</p>'+['Выдержка','Резкость'].map((l,k)=>'<label class="slider">'+l+'<input type="range" min="0" max="100" value="0" aria-label="'+l+'"><output></output></label>').join('')+'<div class="levels">'+[0,1,2].map(n=>btn('stamp:'+i+':'+n,'№ '+(code+n-code%3),'','disabled')).join('')+'</div><p id="labresult" class="muted"></p>'+btn('lab','К экспертизам','secondary wide'));
 const sliders=[...dlg.querySelectorAll('input')];
 function adjust(){
 let errors=sliders.map((r,j)=>r.value-[ex,focus][j]),ok=errors.every(e=>Math.abs(e)<=5);
 sliders.forEach((r,j)=>r.nextSibling.textContent=Math.abs(errors[j])<=5?'В норме':errors[j]<0?'Выше ↑':'Ниже ↓');
 dlg.querySelector('.roomphoto').style.filter='blur('+Math.abs(errors[1])*.16+'px) grayscale(1) brightness('+Math.max(.06,1+errors[0]*.026)+')';
 dlg.querySelectorAll('.levels button').forEach(b=>b.disabled=!ok)
 }
 sliders.forEach(r=>r.oninput=adjust);adjust()
}

function editWire(key,value){s.wire[key]={t:Math.max(Date.now(),(s.wire[key]?.t||0)+1),v:value};save()}
function threads(){
 const old=dlg.querySelector('.corkScroll'),left=old?.scrollLeft||0,top=old?.scrollTop||0;
 const cards=cardSet(),height=Math.max(510,Math.ceil(cards.length/5)*142+42);
 if(!cards.find(k=>k[0]===pinStart))pinStart=null;
 openModal(heading('Рабочее досье　 /　'+c.title,'Доска расследования')+'<div class="officebar">'+btn('notes',icon('plus',15)+'Заметка','textbtn')+btn('suspect','Отметить подозрение','textbtn',pinStart?'':'disabled')+btn('unpin','Снять выбор','textbtn')+btn('deduce',pinStart||lastThread?'Проверить цепочку':'Версии','textbtn')+planButton()+btn('journal','Журнал','textbtn')+'</div><p class="muted">Перетащите карточку за фото или текст. Два нажатия связывают карточки красной нитью. Повторите, чтобы убрать нить. Выберите связанную карточку и нажмите «Проверить цепочку». Для вывода нужны хотя бы два документа или показания.</p><div class="corkScroll"><div class="cork" style="height:'+height+'px"><svg class="threads"></svg>'+cards.map(([id,img,label,role],j)=>{
 const pos=s.wire['at'+id]?.v||[29+j%5*175,24+Math.floor(j/5)*142];
 return '<button class="slip '+(pinStart===id?'chosen ':'')+(s.wire['sus'+id]?.v?'accused':'')+'" data-pin="'+esc(id)+'" style="left:'+pos[0]+'px;top:'+pos[1]+'px;--turn:'+(j%5-2)*1.25+'deg">'+img+'<b>'+label+'</b><small>'+role+'</small></button>'
 }).join('')+'</div></div>','threadDialog');
 const area=dlg.querySelector('.corkScroll');area.scrollLeft=left;area.scrollTop=top;strings()
}
function strings(){
 const el=dlg.querySelector('.threads');if(!el)return;
 const pins=[...dlg.querySelectorAll('.slip')],coord=b=>[b.offsetLeft+b.offsetWidth/2,b.offsetTop+6];
 el.innerHTML=Object.entries(s.wire).map(([k,v])=>{
 if(!k.startsWith('line:')||!v.v)return '';let [,a,b]=k.split(':'),m=pins.find(p=>p.dataset.pin===a),n=pins.find(p=>p.dataset.pin===b);if(!m||!n)return '';
 let [x,y]=coord(m),[u,w]=coord(n);return '<path d="M'+x+' '+y+' Q'+(x+u)/2+' '+((y+w)/2+22)+' '+u+' '+w+'"/>'
 }).join('')
}
function threadPin(id){
 if(pinStart&&pinStart!==id){const key='line:'+[id,pinStart].sort().join(':');editWire(key,!s.wire[key]?.v);lastThread=s.wire[key].v?id:null;pinStart=null}
 else {lastThread=null;pinStart=pinStart===id?null:id}
 threads()
}
dlg.addEventListener('pointerdown',e=>{let b=e.target.closest('.slip');if(!b)return;pinDrag={b,x:e.clientX,y:e.clientY,a:b.offsetLeft,h:b.offsetTop,id:e.pointerId,moved:false};b.setPointerCapture(e.pointerId)});
dlg.addEventListener('pointermove',e=>{
 if(!pinDrag||e.pointerId!==pinDrag.id)return;const {b,x,y,a,h}=pinDrag,dx=e.clientX-x,dy=e.clientY-y;if(Math.abs(dx)+Math.abs(dy)<5&&!pinDrag.moved)return;
 pinDrag.moved=true;b.style.left=Math.min(b.parentNode.clientWidth-b.offsetWidth-5,Math.max(4,a+dx))+'px';b.style.top=Math.min(b.parentNode.clientHeight-b.offsetHeight-5,Math.max(4,h+dy))+'px';strings()
});
dlg.addEventListener('pointerup',e=>{if(!pinDrag)return;const {b,moved}=pinDrag;pinDrag=null;if(moved){editWire('at'+b.dataset.pin,[b.offsetLeft,b.offsetTop]);lastMove=performance.now()}});
dlg.addEventListener('pointercancel',()=>pinDrag=null);
dlg.addEventListener('click',e=>{const b=e.target.closest('.slip');if(b&&(!e.detail||performance.now()-lastMove>200))threadPin(b.dataset.pin)});
function order(message=''){
 if(!s.chron&&s.read.length<4)return openModal(heading('Реконструкция','Недостаточно материалов')+'<p>Порядок событий можно восстановить по документам. Соберите как минимум четыре материала.</p>'+planButton('Где искать материалы?')+btn('inventory','Просмотреть опись','primary wide')+btn('close','К карте','secondary wide'));
 const arr=reconstructions[current];if(s.chron)sequence=[0,1,2,3];
 const shuffled=[[2,0,3,1],[1,3,0,2],[3,2,0,1],[1,0,3,2]][current%4];
 openModal(heading('Реконструкция　 /　'+sequence.length+' из 4','Ход событий')+'<p>Нажмите на события от самого раннего к последнему. Проверяйте время по документам.</p>'+sequence.map((n,j)=>'<div class="quote"><b>'+number(j)+'　'+arr[n]+'</b></div>').join('')+shuffled.filter(n=>!sequence.includes(n)).map(n=>btn('event:'+n,icon('plus',16)+arr[n],'entry')).join('')+(s.chron?'<p class="saved">Хронология подтверждена</p>':(message?'<p class="task">'+message+'</p>':'')+'<div class="row bottom">'+btn('undo','Назад','secondary',sequence.length?'':'disabled')+btn('clearSeq','Сбросить','secondary')+btn('checkSeq','Проверить','primary grow',sequence.length===4?'':'disabled')+'</div>')+planButton()+btn('verdict','К отчёту','secondary wide'))
}
const endings=['Внутренний отчёт','Первая полоса','Защищённый свидетель','Открытое слушание','Город заговорил'];
const aftermath=['Дежурный запечатывает оригинал. Дело закрыто, но к утру из архива исчезает список тех, кто заказывал справки. Ваша копия остаётся единственной.','Редакция снимает рекламу с первой полосы. Бюро получает пачку писем. Один из свидетелей узнаёт себя по деталям и больше не берёт трубку.','Вы вычёркиваете имена из копии. На рассвете в бюро звонит человек, который несколько месяцев боялся говорить. Он готов дать показания в закрытом заседании.','К утру копии уже у трёх независимых редакторов. На слушании зачитывают и показания, и документы. У комиссии больше нет возможности потерять папку.','Зал не вмещает всех, и секретарь выставляет динамик на подоконник. По очереди звучат шесть историй. Фонд «Контур» лишается городской концессии. Впервые за год ни один экземпляр «Вестника» не выкуплен заранее.'];
function profile(){
 let a=cases.map((_,n)=>n===current?s:loadCase(n));
 return {rep:a.reduce((v,t)=>v+(t.solved?t.points:0),0),chain:a.slice(21).map(t=>t.solved&&t.extra)}
}
function contour(){
 const {rep,chain}=profile();
 openModal(heading('Сквозное расследование　 /　'+chain.filter(Boolean).length+' из 6','Фонд «Контур»')+'<p>Семь лет назад фонд выкупил право хранить городские копии. Теперь у каждого пропавшего документа обнаруживается второй корешок. На нём три разомкнутых кольца.</p><p class="task">Репутация бюро · '+rep+'</p>'+chain.map((ok,i)=>'<div class="quote"><b>'+(ok?'✓ ':'○ ')+number(i+21)+' · '+cases[i+21].title+'</b><p>'+(ok?['Лоцманы получили оплату со счёта фонда.','Счёт оранжереи обслуживала та же контора.','У зонтов и папок один поставщик.','Расход на топливо списан в пользу подрядчика фонда.','Исправленные карточки заверены тремя кольцами.','Расходы на уничтожение тиража прошли по тому же счёту.'][i]:'Раскройте дело и пройдите скрытый след.')+'</p></div>').join('')+'<p>Для общего финала соберите шесть следов, заработайте 30 очков репутации и передайте дело № 27 на открытое слушание. После сбора материалов можно дополнить заключение.</p>'+backDesk())
}
function upgrade(){if(!firstEdition&&current===26&&s.ending===3&&profile().chain.every(Boolean)&&profile().rep>=30)s.ending=4}
function outcome(){
 const k=Math.max(0,s.ending);
 return '<div class="quote"><b>'+endings[k]+'　·　+'+s.points+' к репутации</b><p>'+aftermath[k]+'</p></div>'+(current===26&&s.ending===3?btn('reopen','Дополнить досье «Контур»','secondary wide'):'')+btn('contour',(firstEdition?'Письма':'Фонд «Контур»')+' · репутация '+profile().rep,'textbtn')
}

document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-do]');if(!target||target.disabled||blockClick&&e.detail)return;
 const [a,b,d]=target.dataset.do.split(':'),i=Number(b),n=Number(d);
 if(a==='rank'||a==='timed'){let top=dlg.querySelector('.modal-body').scrollTop;if(a==='rank'){s.rank=i}else s.timed=!s.timed;brief();dlg.querySelector('.modal-body').scrollTop=top;return}
 switch(a){
 case 'watch':watch();break;
 case 'wait':s.elapsed+=60*i;save();showMap();watch();break;
 case 'waitFor':s.elapsed+=((c.people[i].home.hours[0]*60-clockTime()%1440+1440)%1440);save();showMap();talk(i);break;
 case 'office':office();break;
 case 'meet':meet(i);break;
 case 'tone':changeTone(i,n);break;
 case 'present':present(i);break;
 case 'phone':phone();break;
 case 'dial':ring(dlg.querySelector('#dial').value);break;
 case 'ring':ring(b);break;
 case 'call':talk(i);break;
 case 'tape':tape();break;
 case 'inventory':inventory();break;
 case 'archive':archive();break;
 case 'contour':firstEdition?mail():contour();break;
 case 'lab':lab();break;
 case 'scene':scene(i);break;
 case 'magnify':dlg.querySelector('.roomphoto').classList.toggle('magnify');break;
 case 'find':if(!s.finds.includes(i))s.finds.push(i);save();showMap();develop(i);break;
 case 'develop':develop(i);break;
 case 'stamp':if(n===(100+((current*139+i*53)%899))%3){if(!s.lab.includes(i))s.lab.push(i);save();develop(i)}else dlg.querySelector('#labresult').textContent='Оттиск не совпадает. Сверьте номер ещё раз.';break;
 case 'threads':threads();break;
 case 'unpin':pinStart=lastThread=null;threads();break;
 case 'suspect':if(pinStart){editWire('sus'+pinStart,!s.wire['sus'+pinStart]?.v);pinStart=null;threads()}break;
 case 'order':sequence=[];order();break;
 case 'event':sequence.push(i);order();break;
 case 'undo':sequence.pop();order();break;
 case 'clearSeq':sequence=[];order();break;
 case 'checkSeq':if(sequence.join('')==='0123'){s.chron=true;save();refreshGuide();order()}else order('Порядок не сходится. Проверьте даты и время.');break;
 case 'links':tab='links';chosen=[];journal();break;
 case 'proof':{let top=dlg.querySelector('.modal-body').scrollTop;s.proof=s.proof.includes(i)?s.proof.filter(k=>k!==i):[...s.proof,i];save();verdict();dlg.querySelector('.modal-body').scrollTop=top;break}
 case 'reopen':upgrade();save();if(s.ending===4)endCase();else contour();break;
 }
});
document.addEventListener('click',e=>{
 if(s?.failed&&mode==='map'&&!['home','restart','reset','brief','close'].includes(e.target.closest('[data-do]')?.dataset.do)){e.stopImmediatePropagation();failure()}
},true);
const lostMail=[
 'В привокзальной камере нас попросили забрать последний мешок до четырёх. На бирке было написано «Не доставлять». Я сел на ступеньку и стал читать адреса.',
 'Первое письмо пахло театральной пудрой. Девочка просила маму занять кресло в шестом ряду. В том году в зрительном зале уже сушили промокшие книги.',
 'В северной части вода поднялась до второго этажа. Мы пересекали дворы на лодках и оставляли почту в форточках. Обратных адресов становилось всё меньше.',
 'На комбинате нашлась ручная сушилка. Механик велел пропускать листы по два. Иначе на бумаге навсегда оставались чёрные полосы.',
 'Под мостом я подобрал жестяную коробку. На дне лежал ключ, к нему привязана деревянная рыбка с номером шестнадцать.',
 'В гавани я показал рыбку паромщику. Он сказал, что такими метили детские шкафчики в приюте. Приют эвакуировали ночью.',
 'Мельник с женой приняли на чердак одиннадцать ребят. Самый маленький всё повторял, что мама придёт в субботу. Никто не знал, какое сегодня число.',
 'На восточной косе у пристани я услышал песню. Женщина пела её в пустой рупор. Голос уходил через всю реку к мельнице.',
 'В слободе мне дали список тех, кого ещё искали. Возле каждого имени стояло место встречи. Возле одного — шестой ряд, кресло у прохода.',
 'В литейном цехе отлили новый колокол для пристани. Из обрезков рабочие сделали шестнадцать маленьких почтовых ящиков.',
 'Мы прикрепили их к перилам над обрывом. На следующий день в каждом было по записке. Люди стали оставлять там новые адреса.',
 'С дальнего берега принесли недостающее письмо. Чернила расплылись. Уцелела только строчка из песни и рисунок деревянной рыбки.',
 'Верхний город первым получил свет. Под лампой мы прочли продавленные на конверте слова — «Ищи меня у сцены».',
 'Я пересёк рынок на рассвете. Торговки поставили мне в сумку две горячие булки. Они знали, что на этот раз я не вернусь один.',
 'На острове ещё работал маленький летний театр. В шестом ряду сидела та самая женщина с рупором. Она узнала рыбку раньше, чем я успел сказать хоть слово.',
 'Мальчик добежал до матери по доскам южного мола. А мешок мы так и не сдали в утиль. Каждую весну я перечитываю эти письма и отмечаю карандашом, кого ещё удалось найти.'
];
function postalProgress(){
 const all=cases.map((_,n)=>n===current?s:loadCase(n)),visited=new Set();
 all.forEach((v,n)=>{v.city.forEach(id=>visited.add(id));v.seen.forEach(i=>{if(cases[n].places[i])visited.add(cases[n].places[i].site.id)})});
 return districts.map((_,n)=>Array.from(visited).filter(id=>city[id]?.district===n).length)
}
function mail(){
 const seen=postalProgress(),count=seen.filter(k=>k>=3).length;
 openModal(heading('Письма большой воды　 /　'+count+' из 16','Последний почтальон')+'<p>В 1946 году почтальон оставил в каждом районе по странице дневника. Посетите три разных адреса района в любом из дел, чтобы восстановить страницу.</p>'+lostMail.map((line,i)=>'<div class="quote"><b>'+number(i)+'　'+districts[i]+'</b>'+(seen[i]>=3?'<p>'+line+'</p>':btn('district:'+i,'Посещено '+seen[i]+'/3　·　Открыть район','textbtn')).replace('class="textbtn"','class="textbtn mailbtn"')+'</div>').join('')+(count===16?'<article class="paper">В конверте лежит билет в шестой ряд. На обороте детским почерком выведено «Приходи в субботу, дядя почтальон. Теперь я сам почитаю тебе вслух».</article>':'')+btn('atlas','Весь город','secondary wide'),'archive')
}
document.addEventListener('click',e=>{if(e.target.closest('[data-do="mail"]'))mail()});
let flight=0;
function glide(angle,height){
 stopWheel();cancelAnimationFrame(panRAF);
 cancelAnimationFrame(flight);const begin=performance.now(),from=orbit,above=tilt;
 const diff=((angle-from)%360+540)%360-180;
 const step=t=>{if(mode!=='map')return;let p=Math.min(1,(t-begin)/290),k=1-(1-p)**3;
 orbit=from+k*diff;tilt=above+k*(height-above);plot(p<1);if(p<1)flight=requestAnimationFrame(step)};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){orbit=angle;tilt=height;resizeBoard()}else flight=requestAnimationFrame(step)
}




setInterval(()=>{if(mode!=='map'||dlg.open||document.hidden||s.solved||s.failed)return;
 const weatherBefore=sky();s.elapsed++;save();
 if(weatherBefore!==sky())showMap();else{let el=document.querySelector('.watch');if(el)el.outerHTML=atmosphere().split('</div>').slice(1).join('</div>');plot()}
},18000);
