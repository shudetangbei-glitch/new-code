import * as T from "./vendor/three/three.module.min.js";

const tau = Math.PI * 2;
const sides = [-1, 1];
const steel = 0x798694, white = 0xd8d7ca, dark = 0x222c38, red = 0xcd4820;
const box = new T.BoxGeometry().toNonIndexed();
const barrel = new T.CylinderGeometry(1, 1, 1, 16).rotateX(Math.PI / 2).toNonIndexed();

// Bake the plating into one draw call. Coordinates are local, nose toward -Z.
function assembly(parent, lit = true) {
  const positions = [], colors = [], uvs = [];
  const point = new T.Vector3(), matrix = new T.Matrix4();
  function part(color, x,y,z, w,h,d, rx=0,ry=0,rz=0, shape=box) {
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz));
    matrix.scale(point.set(w,h,d)).setPosition(x,y,z);
    const c = new T.Color(color);
    const p = shape.attributes.position;
    for (let i=0; i<p.count; i++) {
      point.fromBufferAttribute(p,i).applyMatrix4(matrix);
      positions.push(point.x,point.y,point.z);
      colors.push(c.r,c.g,c.b);
      const uv=shape.attributes.uv;
      uvs.push(uv.getX(i),uv.getY(i));
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
    geo.computeVertexNormals();
    const mat = lit ? new T.MeshStandardMaterial({metalness:0.42,roughness:0.44,vertexColors:true})
      : new T.MeshBasicMaterial({vertexColors:true});
    const mesh = new T.Mesh(geo,mat);
    parent.add(mesh);
    return mesh;
  }
  return {part,finish};
}

function plate(points) {
  const shape = new T.Shape(points.map(([x,z]) => new T.Vector2(x,-z)));
  return new T.ExtrudeGeometry(shape,{depth:1, bevelSegments:1, bevelSize:0.012, bevelThickness:0.07})
    .rotateX(-Math.PI/2);
}

