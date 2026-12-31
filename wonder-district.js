import * as T from './three-runtime.js?v=mobile-1';
import {loadCityArt} from './city-art.js?v=fast-1';
import {HDRLoader} from './art-loader.js?v=district-1';
import {fetchArt} from './art-fetch.js';
import {bindDirectionPad} from './touch-controls.js';

export async function createCity(canvas){
const mobile=matchMedia('(pointer:coarse)').matches;
const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance',alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.2:1.45));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
renderer.outputColorSpace=T.SRGBColorSpace;

const scene=new T.Scene();
scene.background=new T.Color(0x9eb8c6);
scene.fog=new T.Fog(0x9eb8c6,38,118);
const camera=new T.PerspectiveCamera(57,1,.08,260);
const sky=new T.HemisphereLight(0xe7f1f6,0x5d6848,1.05);
scene.add(sky);
const sun=new T.DirectionalLight(0xffe2b8,3.05);
sun.position.set(-22,40,18);
sun.castShadow=true;
sun.shadow.mapSize.set(mobile?1024:1536,mobile?1024:1536);
Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:4,far:90});
sun.shadow.normalBias=.035;
sun.shadow.bias=-.00012;
scene.add(sun);
scene.add(sun.target);
const fill=new T.DirectionalLight(0xc9dcea,.55);
fill.position.set(18,14,-12);
scene.add(fill);

const art=await loadCityArt(T,renderer,message=>{const label=document.getElementById('loading');if(label)label.textContent=message;});
canvas.dataset.avatarMode=art.avatarMode;
canvas.dataset.buildingMode=art.buildingMode;
scene.environment=art.environment;
scene.environmentIntensity=.62;

async function upgradeSky(){
 if(canvas.dataset.sky==='ready')return;
 const bytes=await fetchArt(mobile?'city-sky-mobile.jpg':'city-sky.hdr');
 const url=URL.createObjectURL(new Blob([bytes]));
 try{
  const hdr=mobile?await new T.TextureLoader().loadAsync(url):await new HDRLoader().loadAsync(url);
  if(mobile)hdr.colorSpace=T.SRGBColorSpace;
  hdr.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(hdr).texture;
  scene.background=hdr;
  scene.backgroundIntensity=.92;
  scene.environmentIntensity=.78;
  scene.fog.color.set(0xb7c9d2);
  pmrem.dispose();
  canvas.dataset.sky='ready';
 }finally{URL.revokeObjectURL(url);}
}

function noiseTexture(size,paint){
 const c=document.createElement('canvas');
 c.width=c.height=size;
 const ctx=c.getContext('2d');
 paint(ctx,size);
 const texture=new T.CanvasTexture(c);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=Math.min(mobile?2:8,renderer.capabilities.getMaxAnisotropy());
 return texture;
}
const grassMap=noiseTexture(192,(ctx,size)=>{
 ctx.fillStyle='#5f7a45';
 ctx.fillRect(0,0,size,size);
 for(let i=0;i<2200;i++){
  const x=Math.random()*size,y=Math.random()*size,tone=78+Math.random()*70;
  ctx.fillStyle=`rgba(${tone-28},${tone+8},${tone-48},${.22+Math.random()*.4})`;
  ctx.fillRect(x,y,1+Math.random()*2.4,2+Math.random()*4);
 }
});
grassMap.repeat.set(26,26);
const waterMap=noiseTexture(128,(ctx,size)=>{
 const g=ctx.createLinearGradient(0,0,size,size);
 g.addColorStop(0,'#3d7f90');
 g.addColorStop(1,'#2b6474');
 ctx.fillStyle=g;
 ctx.fillRect(0,0,size,size);
 ctx.strokeStyle='rgba(210,236,240,.18)';
 for(let i=0;i<18;i++){
  ctx.beginPath();
  ctx.moveTo(0,i*8);
  for(let x=0;x<=size;x+=8)ctx.lineTo(x,i*8+Math.sin(x*.2+i)*3);
  ctx.stroke();
 }
});
waterMap.repeat.set(8,8);

