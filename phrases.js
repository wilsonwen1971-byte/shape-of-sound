const sat=x=>Math.max(0,Math.min(1,x));
const fade=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const follow=(a,b,dt,t)=>a+(b-a)*(-Math.expm1(-dt/t));

// Overlapping forces in one fluid, never a playlist of silhouettes.
export class Phrases {
  constructor(){this.quiet=0;this.intent={};this.glow=0;this.direction=1;this.reverse=0}
  update(s,dt,sounding,pace){
    const gesture=(key,x,lag=.65)=>{
      this.intent[key]=follow(this.intent[key]??(s[key]||0),x,dt,lag*.52);
      s[key]=follow(s[key]||0,this.intent[key],dt,lag);
    };
    this.quiet=sounding?0:this.quiet+dt;
    const voiced=fade(.03,.28,s.energy)*(1-fade(.35,2.8,this.quiet));
    const contour=s.contour*.78+s.interval*.42+s.lift*.19;
    const rising=fade(.015,.58,contour+.2*s.swell),falling=fade(.02,.54,-contour-.13*s.swell);
    const force=fade(.17,.82,s.heat*.77+s.low*.30+s.energy*.24);
    const sustained=fade(.15,.69,s.sustain);
    const calm=(1-force)*(1-.56*s.fray);
    const swell=sat(s.swell*.9+.35*s.energy);
    this.glow=follow(this.glow,force,dt,force>this.glow?.9:8);
    const lettingGo=sat(s.hush*.9+Math.max(0,-s.swell)*.82+.36*(this.glow-force));
    gesture('unfurl',voiced*sat(.10+.32*calm+.31*sustained+.36*swell-.30*falling-.25*rising),.8);
    gesture('fringe',s.unfurl,.95);
    gesture('ascent',voiced*sat(1.23*rising+.27*s.pitchHeight*swell),.58);
    gesture('rain',voiced*sat(1.2*falling+.45*lettingGo),.72);
    gesture('embrace',voiced*sat(sustained*.74+(1-s.pitchHeight)*.3)*(1-.7*force),.85);
    gesture('flower',voiced*sat(.58*rising+.66*s.movement+.50*swell)*(.45+.55*s.pitchHeight),.63);
    gesture('crystal',voiced*force*sat(.55*s.low+.57*(1-s.movement))*(1-.72*sustained),.78);
    gesture('vortex',voiced*sat(.67*force+.62*s.movement+.27*pace)*(1-.55*rising)*(1-.53*falling),.68);
    const absent=fade(.1,1.8,this.quiet)*fade(.08,.4,s.after);
    gesture('dissolve',sat(voiced*(.62*lettingGo+.46*calm+.39*s.noisy)+absent)*(1-fade(5,12,this.quiet)),.9);
    gesture('altitude',voiced*(.33*rising-.31*falling+.11*s.swell),.8);
    gesture('wistful',voiced*sat(.6*falling+.60*lettingGo),.95);
    gesture('delight',voiced*sat(.54*rising+.44*s.movement+.34*swell),.8);
    gesture('warmth',sat(.68*s.heat+.30*force-.1*lettingGo),.75);
    gesture('drift',contour,.7);
    const sign=contour+.36*s.chordY+.18*s.interval;
    this.reverse=sign*this.direction<-.12?this.reverse+dt:Math.max(0,this.reverse-dt);
    if(this.reverse>.65){this.direction*=-1;this.reverse=0}
    const turning=s.vortex*(1-.52*s.unfurl)*(1-.8*s.crystal);
    const desired=this.direction*(.40+2.9*pace+1.4*force)*turning*voiced;
    s.omega=follow(s.omega||0,desired,dt,.68);
    s.spin+=dt*s.omega;
    s.songFlow=(s.songFlow||0)+dt*(.028+.14*s.movement+.055*contour+.07*s.chordZ);
  }
}
