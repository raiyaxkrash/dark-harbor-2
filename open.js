'use strict';
function investigatorState(){return {logs:[],marks:[],claims:[],evidence:[],judgment:null,revision:0,version:4}}
function migrate(data,n){
 const r=cases[n];if(!r)return data;
 if(!data.revision){
 for(const id of data.asked){let [face,k]=id.split('-'),w=r.people.findIndex(p=>p.face===Number(face));if(w>=0)data.logs.push('t'+w+'o'+k)}
 if(data.solved)data.legacy=true;
 data.asked.forEach(id=>{let [face,k]=id.split('-'),w=r.people.findIndex(p=>p.face===Number(face));if(w>=0&&k==='2')data.logs.push('u'+w+'_o2')});
 data.answers=[];data.proof=[];data.revision=1
 }
 return data
}
function settings(){
 return '<section class="settings"><div class="overline">'+c.level+' дело　·　'+c.time+'</div><p>Первый адрес — <b>'+placeBy(0).name+'</b>, '+placeBy(0).address+'. Откройте «Ход дела» на карте, чтобы увидеть следующий шаг и найденные адреса.</p>'+(!s.started?'<div class="levels">'+[3,2,1,0].map((k,i)=>btn('rank:'+i,k===0?'Без наводок':k+' наводк'+(k===1?'а':'и'),s.rank===i?'selected':'')).join('')+'</div>'+btn('timed',icon(s.timed?'check':'time',16)+(s.timed?'Отключить таймер · идёт даже вне игры':'Включить таймер')+' · '+minutes()+' мин','textbtn'):('Наводки '+s.hints+'/'+allowance()+(s.timed?'　·　'+remaining():'')))+'</section>'
}
function help(){openModal(heading('Памятка бюро','Как расследовать')+'<div class="steps">'+[
 ['map','Начните с места происшествия','Нажмите «Выехать» на карте. Если запутались, откройте «Ход дела». Там есть цель, известные адреса и следующий шаг. Для самостоятельного поиска нажмите название района, затем здание. Колесо и щипок меняют масштаб. Перетащите карту пальцем или мышью. Правая кнопка меняет угол. «Аа» скрывает подписи. Нажмите на прицел в справочнике, чтобы увидеть фасад и вход.'],
 ['search','Ищите по городу','Введите в поиск часть адреса, фамилию, название или номер телефона. Значок прицела покажет дом на карте. Звезда сохраняет адрес в записной книжке.'],
 ['person','Проверяйте слова','В документе нажмите «Зацепки на обороте», затем «Найти». Справочник покажет адрес и кнопку выезда. Вопросы о прошлом и деньгах открывают новые темы. Покажите бумагу или чужие показания. Если человек замкнулся, дайте ему время и смените тон.'],
 ['link','Собирайте версии','Через журнал откройте «Версии». Выберите два документа или показания об одном событии и нажмите «Проверить». Имя версии нужно только для ваших заметок. Можно начать с нитей на доске и перенести всю цепочку в версию.'],
 ['flag','Сдайте отчёт','К каждому ответу приложите проверенный вывод. Слабое обоснование вернут на доработку. Время и наводки выбираются отдельно от сюжета.'],
 ['team','Играйте с друзьями','Для общей комнаты запустите TEAM.cmd и выберите «Команда». Улики, протоколы, доска и версии общие.']
 ].map(([i,t,x])=>'<div>'+icon(i)+'<div><b>'+t+'</b><p>'+x+'</p></div></div>').join('')+'</div>'+btn('close','К работе','primary wide')+(location.hostname.endsWith('.github.io')?'<a class="secondary wide" href="https://raiyaxkrash.github.io/dark-harbor/" target="_blank" rel="noopener">Открыть «Тёмную гавань I»</a>':''))}
