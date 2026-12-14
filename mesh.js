'use strict';
function buildRelief(){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<600;
 renderer.setPixelRatio(Math.min(mobile?1.38:1.75,devicePixelRatio));renderer.domElement.className='relief';
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4500),sun=new T.DirectionalLight(0xffdfad,2.1),ambient=new T.HemisphereLight(0xd6e8fa,0xb7a694,1.56);
 scene.background=new T.Color(0x142a33);sun.position.set(-170,260,155);scene.add(sun,ambient);
 const cv=paintLand(),texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const surface=new T.PlaneGeometry(mapBox.w,mapBox.h,224,190);surface.rotateX(-Math.PI/2);
 surface.translate(mapBox.x+mapBox.w/2,0,mapBox.z+mapBox.h/2);
 let pos=surface.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,altitude(pos.getX(i),pos.getZ(i)));surface.computeVertexNormals();
 const earth=new T.MeshBasicMaterial({map:texture});scene.add(new T.Mesh(surface,earth));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.536,1,12),peak=new T.ConeGeometry(.707,1,4).rotateY(Math.PI/4),ball=new T.SphereGeometry(.5,9,7),crown=new T.IcosahedronGeometry(.56,0),fir=new T.ConeGeometry(.57,1,6);
 const roof=new T.BufferGeometry(),vertices=[];
 const points=[[-.5,-.5,-.5],[.5,-.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[-.5,.5,0],[.5,.5,0]];
 for(let j of [0,4,2,1,3,5,0,1,5,0,5,4,4,5,3,4,3,2,0,2,3,0,3,1])vertices.push(...points[j]);
 roof.setAttribute('position',new T.Float32BufferAttribute(vertices,3));roof.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide}),lit=new T.MeshBasicMaterial(),win=[0,1,2,3].map(()=>new T.MeshBasicMaterial()),tmp=new T.Object3D(),groups=new Map(),rand=seeded(1914),selection=[];
 const palette=new Map();
 function rgb(col){
  let value=palette.get(col);
  if(!value){value=new T.Color(col);palette.set(col,value)}
  return value
 }
 // Almost all instances are upright. Compose their transforms directly.
 function transform(x,y,z,w,h,d,ang,rx,rz){
  if(!rx&&!rz){
   const c=Math.cos(ang),s=Math.sin(ang);
   return tmp.matrix.set(c*w,0,-s*d,x, 0,h,0,y, s*w,0,c*d,z, 0,0,0,1)
  }
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,-ang,rz,'YXZ');tmp.updateMatrix();
  return tmp.matrix
 }
 let owner=-1,lod=0;
 function add(x,y,z,w,h,d,col,shape=cube,ang=0,material=mat,rx=0,rz=0){
  const key=shape.id+':'+material.id+':'+lod;
  let group=groups.get(key);
  if(!group){group={shape,material,lod,cells:new Map(),count:0};groups.set(key,group)}
  const bin=Math.floor(x/32)+64*Math.floor(z/32);
  let cell=group.cells.get(bin);
  if(!cell){
   cell={bounds:new T.Box3(),matrices:[],colors:[]};group.cells.set(bin,cell)
  }
  const matrix=transform(x,y,z,w,h,d,ang,rx,rz);
  const e=matrix.elements,lo=cell.bounds.min,hi=cell.bounds.max;
  // Conservative extents of the transformed unit shapes, including sloping roofs.
  const X=.57*(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]));
  const Y=.57*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]));
  const Z=.57*(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]));
  lo.x=Math.min(lo.x,x-X);hi.x=Math.max(hi.x,x+X);
  lo.y=Math.min(lo.y,y-Y);hi.y=Math.max(hi.y,y+Y);
  lo.z=Math.min(lo.z,z-Z);hi.z=Math.max(hi.z,z+Z);
  matrix.toArray(cell.matrices,cell.matrices.length);rgb(col).toArray(cell.colors,cell.colors.length);
  if(owner>=0)(selection[owner]??=[]).push([shape,matrix.clone()]);
  group.count++
 }
 const chimneys=[],beacons=[],mills=[];
 for(let p of terrain){
 const {x,z,w,l,a,ground:y,type,h,id,style}=p,{wall,feature:f,roof:r,n}=type;
 const C=Math.cos(a),S=Math.sin(a),front=l/2,tint=[0x724537,0x443f3a,0x344442,0x5d493b,0x775044,0x314047][style],cream=0xe0c89d,iron=0x343b3c;
 const put=(u,v,b,W,H,L,col,shape=cube,ang=0,material=mat,rx=0,rz=0)=>add(x+u*C-b*S,y+v,z+u*S+b*C,W,H,L,col,shape,a+ang,material,rx,rz);
 const column=(u,b,base,H,D,col=cream)=>put(u,base+H/2,b,D,H,D,col,cyl);
 const cap=(u,v,b,W,H,L,col=tint,shape=peak)=>put(u,v+H*.5,b,W,H,L,col,shape);
 const band=(v,col=cream,t=.13)=>put(0,v,0,w+.18,t,l+.18,col);
 const panel=(u,v,b,W,H,col)=>put(u,v,b,W,H,.09,col);
 const light=(u,v,b,W,H,col)=>put(u,v,b,W,H,.08,col,cube,0,lit);
 let round=['circus','tank','wind','beacon'].includes(f);
 owner=id;lod=0;
 put(0,h/2-.23,0,w,h+.46,l,wall,round?cyl:cube);
 if(r==='gable'||r==='mansard'||r==='glass'){
  cap(0,h,0,w+.26,r==='mansard'?1.43:1.13,l+.3,r==='glass'?0x668483:tint,roof);
  if(r==='mansard')put(0,h+.89,0,w+.18,.26,l*.49,tint)
 }else if(r==='hip'||r==='spire')cap(0,h,0,w+.26,r==='spire'?2.15:1.32,l+.3,tint);
 else if(r==='saw'){for(let j of [-1,0,1])cap(w*j/3,h,0,w/3+.03,.8,l+.14,0x536161,roof,0)}
 else if(r==='vault')put(0,h-.05,0,l*.6,w+.24,l+.3,0x536560,cyl,0,mat,0,Math.PI/2);
 else if(r==='tent'){cap(0,h,0,w+.16,2,l+.16,0xa14534,cone);cap(0,h+.93,0,w*.56,1.13,l*.56,cream,cone)}
 else {put(0,h+.1,0,w+.23,.23,l+.21,tint,round?cyl:cube);if(!round)put(0,h+.22,0,w*.92,.06,l*.9,iron)}
 owner=-1;
 if(['church','chapel'].includes(f)){
 const domes=f==='church'?[[-.29,-.26],[.29,-.26],[0,.1]]:[[0,0]];
 for(let [u,b] of domes){let H=u?1.24:f==='church'?2.95:2,D=u?.94:1.68;
 column(u*w,b*l,h+.35,H,D*.73);put(u*w,h+.53+H,b*l,D,D,D,0x978043,ball);cap(u*w,h+.93+H,b*l,D*.83,.99,D*.83,0xd1a350,cone);
 put(u*w,h+2.06+H,b*l,.085,.85,.085,0xffd787);put(u*w,h+2.21+H,b*l,.54,.08,.08,0xffd787)}
 }else if(f==='beacon'){
 for(let j=0;j<5;j++)column(0,0,h+j*1.45,1.47,2.08-.18*j,j%2?0xa03222:0xeee2c3);
 column(0,0,h+7.25,.25,2.33,iron);put(0,h+8.05,0,1.52,1.17,1.52,0xffe6a1,cyl,0,lit);cap(0,h+8.64,0,2.05,.94,2.05,0x962d23,cone);
 beacons.push([x,y+h+8.05,z])
 }else if(['plant','mill','stack','press'].includes(f)){
 for(let j=0;j<(f==='stack'?2:1);j++){
 let u=(-.34+j*.29)*w,b=-l*.27,H=f==='press'?2.25:f==='plant'?4.15:5.72;column(u,b,h-.36,H,.64,0x854532);
 for(let t of [.4,1.15])column(u,b,h+H-t,.33,.68,cream);
 chimneys.push([x+u*C-b*S,y+h+H,z+u*S+b*C])}
 }else if(f==='silo'){for(let j of [-1,0,1]){column(j*w*.302,0,.2,h+2,w*.31,0xc0ad8e);cap(j*w*.302,h+2.19,0,w*.33,.79,w*.33,iron,cone)}}
 else if(f==='tank'){column(0,0,h,3,w*1.22,0x717e7a);cap(0,h+3,0,w*1.31,1,w*1.31,iron,cone)}
 else if(f==='radio'){column(-.7,0,h,5.1,.11,iron);put(-.7,h+5.1,0,.26,.26,.26,0xfa4627,ball,0,lit);for(let t of [1.1,2.5,4])put(-.7,h+t,0,1.16,.093,.13,cream)}
 else if(f==='dome'){put(0,h+.35,0,3.54,3.59,3.54,0x537174,ball);put(.5,h+1.6,.68,.39,2.36,.41,iron,cyl,.4,mat,.84)}
 else if(f==='wind'){mills.push([x-(front+.25)*S,y+h-.6,z+(front+.25)*C,a])}
 else if(['theatre','bank','columns','hall','museum','academy'].includes(f)){
 let W=f==='theatre'?w*.91:w*.72;
 put(0,h*.45,front+.28,W,.28,.96,cream);for(let j=0;j<6;j++)column(W*(j/5-.5),front+.47,.14,h-.1,.22);
 put(0,h-.04,front+.43,W+.41,.38,1.28,cream);

 put(0,h+.72,front+.47,1.3,1.23,W+.5,cream,roof,Math.PI/2);
 if(f==='theatre')put(0,h+1.81,-.44,2.14,1.12,2.17,0x648779,ball)
 }else if(f==='station'||f==='clock'){
 const b=f==='station'?front-.16:front-.7;
 put(0,h+.3,b,1.86,3.1,1.7,wall);cap(0,h+1.86,b,2.23,1.15,2.15,0x385753);
 put(0,h+.8,b+.89,1.24,.13,1.24,0xffe0a1,cyl,0,lit,Math.PI/2);
 panel(0,h+.98,b+.99,.08,.45,iron);panel(.18,h+.79,b+.99,.39,.07,iron);
 if(f==='station'){put(0,2.53,-front-.57,w+.33,.22,1.48,0x425754);for(let j of [-1,1])put(j*w*.4,1.3,-front-1,.16,2.6,.16,cream)}
 }else if(['hospital','clinic','pharmacy'].includes(f)){
 let col=f==='pharmacy'?0x58cc81:0xd43a28;
 put(0,h*.55,front,1.83,h+.75,.82,0xdbd6b7);for(let [W,H] of [[1.41,.4],[.4,1.41]])light(0,h-.51,front+.46,W,H,col)
 }else if(['turret','fire','post','pier'].includes(f)){
 column(w*.31,front*.62,.01,h+1.56,1.64,wall);cap(w*.31,h+1.53,front*.62,1.92,1.74,1.92,0x395657,cone)
 }else if(['hotel','inn','bus','cinema','mall','school','gym'].includes(f)){
 put(0,h+.43,0,w*.48,.86,l*.54,wall);put(0,h+.94,0,w*.51,.17,l*.59,tint);
 if(f==='hotel'){put(-w*.39,h*.78,front+.07,.72,h*.63,.32,0x872b1e);for(let j=0;j<5;j++)light(-w*.39,h-j*.91,front+.25,.38,.53,0xffc880)}
 }else if(['court','stairs','bay','loggia'].includes(f)){
 for(let j of [-1,1])put(w*j*.35,h*.48,front,w*.22,h*.96,.56,wall)
 }
 lod=1;
 if(!round){band(.22,0x52493c,.4);band(h-.09,cream,.14)}
 if(['cargo','goods','hangar','garages','fire','workshop','bus','plant','mill','press'].includes(f)){
 let N=f==='garages'?5:3;
 for(let j=0;j<N;j++){let u=w*((j+.5)/N-.5);panel(u,.98,front+.03,w/N-.19,1.78,[0x394741,0x424745,0x6a4130][j%3]);panel(u,.9,front+.09,.046,1.69,0x221f1c)}
 }else{
 let b=front+(['clinic','hospital','pharmacy'].includes(f)?.51:.09);
 panel(0,.82,b,1.02,1.64,0x2d2521);light(.12,1.09,b+.06,.42,.55,0xdca15e);put(0,.1,b+.39,1.54,.21,.78,0xc0af92);
 put(0,1.73,b+.34,1.57,.14,.87,tint)
 }
 const shop=['shop','savings','mall','kiosk','cafe','market','tea','book','cinema','pharmacy','inn','terrace','veranda'].includes(f);
 if(shop){
 for(let j=0;j<10;j++)put(((j+.5)/10-.5)*w,1.84,front+.42,w*.101,.14,1.07,j%2?cream:[0x943b29,0x2d645d,0x695133][id%3],cube,0,mat,.29);
 for(let j of [-1,1])light(w*.298*j,.87,front+.08,w*.29,1.16,0xe7ae71)
 }
 if(!round&&r!=='glass'){
 let cols=Math.max(3,Math.floor(w/1.26));if(cols%2===0)cols++;
 for(let level=0;level<n;level++){
 const v=(level+.54)*h/n;
 for(let j=0;j<cols;j++){
 const u=((j+.5)/cols-.5)*w;
 if(level===0&&(j===Math.floor(cols/2)||shop||type.industrial||f==='fire'||f==='bus'))continue;
 let W=w/cols*.57,H=Math.min(.87,h/n*.57);
 let bulb=rand()<.65,material=bulb?win[Math.floor(rand()*4)]:mat;
 put(u,v,0,W,H,l+.055,bulb?[0xffcd86,0xffb363,0xffde9d][(j+id)%3]:0x4a5151,cube,0,material);
 if(['balcony','loggia','terrace','inn','veranda'].includes(f)&&level&&j%2===0){put(u,v-.3,front+.16,W+.35,.36,.52,0x95836b)}
 }
 for(let j of [-.25,.25])put(0,v,j*l,w+.06,.66,.61,rand()>.58?0xeabc76:0x69757a,cube,0,win[id%4]);
 if(f==='slab'||f==='loggia'||f==='school'||f==='balcony')band(v-h/n*.47,0x695a4c,.055)
 }
 }
 if(['gable','mansard','hip'].includes(r))put(-.29*w,h+.86,-.13*l,.46,1.5,.41,0x713d2d);
 if(r==='mansard')for(let j of [-1,0,1]){put(w*j*.28,h+.4,front*.57,.76,.76,.74,cream);panel(w*j*.28,h+.44,front*.57+.38,.5,.5,iron)}
 if(r==='glass')for(let j=-3;j<=3;j++)put(j*w/7,h+.32,0,.081,.099,l+.22,cream);
 if(f==='wood'||f==='porch')for(let j=0;j<7;j++)put(0,j*.28+.22,0,w+.02,.05,l+.03,0x553826);
 if(f==='stairs')for(let j=0;j<5;j++)put(w*.37,.7+j*1.4,front+.36,.49,.69,.07,0x394347);
 if(f==='school'||f==='hall'||f==='bank'){column(0,0,h,2.56,.055,iron);put(.48,h+2.26,0,.98,.62,.05,0xa13d2a)}
 if(f==='kiosk')put(0,2.54,0,w+.59,.21,l+.52,0x335865);
 if(type.industrial||['porch','wood','veranda','court'].includes(f)){
  for(let j=0;j<10;j++)put(w*(j/9-.5),.44,-front-.46,.11,.93,.12,0x403b34);
  put(0,.64,-front-.46,w,.15,.13,0x594837)
 }
 if(id%3===0){column(w*.47,front+.83,0,2.45,.069,iron);put(w*.47,2.52,front+.83,.28,.42,.28,0xffdb94,cyl,0,lit)}
 }

 lod=0;
 for(let [i,[x,z,t]] of survey.trees.entries()){
 let y=altitude(x,z),pine=z<110||x<55||i%4===0;
 if(i%2===0||!mobile){add(x,y+1.91*t,z,t*2.53,t*(pine?4.7:2.99),t*2.53,[0x304937,0x354736,0x485039,0x51603a,0x6a6036,0x344c3a][i%6],pine?fir:crown)}
 }

 for(let [a,rail] of survey.bridges){
  let l=pathLength(a),n=Math.ceil(l.length/3);for(let i=0;i<n;i++){
   let step=l.length/n,[x,z,ang]=l.at((i+.5)*step);
   add(x,.14,z,step+.16,.32,rail?3.6:5.7,rail?0x533c2e:0x746e5f,cube,ang);
   for(let j of [-1,1]){
    let [u,v]=l.at((i+.5)*step,j*(rail?1.54:2.69));
    add(u,.78,v,step+.15,.18,.16,0xbdac86,cube,ang);
    add(u,.46,v,.21,.92,.21,0x393834);
    if(rail){add(u,2.1,v,step+.16,.29,.26,0x793f2c,cube,ang);add(u,1.23,v,step*1.14,.28,.21,0x814733,cube,ang,mat,0,(i%2?1:-1)*.52)}
    else if(i%3===0){add(u,1.6,v,.11,3.2,.11,0x413731);add(u,3.2,v,.36,.33,.31,0xffd793,ball,0,lit)}
   }
   if(rail)for(let j of [-1,1]){let [u,v]=l.at((i+.5)*step,j*.83);add(u,.35,v,step+.12,.14,.12,0xc0ad8e,cube,ang)}
  }
 }
 for(let [i,[x,z,a,l]] of piers.entries()){
  let C=Math.cos(a),S=Math.sin(a);
  add(x+C*l/2,.27,z+S*l/2,l,.51,2.97,0x887058,cube,a);
  for(let j=1;j<=l;j+=3)for(let s of [-1,1])add(x+C*j-S*s*1.46,.51,z+S*j+C*s*1.46,.33,1.12,.33,0x43332a,cyl);
  if(i%2===0){
   let u=x+C*4,v=z+S*4;
   add(u,3.55,v,1.25,7,1.24,0xaf7035);add(u+1,7.36,v,10.6,.65,.79,0xd39844,cube,0,mat,0,.24);
   add(u-1,6.41,v,2,1.6,1.9,0x7d4924);add(u+6.05,6.9,v,.075,2.86,.075,0x343b40);add(u,8.35,v,.31,3.5,.29,0xa46e33)
  }
  add(x+C*(l-.55),.91,z+S*(l-.55),.34,.32,.32,0xffcc66,ball,0,lit)
 }
 for(let [i,l] of drives.entries())for(let j=11;j<l.length;j+=13){
  let [x,z,a]=l.at(j,2.51),y=altitude(x,z);
  if(j%5===1){add(x,y+2.07,z,3.63,.18,1.48,0x2a565a,cube,a);add(x,y+1,z,3.51,2,.19,0x546664,cube,a);add(x,y+.6,z,3,.18,.83,0x8c633e,cube,a)}
  add(x,y+1.29,z,.092,2.62,.092,0x423e37);add(x,y+2.66,z,.25,.32,.25,0xffcd86,ball,0,lit)
 }
 lod=2;owner=-1;
 const closeup=streetDetail(T,scene,{cube,mat,lit},add,renderer,()=>{
  signature='';snapshot=null;
  if(!flat&&mode==='map'&&renderer.domElement.isConnected)plot()
 });
 // Keep each material in one draw call. Repack only when a cell enters
 // or leaves the frustum, never on a traffic frame or a pointer highlight.
 const batches=[],frustum=new T.Frustum(),clip=new T.Matrix4();
 for(const group of groups.values()){
  const {shape,material,count,lod}=group,mesh=new T.InstancedMesh(shape,material,count);
  const cells=[];
  for(const {bounds,matrices,colors} of group.cells.values()){
   cells.push({bounds,matrices:new Float32Array(matrices),colors:new Float32Array(colors),count:colors.length/3,visible:false})
  }
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);batches.push({mesh,cells,lod})
 }
 groups.clear();
 function cullCity(m){
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {mesh,cells,lod} of batches){
   if(lod&&m<(lod===2?9:mobile?3:2.08)){mesh.visible=false;continue}
   let changed=false;
   for(const cell of cells){
    const inside=frustum.intersectsBox(cell.bounds);
    if(inside!==cell.visible){cell.visible=inside;changed=true}
   }
   if(changed){
    let n=0;
    for(const cell of cells)if(cell.visible){
     mesh.instanceMatrix.array.set(cell.matrices,n*16);mesh.instanceColor.array.set(cell.colors,n*3);n+=cell.count
    }
    mesh.count=n;
    if(n)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true
    }
   }
   mesh.visible=mesh.count>0
  }
  // The terrain plane is indexed in rows from north to south.
  const span=Math.abs(camera.right*view.si)+Math.abs(camera.top*view.co/view.se);
  const row=z=>legal(Math.floor((z-mapBox.z)*190/mapBox.h),0,190);
  const rise=46*Math.abs(view.co*view.ce/view.se),a=row(cam.z-span-rise),b=Math.min(190,row(cam.z+span+rise)+1);
  surface.setDrawRange(a*224*6,(b-a)*224*6)
 }
 const dynamic=new T.InstancedMesh(cube,mat,1250),lights=new T.InstancedMesh(cube,lit,800),clouds=new T.InstancedMesh(crown,new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false}),360);
 const beams=new T.InstancedMesh(cone,new T.MeshBasicMaterial({transparent:true,opacity:.137,depthWrite:false,side:T.DoubleSide}),beacons.length);
 // Save both colour and depth so traffic can pass behind buildings and trees.
 // WebGL 1 keeps the original single-pass scene.
 const cached=renderer.capabilities.isWebGL2,live=cached?new T.Scene():scene;
 const light= cached?sun.clone():sun,skyLight=cached?ambient.clone():ambient;
 let backdrop,snapshot,fullView,gestureView;
 const picture={value:null},surfaceDepth={value:null};
 const sampleOrigin=new T.Vector2(),sampleScale={value:1},depthShift={value:0};
 if(cached){
  live.add(light,skyLight);
  const makeTarget=samples=>new T.WebGLRenderTarget(1,1,{
   colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
   minFilter:T.LinearFilter,magFilter:T.LinearFilter,
   samples
  });
  fullView=makeTarget(Math.min(mobile?2:4,renderer.capabilities.maxSamples));
  gestureView=makeTarget(0);
  const restore=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{picture,surfaceDepth,
    sampleOrigin:{value:sampleOrigin},sampleScale,depthShift},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D picture;
    uniform highp sampler2D surfaceDepth;
    uniform vec2 sampleOrigin;
    uniform float sampleScale,depthShift;
    void main(){
     vec2 p=gl_FragCoord.xy*sampleScale+sampleOrigin;
     ivec2 pixel=ivec2(p);
     gl_FragColor=sampleScale==1.0 ? texelFetch(picture,pixel,0) : texture(picture,p/vec2(textureSize(picture,0)));
     float depth=texelFetch(surfaceDepth,pixel,0).r;
     gl_FragDepth=depth==1.0 ? 1.0 : clamp(depth+depthShift,0.,1.);
     #include <colorspace_fragment>
    }`,
   depthFunc:T.AlwaysDepth
  }));
  restore.renderOrder=-1000;restore.frustumCulled=false;live.add(restore)
 }
 // On the overview a car is only a few pixels wide. Use road-aligned
 // rectangles for its silhouette and lights, and soft sprites for distant smoke.
 const tile=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const distant=new T.InstancedMesh(tile,mat,300);
 const puff=document.createElement('canvas');puff.width=puff.height=32;
 const ctx=puff.getContext('2d'),fade=ctx.createRadialGradient(16,16,2,16,16,16);
 fade.addColorStop(0,'white');fade.addColorStop(1,'transparent');ctx.fillStyle=fade;ctx.fillRect(0,0,32,32);
 const haze=new T.MeshBasicMaterial({map:new T.CanvasTexture(puff),transparent:true,opacity:.46,depthWrite:false});
 const smoke=clouds.material;
 const actors=new T.Group(),moving=[dynamic,distant,lights,clouds,beams];
 live.add(actors);
 for(let m of moving){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);actors.add(m)}
 let view,night=0;
 function visible(x,y,z,r){
  const {w,h,m,co,si,se,ce}=view,dx=x-cam.x,dz=z-cam.z;
  return Math.abs(dx*co-dz*si)<w/(2*m)+r&&Math.abs((dx*si+dz*co)*se-y*ce)<h/(2*m)+r
 }
 function traffic(t,night){
  for(let m of moving)m.count=0;
  function move(x,y,z,w,h,d,c,ang=0,m=dynamic,rz=0){
    if(m.count>=m.instanceMatrix.count)return;let j=m.count++;
    m.setMatrixAt(j,transform(x,y,z,w,h,d,ang,0,rz));m.setColorAt(j,rgb(c))
  }
  function car(x,z,a,c,bus,train){
    if(!visible(x,8,z,16))return;
    const y=altitude(x,z)+.39;
    if(!visible(x,y+1,z,train?4:bus?3:2))return;
    let W=train?6.85:bus?4.89:2.17,H=train?1.62:bus?1.39:.55,D=train?2.16:bus?1.38:1.04,C=Math.cos(a),S=Math.sin(a);
    if(view.m<2){
     move(x,y+.27,z,W,1,D*1.24,0x231f1e,a,distant);
     move(x,y+H+.16,z,W*.97,1,D*1.14,bus?0xd4c59b:c,a,distant);
     move(x+W*.51*C,y+H+.17,z+W*.51*S,.34,1,D*.83,0xffe6a3,a,lights);return
    }
    move(x,y+H/2,z,W,H,D,c,a);
    if(view.m<4){
     move(x-.11*C,y+H+.22,z-.11*S,W*(bus||train?.91:.58),.48,D*.94,bus?0xd4c59b:c,a);
     move(x+W*.51*C,y+.28,z+W*.51*S,.14,.23,D*.72,0xffe6a3,a,lights);return
    }
    move(x-.1*C,y+H+.12,z-.1*S,W*(bus||train?.91:.58),.54,D+.025,0x26373e,a);
    if(train||bus)for(let q=-3;q<=3;q++)move(x+C*q*W/8,y+H+.11,z+S*q*W/8,.115,.55,D+.055,c,a);
    move(x-.11*C,y+H+.41,z-.11*S,W*(bus||train?1:.56),.14,D*.94,bus?0xd4c59b:c,a);
    for(let s of [-1,1]){move(x+s*W*.32*C,y-.09,z+s*W*.32*S,.51,.51,D+.06,0x242323,a);move(x+W*.505*C-S*s*D*.34,y+.28,z+W*.505*S+C*s*D*.34,.12,.19,.2,0xffe6a3,a,lights)}
  }
  roadTraffic(t,car);
  for(let [j,[x,z,yaw]] of [[303,425,.22],[365,408,-.62],[342,448,.3],[423,455,.47],[275,389,.91],[365,392,-.42],[286,372,-.34],[313,453,.07],[315,490,.07]].entries()){
   x+=Math.sin(t*.06+j*4)*10;z+=Math.sin(t*.06+j*4)*10*Math.sin(yaw);
   if(!visible(x,2,z,8))continue;
   const v=j%3===0?1.25:.81;
   move(x,.63,z,11*v,1.29,3.12*v,0x743c2e,yaw);move(x,1.51,z,10.6*v,.63,3.22*v,0x2f3431,yaw);
   move(x,2.52,z,5*v,1.39,2.8*v,0xd9c8a9,yaw);move(x,3.28,z,4.7*v,.41,2.84*v,0x455353,yaw);move(x,3.92,z,.74,2,.82,0x713421);
   for(let k=0;k<8;k++)move(x+Math.sin(k*62+t)*.55,.09,z+2+k*.53,.77+Math.sin(t+k)*.51,.062,.1,night>.34?0xe1ad5f:0x608686,yaw,lights)
  }
  for(let [x,y,z] of chimneys)if(visible(x,y,z,10))for(let j=0;j<5;j++){let b=(t*.33+j*.2+x)%1,r=.56+b*1.78;move(x+b*b*4.6,y+b*5,z+.41*b,r,r*1.1,r,0x99978c,0,clouds)}
  for(let [x,y,z] of beacons){
   if(!visible(x,y,z,45))continue;
   let a=t*.69+x;move(x+Math.cos(a)*16,y-2.6,z+Math.sin(a)*16,5.6,32,5.6,0xffda87,a,beams,1.4);
   for(let j=0;j<16;j++)move(x+Math.cos(a)*(21+j),.24,z+Math.sin(a)*(21+j),.42, .05,1+Math.sin(t+j)*.5,0xe3bd6e,a,lights)
  }
  for(let [x,y,z,a] of mills)if(visible(x,y,z,4))for(let j of [0,1])move(x,y,z,6.1,.32,.16,0xe1c48b,a,dynamic,t*.48+j*Math.PI/2);
  for(let m of moving){
   m.visible=m.count>0;
   if(!m.visible)continue;
   for(let [attribute,width] of [[m.instanceMatrix,16],[m.instanceColor,3]]){
    attribute.clearUpdateRanges();attribute.addUpdateRange(0,m.count*width);attribute.needsUpdate=true
   }
  }
 }

 let pointer=-1,signature='',hadMotion=false,detailPending=false;
 // A separate depth-tested highlight keeps pointer motion out of the city cache.
 const highlight=new T.Group(),amber=new T.MeshLambertMaterial({
  color:0xffad48,flatShading:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 });
 actors.add(highlight);
 function mark(id){
  highlight.clear();
  for(let [shape,matrix] of selection[id]||[]){
   const part=new T.Mesh(shape,amber);part.matrixAutoUpdate=false;
   part.matrix.copy(matrix);highlight.add(part)
  }
  pointer=id
 }
 function animate(t,force=false){
  traffic(t,night);
  const movingNow=moving.some(mesh=>mesh.visible);
  if(force||hadMotion||movingNow)renderer.render(actors.parent,camera);
  hadMotion=movingNow
 }
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  signature='';snapshot=null;if(!flat&&mode==='map')plot()
 });
 // An orthographic pan translates every static pixel by the same amount.
 // Preserve the corresponding depth offset so moving vehicles stay occluded.
 function reuse(f,canvas){
  const b=snapshot;
  if(!b||b.angle!==orbit||b.pitch!==tilt||b.night!==night||b.w!==f.w||b.h!==f.h||
     b.width!==canvas.width||b.height!==canvas.height||!f.inMotion)return false;
  const ratio=b.m/f.m,dx=cam.x-b.x,dz=cam.z-b.z;
  if(ratio<.81||ratio>1.17||(b.m>=9)!==(f.m>=9)||(b.m>=(mobile?3:2.08))!==(f.m>=(mobile?3:2.08)))return false;
  const along=dx*f.si+dz*f.co;
  const scale=ratio*b.density;
  const u=(backdrop.width-canvas.width*scale)/2+(dx*f.co-dz*f.si)*b.m*b.width/f.w*b.density;
  const v=(backdrop.height-canvas.height*scale)/2-along*f.se*b.m*b.height/f.h*b.density;
  if(u<0||v<0||u+canvas.width*scale>backdrop.width||v+canvas.height*scale>backdrop.height)return false;
  sampleOrigin.set(u,v);sampleScale.value=scale;depthShift.value=along*f.ce/(camera.far-camera.near);
  return true
 }
 function render(f){
  const {viewport,w,h,si,co,ce,se,m}=f,canvas=renderer.domElement;
  const turning=cached&&f.inMotion&&view&&(view.ang!==f.ang||view.el!==f.el);
  view=f;
  const attached=canvas.parentNode===viewport;
  if(!attached)viewport.prepend(canvas);
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  night=darkness();
  const key=[w,h,orbit,tilt,cam.x,cam.z,m,night].join('/');
  const changed=!attached||signature!==key||(detailPending&&!f.inMotion);
  if(changed){
   sun.intensity=light.intensity=2.19-night*1.33;ambient.intensity=skyLight.intensity=1.69-night*.67;
   earth.color.setRGB(.96-night*.61,.94-night*.51,.92-night*.37);
   win.forEach((v,j)=>v.color.setScalar(.18+.81*legal((night-.11*j)*2.25+.11,0,1)));
   camera.position.set(cam.x+si*ce*1550,se*1550,cam.z+co*ce*1550);camera.lookAt(cam.x,0,cam.z);camera.updateMatrixWorld();
   lights.geometry=m<2?tile:cube;
   clouds.geometry=m<2?tile:crown;clouds.material=m<2?haze:smoke;
   const project=(x,y)=>{
    camera.left=-x;camera.right=x;camera.top=y;camera.bottom=-y;camera.updateProjectionMatrix()
   };
   const halfW=w/2/m,halfH=h/2/m;
   // No saved image can follow a rotation. Draw one ordinary pass while
   // turning and rebuild the background only on the final camera pose.
   const target=turning?scene:live;
   if(actors.parent!==target)target.add(actors);
   const preparing=closeup(f,earth);
   if(turning){
    detailPending=true;
    project(halfW,halfH);cullCity(m)
   }else if(cached&&reuse(f,canvas))detailPending=true;
   else{
    detailPending=preparing||f.inMotion;
    if(cached){
     // A cache miss during a gesture uses a small single-sample target.
     // Keep the full resolution target allocated for the final still frame.
     backdrop=f.inMotion?gestureView:fullView;
     const limit=renderer.capabilities.maxTextureSize;
     const area=canvas.width*canvas.height;
     const density=f.inMotion?Math.min(.88,Math.sqrt(600000/area)):1;
     const budget=Math.min(1,1000000/area);
     const px=f.inMotion?Math.min(190,canvas.width*.32):Math.floor(Math.min(128*budget,canvas.width*.18));
     const py=f.inMotion?Math.min(135,canvas.height*.27):Math.floor(Math.min(92*budget,canvas.height*.15));
     const width=Math.min(limit,Math.ceil((canvas.width+px*2)*density));
     const height=Math.min(limit,Math.ceil((canvas.height+py*2)*density));
     backdrop.setSize(width,height);
     project(halfW*width/(canvas.width*density),halfH*height/(canvas.height*density));
     cullCity(m);
     renderer.setRenderTarget(backdrop);
     try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
     picture.value=backdrop.texture;surfaceDepth.value=backdrop.depthTexture;
     sampleOrigin.set((width-canvas.width*density)/2,(height-canvas.height*density)/2);
     sampleScale.value=density;depthShift.value=0;
     snapshot={w,h,density,width:canvas.width,height:canvas.height,x:cam.x,z:cam.z,m,angle:orbit,pitch:tilt,night}
    }else{project(halfW,halfH);cullCity(m)}
   }
   if(cached&&!turning)project(halfW,halfH);
   signature=key
  }
  if(changed||pointer!==hover||!attached){
   if(pointer!==hover)mark(hover);
   animate(trafficSeconds,true)
  }
 }
 return {render,renderer,animate}
}
