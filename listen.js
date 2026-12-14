import {Phrases} from './phrases.js';
import {Melody} from './melody.js';
const clamp=x=>Math.min(1,Math.max(0,x));

// Compare recent attacks at several possible beat spacings. A recurring strong
// pulse carries more weight than subdivisions or an isolated loud note.
class Rhythm {
  constructor(){
    this.events=[];this.period=0;this.confidence=0;this.time=0;
    this.prev=[0,0,0];this.mean=0;this.peak=.12;
  }
  track(){
    const now=this.time;
    const strongest=this.events.reduce((peak,a)=>Math.max(peak,a.w*Math.exp((a.t-now)/3)),0);
    const events=this.events.filter(a=>a.w>=.26*strongest);
    if(events.length<3)return;
    const pairs=[];
    let mass=0;
    for(let i=events.length-1;i>0;i--){
      const a=events[i],recent=Math.exp((a.t-now)/1.55);
      mass+=recent*a.w;
      for(let j=i-1;j>=0;j--){
        const b=events[j],gap=a.t-b.t;
        if(gap>3.9)break;
        pairs.push([gap,recent*Math.sqrt(a.w*b.w),j===i-1,Math.min(a.w,b.w)/Math.max(a.w,b.w)]);
      }
    }
    let best=0,period=0;
    for(let bpm=45;bpm<=210;bpm++){
      const p=60/bpm,tolerance=.023+.036*p;
      let score=0,support=0,consecutive=0;
      for(const [gap,w,neighbor,similarity] of pairs){
        const k=Math.round(gap/p);
        if(k<1||k>3)continue;
        const e=(gap-k*p)/tolerance;
        if(Math.abs(e)>2.5)continue;
        if(k===1&&Math.abs(e)<1.65)support++;
        const match=w*Math.exp(-.5*e*e);
        if(k===1&&neighbor)consecutive+=match*clamp((similarity-.20)/.36);
        score+=match*(k===1?1:k===2?.38:.19);
      }
      if(support<2)continue;
      // Avoid locking to every second kick when a quieter backbeat is present.
      score*=1-.48*clamp((76-bpm)/25)-.16*clamp((bpm-160)/40);
      // Equal, consecutive strikes should not be halved at fast tempi.
      score+=.58*consecutive*clamp((consecutive/mass-.42)/.35);
      if(this.period)score*=1+.09*Math.exp(-(((p-this.period)/.045)**2));
      if(score>best){best=score;period=p}
    }
    if(period){this.period=period;this.confidence=clamp(best/Math.max(.001,mass)*1.65)}
    else this.confidence*=.7;
  }
  update(dt,bands,gain){
    this.time+=dt;
    let flux=0;
    for(let i=0;i<3;i++){
      flux+=Math.max(0,bands[i]-this.prev[i])*gain;
      this.prev[i]=bands[i];
    }
    const list=this.events;
    while(list.length&&this.time-list[0].t>5.2)list.shift();
    const last=list.at(-1),age=last?this.time-last.t:Infinity;
    const gate=Math.max(.055,this.mean*2.05,this.peak*.055);
    this.mean+=(flux-this.mean)*(1-Math.exp(-dt/.52));
    this.peak=Math.max(flux,this.peak*Math.exp(-dt/2.25));
    let strike=0;
    if(flux>gate&&(age>.145||age<.065)){
      const w=Math.min(1.6,flux),strength=clamp(.11+.56*w/this.peak+.51*w);
      if(age>.145){
        list.push({t:this.time,w});strike=strength;
        this.track();
      }else if(w>last.w){
        last.w=w;strike=strength;this.track();
      }
    }
    const gap=list.length?this.time-list.at(-1).t:Infinity;
    const lock=this.confidence*clamp(1-(gap-this.period*1.25)/.62);
    if(gap>Math.max(1.85,this.period*2.3)){
      this.period=this.confidence=0;list.length=0;
    }
    return {strike,lock,bpm:this.period?60/this.period:0};
  }
}

