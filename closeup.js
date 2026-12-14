'use strict';
// Extra geometry is rebuilt for the immediate neighbourhood only.
function streetDetail(T,scene,materials){
 const {cube,cyl,mat,lit}=materials, signPlane=new T.PlaneGeometry(1,1);
 const g=new T.Group();scene.add(g);
 const signs=new Map(),tmp=new T.Object3D(),color=new T.Color();
 function sign(o,w){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;
  const c=cv.getContext('2d'),desc=o.name.replace('Дом семьи ','Дом ').toUpperCase();
  c.fillStyle=['#773321','#1a3838','#242c32','#773f2e'][o.id%4];c.fillRect(0,0,512,96);
  c.strokeStyle='#d2b279';c.lineWidth=4;c.strokeRect(5,5,502,86);
  c.font='bold 54px Arial';c.fillStyle='#ffebbb';c.textAlign='center';c.textBaseline='middle';c.fillText(desc,256,51,476);
  const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(signPlane,new T.MeshBasicMaterial({map:texture}));
  plate.scale.set(w,Math.max(.39,w*.19),1);return plate
 }
 let region='',paint,localGround;
 function populate(f){
  g.visible=f.m>=9;if(!g.visible)return;
  const x=Math.round(cam.x/28)*28,z=Math.round(cam.z/28)*28;
  if(region===x+'/'+z)return;
  // Keep the existing neighbourhood during a gesture. A settled camera
  // builds one detailed ground texture instead of one per crossed block.
  if(f.inMotion)return true;
  region=x+'/'+z;
  for(let m of g.children){if(m.isInstancedMesh)m.dispose();if(m===localGround){m.geometry.dispose();m.material.map.dispose();m.material.dispose()}}
  g.clear();
  const batches=new Map(),size=196;
  let cv=paintLand({x:x-size/2,z:z-size/2,w:size,h:size},innerWidth<600?9:14);
  let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  let floor=new T.PlaneGeometry(size,size,67,67);floor.rotateX(-Math.PI/2);floor.translate(x,0,z);
  const pos=floor.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,altitude(pos.getX(i),pos.getZ(i))+.049);
  paint=new T.MeshBasicMaterial({map:tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  localGround=new T.Mesh(floor,paint);g.add(localGround);
  const keep=new Set();
  for(let p of terrain){
   if(Math.abs(p.x-x)>82||Math.abs(p.z-z)>82)continue;
   const {w,l,h,a,ground:y,type,id}=p,{feature:k,n}=type,C=Math.cos(a),S=Math.sin(a),b=l/2;
   const block=Math.floor(x/36)+'/'+Math.floor(z/36);
   const X=(u,v)=>p.x+u*C-v*S,Z=(u,v)=>p.z+u*S+v*C;
   function part(u,t,v,W,H,D,col,shape=cube,material=mat,ang=0){
    const key=shape.id+':'+material.id+':'+block;if(!batches.has(key))batches.set(key,{shape,material,items:[]});
    tmp.position.set(X(u,v),y+t,Z(u,v));tmp.rotation.set(0,-a-ang,0);tmp.scale.set(W,H,D);tmp.updateMatrix();
    batches.get(key).items.push([tmp.matrix.clone(),col])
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
    let W=Math.min(4.24,w*.88),value=signs.get(id);if(!value){value=sign(city[id],W);signs.set(id,value)}keep.add(id);
    let pos=b+offset;value.position.set(X(0,pos),y+(k==='station'?2.31:k==='hospital'||k==='clinic'?2.68:Math.min(h+.35,2.14)),Z(0,pos));value.rotation.y=-a;g.add(value);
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
  for(let [id,m] of signs)if(!keep.has(id)){m.material.map.dispose();m.material.dispose();signs.delete(id)}
  for(let {shape,material,items} of batches.values()){
   const m=new T.InstancedMesh(shape,material,items.length);items.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.set(col))});g.add(m)
  }
 }
 return (f,earth)=>{const pending=populate(f);if(paint)paint.color.copy(earth.color);return !!pending}
}