const known=i=>i===0||s.seen.includes(i);
function remember(id){if(!s.logs.includes(id)){s.logs.push(id);save()}}
function showMap(){
 if(mode!=='map')return;
 let old=document.querySelector('.places')?.scrollTop||0;
 let ids=[...new Set([placeBy(0).id,...s.marks,...s.seen.slice().reverse().map(i=>placeBy(i).id),...s.city.slice(-10).reverse()])];
 app.innerHTML='<main class="game"><header class="gamehead"><div class="row">'+ib('home','back','К списку дел')+'<button class="case-title" data-do="brief"><small>Дело № '+number(current)+' · '+c.level+'</small><strong>'+c.title+'</strong></button></div><div class="row">'+btn('team',icon('team')+'<span>'+(room?'В сети · '+online:'Команда')+'</span>','team secondary','aria-label="Команда"')+toolsBar()+'</div></header>'+
 '<div class="guide-strip"></div><div class="desk"><aside><div class="guide-panel"></div><div class="asidehead"><div class="stats">'+icon('pin',16)+'Мои адреса · '+ids.length+'</div></div><div class="places">'+ids.map(id=>btn('city:'+id,icon(s.marks.includes(id)?'flag':'pin',17)+'<span>'+city[id].name+'<small>'+city[id].address+'</small></span>','spot route')).join('')+'</div><div class="optional-task"><small>Дополнительно</small>'+trailButton()+'</div></aside>'+
 '<div class="viewport">'+atmosphere()+'<canvas class="plan" aria-label="Интерактивная карта Северинска"></canvas><div class="atlas-group">'+btn('atlas',icon('search',17)+'Поиск по городу','atlas-btn')+btn('areas',icon('map',17)+'Районы','atlas-btn')+btn('side',icon('folder',17)+'<span>Доп. поручение</span>','atlas-btn')+'</div><div class="zooms">'+ib('zoomin','plus','Приблизить')+ib('zoomout','minus','Отдалить')+ib('center','reset','Вся карта')+'</div>'+viewControls()+btn('locations',icon('list')+'Адреса','mobile-list secondary')+'<span class="map-stage"></span><button class="focus-address" hidden></button><div class="geoTip" hidden></div></div></div><nav>'+
 [['office','folder','Кабинет'],['journal','doc','Журнал'],['threads','link','Доска'],['notes','note','Блокнот'],['hint','bulb','Помощь']].map(([a,i,t])=>btn(a,icon(i,20)+'<span>'+t+'</span>','navbtn','aria-label="'+t+'"')).join('')+'<div class="grow"></div>'+btn(s.solved?'end':'verdict',icon('flag')+(s.solved?'Разбор':'Отчёт'),'primary')+'</nav></main>';
 document.querySelector('.places').scrollTop=old;refreshGuide();mapInput();plot()
}
function placesList(){openModal(heading('Полевые записи','Мои адреса')+planButton()+document.querySelector('.places').outerHTML+trailButton())}
function resizeBoard(){if(mode==='map')plot()}