const asphalt=art.surface('asphalt_02',0x8d8e8a);
const paving=art.surface('brick_pavement',0xd2cbb8);
const stone=new T.MeshStandardMaterial({color:0xb7b3a4,roughness:.86});
const grass=new T.MeshStandardMaterial({map:grassMap,color:0x8aa56c,roughness:1,vertexColors:true});
const iron=new T.MeshStandardMaterial({color:0x3c4846,metalness:.62,roughness:.38});
const bark=new T.MeshStandardMaterial({color:0x6a5340,roughness:.92});
const leafA=new T.MeshStandardMaterial({color:0x4d6a3c,roughness:.88});
const leafB=new T.MeshStandardMaterial({color:0x62824a,roughness:.86});
const leafC=new T.MeshStandardMaterial({color:0x3f5d34,roughness:.9});
const lampGlow=new T.MeshStandardMaterial({color:0xfff1c8,emissive:0xe8b368,emissiveIntensity:.55,roughness:.35});
const colors=[0xdb826e,0x6daca2,0xd6b168,0x939ab8];
const colorMats=new Map();
const material=c=>{
 if(typeof c!=='number')return c;
 if(!colorMats.has(c))colorMats.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}));
 return colorMats.get(c);
};
function mesh(geo,mat,x,y,z,parent=scene,cast=true,receive=true){
 const g=new T.Mesh(geo,material(mat));
 g.position.set(x,y,z);
 g.castShadow=cast;
 g.receiveShadow=receive;
 parent.add(g);
 return g;
}
const box=(w,h,d,m,x,y,z,parent,cast,receive)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent,cast,receive);
const cylinder=(a,b,h,m,x,y,z,parent,cast=true)=>mesh(new T.CylinderGeometry(a,b,h,10),m,x,y,z,parent,cast,true);

const dummy=new T.Object3D();
function instance(geo,mat,items,cast=true,receive=true){
 if(!items.length)return null;
 const inst=new T.InstancedMesh(geo,mat,items.length);
 items.forEach((item,i)=>{
  dummy.position.set(item.x,item.y,item.z);
  dummy.rotation.set(item.rx||0,item.ry||0,item.rz||0);
  dummy.scale.set(item.sx??item.s??1,item.sy??item.s??1,item.sz??item.s??1);
  dummy.updateMatrix();
  inst.setMatrixAt(i,dummy.matrix);
 });
 inst.castShadow=cast;
 inst.receiveShadow=receive;
 inst.instanceMatrix.needsUpdate=true;
 scene.add(inst);
 return inst;
}

const groundVertices=[],groundColors=[],groundUVs=[],groundIndices=[];
const groundStep=1,groundHalf=56,groundCount=groundHalf*2/groundStep,groundStride=groundCount+1;
for(let z=-groundHalf;z<=groundHalf;z+=groundStep)for(let x=-groundHalf;x<=groundHalf;x+=groundStep){
 const river=29+Math.sin(z*.07)*4,distance=Math.abs(x-river);
 const rim=Math.max(0,Math.hypot(x,z)-46);
 const height=(distance<5?-.85+(distance-3)*.25:-.28+Math.sin(x*.17)*Math.cos(z*.13)*.035)-rim*.045;
 groundVertices.push(x,height,z);
 groundUVs.push((x+56)/112,(z+56)/112);
 const bank=distance<7?0.72:1;
 const shade=.86+((Math.sin(x*.31)+Math.cos(z*.27))*.08);
 groundColors.push(.42*bank*shade,.52*bank*shade,.28*bank*shade);
}
for(let row=0;row<groundCount;row++)for(let col=0;col<groundCount;col++){
 const x=-groundHalf+col*groundStep,z=-groundHalf+row*groundStep;
 if(Math.abs(x-(29+Math.sin(z*.07)*4))<3.2)continue;
 if(Math.hypot(x,z)>53.2||Math.hypot(x+groundStep,z)>53.2||Math.hypot(x,z+groundStep)>53.2)continue;
 const a=row*groundStride+col;
 groundIndices.push(a,a+groundStride,a+1,a+1,a+groundStride,a+groundStride+1);
}
const groundGeometry=new T.BufferGeometry();
groundGeometry.setAttribute('position',new T.Float32BufferAttribute(groundVertices,3));
groundGeometry.setAttribute('color',new T.Float32BufferAttribute(groundColors,3));
groundGeometry.setAttribute('uv',new T.Float32BufferAttribute(groundUVs,2));
groundGeometry.setIndex(groundIndices);
groundGeometry.computeVertexNormals();
mesh(groundGeometry,grass,0,0,0,scene,false,true);

const waterGeo=new T.PlaneGeometry(280,280,mobile?36:56,mobile?36:56);
const waterMat=new T.MeshStandardMaterial({map:waterMap,color:0x2f6d7c,roughness:.08,metalness:.34,envMapIntensity:1.5});
const waterUniforms={uTime:{value:0}};
waterMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=waterUniforms.uTime;
 shader.vertexShader='uniform float uTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.z += sin(transformed.x*.14 + uTime*1.2)*.07 + cos(transformed.y*.17 + uTime*.9)*.05;`);
};
const water=mesh(waterGeo,waterMat,18,-.86,0,scene,false,true);
water.rotation.x=-Math.PI/2;

