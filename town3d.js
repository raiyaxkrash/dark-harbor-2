'use strict';
let labelsOn=true,flat=false,orbit=0,tilt=54,planFocus=false,relief,cam={x:centreX,z:centreZ,power:1},hover=-1,aim=-1,currentScale=1,cityRAF,panRAF;
const districtCentre=d=>({x:survey.centers[d][0],z:survey.centers[d][1]});
const legal=(n,a,b)=>Math.max(a,Math.min(n,b));
const darkness=()=>{const t=clockTime()%1440/60;return legal(Math.max((t-16.5)/3.7,(8-t)/2.75),0,1)};
const mapStops=['Город','Район','Улица','Дом'];
function frame(){
 const viewport=document.querySelector('.viewport');if(!viewport)return null;
 const w=viewport.clientWidth,h=viewport.clientHeight,ang=flat?0:orbit*Math.PI/180,el=flat?Math.PI/2:tilt*Math.PI/180;
 const co=Math.cos(ang),si=Math.sin(ang),ce=Math.cos(el),se=Math.sin(el),m=cam.power*Math.min(w/659,h/(flat?525:439));currentScale=m;
 const xy=(x,z,y=0)=>[w/2+((x-cam.x)*co-(z-cam.z)*si)*m,h/2+(((x-cam.x)*si+(z-cam.z)*co)*se-y*ce)*m];
 const world=(x,y)=>[cam.x+(x-w/2)*co/m+(y-h/2)*si/m/se,cam.z-(x-w/2)*si/m+(y-h/2)*co/m/se];
 const level=cam.power<=1.72?0:m<6.45?1:m<18.5?2:3;
 return {viewport,w,h,ang,el,co,si,ce,se,m,xy,world,level}
}
// The 2D base moves as a single layer. Street labels and vehicles remain
// at native resolution while the player pans or pinches.
function planBase(f,dpr){
 const {w,h,m,viewport}=f,night=darkness();
 let base=viewport.querySelector('.plan-base');
 if(!base){
  base=document.createElement('canvas');base.className='plan-base';
  base.style.cssText='position:absolute;top:0;left:0;pointer-events:none;transform-origin:0 0';
  viewport.prepend(base)
 }
 const b=base.cache;
 if(b&&b.w===w&&b.h===h&&b.dpr===dpr&&b.night===night&&(b.m>3)===(m>3)){
  const scale=m/b.m,x=w/2-b.width*scale/2+(b.x-cam.x)*m,y=h/2-b.height*scale/2+(b.z-cam.z)*m;
  if((scale===1||(f.inMotion&&scale>.8&&scale<1.24))&&x<=0&&y<=0&&x+b.width*scale>=w&&y+b.height*scale>=h){
   base.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';return
  }
 }
 const padX=Math.min(192,Math.ceil(w*.3)),padY=Math.min(152,Math.ceil(h*.22));
 const width=w+2*padX,height=h+2*padY;
 if(base.width!==Math.round(width*dpr)||base.height!==Math.round(height*dpr)){
  base.width=Math.round(width*dpr);base.height=Math.round(height*dpr)
 }
 base.style.width=width+'px';base.style.height=height+'px';
 base.style.transform='translate3d('+(-padX)+'px,'+(-padY)+'px,0)';
 const bg=base.getContext('2d');bg.setTransform(dpr,0,0,dpr,0,0);
 const xy=(x,z)=>[width/2+(x-cam.x)*m,height/2+(z-cam.z)*m];
 paintPlan(bg,{w:width,h:height,m,xy});
 base.cache={w,h,width,height,dpr,night,x:cam.x,z:cam.z,m}
}
function paintPlan(g,f){
 const {w,h,m,xy}=f,cv=paintLand(),[x,z]=xy(mapBox.x,mapBox.z);
 g.fillStyle='#132e36';g.fillRect(0,0,w,h);g.drawImage(cv,x,z,mapBox.w*m,mapBox.h*m);
 for(let [u,v,t] of survey.trees){if(Math.abs(u-cam.x)*m>w/2+5||Math.abs(v-cam.z)*m>h/2+5)continue;let [a,b]=xy(u,v);if(a<0||b<0||a>w||b>h)continue;g.fillStyle=t>1?'#354731':'#2e4033';g.beginPath();g.arc(a,b,t*m*1.35,0,6.284);g.fill()}
 for(let p of terrain){
 const [x,z]=xy(p.x,p.z);if(x<-6*m||z<-6*m||x>w+6*m||z>h+6*m)continue;
 g.save();g.translate(x,z);g.rotate(p.a);let u=p.w*m,v=p.l*m;
 g.fillStyle='#282723';g.fillRect(-u*.47,-v*.48,u,v);
 g.fillStyle='#'+p.type.wall.toString(16).padStart(6,'0');
 g.fillRect(-u/2,-v/2,u,v);g.strokeStyle='#352b24';g.lineWidth=.135*m;g.strokeRect(-u/2,-v/2,u,v);
 if(m>3){g.fillStyle='#3d281842';g.fillRect(-u/2,0,u,v*.5);g.fillStyle='#d5bc8e';g.fillRect(-m*.6,v*.5,1.2*m,.5*m)}
 g.restore()
 }
 g.fillStyle='rgba(12,21,26,'+(.074+darkness()*.32)+')';g.fillRect(0,0,w,h)
}
// One simulation clock across map rebuilds, camera gestures and both projections.
let trafficPaused=false,trafficSeconds=0,trafficLast=0,trafficDraw,trafficView;
try{trafficPaused=localStorage.getItem('harbor-traffic')==='paused'}catch{}
function toggleTraffic(){
 trafficPaused=!trafficPaused;
 try{localStorage.setItem('harbor-traffic',trafficPaused?'paused':'running')}catch{}
 scheduleTraffic()
}
function scheduleTraffic(){
 if(trafficPaused||document.hidden||dlg.open||mode!=='map'||!trafficView?.isConnected){
  cancelAnimationFrame(cityRAF);cityRAF=0;trafficLast=0;return
 }
 if(!cityRAF)cityRAF=requestAnimationFrame(advanceTraffic)
}
function advanceTraffic(now){
 cityRAF=0;scheduleTraffic();
 if(!cityRAF)return;
 if(!trafficLast){trafficLast=now;return}
 const dt=now-trafficLast;
 if(dt<(trafficView.clientWidth<600?1000/24:1000/30)-1)return;
 trafficLast=now;trafficSeconds+=Math.min(dt,250)/1000;
 // A camera frame already includes live traffic. Avoid a second full-screen
 // composite in the same display interval, without stopping the clock.
 if(now-lastGesture>32)trafficDraw(trafficSeconds)
}
document.addEventListener('visibilitychange',scheduleTraffic);
document.getElementById('dialog').addEventListener('close',scheduleTraffic);
function planTraffic(f,dpr){
 const {w,h,m,viewport,xy}=f;
 let canvas=viewport.querySelector('.traffic');
 if(!canvas){
  canvas=document.createElement('canvas');canvas.className='traffic';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  viewport.prepend(canvas)
 }
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 }
 const g=canvas.getContext('2d');
 function draw(x,z,a,c,bus,train){
  let [u,v]=xy(x,z);
  if(u<-4*m||v<-4*m||u>w+4*m||v>h+4*m)return;
  const L=Math.max(2.6,(train?6.85:bus?4.89:2.17)*m),D=Math.max(1.45,(train?2.16:bus?1.38:1.04)*m);
  g.save();g.translate(u,v);g.rotate(a);
  g.fillStyle='#242323';g.fillRect(-L*.5,-D*.5,L+1,D+1);
  g.fillStyle='#'+c.toString(16).padStart(6,'0');g.fillRect(-L*.5,-D*.5,L,D);
  if(m>2){g.fillStyle='#25363a';g.fillRect(-L*.32,-D*.43,L*.61,D*.86);g.fillStyle='#b9a884';g.fillRect(-L*.23,-D*.4,L*.4,D*.8)}
  g.fillStyle='#ffe098';g.fillRect(L*.4,-D*.4,Math.max(1,L*.09),D*.8);g.restore()
 }
 return t=>{g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);roadTraffic(t,draw)}
}
let finishView,lastGesture=-Infinity,wheelRAF=0;
function stopWheel(){cancelAnimationFrame(wheelRAF);wheelRAF=0}
const labelWidths=new Map();
document.fonts.ready.then(()=>{labelWidths.clear()});
function plot(inMotion=false){
 const f=frame();if(!f||!f.w||!f.h)return;
 f.inMotion=inMotion;
 if(inMotion)lastGesture=performance.now();
 clearTimeout(finishView);
 if(inMotion)finishView=setTimeout(()=>{if(f.viewport.isConnected&&mode==='map')plot()},125);
 let {viewport,w,h,m,xy,level}=f,layer=viewport.querySelector('.plan'),dpr=Math.min(devicePixelRatio,2);
 if(!flat){try{relief??=buildRelief();relief.render(f)}catch(err){console.warn('2D',err.message);flat=true;showMap();return}}
 else viewport.querySelector('.relief')?.remove();
 if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr)}
 let g=layer.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 if(flat){
  planBase(f,dpr);
  const p=terrain[hover>=0?hover:aim];
  if(p){
   const [x,y]=xy(p.x,p.z);g.save();g.translate(x,y);g.rotate(p.a);g.fillStyle='#eaa44fcc';
   g.fillRect(-p.w*m/2,-p.l*m/2,p.w*m,p.l*m);g.restore()
  }
  trafficDraw=planTraffic(f,dpr);trafficDraw(trafficSeconds)
 }else trafficDraw=relief.animate;
 trafficView=viewport;scheduleTraffic();
 layer.hits=[];let occupied=[],bounds=viewport.getBoundingClientRect();
 const stage=viewport.querySelector('.map-stage');if(stage&&stage.textContent!==mapStops[level])stage.textContent=mapStops[level];
 const current=viewport.querySelector('.focus-address');if(current){
  const hide=aim<0||level!==3;if(current.hidden!==hide)current.hidden=hide;
  if(!hide&&current.dataset.do!=='city:'+aim){current.dataset.do='city:'+aim;current.textContent='Войти · '+city[aim].name}
 }
 for(let el of viewport.querySelectorAll('.atlas-group,.watch,.zooms,.view-controls,.mobile-list,.map-stage,.focus-address')){
 let r=el.getBoundingClientRect();if(r.width)occupied.push([r.left-bounds.left,r.top-bounds.top,r.width,r.height])
 }
 const fits=(x,y,W,H,p=3)=>x>3&&y>3&&x+W<w-3&&y+H<h-3&&!occupied.some(([a,b,c,d])=>a+c+p>x&&x+W+p>a&&b+d+p>y&&y+H+p>b);
 function label(text,x,y,font,color,bg,key,flex=false,bold=500){
  const style=bold+' '+font+'px Golos,Arial',id=style+' '+text;
  let length=labelWidths.get(id);
  if(length===undefined){
   g.font=style;length=g.measureText(text).width;
   if(labelWidths.size>=3000)labelWidths.clear();labelWidths.set(id,length)
  }
  const width=length+(key?.startsWith('d')?17:12),height=font+(key?.startsWith('d')?12:8);
  let u=x-width/2,v=y-height/2;
  for(let [dx,dy] of flex?[[0,0],[0,-height-4],[0,height+4],[width*.31,4],[-width*.31,4],[0,height*2+8],[0,-height*2-8]]:[[0,0]]){
   let a=legal(u+dx,4,w-width-4),b=v+dy;if(!fits(a,b,width,height))continue;
   if(!flex&&Math.abs(a-u)>3)continue;
   if(flex&&Math.abs(dy)>18){g.beginPath();g.moveTo(x,y);g.lineTo(a+width/2,b+height/2);g.strokeStyle='#e7c787cc';g.lineWidth=1;g.stroke()}
   g.fillStyle=bg;g.strokeStyle='#dfbb798c';g.lineWidth=.82;g.beginPath();g.roundRect(a,b,width,height,3);g.fill();g.stroke();
   g.font=style;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,a+width/2,b+height/2+.5);occupied.push([a,b,width,height]);if(key)layer.hits.push([a,b,width,height,key]);return true
  }
  return false
 }
 const pin=(p,v=p.top)=>xy(p.x,p.z,flat?0:p.ground+v);
 const visible=[];
 if(labelsOn&&(level||w>=560))for(const p of terrain){
  if(!level&&(city[p.id].index>=25||![19,40,16,14,47,42,22,12].includes(p.type.i)))continue;
  const dx=p.x-cam.x,dz=p.z-cam.z;
  if(Math.abs(dx*f.co-dz*f.si)>w/(2*m)+6)continue;
  if(Math.abs((dx*f.si+dz*f.co)*f.se-(flat?0:p.ground+p.top)*f.ce)>h/(2*m)+9)continue;
  visible.push(p)
 }
 if(labelsOn&&aim>=0){
 let p=terrain[aim],[x,y]=pin(p);if(x>=0&&x<w&&y>=0&&y<h)label('◆ '+city[p.id].name+(level===3?' · № '+(city[p.id].index+1):''),x,y-(level===3?19:13),12,'#201711','#f1c07e','h'+p.id,true,700)
 }
 viewport.classList.toggle('wholeCity',level===0);
 if(level===3&&aim>=0){
 const p=terrain[aim],[x,y]=pin(p,0),[,v]=pin(p);
 occupied.push([x-p.r*m,v,p.r*2*m,y-v+m*p.l*.48])
 }
 if(!labelsOn){/* Unlabelled exploration retains hit testing. */}
 else if(level===0){
 if(w<640&&h>w*1.2){
  let top=h/2-(centreZ-mapBox.z)*f.se*m,bottom=h/2+(mapBox.z+mapBox.h-centreZ)*f.se*m;
  let fog=(y,dy,col)=>{const a=g.createLinearGradient(0,y,0,y+dy);a.addColorStop(0,col);a.addColorStop(1,'#15212600');g.fillStyle=col;g.fillRect(0,dy>0?0:y,w,dy>0?y:h-y);g.fillStyle=a;g.fillRect(0,y,w,dy)};
  fog(top+2,Math.min(106,w*.25),'#121d20');fog(bottom-1,-70,'#11212a');
  function title(text,y,size,col){g.font='600 '+size+'px Oswald,Arial';g.textAlign='center';g.fillStyle=col;g.fillText(text,w/2,y)}
  if(top>130){title('С Е В Е Р И Н С К',top-6,21,'#e1c298');title('ГОРОДСКОЙ ПЛАН   /   1996',top+13,11,'#aa9c83')}
  if(bottom<h-98){title('С Е В Е Р Н Ы Й    З А Л И В',bottom-24,12,'#b3baba');title('16 районов    ◆    1 024 адреса',bottom+17,14,'#dbc69c')}
 }
 for(let i=0;i<16;i++){let {x,z}=districtCentre(i),[u,v]=xy(x,z,altitude(x,z)+3);
 label(w<560?['Вокзал','Театр','Северный','Заводской','Канал','Гавань','Мельницы','Коса','Слобода','Литейный','Мыс','Заозерье','Нагорный','Рынок','Остров','Южный мол'][i]:districts[i],u,v,w<560?9:legal(m*8.6,11,14),'#ffe3ae','#171714ec','d'+i,true,650)}
 if(w>=560)for(let p of visible){
 let [x,y]=pin(p);label(({19:'Вокзал',40:'Маяк',16:'Театр',14:'Больница',47:'Часы',42:'Собор',22:'Комбинат',12:'Отель'})[p.type.i],x,y-12,10,'#ffe2a4','#463125cf','h'+p.id,false,500)}
 }else{
 let wards=districts.map((_,i)=>({i,...districtCentre(i)})).sort((a,b)=>Math.hypot(a.x-cam.x,a.z-cam.z)-Math.hypot(b.x-cam.x,b.z-cam.z));
 if(level===1){
 for(let {i,x,z} of wards){let [u,v]=xy(x,z,altitude(x,z)+3);if(u>0&&u<w)label(districts[i],u,v,14,'#ffd9a1','#17140fec','d'+i,true,650)}
 }
 let active=new Set(),focus=hover>=0?hover:aim;
 visible.sort((p,q)=>(p.id===focus?-1:q.id===focus?1:(p.x-cam.x)**2+(p.z-cam.z)**2-(q.x-cam.x)**2-(q.z-cam.z)**2));
 for(let p of visible){
 let d=city[p.id].district;if(active.has(d))continue;
 let [u,v]=pin(p,-.4);if(label(namesOfStreets[d].toUpperCase(),u,v+Math.min(3*m,66),level===1?10:12,'#ffe9bd','#4b3b29dc',null,false,600))active.add(d)
 }
 for(let p of visible){
 let o=city[p.id],[x,y]=pin(p,p.h+.61),on=p.id===focus;
 if(level===1){if((o.index<10||[16,19,40,14,42,12].includes(p.type.i))&&x>0&&x<w)label(o.name,x,y-9,11,'#edd3aa','#151616e8','h'+p.id);continue}
 if(level===3&&x>0&&x<w&&y>0&&y<h){if(p.id===aim)continue;let s=o.name.length>26?o.name.slice(0,24)+'…':o.name;
 label(s,x,y-(flat?28:Math.max(28,(p.top-p.h)*m*f.ce+15)),12,'#ffdea4','#161514e8','h'+p.id)}
 label(String(o.index+1),x,y,m>10?13:11,on?'#18120c':'#f3dbb3',on?'#ffc77a':'#171611d9','h'+p.id)
 }
 }
 let tip=viewport.querySelector('.geoTip');if(hover>=0){let o=city[hover];tip.textContent=o.name+' · '+o.address;tip.hidden=false}else if(!tip.hidden)tip.hidden=true;
 const modeButton=viewport.querySelector('[data-do="plane"]');if(modeButton&&modeButton.textContent!==(flat?'3D':'2D'))modeButton.textContent=flat?'3D':'2D'
}
function fly(x,z,power,angle=orbit,pitch=tilt){
 stopWheel();cancelAnimationFrame(panRAF);cancelAnimationFrame(flight);const start={...cam},ts=performance.now(),goal=legal(power,1,86),rot=orbit,from=tilt,delta=((angle-rot)%360+540)%360-180;
 function step(t){if(mode!=='map')return;let p=matchMedia('(prefers-reduced-motion: reduce)').matches?1:legal((t-ts)/525,0,1),k=p*p*(3-2*p);
 cam={x:start.x+(x-start.x)*k,z:start.z+(z-start.z)*k,power:start.power*Math.pow(goal/start.power,k)};orbit=rot+delta*k;tilt=from+(pitch-from)*k;plot(p<1);if(p<1)panRAF=requestAnimationFrame(step)}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)step(ts);else panRAF=requestAnimationFrame(step)
}
function cameraForLot(p){
 for(let tilt of [36,47,58,68,76])for(let turn of [18,-21,0]){
  let angle=-p.a*180/Math.PI+turn,co=Math.cos(angle*Math.PI/180),si=Math.sin(angle*Math.PI/180),cot=1/Math.tan(tilt*Math.PI/180);
  let ray={world:(x,height)=>[p.x-si*height*cot,p.z-co*height*cot],si,co,ce:cot,se:1,m:0};
  if([.23,.7,.98].every(k=>buildingAt(ray,0,p.ground+p.h*k)===p.id))return {angle,tilt}
 }
 return {angle:-p.a*180/Math.PI,tilt:77}
}
function focusLot(id,zoom=true){
 let p=terrain[id],f=frame();if(!p||!f)return;
 aim=id;hover=-1;let {angle,tilt}=flat?{angle:0,tilt:90}:cameraForLot(p);
 const up=(flat?0:p.ground+p.top*.49)/Math.tan(tilt*Math.PI/180);
 let scale=Math.min(39,Math.max(19,Math.min(f.w/13.7,f.h/(p.top+8))));
 fly(p.x-up*Math.sin(angle*Math.PI/180),p.z-up*Math.cos(angle*Math.PI/180),zoom?scale/f.m*cam.power:cam.power,angle,flat?54:tilt)
}
function locate(id){closeModal();focusLot(id)}
function districtZoom(i){closeModal();hover=aim=-1;let p=districtCentre(i),f=frame();fly(p.x,p.z-(flat?0:altitude(p.x,p.z)*.72),legal(Math.min(f.w/133,f.h/107),2.6,5.48)/f.m*cam.power,0,54)}
function zoomMap(dir){
 const f=frame();let values=[1,legal(Math.min(f.w/133,f.h/107),2.6,5.48)/f.m*cam.power,10.6/f.m*cam.power,Math.min(36,Math.max(21,f.w/18))/f.m*cam.power];
 let level=legal(f.level+dir,0,3);
 if(level===0){aim=hover=-1;fly(centreX,centreZ,1,0,54)}
 else if(level===3&&dir>0){
 if(f.level===3)return fly(cam.x,cam.z,cam.power*1.4);
 const p=terrain.reduce((a,b)=>{let dist=p=>{let [x,y]=f.xy(p.x,p.z,flat?0:p.ground+p.top/2);return Math.hypot(x-f.w/2,y-f.h/2)};return dist(a)<dist(b)?a:b});focusLot(p.id)
 }else fly(cam.x,cam.z,values[level])
}
function buildingAt(f,x,y){
 // Intersect the pointer ray with oriented house volumes, nearest facade first.
 const [u,v]=f.world(x,y),cot=f.ce/f.se,dx=f.si*cot,dz=f.co*cot;
 let best=-1,highest=-Infinity,near=-1,dist=Infinity;
 for(let p of terrain){
 let X=u-p.x,Z=v-p.z,H=flat?0:p.ground+p.top;
 if(Math.abs(X)>6+Math.abs(dx*H)||Math.abs(Z)>6+Math.abs(dz*H))continue;
 let c=Math.cos(p.a),s=Math.sin(p.a),lo=flat?0:p.ground,hi=H;
 for(let [b,d,w] of [[X*c+Z*s,dx*c+dz*s,p.w/2+.13],[Z*c-X*s,dz*c-dx*s,p.l/2+.13]]){
 if(Math.abs(d)<1e-7){if(Math.abs(b)>w)hi=-Infinity;continue}
 let a=(-w-b)/d,r=(w-b)/d;lo=Math.max(lo,Math.min(a,r));hi=Math.min(hi,Math.max(a,r))
 }
 if(hi>=lo&&hi>highest){best=p.id;highest=hi}
 if(f.m>=3.2){let [a,b]=f.xy(p.x,p.z,flat?0:p.ground+p.h/2),q=Math.hypot(a-x,b-y);if(q<dist&&q<Math.min(19,f.m*3.2)){near=p.id;dist=q}}
 }
 return best>=0?best:near
}
function mapInput(){
 stopWheel();
 const layer=document.querySelector('.plan'),touches=new Map();
 let moved=false,last,down,scale0,anchor,active,queued=0,redraw=0;
 function invalidate(){
  if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;if(layer.isConnected)plot(true)})
 }
 function pt(e){let r=layer.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function pick(x,y){
 let hit=layer.hits.slice().reverse().find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
 if(hit)return hit[4];const f=frame();
 let id=buildingAt(f,x,y);return id<0?'':'h'+id
 }
 function middle(){let [a,b]=[...touches.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
 function distance(){let [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
 layer.onpointerdown=e=>{
 e.stopPropagation();stopWheel();cancelAnimationFrame(flight);cancelAnimationFrame(panRAF);cancelAnimationFrame(queued);touches.set(e.pointerId,pt(e));layer.setPointerCapture(e.pointerId);
 active=e.button===2||e.shiftKey;last=down=pt(e);moved=touches.size>1;
 if(moved){scale0=cam.power/Math.max(1,distance());anchor=frame().world(...middle())}
 };
 layer.onpointermove=e=>{
 const [x,y]=pt(e);
 if(!touches.has(e.pointerId)){if(e.pointerType==='touch'||wheelRAF||redraw)return;
 cancelAnimationFrame(queued);queued=requestAnimationFrame(()=>{if(!layer.isConnected)return;let h=pick(x,y),next=h.startsWith('h')?+h.slice(1):-1;layer.style.cursor=h?'pointer':'grab';if(hover!==next){hover=next;plot()}});return}
 touches.set(e.pointerId,[x,y]);
 if(touches.size>1){cam.power=legal(scale0*distance(),1,86);let [u,v]=frame().world(...middle());cam.x=legal(cam.x+anchor[0]-u,-5,635);cam.z=legal(cam.z+anchor[1]-v,-5,506);moved=true;invalidate();return}
 if(!moved&&Math.hypot(x-down[0],y-down[1])<5)return;moved=true;hover=-1;
 if(active&&!flat){orbit+=(last[0]-x)*.31;tilt=legal(tilt+(y-last[1])*.27,31,77)}
 else{let f=frame(),a=f.world(...last),b=f.world(x,y);cam.x=legal(cam.x+a[0]-b[0],-5,635);cam.z=legal(cam.z+a[1]-b[1],-5,506)}
 last=[x,y];invalidate()
 };
 layer.onpointerup=e=>{
 if(!touches.has(e.pointerId))return;touches.delete(e.pointerId);
 if(!moved&&!active){let k=pick(...pt(e)),id=+k.slice(1);if(k.startsWith('d'))districtZoom(id);if(k.startsWith('h')){aim=id;cityVisit(id)}}
 if(touches.size){last=[...touches.values()][0];moved=true}
 };
 layer.onpointercancel=()=>{touches.clear();moved=true};
 layer.onpointerleave=()=>{cancelAnimationFrame(queued);if(hover>=0){hover=-1;plot()}};
 // Accumulate notches in logarithmic scale. A burst of wheel events
 // changes one target rather than scheduling competing camera animations.
 let wheelGoal,wheelPoint,wheelTime;
 function wheelFrame(now){
  wheelRAF=0;
  if(!layer.isConnected||mode!=='map'||dlg.open)return;
  const f=frame(),[x,y]=wheelPoint,[a,b]=f.world(x,y);
  const delta=Math.log(wheelGoal/cam.power),dt=legal(now-wheelTime,8,50);
  const snap=Math.abs(delta)<.002||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k=snap?1:1-Math.exp(-dt/38);
  const ratio=Math.exp(delta*k);
  cam.power=snap?wheelGoal:cam.power*ratio;
  cam.x=legal(a+(cam.x-a)/ratio,-5,635);cam.z=legal(b+(cam.z-b)/ratio,-5,506);
  wheelTime=now;plot(true);
  if(!snap)wheelRAF=requestAnimationFrame(wheelFrame)
 }
 layer.onwheel=e=>{
  e.preventDefault();e.stopPropagation();cancelAnimationFrame(panRAF);cancelAnimationFrame(flight);cancelAnimationFrame(queued);
  const units=e.deltaMode===1?16:e.deltaMode===2?layer.clientHeight:1;
  wheelPoint=pt(e);hover=-1;
  if(!wheelRAF){wheelTime=performance.now()-16;wheelGoal=cam.power;wheelRAF=requestAnimationFrame(wheelFrame)}
  wheelGoal=legal(wheelGoal*Math.exp(-legal(e.deltaY*units,-180,180)*.0027),1,86)
 };
 layer.oncontextmenu=e=>e.preventDefault()
}
function switchView(){const ref=frame(),sel=aim;flat=!flat;showMap();if(ref.level===3&&sel>=0)focusLot(sel);else if(ref.level===0)fly(centreX,centreZ,1,0,54)}
function viewControls(){return '<div class="view-controls">'+btn('labels','Аа','round','title="Подписи карты" aria-label="Подписи карты" aria-pressed="'+labelsOn+'"')+btn('plane',flat?'3D':'2D','round')+(!flat?btn('left','↶','round rotate')+btn('north','N','round')+btn('right','↷','round rotate')+btn('pitch','◩','round','title="Наклон"'):'')+'</div>'}