window.addEventListener('resize',resizeBoard);
function areas(){openModal(heading('Выберите район','Северинск')+'<div class="wards">'+districtOrder.map(i=>btn('district:'+i,'<b>'+pad(i+1)+'</b><span>'+districts[i]+'<small>'+namesOfStreets[i]+' · 64 дома</small></span>','entry')).join('')+'</div>','archive')}
function searchCity(){
 const words=cityQuery.trim().toLowerCase().replaceAll('ё','е').replace(/[,№.]/g,' ').replace(/(\d{2})[- ](\d{2})[- ](\d{2})/g,'$1$2$3').split(/\s+/);
 const query=words.filter(Boolean).join(' ');
 const pool=cityDistrict<0?city:city.filter(o=>o.district===cityDistrict);
 const exact=pool.filter(o=>o.phone===query||o.address.toLowerCase().replaceAll('ё','е').replace(',','')===query);
 const matches=exact.length?exact:pool.filter(o=>words.every(w=>o.indexText.includes(w))).sort((a,b)=>Number(b.name.toLowerCase()===query)-Number(a.name.toLowerCase()===query));
 const list=dlg.querySelector('#directory');if(!list)return;list.innerHTML='';list.scrollTop=0;let end=0;
 function load(){
 let slice=matches.slice(end,end+45);end+=slice.length;
 list.insertAdjacentHTML('beforeend',slice.map(o=>'<div class="listing">'+btn('city:'+o.id,'<span>'+o.name+'<small>'+o.address+' · '+o.phone+'<br>'+o.roster.map(w=>w.name).join(' · ')+'</small></span>','entry')+ib('locate:'+o.id,'map','Показать на карте')+'</div>').join(''))
 }
 load();list.onscroll=()=>{if(list.scrollTop+list.clientHeight>list.scrollHeight-200&&end<matches.length)load()};
 dlg.querySelector('#howmany').textContent='Найдено '+matches.length+' · нажмите адрес для выезда';
 if(!matches.length)list.innerHTML='<p>Совпадений нет. Попробуйте фамилию или часть названия.</p>'
}
function atlas(reset=false,query=''){
 if(reset){cityQuery=query;cityDistrict=-1}
 openModal(heading('Адресно-телефонное бюро','Справочник Северинска')+'<div class="atlas-controls"><input type="search" id="lookup" autocomplete="off" placeholder="Фамилия, адрес, организация, телефон" value="'+esc(cityQuery)+'" aria-label="Поиск"><select id="district" aria-label="Район"><option value="-1">Все районы</option>'+districts.map((d,i)=>'<option value="'+i+'" '+(cityDistrict===i?'selected':'')+'>'+d+'</option>').join('')+'</select></div><div class="officebar"><small id="howmany"></small>'+btn('areas','К районам','textbtn')+btn('mail','Письма','textbtn')+btn('trail','Скрытый след','textbtn')+'</div><div id="directory"></div>','archive directory');
 const input=dlg.querySelector('#lookup');input.oninput=e=>{cityQuery=e.target.value;searchCity()};dlg.querySelector('#district').onchange=e=>{cityDistrict=Number(e.target.value);searchCity()};searchCity();if(!query)input.focus()
}
function addressDetails(o){
 return '<p>'+o.text+'</p>'+opening(o)+'<div class="overline">'+o.use+' · '+o.building+'</div>'+btn('local:'+o.id,icon('person',19)+'<span>'+o.resident.name+'<small>'+o.resident.role+' · о районе и соседях</small></span>','entry')+'<div class="officebar">'+btn('locate:'+o.id,'На карте','textbtn')+btn('mark:'+o.id,s.marks.includes(o.id)?'Снять отметку':'Запомнить адрес','textbtn')+btn('dialhouse:'+o.id,'Позвонить','textbtn')+'</div>'
}
function local(id,q=0){
 const o=city[id],r=o.resident,next=city[o.next],third=city[o.corner];
 const text=[pickFirst[r.style]+' Слушаю вас. Работаю здесь, '+o.address+'.',lostMail[o.district]+' Так писал наш почтальон.', 'Рядом — '+next.name+', '+next.address+'. Там обычно бывает '+next.roster[0].name+'. Чуть дальше — '+third.name+'. Запишите телефон — '+third.phone+'.','У нас записаны '+o.roster.map(w=>w.name).join(', ')+'. '+(onShift(o)?'Застанете до конца смены.':'Личное дело дежурный выдаёт и после смены.')][q];
 openModal(heading(o.name+' · '+r.role,r.name)+'<div class="quote">'+text+'</div>'+['Что помните о районе?','Кто работает рядом?','Кого здесь можно найти?'].map((t,j)=>btn('local:'+id+':'+(j+1),t,'entry')).join('')+btn('city:'+id,'Вернуться','secondary wide'))
}
function visit(i){
 const p=c.places[i],o=p.site;place=i;if(aim!==o.id)focusLot(o.id);
 if(!s.seen.includes(i)){s.seen.push(i);travel(o.id);save();showMap()}
 openModal(panorama(o.district)+'<div class="pad">'+heading(districts[o.district]+' · '+o.address,p[0])+'<p>'+p[3]+'</p>'+opening(o)+planButton()+
 (p[4].length?'<div class="overline">Документы · прочитано '+p[4].filter(d=>s.read.includes(d[0])).length+' из '+p[4].length+'</div>'+p[4].map(d=>{
 const read=s.read.includes(d[0]);
 return btn('doc:'+d[0],icon(read?'check':d[4]?'lock':'doc',18)+'<span>'+d[1]+'<small>'+(read?'В журнале':d[4]?'Нужен код':'Прочитать')+' · '+d[2]+'</small></span>'+icon('arrow',15),'entry'+(read?'':' fresh-paper'))
 }).join(''):'')+
 (p.actors.length?'<div class="overline">Кого можно опросить</div>'+p.actors.map(k=>personButton(k)).join(''):'')+
 (i<4?'<div class="overline">Дополнительно · поиск негатива</div>'+roomButton(i):'')+'<details><summary>Об адресе и соседях</summary>'+addressDetails(o)+'</details><div class="row bottom">'+btn('atlas','Справочник','secondary grow')+btn('close','К карте','secondary grow')+'</div></div>','brief')
}
function routeNote(i,id){
 const lines=c.places[i].leads[id];if(!lines?.length)return '';
 return '<details class="backpage" open><summary>Пометки на обороте</summary>'+lines.map((x,n)=>'<p>'+esc(x)+'</p>'+leadLink(id,n,c.places[i].leadRefs[id][n])).join('')+'</details>'
}
function exhibitArt(d,i){
 let t=(d[1]+' '+d[2]).toLowerCase();
 if(/фото|снимок|негатив/.test(t)&&d[0]!==exhibits[current])return '<div class="exPhoto roomphoto '+(t.includes('негатив')?'invert':'')+'" style="'+roomArt(i%4)+'"></div>';
 if(/план|схема/.test(t))return '<div class="floorplan"><span>Вход</span><span>Приёмная</span><span>Лестница</span><span>Архив</span></div>';
 if(/билет|квитанц|чек|банк|выписк/.test(t))return '<div class="receipt">СЕВЕРИНСК　 /　'+pad(i+1)+'　 •　 № '+(sig(d[3])+1996)+'</div>';
 if(/аудио|кассет/.test(t))return '<audio controls src="'+tapes[current]+'"></audio>';return ''
}

