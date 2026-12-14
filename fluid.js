import * as T from 'three';

const quadVertex='varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fields=`
  uniform float dt,clock,flow,energy,low,high,heat,soft,unfurl,ascent,rain,flower,crystal,vortex,embrace,dissolve;
  uniform float swell,breath,altitude,wistful,delight,omega,thrust,fray,pitchHeight,contour,movement,tonal,songFlow;
  uniform float chordX,chordY,chordZ,spin,accent,trailHead;
  uniform sampler2D trail;
  mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  // Each component is independent of its own coordinate: a divergence-free
  // current. The small eddies and large currents advect the same particles.
  vec3 current(vec3 p,vec3 phase){
    return vec3(sin(p.y+phase.y)-cos(p.z+phase.x),
      sin(p.z+phase.z)-cos(p.x+phase.y),sin(p.x+phase.x)-cos(p.y+phase.z));
  }
  // Each particle has a permanent material coordinate on a bundle of jets.
  // Read the recent sound farther back in time as we travel out along a jet.
  vec4 wake(float age){
    float index=trailHead-clamp(age,0.,2.)*30.;
    vec2 uv=vec2((floor(index)+.5)/64.,.5);
    return mix(texture2D(trail,uv),texture2D(trail,uv+vec2(1./64.,0.)),fract(index));
  }
  vec3 destination(vec4 h){
    float u=h.x,g=h.w,edge=abs(u),mist=smoothstep(.79,.82,g);
    float t=flow*.42+songFlow*.88;
    float lane=h.y,depth=h.z;
    vec4 past=wake(edge*(1.19+.45*mist)+.11*abs(depth));
    float up=ascent,down=rain,arc=up-down;
    float height=contour*.44+past.x*.56;
    float k=1.-smoothstep(.64,1.19,edge);
    float open=unfurl*(1.-.40*abs(arc));
    float gather=clamp(crystal*1.9+.64*max(-swell,0.),0.,.92);
    float phase=t+.64*chordX+1.24*chordZ;
    float breadth=1.33+.99*open+.23*max(swell,0.)-.52*gather-.33*abs(arc);
    float thread=1.12+.17*sin(phase+1.6*u)+.26*flower+.18*past.z;
    // The two banks of a stream curl around one another. A held note opens
    // the channels; a pitch reversal folds the outer bank over its wake.
    float a=2.38*u+phase+.61*sin(u*3.2-phase*.69)+.75*past.x;
    vec2 crossSection=rotate(a)*vec2(lane,depth);
    float width=(.21+.39*k)*thread*(1.-.48*open+.72*vortex+.14*embrace);
    float tilt=.20*height+.37*arc+.20*sin(t*.57+.6)+.25*chordZ;
    vec3 q=vec3(u*breadth,width*crossSection.x,width*crossSection.y);
    float bow=sin(2.74*u-phase*.83+.68*lane+.3*chordY);
    q.y+=bow*(.22+.31*open+.14*flower)+.15*k*cos(6.3*u+phase+depth);
    q.z+=.44*cos(2.9*u+phase*.61+lane)+.15*past.w;
    q.x+=.13*k*sin(3.9*u+phase*1.24+depth)+.29*chordX;
    q.y+=.28*height+arc*(.17+.88*(u*u-.26))+.35*(past.w-.42)*tonal;
    q.y+=.19*past.z*(.28+lane)+.16*past.y*cos(a);
    // Local roll-up produces returning tips and negative spaces, not a
    // rotation of a flat strip. Bass increases vorticity near the centre.
    float twist=.20+.20*sin(t*.48+.5)+.30*embrace+1.44*vortex+.42*flower;
    float curl=twist*(.50-k)+.41*lane*sin(phase*.68+u)+.62*height*u;
    q.xy=rotate(curl+tilt)*q.xy;
    q.xz=rotate(.31*sin(t*.74)+.52*chordY+.57*vortex*lane)*q.xz;
    float loop=smoothstep(.58,1.21,edge)*(.64+.44*arc+.45*sin(t*.61+lane));
    vec2 hinge=vec2(.81*u*breadth,.21*bow);
    q.xy=hinge+rotate(loop*sign(u))*(q.xy-hinge);
    q.y+=altitude*.60+.19*chordY;
    q.xy=rotate(.44*spin+.36*sin(spin+u*2.)*vortex)*q.xy;
    vec3 oct=q*inversesqrt(dot(q,q)+.0001);
    vec3 facet=oct/max(.001,abs(oct.x)+abs(oct.y)+abs(oct.z))*1.42;
    facet.xz=rotate(.5+chordX)*facet.xz;
    q=mix(q,facet,min(.94,crystal*1.64));
    float wander=(.17+.88*dissolve)*mist+.07*dissolve*g;
    q+=wander*vec3(sin(g*1258.+phase),cos(g*778.-phase*.7),sin(g*681.+phase));
    float pressure=.94+.13*energy+.07*breath+.13*swell+.12*past.y;
    return q*pressure;
  }