const hillItems=[];
for(let i=0;i<10;i++){
 const a=i/10*Math.PI*2+.35,rad=98+(i%3)*7;
 hillItems.push({x:Math.cos(a)*rad,y:-1.8,z:Math.sin(a)*rad,sx:16+(i%3)*4,sy:4.4+(i%3)*.8,sz:13+(i%2)*3,ry:a});
}
const hills=instance(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:0x4e6548,roughness:1}),hillItems,false,true);

const loop=new T.CatmullRomCurve3([[-23,1],[-18,14],[-3,21],[14,15],[24,3],[17,-15],[-1,-21],[-18,-12]].map(([x,z])=>new T.Vector3(x,0,z)),true,'catmullrom',.4);
const branches=[new T.CatmullRomCurve3([loop.getPointAt(.12),new T.Vector3(-8,0,7),new T.Vector3(-1,0,1),new T.Vector3(10,0,-4),loop.getPointAt(.6)]),new T.CatmullRomCurve3([loop.getPointAt(.35),new T.Vector3(9,0,7),new T.Vector3(3,0,2),new T.Vector3(-9,0,-4),loop.getPointAt(.85)])];
function sideAt(curve,t){const tangent=curve.getTangentAt(t);return new T.Vector3(-tangent.z,0,tangent.x).normalize();}
function strip(curve,width,y,mat,offset=0){
 const positions=[],uv=[],indices=[],count=curve===loop?320:120,length=curve.getLength();
 for(let i=0;i<=count;i++){
  const t=i/count,p=curve.getPointAt(t),side=sideAt(curve,t);
  for(const sign of [-1,1]){
   const q=p.clone().addScaledVector(side,offset+sign*width/2);
   positions.push(q.x,y,q.z);
   uv.push(sign===-1?0:1,t*length/2.4);
  }
 }
 for(let i=0;i<count;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 return mesh(geo,mat,0,0,0,scene,false,true);
}
strip(loop,6.6,-.06,paving);
strip(loop,3.4,.015,asphalt);
strip(loop,.09,.022,new T.MeshStandardMaterial({color:0xd9d1b4,roughness:.72}));
branches.forEach(c=>{strip(c,4.8,-.05,paving);strip(c,2.5,.01,asphalt);});

const samples=[loop,...branches].flatMap(c=>Array.from({length:200},(_,i)=>c.getPointAt(i/199)));
const colliders=[],buildings=[],stops=[];
const names=['云端车站','风铃公寓','花匠小屋','茶室','玻璃工坊','山岚书店','星光宝藏','旧城旅馆','艺术馆','天文商店','小剧场','钟表铺','碧湾港口','珊瑚酒店','灯塔公寓','航海博物馆','码头餐厅','海风花园','城市宝藏','森林别墅','音乐厅','植物研究所','云顶庄园','观景酒店'];
function shopSign(text,p,heading,scale){
 const c=document.createElement('canvas');
 c.width=384;c.height=96;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#243f3d';ctx.fillRect(0,0,384,96);
 ctx.strokeStyle='#bfa46e';ctx.lineWidth=5;ctx.strokeRect(3,3,378,90);
 ctx.fillStyle='#f1ead7';ctx.font='bold 40px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(text,192,48,350);
 const texture=new T.CanvasTexture(c);
 texture.colorSpace=T.SRGBColorSpace;
 const panel=mesh(new T.PlaneGeometry(2.15*scale,.54*scale),new T.MeshStandardMaterial({map:texture,roughness:.55}),p.x+Math.sin(heading)*1.48*scale,2.06*scale,p.z+Math.cos(heading)*1.48*scale,scene,false,true);
 panel.rotation.y=heading;
}
function placeBuilding(index,p,heading,scale=1){
 const g=art.building(index);
 g.userData.artIndex=index;
 g.position.copy(p);
 g.rotation.y=heading;
 g.scale.setScalar(scale);
 scene.add(g);
 buildings.push(g);
 colliders.push({x:p.x,z:p.z,angle:heading,w:3.6*scale/2+.2,d:2.65*scale/2+.2});
 return g;
}
for(let i=0;i<24;i++){
 const t=i/24,p=loop.getPointAt(t),normal=sideAt(loop,t);
 for(const sign of [-1,1]){
  if(sign===1&&[2,3,4,11,12,18].includes(i))continue;
  const anchor=p.clone().addScaledVector(normal,sign*(5.1+(i%3)*.35)),heading=Math.atan2(p.x-anchor.x,p.z-anchor.z),scale=.9+(i%4)*.06;
  placeBuilding((i*5+(sign+1))%6,anchor,heading,scale);
  shopSign(names[i],anchor,heading,scale);
 }
 stops.push(p);
}
for(let i=0;i<24;i++){
 if([3,4,12,18].includes(i))continue;
 const t=(i+.5)/24,p=loop.getPointAt(t),a=p.clone().addScaledVector(sideAt(loop,t),-5.3);
 placeBuilding(i+2,a,Math.atan2(p.x-a.x,p.z-a.z),.72);
}
for(let i=0;i<14;i++){
 const angle=i*2.399,rad=29+(i%3)*4,p=new T.Vector3(Math.cos(angle)*rad,0,Math.sin(angle)*rad);
 placeBuilding(i,p,angle+Math.PI/2,.9+(i%3)*.12);
}
for(let b=0;b<branches.length;b++)for(let i=1;i<7;i++){
 if(i===3||i===4)continue;
 const t=i/8,p=branches[b].getPointAt(t),n=sideAt(branches[b],t),a=p.clone().addScaledVector(n,(i%2?1:-1)*4);
 if(buildings.some(g=>g.position.distanceTo(a)<4))continue;
 placeBuilding(i+b*3,a,Math.atan2(p.x-a.x,p.z-a.z),.86);
}

box(13,.3,4,paving,30,.04,-1,scene,false,true);
for(const z of [-3,1]){
 box(13,.07,.07,iron,30,1,z);
 for(let x=24;x<=36;x+=.7)box(.04,1,.04,iron,x,.5,z,scene,false,true);
}
mesh(new T.CylinderGeometry(5,5,.08,48),paving,2,-.03,1,scene,false,true);
cylinder(1.1,1.3,.45,stone,2,.22,1);
cylinder(.98,.98,.06,new T.MeshStandardMaterial({color:0x6eafbf,roughness:.12,metalness:.22,envMapIntensity:1.2}),2,.47,1,scene,false,true);
cylinder(.12,.2,1.5,stone,2,1.05,1);
const droplets=[];
for(let i=0;i<12;i++)droplets.push(mesh(new T.SphereGeometry(.045,6,6),0xbce9ef,2+Math.sin(i)*.6,1.5,1+Math.cos(i)*.6,scene,false,false));

const clock=placeBuilding(5,new T.Vector3(-4,0,1),Math.PI/2,.9);
cylinder(.65,.85,5.4,stone,-4,7,1);
mesh(new T.ConeGeometry(1.05,1.1,8),0x496e71,-4,10.15,1);
for(let i=0;i<4;i++){
 const group=new T.Group();
 group.position.set(-4,8.5,1);
 group.rotation.y=i*Math.PI/2;
 scene.add(group);
 mesh(new T.CircleGeometry(.44,24),0xebe3c8,0,0,.66,group,false,true);
 box(.035,.37,.02,iron,0,.13,.68,group,false,true);
 box(.3,.035,.02,iron,.12,0,.68,group,false,true);
}

const treeSpots=[];
function tree(x,z,s=1){treeSpots.push({x,z,s,ry:Math.random()*Math.PI*2,pine:treeSpots.length%3===0});}
for(let i=0;i<90;i++){
 const a=i*2.399,rad=5+(i%13)*3,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
 if(samples.some(p=>(p.x-x)**2+(p.z-z)**2<14)||buildings.some(g=>(g.position.x-x)**2+(g.position.z-z)**2<13))continue;
 tree(x,z,.8+i%3*.18);
}
const trunks=[],crownsA=[],crownsB=[],crownsC=[],pines=[];
for(const spot of treeSpots){
 trunks.push({x:spot.x,y:1.15*spot.s,z:spot.z,sx:spot.s,sy:spot.s*1.15,sz:spot.s,ry:spot.ry});
 if(spot.pine){
  pines.push({x:spot.x,y:2.05*spot.s,z:spot.z,s:spot.s*1.15,ry:spot.ry});
  pines.push({x:spot.x,y:2.85*spot.s,z:spot.z,sx:spot.s*.82,sy:spot.s*.95,sz:spot.s*.82,ry:spot.ry+.4});
  pines.push({x:spot.x,y:3.5*spot.s,z:spot.z,sx:spot.s*.55,sy:spot.s*.7,sz:spot.s*.55,ry:spot.ry+.8});
 }else{
  crownsA.push({x:spot.x,y:2.25*spot.s,z:spot.z,s:spot.s*1.15,ry:spot.ry});
  crownsB.push({x:spot.x+.28*spot.s,y:2.55*spot.s,z:spot.z-.16*spot.s,s:spot.s*.95,ry:spot.ry});
  crownsC.push({x:spot.x-.24*spot.s,y:2.62*spot.s,z:spot.z+.2*spot.s,s:spot.s*.88,ry:spot.ry});
 }
}
instance(new T.CylinderGeometry(.08,.16,2.2,8),bark,trunks,true,true);
instance(new T.SphereGeometry(.78,9,7),leafA,crownsA,true,true);
instance(new T.SphereGeometry(.62,8,6),leafB,crownsB,false,true);
instance(new T.SphereGeometry(.56,8,6),leafC,crownsC,false,true);
instance(new T.ConeGeometry(.86,1.7,8),leafC,pines,true,true);

const lampPoles=[],lampHeads=[];
for(let i=0;i<52;i++){
 const t=i/52,p=loop.getPointAt(t).addScaledVector(sideAt(loop,t),2.8);
 lampPoles.push({x:p.x,y:1.25,z:p.z});
 lampHeads.push({x:p.x,y:2.58,z:p.z});
}
instance(new T.CylinderGeometry(.035,.055,2.5,7),iron,lampPoles,false,true);
instance(new T.SphereGeometry(.13,8,6),lampGlow,lampHeads,false,false);

const stopFlags=stops.map((p,i)=>{
 const pos=p.clone().addScaledVector(sideAt(loop,i/24),2.2),g=new T.Group();
 g.position.copy(pos);
 scene.add(g);
 cylinder(.018,.025,.85,iron,0,.4,0,g,false);
 const flag=box(.38,.22,.025,stone.clone(),.18,.75,0,g,false,true);
 g.userData.flag=flag;
 return g;
});

const railCurve=new T.CatmullRomCurve3(Array.from({length:100},(_,i)=>loop.getPointAt(i/100).addScaledVector(sideAt(loop,i/100),-2.2)),true);
for(const offset of [-.28,.28]){
 const curve=new T.CatmullRomCurve3(Array.from({length:180},(_,i)=>railCurve.getPointAt(i/180).addScaledVector(sideAt(railCurve,i/180),offset)),true);
 mesh(new T.TubeGeometry(curve,220,.025,5,true),iron,0,.07,0,scene,false,true);
}
const tram=new T.Group();
scene.add(tram);
box(.95,.95,2.4,0x627f72,0,.65,0,tram);
box(1.02,.14,2.5,stone,0,1.18,0,tram);
const glass=new T.MeshStandardMaterial({color:0x29444c,roughness:.12,metalness:.35,envMapIntensity:1.3});
for(let z=-.8;z<=.8;z+=.5)for(const x of [-.485,.485])box(.025,.45,.35,glass,x,.9,z,tram,false,true);
for(const x of [-.44,.44])for(const z of [-.8,.8])cylinder(.16,.16,.07,iron,x,.14,z,tram,false).rotation.z=Math.PI/2;

let buildingBatches=[];
function batchBuildings(){
 scene.updateMatrixWorld(true);
 const batches=new Map();
 for(const building of buildings)building.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,key=o.geometry.uuid+'_'+m.color.getHex()+'_'+(m.map?.uuid||'')+'_'+m.roughness;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(o);
 });
 for(const items of batches.values()){
  if(items.length<2)continue;
  const inst=new T.InstancedMesh(items[0].geometry,items[0].material,items.length);
  items.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.parent.remove(o);});
  inst.castShadow=true;
  inst.receiveShadow=true;
  scene.add(inst);
  buildingBatches.push(inst);
 }
}
batchBuildings();
function upgradeBuildings(){
 for(const batch of buildingBatches){scene.remove(batch);batch.dispose();}
 buildingBatches=[];
 for(const root of buildings){root.clear();root.add(art.building(root.userData.artIndex));}
 batchBuildings();
 canvas.dataset.buildingMode=art.buildingMode;
}