export class Listener {
  constructor(){
    this.phrases=new Phrases();
    this.melody=new Melody();
    this.rhythm=new Rhythm();this.pace=0;
    this.state={t:0,energy:0,low:0,middle:0,high:0,after:0,heat:0,rise:0,hit:0,flutter:0,seed:0,soft:0,accent:0,breath:0,
      spin:0,flow:0,tide:0,echoes:[[3,0],[3,0],[3,0]],lift:0,fray:0,swell:0,hush:0,memory:0,sustain:0,
      velocity:.46,route:0,thrust:0,clock:0};
    this.pitch=this.register=0;this.short=0;this.long=0;this.still=0;this.texture=0;
    this.drive=0;this.peak=0;this.bias=0;
    this.reference=.015;this.recent=0;this.refractory=0;this.brightness=.3;this.lastLow=0;this.lastMid=0;this.lastHigh=0;this.sound=false;
  }
  enable(audio){
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext();
      this.node=ctx.createAnalyser();this.node.fftSize=8192;this.node.smoothingTimeConstant=.19;
      this.spectrum=new Float32Array(this.node.frequencyBinCount);
      this.samples=new Float32Array(this.node.fftSize);
      const src=ctx.createMediaElementSource(audio);
      src.connect(ctx.destination);src.connect(this.node);
    }
    return this.ctx.resume();
  }
  attach(stream){
    this.live=this.ctx.createMediaStreamSource(stream);this.live.connect(this.node);
  }
  detach(){this.live?.disconnect();this.live=null}
  reset(seed){
    this.phrases=new Phrases();
    this.melody=new Melody();
    this.pitch=this.register=this.long=this.short=this.texture=this.still=0;
    // Preserve the visible envelopes and trailing waves across a seek.
    this.rhythm=new Rhythm();this.pace=0;
    this.reference=.015;this.recent=0;this.lastLow=this.lastMid=this.lastHigh=0;
    this.bias=seed;this.drive=this.peak=this.refractory=0;
  }
  update(dt,active,sensitivity,mic){
    const st=this.state;
    const approach=(x,y,sec)=>x+(y-x)*(1-Math.exp(-dt/sec));
    let rms=0,lo=0,mid=0,hi=0,centroid=0,lead=0,weight=0,rough=0;
    if(active){
      this.node.getFloatTimeDomainData(this.samples);
      for(let x of this.samples)rms+=x*x;
      rms=Math.sqrt(rms/this.samples.length);
      if(rms>(mic?.00085:.00004)){
        this.node.getFloatFrequencyData(this.spectrum);
        const step=this.ctx.sampleRate/this.node.fftSize;
        this.melody.analyse(this.spectrum,step,dt);
        for(let i=1;i<this.spectrum.length&&i*step<14500;i++){
          const hz=i*step, power=Math.pow(10,this.spectrum[i]*.1);
          if(hz<175)lo+=power;
          else if(hz<2350)mid+=power;
          else hi+=power;
          // Follow prominent tonal peaks, giving nearby notes continuity across frames.
          if(hz>155&&hz<1550&&this.spectrum[i]>this.spectrum[i-1]&&this.spectrum[i]>=this.spectrum[i+1]){
            const pitch=Math.log2(hz),score=power*hz**.58*(1+.9*Math.exp(-5*Math.abs(pitch-this.pitch)));
            if(score>weight){weight=score;lead=pitch}
          }
          if(hz>210&&hz<5400)rough+=Math.sqrt(power);
          centroid+=power*Math.log2(hz/90);
        }
        centroid=clamp(centroid/Math.max(.000000001,lo+mid+hi)/5);
      }else rms=0;
    }
    this.sound=rms>0;
    this.reference=approach(this.reference,rms,rms>this.reference?1.25:5.8);
    const factor=sensitivity/(.042*(mic?.12:1)+1.45*this.reference);
    const energy=clamp(Math.sqrt(rms*factor)*.85),low=clamp(Math.sqrt(lo)*factor*1.85),middle=clamp(Math.sqrt(mid)*factor*1.8),high=clamp(Math.sqrt(hi)*factor*6.5);
    const flux=Math.max(0,low-this.lastLow)*1.35+Math.max(0,middle-this.lastMid)*.72+Math.max(0,high-this.lastHigh)*.58;
    this.lastLow=low;this.lastMid=middle;this.lastHigh=high;
    this.refractory-=dt;
    for(const wave of st.echoes)wave[0]+=dt;
    const rhythm=this.rhythm.update(dt,[Math.sqrt(lo)*1.95,Math.sqrt(mid)*1.75,Math.sqrt(hi)*6.4],
      sensitivity/((mic?.004:.005)+this.reference*1.55));
    st.hit*=Math.exp(-dt/.088);
    this.drive*=Math.exp(-dt/1.18);
    if(flux>Math.max(.085,this.recent*1.65)&&this.refractory<=0&&energy>.095){
      this.refractory=.15;
      this.drive+=.16*clamp(flux*1.48)+.26*high+.13*Math.max(0,low-.38);
    }
    if(rhythm.strike){
      st.hit=Math.max(st.hit,rhythm.strike);
      if(st.echoes[0][0]<.075)st.echoes[0][1]=Math.max(st.echoes[0][1],st.hit);
      else {st.echoes.unshift([0,st.hit]);st.echoes.pop()}
    }
    this.recent=approach(this.recent,flux,.52);
    this.brightness=approach(this.brightness,centroid,1.2);
    const rise=energy*(centroid*1.5-.47+(centroid-this.brightness)*1.65);
    this.peak=Math.max(high,this.peak*Math.exp(-dt/.47));
    const activity=clamp((energy-.13)*2.35);
    const rush=activity*clamp((this.drive+.75*this.peak+.26*high-.176)*6.1);
    for(const [n,val,attack,release] of [['energy',energy,.09,.33],['low',low,.055,.24],['middle',middle,.09,.29],['high',high,.045,.21],['rise',rise,.34,.45],['flutter',clamp(high*.73+this.recent*2.4),.18,.8],['after',energy,1.75,4.8],['heat',rush,.76,1.58],['soft',activity,.92,1.5],['accent',st.hit,.075,.29],['breath',energy,.3,.62]]){
      st[n]=approach(st[n],val,val>st[n]?attack:release);
    }
    if(lead&&energy>.11){
      if(!this.pitch)this.pitch=this.register=lead;
      this.pitch=approach(this.pitch,lead,.24);
      this.register=approach(this.register,this.pitch,2.6);
    }
    const density=clamp((rough/Math.sqrt(mid+hi+1e-12)-2.4)/5.6);
    this.texture=approach(this.texture,density,3.6);
    this.short=approach(this.short,energy,.31);
    this.long=approach(this.long,energy,3.4);
    this.still=energy<.11?this.still+dt:0;
    st.lift=approach(st.lift,Math.tanh((this.pitch-this.register)*1.46+.68*rise)*activity,.33);
    st.fray=approach(st.fray,clamp(.55*density+.95*(density-this.texture)+.75*st.flutter)*activity,.34);
    st.swell=approach(st.swell,Math.tanh((this.short-this.long)*4.6),.39);
    st.sustain=approach(st.sustain,activity*clamp(1-this.recent*7-st.accent*.79),.79);
    const intensity=clamp(.52*energy+.51*st.heat+.28*st.fray);
    st.memory=approach(st.memory,intensity,intensity>st.memory?2.1:10.5);
    st.hush=approach(st.hush,clamp((st.memory-intensity)*1.73),.38);
    const hold=1-.74*clamp(this.still*8)*st.hush;
    st.clock+=dt;
    const kick=clamp(st.hit*.67+.19*st.accent+.14*Math.max(0,low-st.low));
    st.thrust=approach(st.thrust,kick,kick>st.thrust?.082:.235);
    // Smooth the tempo, not individual attacks. Keep flight and rotation
    // continuous when the pulse disappears, playback stops or a track changes.
    const rate=clamp((rhythm.bpm-40)/170);
    const target=rhythm.lock*(.10+.90*rate)+(1-rhythm.lock)*(.14*st.energy+.08*st.heat);
    this.pace=approach(this.pace,target,target>this.pace?.64:this.still>.56?.46:.76);
    st.bpm=rhythm.bpm;st.lock=rhythm.lock;
    const cruise=.46+4.12*this.pace+.22*st.energy+.18*st.heat;
    const rushSpeed=cruise+(.73+.47*this.pace)*st.thrust;
    st.velocity=approach(st.velocity,rushSpeed,rushSpeed>st.velocity?.18:.27);
    st.route+=st.velocity*dt;
    st.t+=dt*(.42+st.breath*.48+st.after*.23+st.accent*.24+st.heat*.40)*hold;
    st.seed=approach(st.seed,this.bias,5.5);
    st.flow+=dt*(.29+.43*st.breath+.49*st.heat+.26*st.accent+.15*st.high);
    st.tide+=dt*(.12+.11*st.breath+.20*st.rise+.18*st.heat+.10*st.accent);
    this.melody.update(st,dt,this.sound);
    this.phrases.update(st,dt,this.sound,this.pace);
    return st;
  }
}
