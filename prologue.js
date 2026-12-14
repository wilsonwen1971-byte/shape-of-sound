// All four readings follow the same pauses in the piano score.
const cues=[0,4.25,9.55,14.25,19.65,24.75,29.65,34.2,39.95,45,49.95,54];
const ease=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)};

export function createPrologue(ear,audio,changed,notify,locale){
  const verse=document.getElementById('verse');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let decoding,source,level,started=0,offset=0,request=0;
  let status='waiting',telling=true,index=-1;
  const elapsed=()=>source?Math.max(0,ear.ctx.currentTime-started):offset;
  function paint(t){
    if(!telling)return;
    if(t>=60){finish();return}
    let i=0;
    while(i+1<cues.length&&t>=cues[i+1])i++;
    const at=cues[i],next=cues[i+1]??60;
    if(index!==i){
      index=i;
      const {lines,lang}=locale();
      verse.classList.toggle('name',i===6);
      verse.replaceChildren();
      for(const str of lines[i]){
        if(verse.childElementCount&&lang!=='zh-Hant')verse.append(' ');
        const span=document.createElement('span');span.textContent=str;verse.append(span);
      }
    }
    const enter=ease((t-at)/(reduced.matches ? .3 : 1.04));
    const exit=ease((next-.12-t)/(reduced.matches ? .3 : 1.02));
    verse.style.opacity=enter*exit;
    verse.style.transform=reduced.matches?'none':`translateY(${4*(exit-enter)}px)`;
  }
  function finish(){
    telling=false;index=-1;verse.replaceChildren();verse.classList.remove('name');
    verse.style.opacity=0;changed();
  }
  // Only the score loops. Keep an unwrapped clock for the first telling.
  function tick(){
    if(telling&&source)paint(elapsed());
  }
  function silence(){
    if(!source)return;
    const old=source,gain=level,now=ear.ctx.currentTime;
    offset=elapsed();source=level=null;
    gain.disconnect(ear.node);
    const v=gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(v,now);
    gain.gain.linearRampToValueAtTime(0,now+.035);
    old.onended=()=>{old.disconnect();gain.disconnect()};old.stop(now+.04);
  }
  function retire(){
    request++;silence();status='off';offset=0;finish();
  }
  async function start(replay=false){
    const id=++request;
    if(replay){silence();index=-1;offset=0;telling=true}
    status='loading';changed();
    try{
      const resumed=ear.enable(audio),ctx=ear.ctx;
      if(!decoding){
        const data=atob(HOMEWARD),bytes=new Uint8Array(data.length);
        for(let i=0;i<bytes.length;i++)bytes[i]=data.charCodeAt(i);
        decoding=ctx.decodeAudioData(bytes.buffer);
      }
      // resume() may wait for a user gesture. A later song selection must
      // invalidate this attempt even if decoding finishes afterwards.
      const [buffer]=await Promise.all([decoding,resumed]);
      if(id!==request||source)return;
      if(ctx.state!=='running')throw new Error('Audio suspended');
      source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      level=ctx.createGain();source.connect(level);
      level.connect(ctx.destination);level.connect(ear.node);
      const now=ctx.currentTime;
      level.gain.setValueAtTime(0,now);
      level.gain.linearRampToValueAtTime(.72,now+(offset ? .16 : .94));
      started=now-offset;
      source.start(now,offset%buffer.duration);
      status='playing';paint(offset);changed();
    }catch{
      if(id!==request)return;
      decoding=null;status='waiting';changed();notify(locale().retry);
    }
  }
  function toggle(){
    if(!source){start();return}
    request++;silence();status='paused';changed();
  }
  return {start,retire,toggle,tick,get status(){return status},get telling(){return telling}};
}