const actorPic=w=>w.face===null?'<span class="monogram">'+w.name.split(' ').map(t=>t[0]).join('').slice(0,2)+'</span>':portrait(w.face);
function personButton(k){let w=c.people[k];return btn('meet:'+k,actorPic(w)+'<span>'+w.name+'<small>'+w.role+(s.logs.some(t=>/^t(\d+)/.exec(t)?.[1]===String(k))?' · опросить снова':' · задать вопросы')+'</small></span>'+icon('arrow',16),'entry')}
function phone(){
 openModal(heading('Телефонное бюро','Набрать номер')+'<div class="present"><input id="dial" type="tel" placeholder="Шесть цифр" maxlength="12">'+btn('dial','Вызов','primary')+'</div>'+btn('atlas','Поиск по фамилии и номеру','secondary wide')+'<div class="overline">Знакомые контакты</div>'+c.people.map((w,k)=>met(k)?btn('direct:'+k,w.name+' · '+w.home.phone,'entry'):'').join('')+backDesk());
 dlg.querySelector('input').onkeydown=e=>{if(e.key==='Enter')ring(e.target.value)}
}
function ring(num){const o=city.find(o=>o.phone===num.replace(/\D/g,''));if(!o)return toast('Этот номер не подключён');dialHouse(o.id)}
function dialHouse(id){
 const o=city[id],i=findScene(c,id);
 openModal(heading('Телефон · '+o.phone,o.name)+'<p>'+o.address+'</p>'+btn('local:'+id,o.resident.name+' · дежурный','entry')+(i<0?'':c.places[i].actors.map(k=>btn('direct:'+k,c.people[k].name,'entry')).join(''))+btn('city:'+id,'Выехать по адресу','secondary wide')+btn('phone','К телефону','secondary wide'))
}
function archive(){openModal(heading('Газета · '+c.date,'Северинский вестник')+'<article class="paper"><div>Местные новости · № '+(84+current)+'</div><h3>'+headlines[current]+'</h3>'+dispatch[current]+'</article>'+btn('persons','Установленные лица','secondary wide')+btn('inventory','Полевые материалы','secondary wide')+backDesk())}
const met=k=>s.logs.includes('p'+k)||c.places.some((p,i)=>s.seen.includes(i)&&p.actors.includes(k));
function meet(k){
 const w=c.people[k],o=w.home;
 if(onShift(o))return talk(k);
 openModal(heading('Вне смены',w.name)+opening(o)+'<p>По этому адресу сейчас только дежурный. Можете позвонить напрямую или дождаться следующей смены.</p>'+btn('direct:'+k,'Позвонить','primary wide')+btn('waitFor:'+k,'Дождаться смены','secondary wide'))
}
function dialogue(k){
 const w=c.people[k],d=w.sus,v=w.confirm,x=w.extra;
 let result={};
 if(w.base)w.base[3].forEach(([q,t,lock],i)=>result['o'+i]=[q,t,lock]);
 if(d)Object.assign(result,{a:['Где вы были в решающий момент?',d.claim],b:['Почему ваше имя попало в бумаги?',d.motive+'. Об этом знает '+c.people[d.v].name+'.'],c:['Почему сведения расходятся?',d.truth,d.b]});
 if(v)Object.assign(result,{a:['В протоколе — '+c.people[v.whoId].name+'. Что вы видели?',v.reply],b:['Чем можно проверить ваши слова?',v.independent||'Проверьте документ на имя '+c.people[v.whoId].name+'. Он поступил из '+placeBy(v.la).address+'.'],c:['Это меняет ваше заявление?','Теперь понимаю, что вас насторожило. '+(v.independent||v.reply)+' Да, я подпишу это объяснение.',v.a]});
 if(x)Object.assign(result,{a:['Что вы заметили?',x.talk],b:['Где это зафиксировано?',x.paper],c:['Это тот самый экземпляр?','Вижу свою пометку. '+x.talk,x.key]});
 if(d){
  const who=c.people[d.v].name;
  result.r=['Как проверить вашу связь с этим человеком?',[
   'Проверьте журнал. '+d.venue+', '+placeBy(d.lb).phone+'. За мою подпись там ответят.',
   'Не при всех, прошу вас. Есть ещё один человек — '+who+'. Запишите домашний номер для связи через контору, '+placeBy(d.lb).phone+'.',
   'Вот и спросите там сами! '+d.venue+', '+placeBy(d.lb).address+'.',
   'У нас даже спор вышел насчёт того, что записать. Свяжитесь с '+placeBy(d.lb).phone+', скажите, что от меня.',
   'В качестве независимого свидетеля прошу вызвать следующее лицо — '+who+'. Рабочий адрес — '+placeBy(d.lb).address+'.',
   'Для полной картины вам не хватает одного голоса. '+who+'. Да, по этому номеру — '+placeBy(d.lb).phone+'.',
   'Дальше без меня. '+d.venue+'. Телефон '+placeBy(d.lb).phone+'.'
  ][w.style]];
  result.h=['Что именно вы теперь оспариваете?', 'В первом протоколе записано «'+d.claim+'» Эти слова я забираю. '+d.truth];
 }
 return result
}
function testimony(id){
 let m=/^t(\d+)([abcrh]|o[012])$/.exec(id);if(!m||!c.people[+m[1]])return null;
 const w=c.people[+m[1]],row=dialogue(+m[1])[m[2]];return row?{id,title:w.name+' · '+row[0],text:row[1],who:+m[1]}:null
}
function records(){
 return [...s.read.map(k=>({id:k,title:findDoc(k).d[1],text:findDoc(k).d[3]})),...s.logs.map(testimony).filter(Boolean)]
}
const faceTrust=k=>s.trust[k]??2;
function talk(k,j=-1,fromJournal=false,msg=''){
 let w=c.people[k];remember('p'+k);s.trust[k]??=2;s.tone[k]??=1;
 const qs=dialogue(k),tid='t'+k,seen=q=>s.logs.includes(tid+q),ok=faceTrust(k)>0;
 if(j!==-1&&qs[j]&&ok){remember(tid+j);s.elapsed+=3;save();showMap()}
 const proof=records().filter(t=>t.who!==k);
 let reply=qs[j];
 openModal('<div class="witness">'+actorPic(w)+'<div><div class="eyebrow">'+w.role+'</div><h2 id="modal-title">'+w.name+'</h2><small>'+w.home.address+' · '+voiceTypes[w.style]+' стиль</small></div></div>'+
 '<div class="trust">Доверие　'+'◆'.repeat(faceTrust(k))+'◇'.repeat(5-faceTrust(k))+'</div><div class="tones">'+tones.map((t,i)=>btn('tone:'+k+':'+i,t,s.tone[k]===i?'selected':'')).join('')+'</div>'+
 (msg?'<p class="task">'+msg+'</p>':'')+(reply&&ok?'<div class="quote"><b>'+reply[0]+'</b><p>«'+(j==='a'?pickFirst[w.style]+' ':'')+reply[1]+'»</p></div>':'')+
 interviewGuide(k,j,ok)+(!ok?'<p>«С меня хватит. Оставьте меня в покое».</p>'+btn('calm:'+k,'Сделать перерыв и извиниться · 30 мин','secondary wide'):Object.entries(qs).map(([q,[label,t,lock]])=>{
 let closed=lock&&!s.logs.includes('u'+k+'_'+q)&&!seen(q);
 if(q==='b'&&!seen('a')||q==='o1'&&!seen('o0')||q==='r'&&(!seen('b')||faceTrust(k)<3&&!seen('r'))||q==='h'&&(!seen('c')||!seen('a')))return '';
 return btn('question:'+k+':'+q,icon(closed?'lock':seen(q)?'check':'person',16)+(closed?'Предъявите подтверждение · '+(q==='c'?'проверка показаний':'основной эпизод'):label),'entry question',closed?'disabled':'')
 }).join('')+'<div class="present"><select id="proofdoc" aria-label="Что предъявить">'+proof.map(t=>'<option value="'+t.id+'">'+esc(t.title)+'</option>').join('')+'</select>'+btn('present:'+k,'Предъявить','secondary',proof.length?'':'disabled')+'</div>')+
 '<div class="officebar">'+btn('city:'+w.home.id,'Место встречи','textbtn')+btn('profile:'+k,'Досье','textbtn')+btn('journal','Журнал','textbtn')+'</div>')
}
function changeTone(k,n){
 const w=c.people[k],preferred=[1,0,0,4,1,2,3][w.style],delta=n===preferred?2:n===0?1:n===1?0:n===4?-2:-1;
 if(s.tone[k]!==n&&faceTrust(k)>0){s.trust[k]=legal(faceTrust(k)+delta,0,5);if(delta<0)s.press++}
 s.tone[k]=n;s.elapsed+=3;save();talk(k,-1,false,delta>0?pickFirst[w.style]+' Давайте уточним.':delta<0?'«Обойдёмся без намёков».':'«Занесите в протокол».')
}
function present(k){
 const id=dlg.querySelector('#proofdoc').value,w=c.people[k],d=w.sus,v=w.confirm,qs=dialogue(k);
 let changed=[];
 for(let [q,[label,t,lock]] of Object.entries(qs)){
 if(!lock)continue;
 if(id===lock||q==='c'&&d&&[d.z,'t'+d.v+'a'].includes(id)||q==='c'&&v&&id==='t'+v.whoId+'a'||q==='o2'&&c.facts.slice(0,4).some(f=>f.combos[0].includes(lock)&&f.combos[0].includes(id)&&id!==lock&&s.read.includes(lock))){
 remember('u'+k+'_'+q);changed.push(q)
 }}
 if(changed.length){
 s.trust[k]=Math.min(5,faceTrust(k)+1);save();talk(k,changed[0],false,'Собеседник уточнил показания. Первая запись сохранена.')
 }else if(d&&id===d.a&&faceTrust(k)>=4&&s.logs.includes('t'+k+'a')){
  remember('u'+k+'_c');talk(k,'c',false,'После разговора наедине собеседник просит исправить протокол.')
 }else if(d&&id===d.a){s.trust[k]=Math.min(5,faceTrust(k)+1);talk(k,'b',false,'Документ признан. Спросите о связи с ним.')}
 else{s.trust[k]=Math.max(0,faceTrust(k)-1);save();talk(k,-1,false,'«Я этого не знаю. Спросите у того, кто это подписал».')}
}
function persons(){openModal(heading('Только найденные контакты','Лица по делу')+c.people.map((w,i)=>met(i)?btn('profile:'+i,actorPic(w)+'<span>'+w.name+'<small>'+w.role+(flagged(i)?' · исключён':'')+'</small></span>','entry'):'').join('')+btn('atlas','Найти человека','secondary wide')+btn('journal','В журнал','secondary wide'))}
const flagged=k=>s.wire['susclear'+k]?.v;
function dossier(k){
 const w=c.people[k],d=w.sus;
 const rows=[['Связь с делом',d?.bio||w.role],['Манера',voiceTypes[w.style]+' стиль'],['Адрес и телефон',w.home.address+' · '+w.home.phone]];
 if(d){
 if(s.logs.includes('t'+k+'b')||s.read.includes(d.a))rows.push(['Деньги и мотив',d.motive],['Контакт',c.people[d.v].name+' · '+d.venue]);
 if(d.la!==w.at)rows.push(['Домашний адрес',placeBy(d.la).address+' · '+placeBy(d.la).phone]);
 if(s.logs.includes('t'+k+'a'))rows.push(['Заявленное алиби',d.claim]);
 if(s.read.includes(d.a))rows.push(['Основание подозрения',d.trace]);
 if(s.logs.includes('t'+k+'a')&&(s.logs.includes('t'+d.v+'a')||s.read.includes(d.b)))rows.push(['Другая версия · '+c.people[d.v].name,s.logs.includes('t'+d.v+'a')?d.reply:d.independent||d.reply]);
 if(s.logs.includes('t'+k+'c'))rows.push(['Изменённые показания',d.truth]);
 if(s.links.includes(c.keyMap['s'+d.j]))rows.push(['Результат сверки',d.truth]);
 }
 openModal(heading('Личное дело',w.name)+rows.map(([t,x])=>'<div class="quote"><b>'+t+'</b><p>'+x+'</p></div>').join('')+btn('meet:'+k,'Допросить','primary wide')+btn('exclude:'+k,flagged(k)?'Вернуть в круг подозреваемых':'Исключить из версии','secondary wide')+btn('persons','К списку лиц','secondary wide'))
}
function inventory(){
 const rows=records();openModal(heading('Материалы · '+rows.length,'Опись')+'<input id="scan" placeholder="Поиск по записям"><div class="recordlist"></div>'+btn('journal','В журнал','secondary wide'),'archive');
 const field=dlg.querySelector('input');(field.oninput=()=>{let q=field.value.toLowerCase();dlg.querySelector('.recordlist').innerHTML=rows.filter(t=>(t.title+' '+t.text).toLowerCase().includes(q)).map(t=>'<details><summary>'+esc(t.title)+'</summary><p>'+esc(t.text)+'</p></details>').join('')||'<p>Нет записей.</p>'})()
}