export function fighter(scene, glow) {
  const root = new T.Group(), body = new T.Group();
  root.add(body);
  scene.add(root);
  const hull = assembly(body), lamps = assembly(body,false);
  const add = hull.part;
  const flames = [], jets = [], fins = [], weapons = [];
  const spine = plate([[-.09,-3.3],[.09,-3.3],[.54,-.86],[.54,1.22],[-.54,1.22],[-.54,-.86]]);
  add(steel,0,-.2,0,1,.42,1,0,0,0,spine);
  add(white,0,.2,0,.9,.13,.97,0,0,0,spine);
  add(dark,0,.34,-2.58,.07,.02,1.14);
  const canopy = new T.Mesh(new T.SphereGeometry(1,32,16),
    new T.MeshStandardMaterial({color:0x184761,metalness:.67,roughness:.16,emissive:0x031823}));
  canopy.scale.set(.37,.4,.96);
  canopy.position.set(0,.3,-.83);
  body.add(canopy);
  for (const z of [-1.26,-.46]) {
    const hoop = new T.Mesh(new T.TorusGeometry(.37,.018,5,24),new T.MeshStandardMaterial({color:dark}));
    hoop.position.set(0,.3,z);
    hoop.scale.set(.92,.99,1);
    body.add(hoop);
  }
  const wing = plate([[.4,-1.45],[3.03,1.15],[2.98,1.59],[1.1,1.16],[.48,1.36]]);
  const trim = plate([[1.24,-.48],[2.93,1.17],[2.94,1.4],[1.26,.19]]);
  const tail = plate([[-.47,0],[.44,-.94],[.86,-.98],[.72,0]]);
  for (const s of sides) {
    add(dark,0,-.12,0,s,.16,1,0,0,0,wing);
    add(white,0,.035,0,s*.98,.055,.98,0,0,0,wing);
    add(steel,0,.103,0,s,.024,1,0,0,0,trim);
    add(red,s*2.37,.136,1.04,.17,.024,.88,0,-s*.15);
    add(dark,s*2.88,.065,1,.11,.15,1.16);
    lamps.part(s<0?0xff4121:0x73faff,s*2.88,.08,1.59,.08,.08,.05);
    for (let i=0;i<5;i++) add(dark,s*(1.42+i*.11),.11,.74+i*.068,.045,.025,.48,0,-s*.24);
    add(steel,s*.75,.04,.26,.74,.62,2.62);
    add(dark,s*.75,.08,.29,.37,.37,2.93,0,0,0,barrel);
    add(white,s*.75,.37,.04,.55,.12,1.94,-.04);
    add(red,s*.75,.444,.15,.15,.024,1.56,-.04);
    add(dark,s*1.17,.04,-.11,.12,.15,2.58);
    add(steel,s*1.17,.04,-1.65,.055,.055,.86,0,0,0,barrel);
    for(let i=0;i<6;i++) {
      add(i%2?steel:dark,s*.75,.08,1.1+i*.13,.396-i*.011,.396-i*.011,.123,0,0,0,barrel);
      add(dark,s*.27,.36,.25+i*.14,.33,.09,.065,.33);
    }
    for (const [r,z,c] of [[.296,1.84,0x1666df],[.245,1.86,0x55cdff],[.164,1.88,0xeaffff]]) {
      lamps.part(c,s*.75,.08,z,r,r,.035,0,0,0,barrel);
    }
    for(let i=0;i<5;i++){
      const x=s*(1.36+.254*i);
      add(dark,x,.105,1.22+.058*i,.014,.019,.29);
      add(steel,x,.117,1.18+.058*i,.22,.035,.14);
    }
    for(let i=0;i<16;i++){
      const a=tau*i/16;
      add(i%2?dark:steel,s*.75+.327*Math.cos(a),.08+.327*Math.sin(a),1.69,.064,.116,.42,0,0,a);
    }
    const fin = new T.Group();
    fin.position.set(s*1.13,.16,.64);
    const layers = assembly(fin);
    layers.part(steel,0,0,0,1,1,.092,0,-Math.PI/2,0,tail.clone().rotateX(Math.PI/2));
    layers.part(red,0,.78,.55,.104,.113,.37);
    layers.finish();
    body.add(fin);
    fins.push(fin);
    const flame = new T.Sprite(new T.SpriteMaterial({map:glow,color:0x39baff,blending:T.AdditiveBlending,depthWrite:false}));
    flame.position.set(s*.75,.08,2);
    body.add(flame);
    flames.push(flame);
    const jet = new T.Mesh(new T.ConeGeometry(.225,1,16).translate(0,.5,0).rotateX(Math.PI/2),
      new T.MeshBasicMaterial({color:0x69ceff,transparent:true,opacity:.65,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false}));
    const jetPos=jet.geometry.attributes.position;
    const heat=[];
    for(let i=0;i<jetPos.count;i++){
      const intensity=1-jetPos.getZ(i);
      heat.push(intensity,intensity,intensity);
    }
    jet.geometry.setAttribute("color",new T.Float32BufferAttribute(heat,3));
    jet.position.set(s*.75,.08,1.89);
    jets.push(jet);
    body.add(jet);
  }
  const armor = hull.finish();
  const panels=document.createElement("canvas");
  panels.width=panels.height=512;
  const paint=panels.getContext("2d");
  paint.fillStyle="#c9c9c9";
  paint.fillRect(0,0,512,512);
  let seed=19;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<512;i+=64) for(let j=0;j<512;j+=128) {
    const gray=Math.floor(217+random()*38);
    paint.fillStyle="rgb("+gray+","+gray+","+gray+")";
    paint.fillRect(i+1,j+1,62,126);
    paint.fillStyle="#868686";
    paint.fillRect(i+3,j+6,3,3);
    paint.fillRect(i+56,j+6,3,3);
    if(random()<.38) for(let n=0;n<6;n++) paint.fillRect(i+8,j+100+n*3,30,1);
  }
  armor.material.map=new T.CanvasTexture(panels);
  armor.material.map.wrapS=armor.material.map.wrapT=T.RepeatWrapping;
  armor.material.bumpMap=armor.material.map;
  armor.material.bumpScale=.003;
  // Small baked reflection panorama for polished metal and the canopy.
  const env=document.createElement("canvas");
  env.width=512; env.height=256;
  const envCtx=env.getContext("2d");
  const gradient=envCtx.createLinearGradient(0,0,0,256);
  for(const [t,c] of [[0,"#222535"],[.33,"#738ebb"],[.45,"#f2faff"],[.48,"#1d2c40"],[1,"#040711"]])
    gradient.addColorStop(t,c);
  envCtx.fillStyle=gradient;
  envCtx.fillRect(0,0,512,256);
  envCtx.fillStyle="#fff6db";
  envCtx.fillRect(82,30,40,67);
  envCtx.fillRect(304,60,90,8);
  const reflection=new T.CanvasTexture(env);
  reflection.mapping=T.EquirectangularReflectionMapping;
  reflection.colorSpace=T.SRGBColorSpace;
  armor.material.envMap=reflection;
  armor.material.envMapIntensity=.64;
  canopy.material.envMap=reflection;
  canopy.material.envMapIntensity=1.45;
  lamps.finish();
  for (let i=0;i<5;i++) {
    const module = assembly(body);
    for(const s of sides) {
      const x=s*(1.34+i*.29);
      module.part(dark,x,.19,.55,.24,.22,1.15);
      module.part(steel,x,.2,-.33,.084,.084,.8,0,0,0,barrel);
      module.part(red,x,.31,.85,.19,.03,.32);
    }
    weapons.push(module.finish());
  }
  const hex = document.createElement("canvas");
  hex.width=512; hex.height=256;
  const ctx=hex.getContext("2d");
  ctx.strokeStyle="#8cffff"; ctx.lineWidth=1;
  for(let j=0;j<=16;j++) for(let i=0;i<=32;i++) {
    ctx.beginPath();
    for(let k=0;k<=6;k++) ctx.lineTo(i*16+(j%2)*8+9.23*Math.sin(k*tau/6),j*16+10.66*Math.cos(k*tau/6));
    ctx.stroke();
  }
  const shieldBubble = new T.Mesh(new T.SphereGeometry(3.1,40,24),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(hex),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  shieldBubble.scale.y=.51;
  root.add(shieldBubble);
  root.scale.setScalar(.82);
  const impact=new T.Group();
  const ripple=new T.Mesh(new T.RingGeometry(.92,1,36),new T.MeshBasicMaterial({
    color:0x6cf6ff,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide
  }));
  ripple.position.z=2.78;
  impact.add(ripple);
  impact.visible=false;
  scene.add(impact);
  const aura=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9a14,transparent:true,
    opacity:.47,depthWrite:false,blending:T.AdditiveBlending}));
  aura.scale.set(8,5,1);
  aura.position.y=-.42;
  body.add(aura);
  return {root,body,flames,shieldBubble,jets,fins,weapons,impact,aura};
}