`;

export function createFluid(renderer,uniforms){
  const gpu=renderer.extensions.has('EXT_color_buffer_float');
  const side=gpu?(innerWidth<700?256:384):160,count=side*side;
  let seed=62457;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(.0001,rnd())))*Math.cos(6.283185*rnd());
  const homes=new Float32Array(count*4),lookup=new Float32Array(count*3);
  let strand={};
  const filamentCount=Math.floor(count*.74/384)*384;
  for(let i=0;i<count;i++){
    let x,y,z,grain;
    if(i<filamentCount){
      if(i%384===0){
        const bank=rnd(),angle=(bank<.44?.25:bank<.68?2.53:bank<.89?4.38:5.25)+gaussian()*.22;
        const r=(.25+.64*rnd())*(bank<.44?.85:1.04);
        strand={y:r*Math.cos(angle),z:r*Math.sin(angle),a:rnd()*6.28,b:rnd()*6.28,g:rnd()*.74,left:.45+rnd()*.72,right:.44+rnd()*.74};
      }
      x=((i%384)+rnd())/384*(strand.left+strand.right)-strand.left;
      const drift=.012+.043*strand.g*strand.g;
      y=strand.y+.095*Math.sin(x*4.+strand.a)+drift*gaussian();
      z=strand.z+.115*Math.cos(x*3.7+strand.b)+drift*gaussian();
      grain=Math.max(.001,Math.min(.78,strand.g+.034*Math.sin(x*3.+strand.b)));
    }else{
      x=(rnd()+rnd()-1)*1.38;
      y=gaussian()*.58;z=gaussian()*.58;grain=.82+rnd()*.18;
    }
    homes.set([x,y,z,grain],i*4);
    lookup.set([(i%side+.5)/side,(Math.floor(i/side)+.5)/side,0],i*3);
  }
  const texture=data=>{const t=new T.DataTexture(data,side,side,T.RGBAFormat,T.FloatType);t.needsUpdate=true;t.magFilter=t.minFilter=T.NearestFilter;return t};
  const home=texture(homes),zero=texture(new Float32Array(count*4));
  const memory=new Float32Array(64*4);
  const trail=new T.DataTexture(memory,64,1,T.RGBAFormat,T.FloatType);
  trail.wrapS=T.RepeatWrapping;trail.needsUpdate=true;
  let tick=0;
  const shared={...uniforms,home:{value:home},dt:{value:.016},trail:{value:trail},trailHead:{value:0},gain:{value:1}};
  function remember(dt){
    const u=uniforms;
    tick+=dt*30;
    const end=Math.floor(tick);
    for(let n=Math.floor(tick-dt*30)+1;n<=end;n++){
      const j=(n%64)*4;
      memory[j]=u.contour.value;memory[j+1]=u.energy.value-u.breath.value;
      memory[j+2]=u.accent.value;memory[j+3]=u.pitchHeight.value;trail.needsUpdate=true;
    }
    shared.trailHead.value=tick%64-1;
  }
  const material=new T.ShaderMaterial({
    uniforms:{...shared,positions:{value:home},velocities:{value:zero}},
    depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform sampler2D positions,velocities,home;
      uniform vec2 scale,turn;uniform float pr,clock,mono,heat,soft,high,hush,wistful,delight,dissolve,crystal,energy,gain,unfurl,accent,vortex,thrust;
      varying vec3 ink;varying float mist;
      mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        vec4 origin=texture2D(home,position.xy);
        vec3 p=texture2D(positions,position.xy).xyz;
        vec3 speed=texture2D(velocities,position.xy).xyz;
        float g=origin.w;
        p.xz=rot(turn.x)*p.xz;p.yz=rot(turn.y)*p.yz;
        float depth=clamp(.6+p.z*.28,.08,1.);
        vec2 screen=p.xy*scale/max(.55,1.+.10*p.z);
        // A soft wide-angle lens lets the whole curve bend into the distance.
        float r=length(screen/vec2(1.05,.825));
        screen*=inversesqrt(sqrt(1.+r*r*r*r));
        screen.y+=.063;
        gl_Position=vec4(screen,0.,1.);
        mist=smoothstep(.795,.805,g);
        float spark=smoothstep(.952,.994,g)*mist;
        float glint=pow(.5+.5*sin(clock*(.63+g)+g*349.+p.x*3.),9.);
        float shade=.5+.5*sin(p.x*1.85-p.y*1.2+origin.y*2.1+g*3.-clock*.20);
        vec3 ember=mix(vec3(.66,.004,.044),vec3(1.43,.18,.049),shade);
        vec3 jade=mix(vec3(.018,.39,.37),vec3(.35,1.16,.62),shade);
        vec3 pearl=mix(vec3(.55,.73,.93),vec3(1.0,.98,.91),shade);
        float fire=smoothstep(.12,.58,heat+.33*vortex);
        vec3 col=mix(ember,jade,smoothstep(.05,.92,soft)*(1.-fire));
        col=mix(col,pearl,clamp(.64*hush+.26*dissolve+.10*glint,0.,.88));
        col=mix(col,vec3(.17,.37,.96),wistful*.72);
        col=mix(col,vec3(1.3,.68,.18),delight*shade*.48);
        col=mix(col,vec3(1.5,.89,.56),crystal*.55+glint*.085+spark*.31);
        col=mix(col,vec3(dot(col,vec3(.28,.56,.16))),mono);
        float alpha=mix(.20+.25*g*g,.014+.45*spark,mist)*(.48+.69*depth);
        alpha*=.89+.15*energy+.26*unfurl+.16*glint+.05*length(speed)+.25*accent;
        alpha*=gain*(1.-.62*smoothstep(.86,1.32,abs(origin.x)));
        ink=col*alpha;
        gl_PointSize=pr*mix(1.66+.84*g+depth*.20,mix(4.6+g,2.15+glint*1.45+thrust,spark),mist);
      }`,
    fragmentShader:`varying vec3 ink;varying float mist;void main(){
      vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
      float a=exp(-mix(3.9,3.0,mist)*r)*(1.-smoothstep(.72,1.,r));
      gl_FragColor=vec4(ink*a,1.);
    }`
  });
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(lookup,3));
  const points=new T.Points(geometry,material);points.frustumCulled=false;points.renderOrder=2;
  let simulate;
  if(gpu){
    const target=()=>new T.WebGLRenderTarget(side,side,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,stencilBuffer:false});
    const positions=[target(),target()],velocities=[target(),target()];
    const scene=new T.Scene(),camera=new T.Camera(),plane=new T.PlaneGeometry(2,2),mesh=new T.Mesh(plane);mesh.frustumCulled=false;scene.add(mesh);
    const pass=(mat,dest)=>{mesh.material=mat;renderer.setRenderTarget(dest);renderer.render(scene,camera)};
    const copy=new T.ShaderMaterial({uniforms:{image:{value:home}},vertexShader:quadVertex,fragmentShader:'uniform sampler2D image;varying vec2 U;void main(){gl_FragColor=texture2D(image,U);}',depthTest:false,depthWrite:false});
    for(const p of positions)pass(copy,p);
    copy.uniforms.image.value=zero;for(const v of velocities)pass(copy,v);copy.dispose();
    const velocity=new T.ShaderMaterial({uniforms:{...shared,positions:{value:null},velocities:{value:null}},vertexShader:quadVertex,depthTest:false,depthWrite:false,
      fragmentShader:`varying vec2 U;uniform sampler2D home,positions,velocities;${fields}
      void main(){
        vec4 h=texture2D(home,U);vec3 p=texture2D(positions,U).xyz,v=texture2D(velocities,U).xyz;
        vec3 goal=destination(h);
        vec3 phase=vec3(flow*.20+songFlow,flow*.14+chordX*1.6,flow*.17+chordY*1.5);
        vec3 fluid=current(p*(1.35+.30*fray),phase)-.62*current(vec3(0.),phase);
        fluid+=.43*(current(p*3.15,phase*1.27)-.65*current(vec3(0.),phase*1.27))+.18*current(p*6.8,phase*.79);
        float mist=smoothstep(.79,.82,h.w);
        float flowForce=(.23+.18*unfurl+.28*dissolve+.32*movement+.32*high)*(.79+.30*h.w+.56*mist);
        vec3 desired=(goal-p)*(3.1-.94*mist+1.5*crystal)+fluid*flowForce;
        vec3 axis=normalize(vec3(.22+chordX*.5,.20+chordY*.5,1.));
        desired+=cross(axis,p-vec3(chordX,.2*contour,0.))*omega*.78;
        desired.y+=(ascent-rain)*(.05+.09*smoothstep(-1.,1.,p.y));
        desired+=normalize(p+vec3(.001))*(.10*max(0.,swell)+.13*thrust);
        desired*=1.-.70*crystal;
        desired+=(goal-p)*crystal*1.8;
        float limit=3.9+1.2*heat+.6*movement;
        desired*=min(1.,limit/max(.001,length(desired)));
        v=mix(v,desired,1.-exp(-dt*(4.6-1.8*mist+.65*crystal)));
        gl_FragColor=vec4(v,1.);
      }`});
    const integrate=new T.ShaderMaterial({uniforms:{dt:shared.dt,positions:{value:null},velocities:{value:null}},vertexShader:quadVertex,depthTest:false,depthWrite:false,
      fragmentShader:'varying vec2 U;uniform sampler2D positions,velocities;uniform float dt;void main(){vec4 p=texture2D(positions,U);gl_FragColor=vec4(p.xyz+texture2D(velocities,U).xyz*dt,p.w);}'});
    let currentIndex=0;
    simulate=dt=>{
      shared.dt.value=Math.min(dt,.10);
      const next=1-currentIndex;
      velocity.uniforms.positions.value=positions[currentIndex].texture;velocity.uniforms.velocities.value=velocities[currentIndex].texture;
      pass(velocity,velocities[next]);
      integrate.uniforms.positions.value=positions[currentIndex].texture;integrate.uniforms.velocities.value=velocities[next].texture;
      pass(integrate,positions[next]);
      material.uniforms.positions.value=positions[next].texture;material.uniforms.velocities.value=velocities[next].texture;
      currentIndex=next;
    };
  }else{
    // Reduced CPU fallback for systems without renderable float attachments.
    const p=new Float32Array(homes),v=new Float32Array(count*4),pt=texture(p),vt=texture(v);
    material.uniforms.positions.value=pt;material.uniforms.velocities.value=vt;
    simulate=dt=>{
      const u=n=>uniforms[n].value,time=u('flow')*.2,open=u('unfurl'),up=u('ascent')-u('rain');
      for(let i=0;i<count;i++){
        const j=i*4,x=p[j],y=p[j+1],z=p[j+2];
        const goal=[homes[j]*(1+open*1.6),homes[j+1]*(1-open*.5)+up*.7+open*.3*Math.sin(x*2+time),homes[j+2]];
        const force=[Math.sin(y*1.6+time)-Math.cos(z*1.6),Math.sin(z*1.6+time)-Math.cos(x*1.6),Math.sin(x*1.6)-Math.cos(y*1.6+time)];
        for(let k=0;k<3;k++){v[j+k]+=(.7*(goal[k]-p[j+k])+.5*force[k]-v[j+k])*Math.min(1,dt*1.4);p[j+k]+=v[j+k]*dt}
      }
      pt.needsUpdate=vt.needsUpdate=true;
    };
  }
  renderer.setRenderTarget(null);
  return {points,gpu,count,simulate(dt){
    remember(dt);
    const diameter=Math.min(innerWidth*.235,innerHeight*.255);
    shared.gain.value=Math.min(4.5,(147456/count)*Math.max(.4,Math.min(1.55,(diameter/142)**1.25,Math.max(1,diameter/247))));
    simulate(dt);
  }};
}
