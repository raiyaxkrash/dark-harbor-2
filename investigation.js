'use strict';
const grades=['Лёгкое','Среднее','Сложное','Экстремальное'],durations=['30–45 мин','60–90 мин','90–150 мин','150–240 мин'];
const voiceTypes=['сдержанный','осторожный','вспыльчивый','разговорчивый','дотошный','ироничный','замкнутый'];
const pickFirst=['Сначала по порядку.','Только между нами.','И сколько раз повторять?','Да вы присядьте.','Запишите дословно.','Вас это удивит.','Слушайте.'];
const lastNames='Громов Беляев Лапин Сычёв Вольский Демидов Сомов Мирный Петухов Денисов Синицын Хохлов Шариков Куликов Варламов Рощин Ушаков Панов Федотов Котов Дятлов Большаков Карцев Зотов Яшин Терехов Кравцов Горин Морозов Ванин Карасёв Тихонов Грачёв Фадеев Пушкин Белов Костин Речкин Старков Боровков Волков Тарасов Семёнов Таранин Тихий Колосов Остапов Матвеев Вадин Родин Чернов Ломов Осин Кошкин Бажин Борин Цветков Никифоров Кондратьев Васин Копылов Луговой Кольцов Снегирёв Кочетов Мухин Хитров Зубов'.split(' ');
const firstNames='Артём Иван Пётр Геннадий Павел Юрий Николай Игорь Вадим Антон Фёдор Григорий Захар Тимофей Алексей Герман Олег Сергей Семён Владимир'.split(' ');
const districtsOf=city.map(o=>districtOrder.indexOf(o.district));
const roles='архивист фотограф диспетчер товаровед корректор счетовод смотритель регистратор экспедитор приёмщик контролёр староста'.split(' ');
const townNames=new Set(city.map(o=>o.name)),freeLots=city.slice(378).sort((a,b)=>a.id*311%1021-b.id*311%1021);
function property(name,role){
 const o=freeLots.pop();if(!o)throw Error('Недостаточно адресов');
 if(townNames.has(name))name+=' · '+districts[o.district];townNames.add(name);o.name=name;o.purpose=role;return o
}
const sig=str=>Array.from(str).reduce((a,c)=>(a*31+c.charCodeAt(0))%100003,21);
const indexName=(name,role,face=null)=>({name,role,face,style:sig(name)%7});
const findScene=(r,id)=>r.places.findIndex(p=>p.site.id===id);
const placeBy=i=>c.places[i].site;
const baseTotals=cases.map(r=>r.places.flatMap(p=>p[4]).length);
cases.forEach((r,n)=>{
 r.people=[];r.facts=[];r.charges=[];r.profiles=[];r.sources=[];
 r.places.forEach((p,i)=>{p.site=city[caseAddress(n,i)];p.actors=[];p.routes=[];if(p[5]){const w=p[5];const person=indexName(w[1],w[2],w[0]);person.home=p.site;person.base=w;person.at=i;r.people.push(person);p.actors.push(i)}});
});
function addSite(r,o,desc){
 const p=[o.name,0,0,desc,[]];p.site=o;p.actors=[];p.routes=[];return r.places.push(p)-1
}
const sourceOf=(r,id)=>r.places.findIndex(p=>p[4].some(d=>d[0]===id));
function addProof(r,name,body,combos,actor,decision){
 const ix=r.facts.length;r.facts.push({name,body,combos,actor,decision});return ix
}
const typeTable=['Осмотр','Письмо','Телефонограмма','Выписка','Чек','Маршрутный лист','Дневник','Отпечатки','Снимок','Заключение врача','Расписка','Газетная вырезка','План','Договор','Негатив','Завещание','Билет','Телеграмма','Кодограмма','Журнал посещений'];
function recordType(t,otherwise='Протокол осмотра'){
 const rules=[/фот|сним|кадр/i,/телефон|звон|вызов|коммутатор/i,/банк|вклад|перевод|счёт/i,/касс|руб|чек|квитанц/i,/билет|проезд/i,/договор|подряд/i,/маршрут|рейс|путев/i,/отпечат|ладон/i,/врач|медицин|рентген|больниц|гипс/i,/газет|тираж|номер.*вестник/i,/завещ/i,/дневник/i,/негатив/i,/план |схема/i,/телеграм/i,/письмо|конверт/i,/журнал|табел/i,/шифр|код /i];
 let k=rules.findIndex(e=>e.test(t.toLowerCase()));return k<0?otherwise:typeTable[[8,2,3,4,16,13,5,7,9,11,15,6,14,12,17,1,19,18][k]]
}
function installFile(raw){
 let [h,...lines]=raw.trim().split(/\r?\n/).map(x=>x.split(x.startsWith('+')?'/':'|'));
 let [no,g,culprit,keys]=h;const n=+no-1,r=cases[n];g=+g;if(!r||!keys)throw Error('Неверное досье '+no);
 r.grade=g;r.level=grades[g];r.time=durations[g];r.primary=+culprit;r.original=r.quiz.slice();r.keyMap={};
 r.links.forEach(([a,b,title,body],j)=>{
 const id=addProof(r,title,body,[[a,b]],null,'факт');r.keyMap[j]=id;
 const left=sourceOf(r,a),right=sourceOf(r,b);
 r.places[left].routes.push(right);r.places[right].routes.push(left)
 });
 function actor(i,o){let k=r.people.push(o)-1;o.at=i;o.home=r.places[i].site;r.places[i].actors.push(k);return k}
 function record(i,k,t,text,sub){r.places[i][4].push([k,t,sub||recordType(text),text])}
 function join(a,b){if(a!==b&&!r.places[a].routes.includes(b))r.places[a].routes.push(b)}
 const extra=lines.filter(x=>x[0].startsWith('+')),rows=lines.filter(x=>!x[0].startsWith('?')&&!x[0].startsWith('+'));
 rows.forEach(([line],j)=>{
 const [who,bio,motive,claim,venue,verifier,trace,reply,truth,independent]=line.split('/');
 if(!truth||!reply)throw Error(no+' · '+line);
 const isCore=/^[0-3]$/.test(who),name=isCore?r.people[+who].name:who;
 const la=g===0?(isCore?+who:((j+2)%4)):addSite(r,property('Дом семьи '+name.split(' ').at(-1),'Жилой дом'),'Под почтовыми ящиками лежат старые газеты. На одном из звонков выцветшая полоска бумаги с фамилией «'+name.split(' ').at(-1)+'».');
 const lb=addSite(r,property(venue,'Место работы · '+verifier),'В книге обращений есть запись по фамилии «'+name.split(' ').at(-1)+'». Дежурный предлагает поднять документы смены.');
 const whoId=isCore?+who:actor(la,indexName(name,bio.split(',')[0]));
 const person=r.people[whoId];if(isCore&&la!==whoId)r.places[la].actors.push(whoId);
 const v=actor(lb,indexName(verifier,'Свидетель · '+venue));
 const a='m'+j,b='v'+j,z='z'+j;
 let atTrace=g===0?lb:la;
 record(atTrace,a,recordType(trace)+' · '+name.split(' ').at(-1),trace);
 if(g>0||j===+culprit&&baseTotals[n]<13)record(lb,b,recordType(independent||reply,'Протокол сверки')+' · '+venue,independent||reply,independent?null:'Подписанное объяснение');
 if(g>=2)record((j+2)%8,z,'Заявление · '+verifier,reply,'Дословная запись разговора');
 let sec=sourceOf(r,b)>=0?b:'t'+v+'a';
 const detail={whoId,v,la,lb,a,b:sec,z,bio,motive,claim,trace,truth,reply,independent,venue,j};
 r.profiles.push(detail);person.sus=detail;r.people[v].confirm=detail;
 let fk=addProof(r,'Проверка · '+name,truth,[[a,sec],['t'+whoId+'a','t'+v+'a',a],['t'+whoId+'c',a],...(g>=2?[[z,a]]:[])],whoId,j===+culprit?'причастность':'алиби');
 r.keyMap['s'+j]=fk;
 if(g>=1)detail.alibi=addProof(r,'Показания · '+verifier,reply,[['t'+whoId+'a','t'+v+'a'],['t'+whoId+'a',sec],...(g>=2?[[z,'t'+whoId+'a']]:[])],whoId,'сверка');
 join(j%8,la);join((j+4)%8,lb);join(la,lb);join(lb,la);join(la,(j+2)%8);
 if(isCore){join(whoId,la);join(la,whoId)}
 });
 extra.forEach(([loc,person,talk,paper,part],j)=>{
 const site=addSite(r,property(loc.slice(1),'Учреждение · '+person),'Здесь принимают заявления и хранят подлинники. Вход со двора, под вывеской «'+loc.slice(1)+'».');
 const p=actor(site,indexName(person,'Очевидец · '+loc.slice(1)));
 const key='b'+j;record(site,key,recordType(paper,'Архивная справка')+' · '+loc.slice(1),paper);
 r.people[p].extra={talk,paper,key};let combos=[[key,'t'+p+'a']];if(part){record((j+5)%8,'x'+j,recordType(part)+' · '+person,part);combos.push([key,'x'+j])}
 r.keyMap[key]=addProof(r,loc.slice(1)+' · '+person,talk,combos,null,'наблюдение');
 join(j%8,site);join(r.profiles[j%rows.length].lb,site);join(site,(j+3)%8)
 });
 for(let i=0;i<4;i++){join(i,(i+1)%4);join(i,i+4);join(i+4,(i+2)%4)}
 r.people.slice(0,4).forEach((w,i)=>{
 let tag=w.base[3][2][2];let link=r.facts.slice(0,4).find(x=>x.combos[0].includes(tag));
 if(link)link.combos.push(['t'+i+'o2',link.combos[0].find(k=>k!==tag)]);
 });
 r.charges=r.original.map(([q,options,answer],i)=>({q,options,answer,fact:r.keyMap[keys[i]]}));
 for(const [prompt,correct,...opts] of lines.filter(l=>l[0].startsWith('?'))){
 let key=opts.pop(),ix=(sig(prompt)+n)%(opts.length+1);opts.splice(ix,0,correct);r.charges.push({q:prompt.slice(1),options:opts,answer:ix,fact:r.keyMap[key]})
 }
 r.places.forEach((p,i)=>{p.routes=[...new Set(p.routes)].filter(k=>k!==i);if(!p.routes.length)join(i,0)});
 for(let j=0;j<4;j++){
  const f=r.facts[j],pair=f.combos[0],x=sourceOf(r,pair[0]),y=sourceOf(r,pair[1]);
  if(x>=0&&x<4&&y>=0)f.combos.push(['t'+x+'o0',pair[1],'t'+x+'o1']);
 }
 const [question,motive,notMotive,time,notTime,assist,notAssist,timeKey,assistKey,lie]=findingsText[n];
 r.accusation=question;
 const f=r.profiles[+culprit],liar=r.profiles[+lie];
 const truthKey='s'+culprit,lieKey='s'+lie;
 const prepare=(q,yes,no,key)=>{let answer=sig(q+yes)%2;return {q,options:answer?[no,yes]:[yes,no],answer,fact:r.keyMap[key]}};
 r.issues=[prepare('Мотив или цель',motive,notMotive,truthKey),prepare('Время и последовательность',time,notTime,timeKey),prepare('Соучастие и действия других лиц',assist,notAssist,assistKey),prepare('Что выяснилось при проверке слов · '+r.people[liar.whoId].name,liar.truth,liar.claim,lieKey)];
 weave(r,n);finalQuestions(r,n);r.filesReady=true;
}
folios.trim().split('#').slice(1).forEach(installFile);
cases[11].people[0].name='Неизвестный пациент';
cases[11].places[0][3]='Больничный коридор пахнет камфорой. В графах имени и фамилии стоят прочерки.';
cases[11].charges[0].options=['Тимофей Ларин','Семён Кукса','Тимур Ладин','Павел Лучин'];
const civicLedger=city.map(o=>[]);
for(let r of cases)for(const p of r.places)for(let k of p.actors)civicLedger[p.site.id].push(r.people[k]);
const terrain=city.map(o=>{
 let d=districtsOf[o.id],i=o.index;
 let info=civicLedger[o.id],name=firstNames[Math.floor(o.id/lastNames.length)]+' '+lastNames[o.id%lastNames.length];
 let kind=o.purpose||(/дом |пансион|общежитие/i.test(o.name.toLowerCase())?'Жильё и приём посетителей':/склад|ремонт|цех|завод/.test(o.name.toLowerCase())?'Ремесло и производство':/кафе|чайная|ресторан|булочная/.test(o.name.toLowerCase())?'Общественное питание':/киоск|лавка|магазин|рынок/.test(o.name.toLowerCase())?'Торговля':'Городская служба · '+o.name);
 o.use=kind;o.resident=indexName(name,roles[o.id%roles.length]);o.street=namesOfStreets[o.district];o.roster=[...info,o.resident];o.indexText=[o.name,o.address,o.phone,districts[o.district],...o.roster.map(w=>w.name)].join(' ').toLowerCase().replaceAll('ё','е');
 const lot=surveyLot(o);o.building=lot.type.name;
 o.indexText+=' '+o.building.toLowerCase().replaceAll('ё','е');
 if(o.id>=378&&o.purpose)o.text=localFlavour[(o.index*3+d)%16]+' '+textures[(d+o.id)%8];
 return lot
});

// Neighbours are determined from the surveyed positions, not the order of the address book.
for(const p of terrain){
 const o=city[p.id],near=terrain.filter(q=>q.id!==p.id&&city[q.id].district===o.district).sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-(b.x-p.x)**2-(b.z-p.z)**2);
 o.next=near[0].id;o.corner=near[3].id;
 const q=near[0],dir=Math.atan2(q.z-p.z,q.x-p.x);
 o.orientation=['к востоку','к юго-востоку','к югу','к юго-западу','к западу','к северо-западу','к северу','к северо-востоку'][(Math.round(dir*4/Math.PI)+8)%8];
 if(o.id>=108)o.text+=' На фасаде табличка «'+o.address+'». Ближайший ориентир '+o.orientation+' — '+city[o.next].name+'.'
}