export const sectors = ["蔚蓝星域","赤焰星域","碎星墓场","雷暴星云","黑洞禁区"];
// A scrolling flight corridor stays below the collision plane. All decoration
// is batched and uses distance flown, including acceleration and dash.
function flightLayer(scene, uniforms) {
  const root = new T.Group();
  scene.add(root);
  const surface = new T.Mesh(new T.PlaneGeometry(360,240).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      uniforms, transparent:true, depthWrite:false,
      vertexShader:`
        varying vec2 ground;
        void main(){
          ground = position.xz + vec2(0.,-96.);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 ground;
        uniform float zone, travel, clock;
        uniform sampler2D terrain;
        void main(){
          vec2 p = ground - vec2(0.,travel);
          float edge = 1.-smoothstep(38.,155.,length(ground));
          float x = abs(p.x);
          vec3 col;
          if(zone==0.){
            vec2 tile = fract(p/vec2(3.,7.));
            float gap=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y));
            float panel = fract(sin(dot(floor(p/vec2(3.,7.)),vec2(12.2,34.6)))*396.73);
            col = vec3(.07,.115,.16)*(.55+.45*panel)*smoothstep(.0,.028,gap);
            col += vec3(.12,.28,.37)*(1.-smoothstep(.0,.09,abs(x-6.)));
            col += vec3(.28,.72,1.)*(1.-smoothstep(.04,.19,abs(x-5.6)))*step(.52,fract(p.y*.25));
            float stripe=abs(fract((p.y-abs(p.x)*.55)/21.)-.5);
            col+=vec3(.25,.37,.45)*(1.-smoothstep(.009,.027,stripe))*(1.-smoothstep(1.,2.9,x));
            col+=vec3(.34,.16,.04)*step(7.3,x)*step(x,8.1)*step(.5,fract(p.y*.65+x));
            col*=.68+.48*texture2D(terrain,p*.036).b;
            edge *= 1.-smoothstep(10.,12.,x);
          }else{
            vec3 n=texture2D(terrain,p/vec2(128.,96.)).rgb;
            if(zone==1.){
              float fissure=abs(n.r-.47+.045*sin(clock+p.x*.7));
              col=vec3(.16,.057,.041)*n.b+vec3(1.,.24,.025)*exp(-fissure*31.)*(.45+.55*n.g);
              col+=vec3(.92,.13,.035)*pow(n.g,4.);
            }else if(zone==3.){
              vec3 storm=texture2D(terrain,p*.017+clock*.031+n.r*.17).rgb;
              col=vec3(.3,.18,.58)*storm.g*n.g+vec3(.12,.17,.39)*n.r;
              col+=vec3(.48,.51,.94)*pow(storm.r,5.)*(.5+.5*sin(clock*4.));
            }else{
              float r=length(vec2(p.x,ground.y-18.));
              float flow=sin(1.4*r+atan(ground.y-18.,p.x)*6.-travel*.84+n.r*2.);
              col=vec3(.65,.21,.065)*pow(.5+.5*flow,3.)*n.g+vec3(.16,.03,.045)*n.b;
            }
          }
          gl_FragColor=vec4(col,edge*.87);
        }`
    }));
  surface.position.set(0,-8,-96);
  surface.renderOrder=-1;
  root.add(surface);
  const frame = new T.Object3D();
  function batch(geo, material, count) {
    const mesh = new T.InstancedMesh(geo, material, count);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const towers=batch(box,new T.MeshStandardMaterial({color:0x48586c,roughness:.44,metalness:.42}),168);
  const beacon=batch(box,new T.MeshBasicMaterial({color:0x75e8ff}),96);
  const rocks=batch(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({
    color:0x615649,flatShading:true,roughness:.94}),72);
  const traces=batch(box,new T.MeshBasicMaterial({transparent:true,opacity:.48,
    depthWrite:false,blending:T.AdditiveBlending}),122);
  const bolts=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:0xb9dcff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  const points=new T.BufferAttribute(new Float32Array(6*24*3*3),3);
  bolts.geometry.setAttribute("position",points);
  bolts.frustumCulled=false;
  root.add(bolts);
  function instance(mesh,x,y,z,w,h,d,roll=0,pitch=0){
    frame.position.set(x,y,z);
    frame.scale.set(w,h,d);
    frame.rotation.set(pitch,0,roll);
    frame.updateMatrix();
    mesh.setMatrixAt(mesh.count++,frame.matrix);
  }
  const noise=i=>Math.abs(Math.sin(i*163.23+17.38)*378.42)%1;
  let distance=0, seconds=0;
  return (wave,player,dt,low,heading)=>{
    root.visible=wave>0;
    if(!root.visible) {distance=seconds=0;return;}
    const zone=uniforms.zone.value;
    const speed=Math.hypot(player.vx,player.vz);
    distance+=dt*speed*3.4;
    seconds+=dt;
    uniforms.travel.value=distance;
    uniforms.clock.value=seconds;
    root.position.set(player.x,0,player.z);
    root.rotation.y=-heading-Math.PI/2;
    surface.visible=zone!==2;
    towers.count=beacon.count=rocks.count=traces.count=0;
    root.rotation.y-=player.turn*.18;
    const bank=player.turn*1.6;
    if(zone===0 || zone===2) {
      for(let i=0;i<12;i++){
        const z=(distance+i*14)%168-146;
        for(const side of sides) {
          const wreck=zone===2;
          const variation=noise(i+side*7);
          const x=side*(wreck?14+variation*10:11+variation*1.6)+bank;
          const y=wreck?-9+noise(i+33)*3:-5.8;
          const angle=wreck?seconds*.17+i:side*.18;
          if(!wreck){
            const h=2+variation*5;
            instance(towers,x+side*3,y,z,3,h*2,11,-angle);
            instance(towers,x+side*3,y+h,z,3.7,.6,10);
            instance(towers,x+side*3,y+h+1,z,1,2,4);
            instance(beacon,x+side*1.32,y+h-.53,z,.12,.22,8);
            instance(beacon,x-side*2.1,y-.65,z,.13,.18,8);
          }
          instance(towers,x,y,z,2.5,wreck?6:5,9,angle);
          instance(towers,x,y-2,z,5,2,12,angle);
          instance(towers,x,y+1,z,1.2,6,2.4,angle);
          instance(beacon,x-side*1.28,y+1,z,.18,.25,6,angle);
          instance(beacon,x,y+4,z,1.24,.18,2.5,angle);
        }
      }
    }
    if(zone===1 || zone===2){
      rocks.material.color.setHex(zone===1?0x583124:0x85796e);
      for(let i=0;i<(low?34:72);i++){
        const z=(distance*.86+noise(i)*150)%150-126;
        const side=i%2?1:-1;
        const r=1+noise(i+72)*4;
        const x=side*(10+noise(i+210)*30)+bank;
        const y=zone===1?-9:-7-noise(i+52)*13;
        const fieldX=zone===2 && i%3===0 ? x*.24 : x;
        instance(rocks,fieldX,y,z,r,zone===1?r*1.8:r*.83,r*1.35,i+seconds*.08,i*.3);
      }
    }
    bolts.visible=zone===3;
    if(bolts.visible){
      const beat=Math.floor(seconds*1.25);
      bolts.material.opacity=.24+.7*Math.exp(-6*(seconds*1.25-beat));
      for(let k=0;k<3;k++){
        const center=(k%2?1:-1)*(10+noise(beat+k)*11);
        let x=center,y=22,z=-32-k*22;
        for(let j=0;j<24;j++){
          const n=(k*24+j)*6;
          const offset=.055;
          for(let m=0;m<3;m++) points.setXYZ(n+m*2,x+offset*m,y,z);
          x=.7*x+.3*center+3.7*(noise(j+beat*17+k)-.5);
          y-=1.36;
          z+=.87;
          for(let m=0;m<3;m++) points.setXYZ(n+m*2+1,x+offset*m,y,z);
        }
      }
      points.needsUpdate=true;
    }
    traces.material.color.setHex([0xb8e5ff,0xff9e46,0xffdbac,0xa9baff,0xffb66a][zone]);
    const boost=player.dashT>0;
    for(let i=0;i<(low?62:122);i++){
      const z=(distance*1.43+noise(i)*92)%92-72;
      const x=(i%2?1:-1)*(3.5+noise(i+64)*17)+bank;
      const y=-6+noise(i+143)*15;
      const length=(boost?6:1.1)*(.3+noise(i+233))*Math.min(2,speed/11);
      instance(traces,x,y,z,.046,.046,length);
    }
    for(const mesh of [towers,beacon,rocks,traces]) mesh.instanceMatrix.needsUpdate=true;
  };
}

