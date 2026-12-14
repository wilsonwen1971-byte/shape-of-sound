import * as T from 'three';
import {cosmos} from './cosmos.js';
import {createFluid} from './fluid.js';

export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  const world=new T.Scene(),camera=new T.Camera(),plane=new T.PlaneGeometry(2,2);
  const uni={scale:{value:new T.Vector2()},turn:{value:new T.Vector2()}};
  const signals='pr t spin flow tide seed energy low middle high hit accent after heat soft breath lift swell fray hush memory sustain mono route velocity thrust clock unfurl fringe warmth drift ascent rain flower crystal vortex embrace dissolve altitude wistful delight omega pitchHeight contour interval movement tonal noisy chordX chordY chordZ songFlow';
  for(const n of signals.split(' '))uni[n]={value:0};
  const fly=cosmos(world,uni,renderer);
  const fluid=createFluid(renderer,uni);world.add(fluid.points);
  const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
  const main=target(),blurA=target(),blurB=target();
  const screen=(frag,uniforms)=>{
    const m=new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 U;'+frag,depthTest:false,depthWrite:false});
    const obj=new T.Mesh(plane,m);obj.frustumCulled=false;return obj;
  };
  const blur=screen(`uniform sampler2D image;uniform vec2 h;
    void main(){vec3 c=vec3(0.);float sum=0.;for(int i=-5;i<=5;i++){float a=float(i),w=exp(-a*a*.13);sum+=w;c+=w*texture2D(image,U+a*h).rgb;}
      gl_FragColor=vec4(c/sum,1.);}`,{image:{value:null},h:{value:new T.Vector2()}});
  const finish=screen(`uniform sampler2D raw,haze;uniform float light;
    void main(){vec3 v=texture2D(raw,U).rgb,b=texture2D(haze,U).rgb;
      vec3 c=1.-exp(-light*(v*1.40+b*.92));gl_FragColor=vec4(vec3(.005,.007,.012)+pow(c,vec3(.89)),1.);}`,
    {raw:{value:main.texture},haze:{value:blurB.texture},light:{value:1}});
  let w,h,base;
  function resize(){
    w=innerWidth;h=innerHeight;const ratio=Math.min(1.75,Math.sqrt(2600000/(w*h)),Math.max(1.25,devicePixelRatio));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    base=Math.min(w*.235,h*.255);uni.pr.value=ratio*Math.min(1.3,Math.max(.75,base/190));
    main.setSize(canvas.width,canvas.height);blurA.setSize(Math.ceil(canvas.width/5),Math.ceil(canvas.height/5));blurB.setSize(blurA.width,blurA.height);
  }
  resize();window.addEventListener('resize',resize);
  let drag=null,ax=0,ay=0,previous=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,ax,ay]};
  canvas.onpointermove=e=>{if(drag){ax=drag[2]+(e.clientX-drag[0])*.005;ay=drag[3]+(e.clientY-drag[1])*.005}};
  canvas.onlostpointercapture=()=>drag=null;
  function render(obj,dest){renderer.setRenderTarget(dest);renderer.render(obj,camera)}
  canvas.dataset.particles=fluid.count;canvas.dataset.simulation=fluid.gpu?'gpu-fluid':'cpu-fluid';
  return (st,cfg)=>{
    const dt=Math.max(.001,Math.min(.10,st.clock-previous||.016));previous=st.clock;
    for(const n in st)if(uni[n])uni[n].value=st[n];
    uni.mono.value=cfg.mono;
    uni.turn.value.lerp({x:ax,y:ay},1-Math.exp(-dt*9));
    uni.scale.value.set(base*2*cfg.size/w,base*2*cfg.size/h);
    finish.material.uniforms.light.value=cfg.light*1.12;
    fluid.simulate(dt);fly(st,w,h);
    render(world,main);
    const u=blur.material.uniforms;
    u.image.value=main.texture;u.h.value.set(.97/blurA.width,0);render(blur,blurA);
    u.image.value=blurA.texture;u.h.value.set(0,.97/blurB.height);render(blur,blurB);
    render(finish,null);
  };
}