let personCounter=0;
function person(color){
 const group=new T.Group(),variant=personCounter++,rig=art.avatar(color,variant);
 group.add(rig.root);
 group.scale.setScalar(1.3);
 group.userData={rig,color,variant,path:[],lastPos:null,heading:0};
 scene.add(group);
 return group;
}
const actors=colors.map(person),visitor=person(0x889a7b),pedestrians=Array.from({length:mobile?6:8},(_,i)=>person(colors[i%4]));
visitor.visible=false;

let detailJob=null,detailRetries=0;
function publishDetails(phase){
 canvas.dataset.detailState=phase;
 window.dispatchEvent(new CustomEvent('wonder-detail-state',{detail:{phase,...art.quality(),sky:canvas.dataset.sky==='ready'}}));
}
function upgradeDetails(){
 if(detailJob)return detailJob;
 publishDetails('loading');
 detailJob=(async()=>{
  await Promise.allSettled([upgradeSky(),art.startDetails(()=>{
   for(const actor of [...actors,visitor,...pedestrians]){
    const old=actor.userData.rig;
    old.mixer.stopAllAction();
    actor.remove(old.root);
    const geometries=new Set(),materials=new Set();
    old.root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
    for(const geometry of geometries)geometry.dispose();
    for(const material of materials)material.dispose();
    const rig=art.avatar(actor.userData.color,actor.userData.variant);
    actor.add(rig.root);
    actor.userData.rig=rig;
   }
   canvas.dataset.avatarMode=art.avatarMode;
  },upgradeBuildings)]);
  const q=art.quality(),complete=q.avatars&&q.buildings&&q.textures&&canvas.dataset.sky==='ready';
  publishDetails(complete?'ready':'incomplete');
  if(!complete&&detailRetries++<1)setTimeout(upgradeDetails,4000);
 })().finally(()=>{detailJob=null;});
 return detailJob;
}