export function systemView(sky, scene, sun) {
  const loader = new T.TextureLoader();
  const space=loader.load("./raid-sky.webp");
  space.colorSpace=T.SRGBColorSpace;
  const dome=new T.Mesh(new T.SphereGeometry(2050,64,32),
    new T.MeshBasicMaterial({map:space,side:T.BackSide,fog:false}));
  sky.add(dome);
  const rim=new T.DirectionalLight(0x9ecaff,2.6);
  rim.position.set(-5,2,3);
  scene.add(rim);
  sun.intensity=3.9;
  const terrain=loader.load("./raid-terrain.webp");
  terrain.wrapS=terrain.wrapT=T.MirroredRepeatWrapping;
  const uniforms={travel:{value:0},clock:{value:0},terrain:{value:terrain}, tint:{value:new T.Color()},zone:{value:0}};
  const vertexShader=`
    varying vec3 n;
    varying vec3 eye;
    varying vec2 v;
    void main(){
      v=uv;
      n=normalMatrix*normal;
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`;
  const world=new T.Mesh(new T.SphereGeometry(230,112,64),new T.ShaderMaterial({
    uniforms,vertexShader,
    fragmentShader:`
    varying vec3 n,eye;
    varying vec2 v;
    uniform sampler2D terrain;
    uniform vec3 tint;
    uniform float zone;
    void main(){
      vec3 N=normalize(n);
      vec3 L=normalize(mat3(viewMatrix)*vec3(.7,.57,-.43));
      float facing=clamp(dot(N,normalize(eye)),0.,1.);
      float sun=dot(N,L);
      float day=smoothstep(-.12,.65,sun);
      vec3 t=texture2D(terrain,v).rgb;
      float land=smoothstep(.51,.55,t.r);
      vec3 sea=mix(vec3(.004,.032,.085),tint*.27,t.b);
      vec3 rock=mix(vec3(.045,.072,.052),vec3(.52,.39,.23),t.b);
      vec3 ground=mix(sea,rock,land);
      float cloud=smoothstep(.36,.91,t.g)*(.52+.6*t.b);
      if(zone==2.) ground=vec3(.34,.28,.24)*t.b;
      vec3 col=mix(ground,vec3(.87,.9,.92),cloud)*day;
      col+=vec3(.003,.006,.014)+tint*.026*t.b;
      col+=vec3(1.,.53,.16)*pow(t.b,8.)*land*(1.-day)*.8;
      if(zone==1.) col+=vec3(1.,.12,.009)*smoothstep(.91,1.,1.-abs(t.r-.55)*3.)*t.b;
      if(zone==4.) col=vec3(.0006);
      col+=tint*pow(1.-facing,3.)*(.18+day*2.2)+vec3(.85,.96,1.)*pow(1.-facing,12.)*day;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`}));
  world.position.set(-124,119,-650);
  sky.add(world);
  // The atmosphere follows the actual sphere silhouette, including off-axis views.
  const corona=new T.Mesh(new T.SphereGeometry(244,96,48),new T.ShaderMaterial({
    uniforms,vertexShader,side:T.BackSide,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,
    fragmentShader:`
      varying vec3 n,eye;
      uniform vec3 tint;
      void main(){
        float z=abs(dot(normalize(n),normalize(eye)));
        float edge=smoothstep(0.,.34,z);
        gl_FragColor=vec4(tint,.39*edge*edge);
      }`
  }));
  sky.add(corona);
  const disc=new T.Mesh(new T.PlaneGeometry(1160,1160),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader,
    fragmentShader:`
      varying vec2 v;
      uniform float zone;
      uniform vec3 tint;
      void main(){
        float r=length(v-.5)*5.;
        float dust=.35+.11*sin(r*76.)+.08*sin(r*147.)+.06*cos(r*376.)*(1.-smoothstep(.002,.01,fwidth(r)));
        float alpha=smoothstep(1.19,1.24,r)*(1.-smoothstep(2.1,2.45,r))*dust;
        alpha*=smoothstep(.009,.02,abs(r-1.68));
        gl_FragColor=vec4(zone==4.?vec3(1.,.49,.17):vec3(.74,.72,.68),alpha*(zone==4.?2.:.83));
      }`}));
  disc.position.copy(world.position);
  disc.rotation.order="ZXY";
  disc.rotation.set(1.42,0,.37);
  sky.add(disc);
  const fleet=new T.Group();
  sky.add(fleet);
  const armor=assembly(fleet), windows=assembly(fleet,false);
  armor.part(dark,0,0,0,134,6,12);
  for(let i=0;i<29;i++){
    const x=i*4.5-63;
    const size=1.4+Math.sin(i*.116)*5;
    for(let j=0;j<6;j++) {
      const z=size*(j-2.5)*.56;
      armor.part((i+j)%4?steel:dark,x,-size-.43,z,3.9,.81+(i*j)%3,size*.45);
    }
    armor.part(i%4===1?dark:steel,x,0,0,4.36,size*1.92,size*3.9);
    for(const side of sides) {
      armor.part(dark,x,0,side*size*1.95,4.45,1.8,1);
      for(let j=0;j<5;j++) windows.part((i+j)%7?0xffdda6:0xff5522,x+j*.73-1.5,0,side*(size*1.95+.67),.41,.32,.19);
      armor.part(i%3?steel:dark,x,side*size,2,3.6,1+i%4,5);
    }
  }
  armor.part(steel,15,8,0,9,15,6);
  armor.part(dark,15,15,0,14,3,12);
  windows.part(0xffe4a2,15,15,6.1,13,.32,.2);
  armor.finish().material.fog=false;
  windows.finish().material.fog=false;
  fleet.rotation.set(.16,-.68,-.17);
  const updateFlight=flightLayer(scene,uniforms);
  const horizon=new T.Mesh(new T.PlaneGeometry(1120,655),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 uv0;
      void main(){
        uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 uv0;
      uniform float clock;
      uniform sampler2D terrain;
      void main(){
        vec2 p=(uv0-.5)*vec2(3.42,2.);
        float r=length(p);
        float a=atan(p.y,p.x);
        float bend=.33*exp(-p.x*p.x*6.);
        float line=abs(p.y-bend);
        float glow=.045/(line+.023);
        glow+=.02/(abs(r-.34)+.008);
        glow+=.014/(abs(p.y+bend*.89)+.015);
        float f=texture2D(terrain,vec2(cos(a-clock*.18)*.72,r*2.-clock*.12)).g;
        glow*=.55+.75*f;
        vec3 light=vec3(1.,.49,.18)*glow+vec3(.44,.48,.5)*glow*glow;
        float core=1.-smoothstep(.31,.337,r);
        float alpha=(1.-smoothstep(.56,1.6,r))*(1.-smoothstep(.58,.96,abs(p.y)));
        gl_FragColor=vec4(light*(1.-core),alpha*max(core,min(1.,glow*4.)));
      }`
  }));
  horizon.position.set(0,113,-670);
  horizon.rotation.z=.21;
  sky.add(horizon);
  let current=-1;
  return (wave,player,dt,low,heading)=>{
    const group=Math.floor(Math.max(0,wave-1)/10);
    const index=group%5;
    if(current!==group){
      current=group;
      uniforms.zone.value=index;
      uniforms.tint.value.setHex([0x469eff,0xff6830,0xa6adaf,0x9265ff,0xff823b][index]);
      dome.material.color.setHex([0xe2edff,0xff996f,0xc2bfb6,0xde98ff,0xff8062][index]);
      dome.rotation.y=group*1.37;
      rim.color.copy(uniforms.tint.value).lerp(new T.Color(0xffffff),.36);
      disc.visible=index===0;
      world.visible=index<=2;
      horizon.visible=index===4;
      world.scale.setScalar([1,.89,.72,1.08,.68][index]);
      disc.scale.copy(world.scale);
    }
    if(wave===0){
      world.position.set(-488,-152,-490);
      disc.position.copy(world.position);
    }else{
      if(index===1) world.position.set(186,228,-562);
      else if(index===2) world.position.set(-248,189,-810);
      else world.position.set(-124,119,-650);
      disc.position.copy(world.position);
    }
    corona.position.copy(world.position);
    corona.scale.copy(world.scale);
    corona.visible=world.visible && !low;
    world.rotation.y+=dt*.006;
    updateFlight(wave,player,dt,low,heading);
    fleet.visible=wave>0 && (index===0 || index===2);
    const phase=uniforms.clock.value*.19;
    fleet.rotation.z=index===2 ? .96+phase*.28 : -.17;
    fleet.position.set(114*Math.cos(phase),index===2 ? 33 : 20,-211+34*Math.sin(phase));
  };
}

export function bossArmor(g, type, color) {
  const shell=assembly(g), lights=assembly(g,false);
  const add=shell.part;
  add(dark,0,0,0,1.92,1.92,2.8,0,0,0,barrel);
  for(let i=0;i<28;i++) {
    const a=tau*i/28;
    const x=Math.cos(a),y=Math.sin(a);
    add(i%3?steel:dark,x*1.44,y*1.44,1.5,1.05,.283,.78,0,.23,a);
    add(i%2?dark:white,x*1.21,y*1.21,1.94,.39,.2,.3,0,0,a);
    lights.part(i%4?color:0xffffff,x*.94,y*.94,2.03,.06,.136,.12,0,0,a);
  }
  for(const s of sides) for(let j=0;j<9;j++){
    const x=s*(2.05+j*.087);
    add(j%3?steel:dark,x,.3,1.3-j*.36,.89,.86,.32,0,0,s*.37);
    lights.part(color,x,.78,1.3-j*.36,.43,.06,.086,0,0,s*.37);
  }
  for(const s of sides) {
    if(type===0){
      add(steel,2.3*s,0,0,2,2,7,0,s*.2);
      for(let i=0;i<6;i++){
        add(i%2?dark:steel,3.38*s,.13,i-2.6,1.34,1.24,.92,0,0,-s*.4);
        lights.part(color,3.38*s,.84,i-2.6,1,.09,.13,0,0,-s*.4);
      }
      for(let j=0;j<4;j++) add(dark,s*(2.36+j*.32),-.52,3.5,.18,.18,1.5,0,0,0,barrel);
      add(dark,s*2.6,.55,3,.53,.53,4,0,0,0,barrel);
      lights.part(color,s*2.6,.55,5,.36,.36,.1,0,0,0,barrel);
    }else if(type===1){
      add(steel,s*3,0,0,1.35,1.2,5,0,s*.65);
      for(let j=0;j<5;j++) {
        add(steel,s*(3.7+j*.18),-.22*j,1.62+j*.46,1.1-j*.16,.86,.76,.51,s*.3);
        lights.part(color,s*(3.7+j*.18),.25-.22*j,1.62+j*.46,.64-j*.1,.1,.12,.51,s*.3);
      }
      for(const d of sides) add(dark,s*4+d*.56,0,2.6,.68,1.15,2.7,0,-d*.26);
      for(let i=0;i<7;i++) add(i%2?white:steel,0,i*.62,-2-Math.sin(i*.53)*2,1,.87,1.5);
      add(dark,0,3.7,-1,.72,.72,1.4,0,0,0,barrel);
      lights.part(color,0,3.7,-.26,.43,.43,.16,0,0,0,barrel);
    }else if(type===2){
      for(let j=-1;j<=1;j++){
        add(steel,s*3,j*1.35,0,1,1,4.6,0,0,0,barrel);
        add(dark,s*3,j*1.35,2.34,.77,.77,.1,0,0,0,barrel);
        for(let k=-1;k<=1;k++) lights.part(color,s*3,j*1.35+k*.26,2.42,1,.08,.06);
      }
    }else if(type===3){
      for(let j=0;j<5;j++){
        add(steel,s*(2+j*.63),1-j*.4,0,.59,1,5-j*.65,0,s*.35);
        lights.part(color,s*(2+j*.63),1.53-j*.4,0,.18,.09,4-j*.65);
      }
    }else{
      for(let j=0;j<16;j++){
        const a=tau*j/16;
        add(dark,3.1*Math.cos(a),3.1*Math.sin(a),s*.75,1.6,1.14,.9,0,0,a);
        lights.part(color,2.69*Math.cos(a),2.69*Math.sin(a),s*1.25,.32,.66,.14,0,0,a);
      }
    }
    for(let i=0;i<9;i++) add(i%3?steel:dark,s*1.68,1.18,i*.39-1.62,.81,.6,.32,0,0,-s*.38);
  }
  shell.finish();
  lights.finish();
}

export function interceptor(r,type) {
  const parts=assembly(new T.Group());
  const swept=type==="dasher" || type==="swarm";
  const height=type==="tank"?.86:.44;
  parts.part(steel,0,0,0,.77,height,1.36);
  for(const side of sides) {
    parts.part(white,side*.57,0,.06,.39,.26,swept?1.7:1.16,0,side*(swept?.48:-.28),side*.32);
    parts.part(dark,side*.68,0,.21,.17,.17,1.15,0,0,0,barrel);
    parts.part(white,side*.68,0,-.42,.13,.13,.24,0,0,0,barrel);
  }
  if(type==="shooter") parts.part(white,0,.29,-.32,.21,.26,1.58);
  const mesh=parts.finish();
  mesh.material.dispose();
  return mesh.geometry.scale(r,r,r);
}
