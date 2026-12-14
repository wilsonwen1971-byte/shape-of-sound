import * as T from 'three';
import {nebulaShader,bodyVertex,bodyFragment} from './space-shaders.js';
const fract=x=>x-Math.floor(x),hash=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const quadVertex='varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function cosmos(world,uni,renderer){
  const aspect={value:1},bearing={value:new T.Vector2()},plane=new T.PlaneGeometry(2,2);
  const common={aspect,bearing,route:uni.route,velocity:uni.velocity,thrust:uni.thrust,mono:uni.mono,clock:uni.clock,heat:uni.heat};
  const voyage=Math.floor(Math.random()*3000);
  let seed=619173+voyage;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const bytes=new Uint8Array(256*256*4);
  for(let i=0;i<bytes.length;i+=4){const value=Math.floor(rnd()*255);bytes.set([value,value,value,255],i)}
  const noise=new T.DataTexture(bytes,256,256);noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
  const noiseMap={value:noise};
  // The evolving cloud field is shaded at a lower resolution, leaving the
  // particles and star points sharp without spending full resolution on fog.
  const skyTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const skyScene=new T.Scene(),camera=new T.Camera();
  const loader=new T.TextureLoader();
  const cloudA=loader.load(SKY_ART.cloud0),cloudB=loader.load(SKY_ART.cloud1);
  cloudA.wrapS=cloudA.wrapT=cloudB.wrapS=cloudB.wrapT=T.RepeatWrapping;
  const skyMaterial=new T.ShaderMaterial({uniforms:{...common,noiseMap,cloudA:{value:cloudA},cloudB:{value:cloudB}},vertexShader:quadVertex,fragmentShader:nebulaShader,depthTest:false,depthWrite:false});
  const cloud=new T.Mesh(plane,skyMaterial);cloud.frustumCulled=false;skyScene.add(cloud);
  const sky=new T.Mesh(plane,new T.ShaderMaterial({uniforms:{image:{value:skyTarget.texture}},vertexShader:quadVertex,depthTest:false,depthWrite:false,
    fragmentShader:'varying vec2 U;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,U);}'}));
  sky.frustumCulled=false;sky.renderOrder=-20;world.add(sky);
  const image=new T.TextureLoader().load(SKY_ART.spiral);
  const bodies=[];
  function body(kind){
    const m=new T.ShaderMaterial({uniforms:{...common,noiseMap,image:{value:image},background:{value:skyTarget.texture},
      center:{value:new T.Vector2()},radius:{value:.2},angle:{value:0},kind:{value:kind},
      seed:{value:1},progress:{value:0},rings:{value:0},opacity:{value:0},
      tintA:{value:new T.Color()},tintB:{value:new T.Color()}},
      depthTest:false,depthWrite:false,transparent:true,vertexShader:bodyVertex,fragmentShader:bodyFragment});
    const mesh=new T.Mesh(plane,m);mesh.frustumCulled=false;mesh.renderOrder=kind===4?-15:-4;world.add(mesh);
    const b={mesh,u:m.uniforms,kind,cycle:-100,started:-100,duration:28,seed:0};bodies.push(b);return b;
  }
  const planets=[body(0),body(0),body(0)],galaxies=[body(4),body(4),body(4)],encounters=[body(1),body(2)];
  const palette=[[[.08,.16,.23],[.49,.67,.74]],[[.25,.11,.065],[.72,.48,.24]],[[.10,.18,.16],[.54,.68,.49]],[[.21,.08,.11],[.66,.31,.23]],[[.14,.16,.25],[.72,.73,.83]]];
  function identity(b,n){
    b.seed=n;b.u.seed.value=n;
    const pair=palette[Math.floor(hash(n)*palette.length)];
    b.u.tintA.value.setRGB(...pair[0]);b.u.tintB.value.setRGB(...pair[1]);
    b.u.rings.value=hash(n+4)>.83?1:0;
  }
  // Depth-distributed stars have a new azimuth on every journey through the
  // volume. Distant points stay round; only nearby stars stretch with speed.
  const starGeometry=new T.InstancedBufferGeometry();starGeometry.setIndex(plane.index);starGeometry.setAttribute('position',plane.attributes.position);
  const count=8400,starData=new Float32Array(count*4);
  for(let i=0;i<count;i++)starData.set([rnd()*6.283185,rnd(),rnd(),rnd()],i*4);
  starGeometry.setAttribute('particle',new T.InstancedBufferAttribute(starData,4));starGeometry.instanceCount=count;
  const stars=new T.ShaderMaterial({uniforms:{...common,px:{value:.002}},depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 particle;uniform vec2 bearing;uniform float route,velocity,thrust,aspect,px,mono,clock;varying vec3 shade;varying vec2 V;
      void main(){
        float speed=.013+.112*pow(particle.y,4.);
        float journey=particle.z+route*speed,cycle=floor(journey),age=fract(journey);
        float angle=particle.x+sin(cycle*16.31+particle.w*163.)*3.14159;
        float z=1.045-age,rad=(.06+.38*particle.y)/z;
        vec2 direction=vec2(cos(angle),sin(angle)),across=vec2(-direction.y,direction.x);
        vec2 p=direction*rad+vec2(bearing.x*aspect,bearing.y)*(1.-rad*.14);
        float bright=pow(particle.w,5.);
        float width=px*(.44+.79*bright+.14*rad);
        float streak=width+min(.112,rad*speed*velocity*.049/z);
        p+=direction*streak*position.x+across*width*position.y;
        gl_Position=vec4(p/vec2(aspect,1.),0.,1.);V=position.xy;
        vec3 tint=mix(vec3(.30,.52,.88),vec3(.94,.94,1.),particle.w);
        if(fract(angle*18.)<.10)tint=vec3(1.,.65,.37);
        float twinkle=.87+.13*sin(clock*(.2+particle.w)+particle.x*13.);
        shade=mix(tint,vec3(.8),mono)*(.12+.73*bright)*smoothstep(0.,.22,age)*(.25+.75*smoothstep(.25,1.1,rad))*twinkle;
      }`,
    fragmentShader:'varying vec3 shade;varying vec2 V;void main(){float a=exp(-4.*V.y*V.y)*(1.-smoothstep(.5,1.,abs(V.x)));gl_FragColor=vec4(shade*a,1.);}'});
  const starMesh=new T.Mesh(starGeometry,stars);starMesh.frustumCulled=false;starMesh.renderOrder=-10;world.add(starMesh);
  // A separate population crosses the flight path in long, oblique trails.
  const meteorGeometry=new T.InstancedBufferGeometry();meteorGeometry.setIndex(plane.index);meteorGeometry.setAttribute('position',plane.attributes.position);
  const trails=new Float32Array(8*4);for(let i=0;i<8;i++)trails.set([rnd(),rnd(),rnd(),rnd()],i*4);
  meteorGeometry.setAttribute('particle',new T.InstancedBufferAttribute(trails,4));meteorGeometry.instanceCount=8;
  const meteors=new T.ShaderMaterial({uniforms:{...common,px:{value:.002}},depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 particle;uniform float clock,aspect,px,thrust;varying vec2 V;varying float alpha;
      void main(){
        float period=13.+particle.x*14.,flight=clock+particle.y*period;
        float cycle=floor(flight/period),age=mod(flight,period),life=1.4+particle.z*1.4;
        float change=fract(sin(cycle*71.+particle.w*97.)*14141.);
        float signX=change>.5?1.:-1.;
        vec2 direction=normalize(vec2(signX,-.23-.65*particle.z));vec2 across=vec2(-direction.y,direction.x);
        vec2 head=vec2(-signX*(aspect+1.),.30+change*1.5)+direction*age/life*(aspect*2.+2.7);
        float tail=.32+.38*particle.w;
        vec2 p=head-direction*tail*(1.-position.x)*.5+across*position.y*px*(.6+particle.z);
        gl_Position=vec4(p/vec2(aspect,1.),0.,1.);V=position.xy;
        alpha=(1.-smoothstep(life*.73,life,age))*smoothstep(0.,.16,age)*(.47+.25*particle.z);
      }`,
    fragmentShader:`varying vec2 V;varying float alpha;uniform float mono;void main(){
      float core=exp(-V.y*V.y*7.);float tail=pow(max(0.,(V.x+1.)*.5),2.5);
      vec3 tint=mix(vec3(.20,.54,.73),vec3(1.3,1.12,.83),tail);
      tint=mix(tint,vec3(.85),mono);gl_FragColor=vec4(tint*core*tail*alpha,1.);
    }`});
  const meteorMesh=new T.Mesh(meteorGeometry,meteors);meteorMesh.frustumCulled=false;meteorMesh.renderOrder=-2;world.add(meteorMesh);
  let width=0,height=0,lastSky=-1,previous=0,journey=0,nextEncounter=8,eventCount=0,unseen=[1,2,3];
  const history=[];
  const update=(st,w,h)=>{
    const dt=Math.min(.12,Math.max(0,st.clock-previous));previous=st.clock;
    aspect.value=w/h;stars.uniforms.px.value=2/h;meteors.uniforms.px.value=2/h;
    bearing.value.set(.055*Math.sin(st.route*.083),.04+.045*Math.sin(st.route*.062));
    if(w!==width||h!==height){width=w;height=h;const ratio=Math.min(.62,1000/w);skyTarget.setSize(Math.max(1,Math.ceil(w*ratio)),Math.max(1,Math.ceil(h*ratio)));lastSky=-1}
    if(st.clock-lastSky>.045||lastSky<0){renderer.setRenderTarget(skyTarget);renderer.render(skyScene,camera);lastSky=st.clock}
    for(const [i,b] of planets.entries()){
      const progress=st.route/(43+i*11)+.46+i*.21,cycle=Math.floor(progress),age=fract(progress);
      if(cycle!==b.cycle){b.cycle=cycle;identity(b,17+cycle*19+i*67+voyage)}
      const sign=(cycle+i)%2? -1:1;
      const top=hash(b.seed+7)>.4||!cycle;
      const direction=.23+hash(b.seed+3)*.57;
      const depth=.24/(1.10-age),fade=smooth(.08,.25,age)*(1-smooth(.75,1.,age));
      b.mesh.visible=fade>.001;
      const portrait=1-smooth(.56,1.12,aspect.value);
      b.u.center.value.set(sign*(.10+Math.cos(direction)*depth*1.98),
        (top?1:-1)*(.06+Math.sin(direction)*depth*1.83+portrait*.29));
      b.u.radius.value=depth*(.67+.49*hash(b.seed+5))*Math.min(1,aspect.value/.84);
      b.u.angle.value=.8*hash(b.seed+8)-.4+age*.06;
      b.u.opacity.value=fade*.84*(1-.77*smooth(.51,.82,-b.u.center.value.y));
    }
    for(const [i,b] of galaxies.entries()){
      const progress=st.route/(100+i*23)+.2+i*.29,cycle=Math.floor(progress),age=fract(progress);
      if(cycle!==b.cycle){b.cycle=cycle;identity(b,93+i*53+cycle*31+voyage);b.u.tintA.value.setRGB(.48+hash(b.seed)*.4,.56+hash(b.seed+1)*.4,.71+hash(b.seed+2)*.5)}
      const angle=2.09*i+.3+hash(b.seed)*.54,depth=.29/(1.13-age),fade=smooth(0.,.14,age)*(1-smooth(.82,1.,age));
      b.mesh.visible=fade>.001;b.u.center.value.set(Math.cos(angle)*depth*2.2,Math.sin(angle)*depth*1.8);
      b.u.radius.value=depth*(.68+.63*hash(b.seed+4));b.u.angle.value=b.seed*.34;b.u.opacity.value=fade*.38;
    }
    journey+=dt*(st.energy>.04?1:eventCount?.28:0);
    if(journey>=nextEncounter){
      if(!unseen.length)unseen=[1,2,3];
      const preferences=unseen.map(kind=>[kind,hash(eventCount*51+kind*37)+
        (kind===2?.65*Math.max(0,st.swell)+.35*st.heat:kind===3?.6*(st.hush||0)+.3*(st.wistful||0):.38*(st.ascent||0))]);
      preferences.sort((a,b)=>b[1]-a[1]);const kind=preferences[0][0];unseen=unseen.filter(n=>n!==kind);
      const b=encounters[eventCount%2];b.kind=kind;b.u.kind.value=kind;identity(b,233+eventCount*43+voyage);
      b.side=eventCount%2?1:-1;
      b.started=journey;b.duration=kind===3?26:22;
      if(kind===1)b.u.tintA.value.setRGB(.45+.65*hash(b.seed),.52+.38*hash(b.seed+2),.88);
      if(kind===2)b.u.tintA.value.setRGB(1.22,.28+.36*hash(b.seed),.13);
      history.push({kind,at:journey});if(history.length>12)history.shift();
      eventCount++;nextEncounter=journey+14+hash(eventCount*19)*3.8;
    }
    for(const b of encounters){
      const age=(journey-b.started)/b.duration;
      b.mesh.visible=age>=0&&age<1;
      if(!b.mesh.visible)continue;
      const mobile=Math.min(1,aspect.value/.87),travel=smooth(0.,1.,age),portrait=1-smooth(.64,1.15,aspect.value);
      const y=(b.kind===1?-.31:.38)+(.27+hash(b.seed+5)*.15)*travel*(b.kind===1?-.64:1.);
      b.u.center.value.set(b.side*(.39+.78*travel-.29*portrait),y*(1-portrait)+(.45+.41*travel)*portrait);
      b.u.radius.value=(.28+(b.kind===3?.92:b.kind===2?.93:.65)*travel)*mobile;
      b.u.opacity.value=smooth(0.,.12,age)*(1-smooth(.73,1.,age));
      b.u.progress.value=age;b.u.angle.value=(hash(b.seed+7)-.5)*.64;
    }
  };
  update.history=history;return update;
}
