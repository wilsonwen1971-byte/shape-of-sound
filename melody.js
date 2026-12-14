const sat=x=>Math.min(1,Math.max(0,x));
const follow=(a,b,dt,t)=>a+(b-a)*(-Math.expm1(-dt/t));

// A dominant melodic contour, not a claim to transcribe polyphonic music.
// Interpolated spectral peaks and harmonic candidates reduce octave jumps.
export class Melody {
  constructor(){
    this.chroma=new Float32Array(12);this.scores=new Float32Array(64);
    this.note=60;this.mean=60;this.motion=0;this.interval=0;
    this.confidence=0;this.initial=true;this.timer=0;this.target=60;this.flatness=0;
  }
  analyse(db,step,dt){
    this.timer+=dt;if(this.timer<.045)return;
    dt=this.timer;this.timer=0;
    const notes=this.scores;notes.fill(0);
    const chroma=new Float32Array(12);
    let total=0,sumLog=0,n=0,peak=0;
    const start=Math.max(2,Math.ceil(65/step)),end=Math.min(db.length-2,Math.floor(4300/step));
    for(let i=start;i<end;i++){
      const dbi=Number.isFinite(db[i])?db[i]:-160;
      const power=10**(dbi*.1);total+=power;sumLog+=Math.log(power+1e-18);n++;
      if(dbi<=db[i-1]||dbi<db[i+1]||dbi<-100)continue;
      const denom=db[i-1]-2*dbi+db[i+1];
      const sub=denom?Math.max(-.5,Math.min(.5,.5*(db[i-1]-db[i+1])/denom)):0;
      const hz=(i+sub)*step,midi=69+12*Math.log2(hz/440);
      const amp=Math.sqrt(power);peak=Math.max(peak,amp);
      const note=Math.round(midi),pc=((note%12)+12)%12;
      chroma[pc]+=amp*Math.exp(-2.8*(midi-note)**2);
      for(let h=1;h<=4;h++){
        const candidate=midi-12*Math.log2(h),ix=Math.round(candidate)-36;
        if(ix<0||ix>=64||candidate>91)continue;
        const pitch=36+ix;
        const prior=1+.32*Math.exp(-(((pitch-this.note)/4.5)**2));
        const register=.72+.28*Math.exp(-(((pitch-67)/21)**2));
        notes[ix]+=amp*[0,1,.46,.22,.12][h]*Math.exp(-3*(candidate-36-ix)**2)*prior*register;
      }
    }
    this.flatness=n?sat(Math.exp(sumLog/n)/(total/n+1e-18)):1;
    let best=0,second=0,pitch=this.target;
    for(let i=0;i<notes.length;i++)if(notes[i]>best){second=best;best=notes[i];pitch=i+36}else second=Math.max(second,notes[i]);
    const confidence=peak>1e-5?sat((1-this.flatness)*(.48+.52*(best-second)/(best+1e-9))):0;
    this.confidence=follow(this.confidence,confidence,dt,.3);
    const sum=chroma.reduce((a,b)=>a+b,0)||1;
    for(let i=0;i<12;i++)this.chroma[i]=follow(this.chroma[i],chroma[i]/sum,dt,.48);
    if(confidence>.22){
      if(this.initial){this.note=this.mean=pitch;this.initial=false}
      if(Math.abs(pitch-this.target)>.55){
        const jump=(pitch-this.target)/12;
        this.interval=follow(this.interval,Math.max(-1,Math.min(1,jump)),dt,.12);
        this.motion=Math.max(this.motion,sat(Math.abs(jump)*1.1));
      }
      this.target=pitch;
    }
  }
  update(s,dt,sounding){
    this.note=follow(this.note,this.target,dt,.24);
    this.mean=follow(this.mean,this.note,dt,4.6);
    this.motion*=Math.exp(-dt/1.4);this.interval*=Math.exp(-dt/1.6);
    let x=0,y=0,z=0;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,w=this.chroma[i];
      x+=w*Math.cos(a);y+=w*Math.sin(a);z+=w*Math.sin(a*5);
    }
    const strength=sounding?this.confidence:0;
    s.pitchHeight=follow(s.pitchHeight||0,sounding?sat((this.note-42)/44):.38,dt,.5);
    s.contour=follow(s.contour||0,sounding?Math.tanh((this.note-this.mean)/6.4):0,dt,.38);
    s.interval=follow(s.interval||0,this.interval*strength,dt,.33);
    s.movement=follow(s.movement||0,this.motion*strength,dt,.45);
    s.tonal=follow(s.tonal||0,strength,dt,.6);
    s.noisy=follow(s.noisy||0,sounding?sat(this.flatness*4):0,dt,.7);
    s.chordX=follow(s.chordX||0,x*strength,dt,.8);
    s.chordY=follow(s.chordY||0,y*strength,dt,.8);
    s.chordZ=follow(s.chordZ||0,z*strength,dt,.8);
    s.note=this.note;
  }
}
