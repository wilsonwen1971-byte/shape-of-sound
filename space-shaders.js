export const noiseGLSL=`
  uniform sampler2D noiseMap;
  float gauss(float x){return exp(-x*x);}
  float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(noiseMap,(i+f+.5)/256.).r;}
  float fbm(vec2 p){
    float n=.53*noise2(p);p=mat2(.80,.60,-.60,.80)*p*2.03;
    n+=.27*noise2(p);p=mat2(.80,.60,-.60,.80)*p*2.07;
    n+=.13*noise2(p);p=mat2(.80,.60,-.60,.80)*p*2.02;
    return n+.07*noise2(p);
  }
`;
export const nebulaShader=`
  varying vec2 U;uniform sampler2D cloudA,cloudB;uniform float aspect,route,clock,heat,mono;${noiseGLSL}
  void main(){
    vec2 p=(U*2.-1.)*vec2(aspect,1.);
    vec2 travel=vec2(route*.022,-route*.012);
    vec2 q=p*(1.21+.13*sin(route*.016))+travel;
    vec2 warp=vec2(fbm(q*1.7+clock*.014),fbm(q*1.7+vec2(33.,-18.)-clock*.011));
    float cloud=fbm(q*4.7+warp*7.);
    float grain=fbm(q*18.+warp*9.);
    float spine=p.y*.73-.38*sin(p.x*.72+route*.009)-.16;
    float band=exp(-spine*spine*2.15);
    float far=fbm(q*3.+vec2(80.,31.));
    float gas=pow(max(0.,cloud-.36)*2.33,2.2)*band;
    float dust=smoothstep(.24,.65,fbm(q*9.+warp*8.+18.));
    float edge=pow(max(0.,1.-abs(cloud-.53)*13.),3.)*grain*band;
    float hue=.5+.5*sin(route*.039+p.x*.69+far*4.);
    vec3 blue=mix(vec3(.006,.018,.047),vec3(.026,.078,.124),far);
    vec3 warm=mix(vec3(.058,.015,.040),vec3(.115,.053,.034),hue);
    vec3 colour=mix(blue,warm,hue*.83);
    vec3 col=vec3(.0015,.002,.005)+colour*gas*(.34+1.5*dust);
    col+=edge*mix(vec3(.008,.018,.035),vec3(.030,.012,.022),hue)*.44;
    col*=.4+.8*dust;
    vec2 panorama=U*vec2(1.3,.84)+vec2(route*.0019,-route*.0011)+.07*warp;
    vec3 distant=texture2D(cloudA,panorama).rgb;
    vec3 near=texture2D(cloudB,panorama*1.37+vec2(.48,route*.0013)).rgb;
    col+=distant*.085+near*.052;
    // Dark dust lanes and a gradual vignette leave room for the spirit.
    col*=.49+.51*smoothstep(.17,1.15,length(p));
    col*=.66+.34*smoothstep(0.,.24,U.y);
    col=mix(col,vec3(dot(col,vec3(.28,.56,.16))),mono);
    gl_FragColor=vec4(col,1.);
  }
`;
export const bodyVertex=`
  varying vec2 Q,screen;uniform vec2 center;uniform float radius,angle,aspect;
  void main(){
    Q=position.xy;float c=cos(angle),s=sin(angle);
    vec2 p=mat2(c,s,-s,c)*Q*radius;
    screen=center+p/vec2(aspect,1.);gl_Position=vec4(screen,0.,1.);
  }
`;
export const bodyFragment=`
  varying vec2 Q,screen;
  uniform sampler2D background,image;
  uniform float kind,clock,progress,opacity,seed,rings,mono;
  uniform vec3 tintA,tintB;
  ${noiseGLSL}
  void main(){
    vec2 q=Q;float r=length(q),alpha=0.;vec3 col=vec3(0.);
    if(kind<.5){
      // A lit sphere, with a fresh geography, banding, cloud cover and sun angle.
      float planetRadius=.55;
      float sphere=1.-smoothstep(planetRadius-.003,planetRadius+.003,r);
      vec3 n=vec3(q/planetRadius,sqrt(max(0.,1.-r*r/(planetRadius*planetRadius))));
      vec2 map=vec2(atan(n.z,n.x)*3.+mod(seed*13.,256.)+.028*clock,asin(clamp(n.y,-1.,1.))*4.);
      float continents=fbm(map*1.3+seed*7.);
      float bands=.5+.5*sin(n.y*46.+fbm(map)*8.);
      float geography=mix(continents,bands,step(.61,fract(seed*.177)));
      vec3 surface=mix(tintA,tintB,smoothstep(.34,.66,geography));
      float clouds=smoothstep(.57,.77,fbm(map*2.+vec2(clock*.045,0.)));
      surface=mix(surface,vec3(.72,.81,.85),clouds*.61);
      vec3 sun=normalize(vec3(-.8+sin(seed)*.35,.50,-.38+.85*fract(seed*.7)));
      float light=max(0.,dot(n,sun));
      col=surface*(.012+.81*pow(light,.84));
      col+=pow(1.-n.z,3.)*vec3(.067,.19,.32)*light;
      float atmosphere=exp(-abs(r-planetRadius)*105.)*max(0.,dot(normalize(vec3(q,.1)),sun)+.14);
      col+=vec3(.15,.38,.61)*atmosphere;
      alpha=max(sphere,atmosphere*.78);
      if(rings>.5){
        float d=length(vec2(q.x,q.y*4.2));
        float ring=smoothstep(.68,.71,d)*(1.-smoothstep(.94,.99,d));
        ring*=.43+.17*sin(d*211.)+.11*sin(d*537.);
        ring*=1.-.88*(1.-smoothstep(0.,.004,abs(d-.825)));
        ring*=max(1.-sphere,step(q.y,0.));
        col=mix(col,vec3(.48,.44,.36)*(1.-q.x*.31),ring*.8);alpha=max(alpha,ring*.85);
      }
    }else if(kind<1.5){
      float radius=.157;
      vec2 unit=q/max(.0001,r);
      float granule=fbm(q*95.+vec2(clock*.17,seed));
      float strands=fbm(unit*19.+vec2(r*7.-clock*.56,seed));
      float ball=1.-smoothstep(radius-.004,radius+.004,r);
      float halo=exp(-r*5.6)*.67;
      float corona=exp(-abs(r-radius)*(31.-strands*25.))*(.21+1.1*strands*strands);
      float rays=pow(abs(cos(atan(q.y,q.x)*2.+seed)),58.)*exp(-r*4.6)*.36;
      vec3 sun=mix(vec3(1.4,.41,.075),vec3(.39,.78,1.65),step(.53,fract(seed*.427)));
      float center=sqrt(max(0.,1.-r*r/(radius*radius)));
      col=mix(sun,vec3(1.48,1.16,.74),center*.33)*(granule*1.22+.38+center*.32)*ball;
      col+=sun*(.86*corona+halo+rays);
      alpha=clamp(ball+corona*1.6+halo+rays*2.,0.,1.);
    }else if(kind<2.5){
      // An expanding, filamentary nova shell, with no full-screen flash.
      float theta=atan(q.y,q.x),age=smoothstep(.12,.87,progress);
      float burst=gauss((progress-.23)/.094);
      float shell=.068+.61*sqrt(age);
      vec2 unit=q/max(.0001,r);
      float ash=fbm(unit*4.3+vec2(seed*.87,r*2.3-clock*.085));
      float turbulence=fbm(q*25./(.28+shell)+seed+vec2(clock*.14,-clock*.09));
      float radial=r/(.80+.39*ash+.055*cos(theta*2.));
      float front=radial-shell-(turbulence-.5)*(.02+age*.18);
      float edge=gauss(front/(.023+.064*age));
      float interior=gauss((front+.14*age)/(.038+.13*age))*(.68+.29*ash);
      float filaments=.2+.8*pow(.5+.5*sin(theta*32.+turbulence*12.),2.);
      float star=exp(-r*(39.-18.*burst))*(4.1+5.*burst)+exp(-r*7.1)*burst;
      float jet=pow(abs(cos(theta*2.+seed)),90.)*exp(-r*4.3)*(.3+1.25*burst);
      col=mix(vec3(.13,.42,.97),tintA,smoothstep(.21,.74,turbulence))*edge*(.37+.88*filaments);
      col+=mix(vec3(.15,.032,.075),vec3(.38,.084,.018),ash)*interior+vec3(.70,.87,1.4)*star+vec3(.43,.66,.86)*jet;
      alpha=clamp(edge*.76+interior*.63+star+jet,0.,1.);
    }else if(kind<3.5){
      // Artistic lensing: bend the distant nebula, occult the centre, and
      // wrap the far side of the hot accretion disc above the photon ring.
      float hole=1.-smoothstep(.249,.260,r);
      float lens=(1.-smoothstep(.27,.83,r))*.88;
      vec2 bend=normalize(q+vec2(.0001))*min(.06,.009/(r*r+.04))*lens;
      vec3 bent=texture2D(background,screen*.5+.5+bend).rgb;
      col=bent*(1.-hole);
      float ellipse=length(vec2(q.x,q.y*4.8));
      float disc=gauss((ellipse-.58)/.196);
      disc*=.24+.55*noise2(vec2(ellipse*110.+clock*.35,seed*6.));
      disc*=smoothstep(.255,.30,r);
      float top=gauss((r-.335)/.054)*smoothstep(-.03,.15,q.y);
      float photon=gauss((r-.263)/.008);
      float underside=gauss((r-.291)/.022)*smoothstep(.01,.13,-q.y);
      float doppler=1.05-.62*q.x;
      vec3 gold=mix(vec3(1.6,.39,.065),vec3(1.8,1.25,.63),.5+.5*q.x);
      col+=gold*(disc*1.1+top*.56+photon*.66+underside*.21)*doppler;
      col*=1.-hole;
      alpha=max(hole,max(lens,clamp(disc*1.6+top+photon,0.,1.)));
    }else{
      vec4 tex=texture2D(image,Q*.5+.5);
      float vignette=1.-smoothstep(.60,1.,r);
      col=tex.rgb*tintA;alpha=tex.a*vignette*.82;
    }
    col=mix(col,vec3(dot(col,vec3(.28,.56,.16))),mono);
    gl_FragColor=vec4(col,alpha*opacity);
  }
`;
