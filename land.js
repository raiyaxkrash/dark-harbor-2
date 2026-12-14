'use strict';
const mapBox={x:-120,z:-120,w:880,h:736},centreX=317,centreZ=245;
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function altitude(x,z){
 const rise=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
 return 14*rise(94,59,82,57)+7*rise(59,139,57,50)+9*rise(553,68,48,69)+5*rise(558,237,42,45)+12*rise(48,-6,125,44)+7*rise(391,-4,40,52)+2*rise(202,167,59,62)+1.2*rise(137,278,41,79)
}
function pathLength(a){
 let sum=0;const len=[0];for(let i=1;i<a.length;i++){sum+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);len.push(sum)}
 return {length:sum,at(t,side=0){t=Math.max(0,Math.min(sum,t));let i=1;while(len[i]<t&&i+1<a.length)i++;
 let [x,z]=a[i-1],dx=a[i][0]-x,dz=a[i][1]-z,f=(t-len[i-1])/(len[i]-len[i-1]||1),ang=Math.atan2(dz,dx);
 return [x+dx*f-side*Math.sin(ang),z+dz*f+side*Math.cos(ang),ang]}}
}
const drives=survey.traffic.map(pathLength),railRoutes=survey.rails.map(pathLength);
const piers=[[231,438,1.14,18],[221,439,1.18,19],[208,438,1.18,14],[244,416,.36,20],[227,398,-.15,18],[405,406,2.1,18],[410,407,2.1,22],[415,408,2.1,20],[496,461,1.3,12],[483,461,1.3,17],[333,339,1.1,13]];
let groundBitmap;
function paintLand(box=mapBox,scale=0){
 if(!scale&&groundBitmap)return groundBitmap;
 const cv=document.createElement('canvas'),s=scale||(Math.min(innerWidth,innerHeight)<520?3.5:4.65);
 cv.width=box.w*s;cv.height=box.h*s;
 const g=cv.getContext('2d'),rand=seeded(88573),pi=Math.PI;
 g.scale(s,s);g.translate(-box.x,-box.z);g.lineJoin=g.lineCap='round';
 function poly(a,close=true){let p=new Path2D();for(let [x,z] of a)p.lineTo(x,z);if(close)p.closePath();return p}
 function line(p,c,w,dash=[]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.stroke(p);g.setLineDash([])}
 function fill(p,c){g.fillStyle=c;g.fill(p)}
 function ball(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,2*pi);g.fill()}
 function glow(x,z,r,col){const grad=g.createRadialGradient(x,z,0,x,z,r);grad.addColorStop(0,col);grad.addColorStop(1,'#00000000');ball(x,z,r,grad)}
 const inFrame=(x,z)=>!scale||x>box.x-15&&x<box.x+box.w+15&&z>box.z-15&&z<box.z+box.h+15;
 const sea=g.createLinearGradient(0,-100,390,540);sea.addColorStop(0,'#2d4d55');sea.addColorStop(.58,'#204149');sea.addColorStop(1,'#102b35');g.fillStyle=sea;g.fillRect(-120,-120,880,736);
 const mainland=new Path2D();for(let a of [...survey.land,survey.lake])mainland.addPath(poly(a));
 for(const [w,col] of [[15,'#527c731b'],[7,'#71948328'],[3.7,'#87a19133'],[1.4,'#b8b8a074']])line(mainland,col,w);
 for(let i=0;i<64000;i++){let x=rand()*860-110,z=rand()*700-98;g.fillStyle=['#7b9c9b3b','#010f181a','#eecc9228','#6c939a26'][i%4];g.fillRect(x,z,.15+rand()**3*3,.075+rand()*.16)}
 for(let [x,z,a,l] of piers){
 for(let i=0;i<130;i++){g.fillStyle=['#ffc4787a','#f7a0484f','#c6bd994f'][i%3];g.fillRect(x+l*Math.cos(a)+(rand()-.5)*3,z+l*Math.sin(a)+rand()**2*14,rand()*1.5,.22)}
 }
 g.save();g.clip(mainland,'evenodd');g.fillStyle='#484f3a';g.fillRect(-130,-120,890,736);
 const zoneCols=['#776b57','#796851','#5a6046','#6c5a48','#71634e','#70604b','#6d6649','#62604c','#706046','#665547','#67624c','#525d43','#5b6041','#826f50','#686144','#6c5d49'];
 for(let [j,a] of survey.areas.entries()){let p=poly(a);fill(p,zoneCols[j]);line(p,'#aa996530',.5)}
 for(let [x,z,r] of [[93,54,102],[47,118,60],[546,59,77],[563,237,44],[382,29,53]]){
 for(let j=1;j<=9;j++){let l=new Path2D();for(let i=0;i<=100;i++){let t=i*pi/50,rr=(j/9)*r*(.94+.08*Math.sin(4*t)+.06*Math.sin(t*7));l.lineTo(x+Math.cos(t)*rr,z+Math.sin(t)*rr*.74)}line(l,'#ceb68736',.27)}
 }
 for(let [x,z,t] of survey.trees){if(!inFrame(x,z))continue;ball(x,z,t*2.7,'#263d2e4b');ball(x+t*.6,z-.65*t,t*1.35,'#0e201f70')}
 for(let j=0;j<32000;j++){g.fillStyle=j%2?'#e1c48712':'#15191415';g.fillRect(rand()*860-110,rand()*680-80,rand()+.17,.23)}
 line(mainland,'#bcac81',1.45);line(mainland,'#463e32',.6);
 const street=survey.roads.filter(([,k])=>k!==3).map(([v,k])=>[poly(v,false),k]);
 for(let [p,k] of street)line(p,'#403e33',k===1?6:3.64);
 for(let [p,k] of street)line(p,'#a19379',k===1?5.8:3.38);
 for(let [p,k] of street)line(p,k===1?'#514f49':'#59564c',k===1?4.25:2.41);
 for(let [p,k] of street)if(k===1){line(p,'#c7af84',.12,[1.55,1.23]);line(p,'#d7cba436',3.65,[.07,1.5])}
 for(let [x,z,a] of survey.squares){
 g.save();g.translate(x,z);g.rotate(a);g.fillStyle='#514f49';g.fillRect(-2.2,-2.14,4.4,4.26);
 g.fillStyle='#ded1ac';for(let j of [-3.6,3.6])for(let n=0;n<8;n++)g.fillRect(j,-1.96+n*.5,1.1,.24);g.restore()
 }
 for(let a of survey.rails){
 let p=poly(a,false);line(p,'#564c3d',3.55);line(p,'#332e29',2.92,[.35,.61]);line(p,'#c0ab88',1.86);line(p,'#4a4036',1.39)
 }
 for(let p of terrain){if(!inFrame(p.x,p.z))continue;
 let {x,z,a,w,l,h,type}=p;g.save();g.translate(x,z);g.rotate(a);
 g.fillStyle=type.industrial?'#706455':'#928266';g.fillRect(-w/2-.45,-l/2-.41,w+.9,l+1.35);
 g.fillStyle='#b8ab8a';g.fillRect(-.79,l/2,1.58,2.29);
 if([3,5,9,15].includes(city[p.id].district)){g.fillStyle='#39352d';g.fillRect(-w/2-.45,-l/2-.51,w+.8,.13)}
 g.restore()
 }
 for(let p of terrain){if(!inFrame(p.x,p.z))continue;
 const {x,z,a,w,l,h}=p,c=Math.cos(a),u=Math.sin(a),q=(i,j)=>[x+i*w*c-j*l*u,z+i*w*u+j*l*c];
 const pts=[q(-.5,-.5),q(.5,-.5),q(.5,.5),q(-.5,.5)];g.fillStyle='#191a19a1';
 g.beginPath();for(let j=0;j<4;j++){let [x,z]=pts[j],[b,d]=pts[(j+1)%4],X=.56*h,Z=-.45*h;g.moveTo(x,z);g.lineTo(b,d);g.lineTo(b+X,d+Z);g.lineTo(x+X,z+Z);g.closePath()}g.fill();
 glow(x,z,Math.max(w,l),'#0c0d0e75')
 }
 g.restore();
 for(let [a,rail] of survey.bridges){let p=poly(a,false);line(p,'#172d33',rail?4:6.3);line(p,'#b3a184',rail?3.4:5.7);line(p,'#49463d',rail?2.85:4.45);line(p,rail?'#c5bda2':'#d0bb92',rail?1.7:.13,rail?[]:[1,1]);if(rail)line(p,'#4d4136',1.2)}
 for(let [x,z,a,l] of piers){g.save();g.translate(x,z);g.rotate(a);g.fillStyle='#807054';g.fillRect(0,-1.45,l,2.9);g.fillStyle='#292c2a';for(let j=0;j<l;j+=.55)g.fillRect(j,-1.5,.11,3);g.restore()}
 if(!scale)groundBitmap=cv;return cv
}