function cardSet(){
 const rows=c.people.flatMap((w,i)=>met(i)?[['p'+i,actorPic(w),w.name,flagged(i)?'Исключён':w.role]]:[]);
 for(let t of records())rows.push(['d'+t.id,icon(t.who==null?'doc':'person',21),esc(t.title),t.who==null?'Документ':'Показания']);
 for(let i of s.lab)rows.push(['f'+i,icon('search',22),'Оттиск '+number(i),c.places[i+4][0]]);
 s.notes.forEach(n=>rows.push(['n'+n.id,icon('note',21),esc(n.text.slice(0,57)),esc(n.date)]));return rows
}
function evidenceSummary(n){
 const found=records(),proof=s.evidence[n]||c.facts[n]?.combos.find(ids=>ids.every(id=>found.some(t=>t.id===id)));
 if(!proof)return '';
 return '<details><summary>Основания вывода</summary>'+proof.map(id=>{const t=found.find(r=>r.id===id);return t?'<p><b>'+esc(t.title)+'</b><br>'+esc(t.text)+'</p>':''}).join('')+'</details>'
}
function journal(){
 openModal(heading('Полевые записи · '+number(current),'Журнал')+'<div class="officebar">'+planButton()+[['deduce','Версии'],['threads','Доска'],['persons','Лица'],['inventory','Опись'],['lab','Экспертиза'],['order','Реконструкция']].map(([id,t])=>btn(id,t,'textbtn')).join('')+'</div><div class="tabs">'+[['docs','Улики',s.read.length],['talk','Показания',s.logs.filter(testimony).length],['links','Выводы',s.links.length],['time','Время','']].map(([k,t,n])=>btn('tab:'+k,t+' '+n,tab===k?'active':'')).join('')+'</div>'+
 (tab==='time'?timeline():tab==='links'?btn('deduce','Проверить версию','primary wide')+s.links.map(n=>c.facts[n]?'<div class="quote"><b>'+c.facts[n].name+'</b><p>'+c.facts[n].body+'</p>'+evidenceSummary(n)+'</div>':'').join(''):records().filter(t=>tab==='docs'?t.who==null:t.who!=null).map(t=>t.who==null?btn('view:'+t.id,icon('doc',17)+t.title,'entry'):'<div class="quote"><b>'+esc(t.title)+'</b><p>'+esc(t.text)+'</p>'+spokenRefs(t).map((r,n)=>leadLink(t.id,n,r)).join('')+btn('meet:'+t.who,'Спросить ещё','textbtn')+'</div>').join('')||'<p>Пока нет записей. Изучите материалы на месте.</p>'),'journal')
}
let hypothesis='',kind=0,pile=[];
const kinds=['Версия','Алиби','Противоречие','Мотив','Опровержение'];
function deduce(fromPin=false){
 if(fromPin&&(pinStart||lastThread)){
 let q=[pinStart||lastThread];for(let id of q){for(let [k,obj] of Object.entries(s.wire)){if(k.startsWith('line:')&&obj.v&&k.split(':').includes(id))for(let v of k.split(':').slice(1))if(!q.includes(v))q.push(v)}}
 pile=q
 }
 const cards=cardSet().sort((a,b)=>Number(b[0].startsWith('d'))-Number(a[0].startsWith('d')));pile=pile.filter(id=>cards.some(a=>a[0]===id));
 openModal(heading('Анализ материалов','Версии и противоречия')+'<div id="compareHelp"></div><div class="present"><input id="idea" maxlength="160" placeholder="Версия (необязательно)" value="'+esc(hypothesis)+'"><select id="ideaKind">'+kinds.map((k,i)=>'<option '+(kind===i?'selected':'')+' value="'+i+'">'+k+'</option>').join('')+'</select></div><div class="officebar">'+btn('checkIdea','Проверить','primary','disabled')+btn('keepIdea','Сохранить','secondary')+btn('empty','Снять выбор','textbtn')+btn('threads','На доску','textbtn')+planButton()+'</div><div id="deduced" role="status"></div><input id="findCard" type="search" aria-label="Найти карточку" placeholder="Имя, заголовок или фрагмент показаний"><div class="cardpool">'+cards.map(([id,img,label,role])=>btn('take:'+id,img+'<span>'+label+'<small>'+role+'</small></span>','entry '+(pile.includes(id)?'selected':''))).join('')+'</div><div class="overline">Рабочие гипотезы</div>'+s.notes.filter(n=>n.pack).map(n=>btn('hyp:'+n.id,esc(n.text),'entry')).join('')+btn('tab:links','К подтверждённым выводам','secondary wide'),'archive');
 compareHelp();const source=new Map(records().map(r=>['d'+r.id,r.text]));
 const pool=dlg.querySelector('.cardpool'),input=dlg.querySelector('#findCard');
 input.oninput=()=>{let q=input.value.toLowerCase().replaceAll('ё','е');Array.from(pool.children).forEach((el,i)=>{el.style.display=(el.innerText+' '+cards[i][2]+' '+(source.get(cards[i][0])||'')).toLowerCase().replaceAll('ё','е').includes(q)?'':'none'})};
 dlg.querySelector('#idea').oninput=e=>hypothesis=e.target.value;dlg.querySelector('#ideaKind').onchange=e=>kind=+e.target.value
}
function saveIdea(){
 if(!pile.length&&!hypothesis.trim())return toast('Выберите материалы или запишите версию');
 s.notes.unshift({id:player+Date.now(),date:new Date().toLocaleString('ru-RU'),text:kinds[kind]+' · '+(hypothesis.trim()||'Подборка из '+pile.length+' материалов'),pack:pile.slice(),kind});save();pile=[];hypothesis='';deduce()
}
function checkIdea(){
 const selected=pile.filter(id=>id.startsWith('d')).map(id=>id.slice(1)),matches=[];
 if(selected.length>7){dlg.querySelector('#deduced').innerHTML='<p class="task">Для проверки выделите один эпизод, до семи материалов. Сохранить можно и более длинную цепочку.</p>';return}
 c.facts.forEach((f,i)=>{
 let combo=f.combos.find(row=>row.every(k=>selected.includes(k)));
 if(!combo)return;
 if(f.actor!=null&&pile.some(id=>id.startsWith('p'))&&!pile.includes('p'+f.actor)&&!pile.includes('p'+c.profiles.find(d=>d.whoId===f.actor)?.v))return;
 matches.push(i);if(!s.links.includes(i)){s.links.push(i);s.evidence[i]=combo}
 });
 save();refreshGuide();dlg.querySelector('#deduced').innerHTML=matches.length?'<div class="saved">Вывод в журнале · теперь его можно приложить к отчёту</div>'+matches.map(i=>'<div class="quote"><b>'+c.facts[i].name+'</b><p>'+c.facts[i].body+'</p></div>').join('')+planButton('Что дальше?')+btn('empty','Новое сравнение','textbtn'):'<p class="task">Пока нет независимого подтверждения. Сопоставьте слова с записью из другого источника или сохраните рабочую версию.</p>'+btn('empty','Выбрать другие материалы','textbtn')+planButton();dlg.querySelector('#deduced').scrollIntoView({block:'center'})
}
function verdict(){
 if(s.solved)return endCase();
 openModal(heading('Прокуратура Северинска','Итоговый отчёт')+'<section id="report-count" aria-live="polite"></section><div class="officebar">'+planButton()+btn('deduce','Проверить материалы','textbtn')+btn('order',s.chron?'Хронология ✓':'Восстановить хронологию','textbtn')+'</div>'+
 reportField(-1,c.accusation,c.profiles.map(d=>met(d.whoId)?c.people[d.whoId].name+(flagged(d.whoId)?' · исключён':''):''))+
 '<details class="conclusions" open><summary>Обоснование обвинения</summary>'+c.issues.map((q,j)=>reportField(c.charges.length+1+j,q.q,q.options,true)).join('')+'</details>'+
 c.charges.map((q,i)=>reportField(i,q.q,q.options)).join('')+
 '<label class="field">Кому передать материалы?<select id="decision">'+['В архив бюро','Редакции газеты','Судье без раскрытия имён','На открытое слушание'].map((t,i)=>'<option value="'+i+'" '+(s.choice===i?'selected':'')+'>'+t+'</option>').join('')+'</select></label><p class="muted">Для полного раскрытия подтвердите каждый ответ и восстановите порядок событий. Для слушания дополнительно нужен скрытый след.</p><div id="result"></div>'+btn('submit','Передать отчёт','primary wide')+btn('close','Продолжить поиски','secondary wide'),'archive');
 updateReport();dlg.querySelectorAll('[data-list]').forEach(el=>el.onchange=()=>{s[el.dataset.list][+el.dataset.pos]=el.value===''?null:+el.value;save();updateReport()});dlg.querySelector('#decision').onchange=e=>{s.choice=+e.target.value;save()}
}
function reportField(n,title,opts,part=false){
 let i=n<0?c.charges.length:n;
 const sel=(list,rows)=>'<select data-list="'+list+'" data-pos="'+i+'"><option value="">'+(list==='answers'?'Ответ':'Приложить вывод')+'</option>'+rows.filter(([,t])=>!!t).map(([k,t])=>'<option value="'+k+'" '+(s[list][i]===k?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
 return '<div class="field reportrow"><b>'+(part?'':(n+2)+'. ')+title+'</b>'+sel('answers',opts.map((t,j)=>[j,t]))+sel('proof',s.links.filter(k=>c.facts[k]).map(k=>[k,c.facts[k].name]))+'<small class="report-preview"></small></div>'
}
function submit(){
 tick();if(s.failed||s.solved)return;
 let last=c.charges.length,accused=s.answers[last];
 if(!Number.isInteger(accused))return toast('Укажите ответственного за основной эпизод');
 let check=(i,key)=>s.links.includes(s.proof[i])&&s.proof[i]===key;
 const ok=accused===c.primary,verified=check(last,c.keyMap['s'+c.primary])&&!flagged(c.profiles[accused].whoId);
 let missing=c.charges.flatMap((q,i)=>s.answers[i]===q.answer&&check(i,q.fact)?[]:[i+2]);
 let reasons=c.issues.filter((q,j)=>s.answers[last+j+1]!==q.answer||!check(last+j+1,q.fact));
 if(!ok||!verified||missing.length||reasons.length||!s.chron){
 s.errors++;s.judgment=ok?'Неполное раскрытие':'Ошибочное обвинение';if(s.timed)s.deadline-=(ok?2:5)*60000;
 save();if(s.timed&&Date.now()>=s.deadline)return failure('Время истекло');
 openModal(heading('Заключение комиссии',s.judgment)+'<p>'+(ok?'Важная часть дела установлена. '+(reasons.length?'Проверьте обоснование — '+reasons.map(z=>z.q).join(', ')+'. ':'')+(!verified?'Докажите причастность выбранного лица и верните его в круг подозреваемых. ':'')+(missing.length?'Не обоснованы пункты '+missing.join(', ')+'. ':'')+(!s.chron?'Нужна реконструкция событий.':''):'Показания против выбранного лица не выдержали проверки. Комиссия отозвала обвинение, репутация бюро пострадала. Проверьте алиби.')+'</p>'+btn('verdict','К отчёту','primary wide')+planButton('Как продолжить расследование?')+btn('close','На карту','secondary wide'));return
 }
 s.solved=true;s.judgment='Полное раскрытие';s.ending=s.choice===3&&!s.extra?0:s.choice;s.points=Math.max(1,6+s.links.length+s.lab.length+3*Number(s.extra)+Number(s.side===4)*2+[-1,-2,2,3][s.ending]-s.hints-s.errors-Math.floor(s.press/3));upgrade();save();showMap();endCase()
}
function endCase(){openModal('<div class="banner">'+cover(current)+'</div><div class="pad">'+heading(s.legacy?'Раскрыто в предыдущей редакции':'Полное раскрытие · '+number(current),c.title)+'<p>'+c.solution+'</p><p>'+c.profiles[c.primary].truth+'</p><p class="task">'+c.ending+'</p>'+outcome()+btn('home','К списку дел','primary wide')+'</div>','brief')}
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-do]');if(!target||target.disabled)return;
 const [action,b,d]=target.dataset.do.split(':'),k=+b;
 switch(action){
 case 'open':pile=[];hypothesis='';break;
 case 'areas':areas();break;
 case 'locate':locate(k);break;
 case 'mark':s.marks=s.marks.includes(k)?s.marks.filter(n=>n!==k):[...s.marks,k];save();showMap();toast(s.marks.includes(k)?'Адрес сохранён':'Отметка снята');break;
 case 'local':local(k,+d||0);break;
 case 'dialhouse':dialHouse(k);break;
 case 'direct':talk(k);break;
 case 'question':talk(k,d);break;
 case 'calm':s.trust[k]=2;s.elapsed+=30;s.tone[k]=0;save();showMap();talk(k,-1,false,'«Ладно. Начнём сначала».');break;
 case 'persons':persons();break;
 case 'profile':dossier(k);break;
 case 'exclude':editWire('susclear'+k,!flagged(k));dossier(k);break;
 case 'deduce':deduce(dlg.classList.contains('threadDialog'));break;
 case 'take':{pile=pile.includes(b)?pile.filter(v=>v!==b):[...pile,b];target.classList.toggle('selected');dlg.querySelector('#deduced').textContent='';compareHelp();break}
 case 'empty':pile=[];deduce();break;
 case 'checkIdea':checkIdea();break;
 case 'keepIdea':saveIdea();break;
 case 'hyp':{const note=s.notes.find(n=>n.id===b);if(note){pile=note.pack.slice();kind=note.kind;hypothesis=note.text.split(' · ').slice(1).join(' · ');deduce()}break}
 }
});
if(firstEdition)cases.splice(9);texture();showMenu();if(/^#room=[A-Za-z0-9_-]+$/.test(location.hash))joinRoom(location.hash.slice(6));