let state,focus=0,roaming=false,firstPerson=false,mapView=false,angle=0,pitch=0,zoom=1,last=0,time=0,ready=false,drag=null,lastMoving=false,returnToLobby=false,detailsStarted=false,touchKeys=new Set(),fpsEma=48,qualityDropped=false;
const keys=new Set(),look=new T.Vector3(),target=new T.Vector3(),lookTarget=new T.Vector3();
const $=id=>document.getElementById(id);
const mapButton=$('camera');
mapButton.title='切换全景地图';
const walkButton=document.createElement('button');
walkButton.id='explore';
walkButton.title='街道漫游';
walkButton.setAttribute('aria-label','街道漫游');
walkButton.innerHTML='<i data-lucide="person-standing"></i>';
mapButton.after(walkButton);
window.lucide?.createIcons();
const pad=document.createElement('div');
pad.id='walkPad';
for(const [label,key,icon] of [['前进','w','arrow-up'],['向左移动','a','arrow-left'],['后退','s','arrow-down'],['向右移动','d','arrow-right']]){
 const b=document.createElement('button');
 b.dataset.direction=key;
 b.setAttribute('aria-label',label);
 b.title=label;
 b.innerHTML=`<i data-lucide="${icon}"></i>`;
 pad.append(b);
}
canvas.parentElement.append(pad);
window.lucide?.createIcons();
const touchPad=bindDirectionPad(pad,value=>{touchKeys=value;for(const button of pad.children)button.toggleAttribute('data-pressed',value.has(button.dataset.direction));});
const pressed=key=>keys.has(key)||touchKeys.has(key);
function clearInput(){keys.clear();touchPad.clear();drag=null;}
function explore(value,notify=true){
 if(roaming===value)return;
 roaming=value;firstPerson=false;mapView=false;angle=pitch=0;clearInput();
 visitor.visible=value;
 pad.style.display=value?'grid':'none';
 for(const cls of ['.action','.players','.feed'])document.querySelector(cls).style.display=value?'none':'';
 $('pauseLayer').style.display=!value&&state?.status==='paused'?'flex':'none';
 if(value){returnToLobby=$('lobby').open;visitor.position.copy(actors[focus].position);visitor.userData.heading=actors[focus].userData.heading;$('lobby').close();}
 else if(notify)window.dispatchEvent(new CustomEvent('wonder-explore-exit',{detail:{returnToLobby}}));
 ready=false;resize();
}
walkButton.onclick=()=>explore(!roaming);
const visit=document.createElement('button');
visit.id='visitCity';
visit.textContent='先逛逛城市';
visit.style.width='100%';
visit.onclick=()=>explore(true);
$('lobby').append(visit);

