'use strict';
// A single off-thread painter serves both the hosted and self-contained game.
// Only map data is sent, never the case files or the player's state.
function streetPainter(){
 if(!window.Worker||!window.OffscreenCanvas||!OffscreenCanvas.prototype.transferToImageBitmap)return null;
 const source=[seeded,noiseStream,paintLand].map(fn=>fn.toString()).join('\n')+`
 let survey,terrain,piers,city;
 onmessage=({data})=>{
  if(data.survey){({survey,terrain,piers,city}=data);return}
  const {box,scale,key}=data;
  const image=paintLand(box,scale,new OffscreenCanvas(1,1)).transferToImageBitmap();
  postMessage({key,box,image},[image])
 };`;
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{
  const worker=new Worker(url);
  worker.postMessage({survey,piers,terrain:terrain.map(({id,x,z,w,l,a,h,type})=>({id,x,z,w,l,a,h,type:{industrial:type.industrial}})),city:city.map(({district})=>({district}))});
  return worker
 }finally{URL.revokeObjectURL(url)}
}
function streetDetail(T,scene,{cube,mat,lit},add,renderer,redraw){
 const signPlane=new T.PlaneGeometry(1,1),plates=[],signs=new Map(),tiles=new Map();
 const details=new T.Group();scene.add(details);
 // Bake the fine geometry once into the city's existing spatial batches.
 // Returning to a block no longer allocates thousands of matrices and buffers.
 for(const p of terrain){
   const {w,l,h,a,ground:y,type,id}=p,{feature:k,n}=type,C=Math.cos(a),S=Math.sin(a),b=l/2;
   const X=(u,v)=>p.x+u*C-v*S,Z=(u,v)=>p.z+u*S+v*C;
   function part(u,t,v,W,H,D,col,shape=cube,material=mat,ang=0){
    add(X(u,v),y+t,Z(u,v),W,H,D,col,shape,a+ang,material)
   }
   let cols=Math.max(3,Math.floor(w/1.26));if(cols%2===0)cols++;
   const cream=0xcab896,ink=0x342f29,sill=0x9e927e;
   if(!['beacon','tank','wind','circus'].includes(k)){
    let W=w/cols*.57,H=Math.min(.87,h/n*.57);
    for(let j=0;j<cols;j++){
     let u=((j+.5)/cols-.5)*w;
     for(let q=0;q<n;q++){
      if(q===0&&(j===Math.floor(cols/2)||type.industrial||['shop','savings','mall','kiosk','cafe','market','tea','book','cinema','pharmacy','inn','terrace','veranda','fire','bus'].includes(k)))continue;
      let v=(q+.54)*h/n;
      part(u,v-H*.51,b+.063,W+.13,.066,.164,cream);
      part(u,v,b+.043,.042,H,.054,ink);part(u,v+.14,b+.04,W,.037,.063,ink);
     }
    }
    for(let j of [-1,1]){part(j*(w/2-.09),h/2,b+.02,.12,h,.09,sill);
     for(let q=0;q<n;q++)for(let v of [-l*.25,l*.25])part(j*(w/2+.065),(q+.54)*h/n-.33,v,.14,.08,.71,cream)}
    if(['flat','slab'].includes(type.roof)){
     part(.18*w,h+.46,-.21*l,.92,.44,.74,sill);part(.18*w,h+.69,-.21*l,1.01,.07,.82,ink);
     part(-w*.26,h+.98,-l*.13,.046,1.7,.046,ink);part(-w*.26,h+1.6,-l*.13,.89,.038,.045,ink)
    }
   }
   let front=b+(['clinic','hospital','pharmacy'].includes(k)?.55:.13);
   if(!type.industrial&&k!=='fire'){
    part(-.29,.89,front,.4,1.49,.08,0x453526);part(-.29,1.07,front+.048,.28,.59,.04,0xc09857);
    part(-.1,.69,front+.079,.052,.23,.048,0xecc591);
    part(0,.15,front+.38,1.42,.15,.69,sill);part(0,.085,front+.79,1.55,.13,.38,cream);
   }
   let offset=['bank','theatre','hall','columns','museum','academy'].includes(k)?1.06:k==='station'?1.04:k==='hospital'||k==='clinic'?1.55:.46;
   if(!['tank','wind','church','chapel','beacon','clock','circus'].includes(k)){
    const W=Math.min(4.24,w*.88),pos=b+offset;
    plates.push({id,w:W,x:X(0,pos),z:Z(0,pos),y:y+(k==='station'?2.31:k==='hospital'||k==='clinic'?2.68:Math.min(h+.35,2.14)),a});
    part(0,Math.min(h+.3,2.13),pos-.046,W,.48,.073,0x3e3022)
   }
   if(k==='station'){
    for(let j of [-1,1]){for(let q=0;q<3;q++)part(j*(1.15+1.27*q),1.26,b+.16,.17,2.53,.28,cream);
     part(j*2.35,2.61,b+.36,3.98,.19,1.04,cream);part(j*2.48,2.81,b+.36,3.8,.21,1.03,0x364e45)}
    for(let j=0;j<12;j++){let t=j*Math.PI/6;part(.52*Math.sin(t),h+.8+.52*Math.cos(t),b+.82,.045,.066,.05,ink)}
    for(let j=-4;j<=4;j++){part(.9*j,1.23,-b-1.17,.085,2.42,.084,0x544736)}
   }
   if(k==='hospital'||k==='clinic'){
    for(let j of [-1,1]){part(j*1.12,1.24,b+1.12,.1,2.5,.1,cream);part(j*.83,2.62,b+.62,1.1,.16,1.32,0xc0c9af)}
    part(0,2.65,b+.65,2.69,.13,1.57,0xe3dbc1);
   }
   if(type.industrial){
    for(let j of [-1,1]){part(.41*w*j,h*.52,b+.16,.21,h,.26,0x6a4838);part(.41*w*j,h*.79,b+.29,.37,.31,.16,0xffcb76,cube,lit)}
    for(let j=0;j<4;j++){part(w*.47-.3,j*.46+.4,-b-.59,.66,.42,.76,0x947149)}
    for(let j of [-1,1]){part(w*.46*j,.97,b+1.39,.12,1.92,.1,ink);part(w*.46*j,.76,b+1.42,.42,.51,.055,0xc18a30)}
   }
   if(id%4===0){
    part(-1,.51,b+1.52,1.64,.11,.45,0x755541);part(-1,.83,b+1.35,1.64,.48,.09,0x795b3f);
    for(let j of [-1,1])part(-1+j*.68,.28,b+1.55,.11,.48,.29,ink)
   }
   if(id%6===1||k==='hospital'){
    let u=k==='hospital'?1.87:-1.45,v=b+2.18;
    const c=k==='hospital'?0xe2dbbf:[0x804433,0xbfb698,0x4c6a69][id%3];
    part(u,.57,v,2.64,.57,1.18,c);part(u,.94,v,1.6,.47,1.09,0x273337);part(u,1.24,v,1.56,.12,1.16,c);
    for(let j of [-1,1]){part(u+.81*j,.31,v,.51,.5,1.25,0x25231f);part(u,.97,v+j*.55,.08,.47,.03,c)}
    if(k==='hospital'){part(u,1.39,v,.47,.24,.25,0x327599,cube,lit);part(u,.56,v+.61,2.46,.17,.028,0xa43024)}
   }
  }
 function sign(o,w){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;
  const c=cv.getContext('2d',{willReadFrequently:true}),desc=o.name.replace('Дом семьи ','Дом ').toUpperCase();
  c.fillStyle=['#773321','#1a3838','#242c32','#773f2e'][o.id%4];c.fillRect(0,0,512,96);
  c.strokeStyle='#d2b279';c.lineWidth=4;c.strokeRect(5,5,502,86);
  c.font='bold 54px Arial';c.fillStyle='#ffebbb';c.textAlign='center';c.textBaseline='middle';c.fillText(desc,256,51,476);
  const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(signPlane,new T.MeshBasicMaterial({map:texture}));
  plate.scale.set(w,Math.max(.39,w*.19),1);return plate
 }
 // Keep a small, reusable working set. Only one bitmap can be in flight.
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<600;
 const size=56,scale=mobile?9:14,capacity=mobile?12:16;
 let worker,waiting=false,ready=null,scheduled=0,dirty=false,paused=true;
 const wantedSigns=new Set(),tint=new T.Color();
 let wanted=new Set(),order=[],queue=[],signsPending=false;
 function release(key,mesh,cache){
  details.remove(mesh);
  if(cache===tiles){mesh.geometry.dispose();mesh.material.map.image.close()}
  mesh.material.map.dispose();mesh.material.dispose();cache.delete(key)
 }
 function trim(cache,limit,keep){
  for(const [key,mesh] of cache){
   if(cache.size<=limit)break;
   if(!keep.has(key))release(key,mesh,cache)
  }
 }
 function resume(){
  if(!scheduled&&!paused)scheduled=requestAnimationFrame(pump)
 }
 function disable(){
  worker?.terminate();worker=null;waiting=false;order=[];resume()
 }
 function start(){
  try{worker=streetPainter()}catch{worker=null}
  if(!worker)return;
  worker.onerror=disable;
  worker.onmessage=({data})=>{
   waiting=false;
   if(!wanted.has(data.key)||!details.visible){data.image.close()}
   else ready=data;
   resume()
  }
 }
 function loadTile({box,image,key}){
  const texture=new T.Texture(image);texture.colorSpace=T.SRGBColorSpace;
  texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  const floor=new T.PlaneGeometry(size,size,20,20);
  floor.rotateX(-Math.PI/2);floor.translate(box.x+size/2,0,box.z+size/2);
  const pos=floor.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,altitude(pos.getX(i),pos.getZ(i))+.049);
  const paint=new T.MeshBasicMaterial({map:texture,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  paint.color.copy(tint);
  const mesh=new T.Mesh(floor,paint);mesh.name="street-ground-"+key;
  renderer.initTexture(texture);tiles.set(key,mesh);details.add(mesh);
  trim(tiles,capacity,wanted)
 }
 function pump(){
  scheduled=0;
  if(paused||flat||mode!=='map'||document.hidden||!renderer.domElement.isConnected)return;
  if(ready){
   if(wanted.has(ready.key))loadTile(ready);else ready.image.close();
   ready=null;dirty=true
  }
  if(worker&&!waiting){
   while(order.length){
    const job=order.shift();if(tiles.has(job.key))continue;
    waiting=true;worker.postMessage(job);break
   }
  }
  // Limit text rasterisation and GPU uploads to a few signs per frame.
  const startTime=performance.now();
  for(let i=0;i<4&&queue.length&&performance.now()-startTime<2;i++){
   const p=queue.shift(),mesh=sign(city[p.id],p.w);
   mesh.name="street-sign-"+p.id;mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=-p.a;
   renderer.initTexture(mesh.material.map);signs.set(p.id,mesh);details.add(mesh);dirty=true
  }
  trim(signs,96,wantedSigns);
  if(queue.length){resume();return}
  if(dirty&&(!waiting||signsPending)){
   signsPending=false;dirty=false;redraw()
  }
 }
 function update(f,earth){
  paused=f.inMotion||f.m<9;
  details.visible=f.m>=9;
  if(!details.visible){wanted.clear();ready?.image.close();ready=null;return false}
  tint.copy(earth.color);
  for(const mesh of tiles.values())mesh.material.color.copy(tint);
  if(paused)return true;
  if(worker===undefined)start();
  const candidates=[],radius=(Math.abs(f.si)+Math.abs(f.co))*size/2;
  const marginX=radius+1,marginY=radius*f.se+7*f.ce+1;
  if(worker)for(let x=Math.floor(cam.x/size)-4;x<=Math.floor(cam.x/size)+4;x++){
   for(let z=Math.floor(cam.z/size)-4;z<=Math.floor(cam.z/size)+4;z++){
    const u=(x+.5)*size,v=(z+.5)*size,[a,b]=f.xy(u,v,altitude(u,v));
    if(Math.abs(a-f.w/2)>f.w/2+marginX*f.m||Math.abs(b-f.h/2)>f.h/2+marginY*f.m)continue;
    candidates.push({key:x+'/'+z,box:{x:x*size,z:z*size,w:size,h:size},scale,dist:(u-cam.x)**2+(v-cam.z)**2})
   }
  }
  order=candidates.sort((a,b)=>a.dist-b.dist).slice(0,capacity).filter(item=>!tiles.has(item.key));
  wanted=new Set(candidates.slice(0,capacity).map(item=>item.key));
  for(const [key,mesh] of tiles)mesh.visible=wanted.has(key);
  wantedSigns.clear();queue=[];
  for(const p of plates){
   const [u,v]=f.xy(p.x,p.z,p.y);
   if(Math.cos(p.a)*f.co-Math.sin(p.a)*f.si<=0||u<-4*f.m||v<-4*f.m||u>f.w+4*f.m||v>f.h+4*f.m)continue;
   wantedSigns.add(p.id);
   if(!signs.has(p.id))queue.push(p)
  }
  for(const [id,mesh] of signs)mesh.visible=wantedSigns.has(id);
  const dist=p=>p.id===aim?-1:(p.x-cam.x)**2+(p.z-cam.z)**2;
  queue.sort((a,b)=>dist(a)-dist(b));
  signsPending=queue.length>0;
  if(queue.length||order.length||ready||dirty)resume();
  return false
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
 return update
}