function resize(){
 const rect=canvas.getBoundingClientRect();
 renderer.setSize(rect.width,rect.height,false);
 camera.aspect=rect.width/rect.height;
 camera.fov=mapView?43:61;
 camera.far=mapView?1200:240;
 scene.fog.near=mapView?420:42;
 scene.fog.far=mapView?980:128;
 camera.updateProjectionMatrix();
}
window.addEventListener('resize',()=>{clearInput();resize();});
canvas.onpointerdown=e=>{if(drag)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pitch};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();angle=drag.angle+(e.clientX-drag.x)*.005;pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.004,-.3,.65);};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.0004,.8,1.4);};
window.addEventListener('keydown',e=>{if(!roaming||document.querySelector('dialog[open]'))return;const key={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[e.key]||e.key.toLowerCase();if(['w','a','s','d'].includes(key)){keys.add(key);e.preventDefault();}});
window.addEventListener('keyup',e=>keys.delete({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[e.key]||e.key.toLowerCase()));
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);

function update(value){
 state=value;
 actors.forEach((g,i)=>{
  if(i>=value.players.length){g.visible=false;return;}
  const pos=value.players[i].pos,old=g.userData.lastPos,p=stops[pos].clone().addScaledVector(sideAt(loop,pos/24),(i-1.5)*.62);
  if(old===null){g.position.copy(p);const t=loop.getTangentAt(pos/24);g.userData.heading=Math.atan2(t.x,t.z);}
  else if(pos!==old){
   g.userData.path=[];
   for(let j=(old+1)%24;j!==(pos+1)%24;j=(j+1)%24){
    for(let step=1;step<=8;step++){
     const t=(((j-1+24)%24)+step/8)/24%1;
     g.userData.path.push(loop.getPointAt(t).addScaledVector(sideAt(loop,t),(i-1.5)*.62));
    }
   }
   focus=i;
  }
  g.userData.lastPos=pos;
 });
 if(!actors.some(a=>a.userData.path.length))focus=value.turn;
 stopFlags.forEach((g,i)=>{
  const prop=value.props[i];
  g.userData.flag.material.color.setHex(prop?colors[prop.owner]:0xbdb9a6);
  g.userData.flag.scale.y=prop?.level||1;
 });
}
function canWalk(p){
 if(Math.abs(p.x)>48||Math.abs(p.z)>48)return false;
 if(Math.abs(p.x-(29+Math.sin(p.z*.07)*4))<3.6&&!(p.x>=23&&p.x<=37&&p.z>=-2.8&&p.z<=.8))return false;
 return !colliders.some(c=>{
  const dx=p.x-c.x,dz=p.z-c.z,cs=Math.cos(c.angle),sn=Math.sin(c.angle);
  return Math.abs(dx*cs-dz*sn)<c.w&&Math.abs(dx*sn+dz*cs)<c.d;
 });
}
function lerpAngle(current,goal,t){
 let diff=goal-current;
 while(diff>Math.PI)diff-=Math.PI*2;
 while(diff<-Math.PI)diff+=Math.PI*2;
 return current+diff*t;
}
function updateShadow(actor){
 if(mapView){
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:4,far:140});
  sun.position.set(-22,42,18);
  sun.target.position.set(0,0,0);
 }else{
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:4,far:80});
  sun.position.set(actor.position.x-16,30,actor.position.z+12);
  sun.target.position.copy(actor.position);
 }
 sun.shadow.camera.updateProjectionMatrix();
 sun.target.updateMatrixWorld();
}
function adaptQuality(dt){
 const fps=1/Math.max(dt,.001);
 fpsEma=fpsEma*.92+fps*.08;
 if(!qualityDropped&&fpsEma<34){
  qualityDropped=true;
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.15));
  renderer.shadowMap.enabled=fpsEma>22;
  pedestrians.forEach((g,i)=>g.visible=i<4);
  resize();
 }
}
function animate(now){
 requestAnimationFrame(animate);
 if(document.hidden){last=now;return;}
 if(!detailsStarted){detailsStarted=true;setTimeout(upgradeDetails,80);}
 const rawDt=(now-last)/1000||0;
 last=now;
 const dt=Math.min(.05,rawDt);
 adaptQuality(rawDt||dt);
 const paused=state?.status==='paused';
 if(!paused)time+=dt;
 waterUniforms.uTime.value=time;
 waterMap.offset.x=time*.012;
 waterMap.offset.y=time*.008;
 actors.forEach((g,i)=>{
  g.visible=!roaming&&i<(state?.players.length||2);
  let moving=false;
  if(g.userData.path.length&&!paused){
   const delta=g.userData.path[0].clone().sub(g.position),distance=delta.length(),speed=3.6;
   if(distance<dt*speed)g.position.copy(g.userData.path.shift());
   else{g.position.addScaledVector(delta.normalize(),dt*speed);g.userData.heading=Math.atan2(delta.x,delta.z);}
   moving=true;
  }
  pose(g,moving,dt,paused);
 });
 if((keys.size||touchKeys.size||drag)&&document.querySelector('dialog[open]'))clearInput();
 if(roaming){
  const forward=new T.Vector3(Math.sin(visitor.userData.heading+angle),0,Math.cos(visitor.userData.heading+angle)),right=new T.Vector3(-forward.z,0,forward.x),delta=forward.multiplyScalar(Number(pressed('w'))-Number(pressed('s'))).addScaledVector(right,Number(pressed('d'))-Number(pressed('a')));
  if(delta.lengthSq()){
   delta.normalize().multiplyScalar(dt*2.35);
   const next=visitor.position.clone().add(delta);
   if(canWalk(next))visitor.position.copy(next);
  }
  pose(visitor,delta.lengthSq()>0,dt,false);
 }
 visitor.visible=roaming&&!firstPerson;
 pedestrians.forEach((g,i)=>{
  if(qualityDropped&&i>=4){g.visible=false;return;}
  g.visible=true;
  const t=(time*(.0024+i%3*.0002)+i/pedestrians.length)%1,p=loop.getPointAt(t).addScaledVector(sideAt(loop,t),2.45),tangent=loop.getTangentAt(t);
  g.position.copy(p);
  g.userData.heading=Math.atan2(tangent.x,tangent.z);
  pose(g,true,dt,paused);
 });
 const tramT=time*.0032%1,tramP=railCurve.getPointAt(tramT),tramDirection=railCurve.getTangentAt(tramT);
 tram.position.copy(tramP);
 tram.rotation.y=Math.atan2(tramDirection.x,tramDirection.z);
 droplets.forEach((g,i)=>g.position.y=1.3+Math.sin(time*3+i)*.35);
 const actor=roaming?visitor:actors[focus],heading=actor.userData.heading+angle;
 updateShadow(actor);
 if(mapView){
  const distance=Math.max(74,75/camera.aspect)*zoom;
  target.set(Math.sin(.55+angle)*distance,distance*(.8+pitch*.5),Math.cos(.55+angle)*distance);
  lookTarget.set(0,0,0);
 }else if(firstPerson&&roaming){
  target.set(actor.position.x,1.52,actor.position.z);
  lookTarget.set(actor.position.x+Math.sin(heading)*5,1.5-Math.sin(pitch)*5,actor.position.z+Math.cos(heading)*5);
 }else{
  const back=(camera.aspect<.8?5.7:5.3)*zoom;
  target.set(actor.position.x-Math.sin(heading+.12)*back,2.9*zoom+Math.sin(pitch)*back,actor.position.z-Math.cos(heading+.12)*back);
  lookTarget.set(actor.position.x+Math.sin(heading)*1.8,1.1,actor.position.z+Math.cos(heading)*1.8);
 }
 if(!ready){camera.position.copy(target);look.copy(lookTarget);ready=true;}
 else{camera.position.lerp(target,1-Math.exp(-4.4*dt));look.lerp(lookTarget,1-Math.exp(-5.2*dt));}
 camera.lookAt(look);
 if(hills)hills.visible=!mapView;
 canvas.dataset.view=mapView?'map':firstPerson&&roaming?'first-person':roaming?'walk':'street';
 canvas.dataset.pitch=pitch.toFixed(3);
 canvas.dataset.art='rigged-pbr';
 canvas.dataset.actor=actor.position.x.toFixed(2)+','+actor.position.z.toFixed(2);
 const moving=actors.some(g=>g.userData.path.length);
 canvas.dataset.moving=String(moving);
 if(moving!==lastMoving){lastMoving=moving;window.dispatchEvent(new Event('wonder-motion'));}
 renderer.render(scene,camera);
}
function pose(g,moving,dt,paused){
 const r=g.userData.rig;
 r.weight+=(Number(moving)-r.weight)*Math.min(1,dt*8);
 r.walk.setEffectiveWeight(r.weight);
 r.idle.setEffectiveWeight(1-r.weight);
 if(!paused)r.mixer.update(dt);
 g.rotation.y=lerpAngle(g.rotation.y,g.userData.heading,1-Math.exp(-12*dt));
}
resize();
requestAnimationFrame(animate);
return {
 update,
 retryDetails:upgradeDetails,
 isMoving:()=>actors.some(g=>g.userData.path.length),
 isExploring:()=>roaming,
 setExploring:value=>explore(value,false),
 reset(value){
  explore(false,false);
  clearInput();
  for(const actor of actors){actor.userData.path=[];actor.userData.lastPos=null;}
  focus=value.turn;
  firstPerson=mapView=false;
  angle=pitch=0;
  zoom=1;
  ready=false;
  update(value);
  resize();
 },
 home(){
  if(roaming){firstPerson=!firstPerson;mapView=false;mapButton.title=firstPerson?'返回第三人称':'切换第一人称';}
  else{mapView=!mapView;mapButton.title=mapView?'返回街景':'切换全景地图';}
  angle=pitch=0;
  zoom=1;
  ready=false;
  resize();
 }
};
}
