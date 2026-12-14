import {createScene} from './tide.js';
import {Listener} from './listen.js';
import {createPrologue} from './prologue.js';
import {locales} from './locales.js';
import {Mic,FolderOpen,SlidersHorizontal,Maximize,Minimize,X,Pause,Play,Square,RotateCcw,Repeat} from 'lucide';
const glyphs={Mic,FolderOpen,SlidersHorizontal,Maximize,Minimize,X,Pause,Play,Square,RotateCcw,Repeat};
const $=id=>document.getElementById(id);
function icon(el,name,label){
  el.querySelector('svg')?.remove();el.dataset.icon=name;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  for(let [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v);
  for(const [tag,attrs] of glyphs[name]){const item=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))item.setAttribute(k,v);svg.append(item)}
  el.prepend(svg);if(label){el.title=label;el.setAttribute('aria-label',label)}
}
document.querySelectorAll('[data-icon]').forEach(e=>icon(e,e.dataset.icon));
const cfg={},audio=$('audio'),ear=new Listener(),body=document.body;
let mode='',stream=null,url=null,token=0,hideTimer,toastTimer,lastSound=0;
let stage='languages',text=locales[navigator.language.split('-')[0]]||locales.en;
const intro=createPrologue(ear,audio,show,notify,()=>text);
const compact=matchMedia('(max-width:960px)');
function labels(){
  for(const el of document.querySelectorAll('[data-text]')){
    const key=el.dataset.text;
    el.textContent=compact.matches&&text.compact[key]||text[key];
  }
}
function translate(){
  document.documentElement.lang=text.lang;
  document.title=`${text.app} · ${text.name} V1.14`;
  $('scene').setAttribute('aria-label',text.scene);
  $('choose').textContent=text.choose;
  labels();
  for(const el of document.querySelectorAll('[data-label]')){
    el.title=text[el.dataset.label];el.setAttribute('aria-label',el.title);
  }
  for(const el of document.querySelectorAll('[data-tip]'))el.title=text[el.dataset.tip];
}
compact.addEventListener('change',labels);
translate();
for(const el of document.querySelectorAll('[data-lang]'))el.onclick=()=>{
  text=locales[el.dataset.lang];translate();
  if(!draw)$('toast').textContent=text.graphicsError;
  $('languages').hidden=true;show();$('begin').focus({preventScroll:true});
};
$('begin').onclick=()=>{if(stage==='ready'){notify('');intro.start()}};
function notify(text){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=!text;
  toastTimer=setTimeout(()=>$('toast').hidden=true,5600);
}
function wake(){
  if(stage!=='controls')return;
  body.classList.remove('idle');clearTimeout(hideTimer);
  if($('settings').hidden)hideTimer=setTimeout(()=>{if($('settings').hidden)body.classList.add('idle')},3800);
}
for(const event of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(event,wake,{passive:true});
function panel(show){if(stage!=='controls')return;$('prefs').setAttribute('aria-expanded',show);$('settings').hidden=!show;wake()}
$('prefs').onclick=()=>panel($('settings').hidden);$('dismiss').onclick=()=>panel(false);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#prefs,#settings'))panel(false)});
function fill(el){el.style.setProperty('--amount',`${(el.value-el.min)/(el.max-el.min)*100}%`)}
const options=[...document.querySelectorAll('#settings input')];
for(const el of options){
  el.oninput=()=>{
    if(el.type==='range'){
      fill(el);cfg[el.id]=Number(el.value)/100;el.previousElementSibling.textContent=el.value+'%';
    }else cfg[el.id]=+el.checked;
  };el.oninput();
}
$('reset').onclick=()=>{for(const el of options){el.value=el.defaultValue;el.checked=false;el.oninput()}};
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{notify(text.noFull)}
};
document.onfullscreenchange=()=>{const on=!!document.fullscreenElement;icon($('full'),on?'Minimize':'Maximize',on?text.exitFull:text.full);wake()};
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function clock(){
  const total=Number.isFinite(audio.duration)?audio.duration:0;
  $('clock').textContent=time(audio.currentTime)+' / '+time(total);
  $('seek').value=total?audio.currentTime/total*1000:0;fill($('seek'));
}
function show(){
  if(!$('languages').hidden)return;
  const previous=stage;
  stage=!intro.telling?'controls':intro.status==='playing'?'story':'ready';
  $('ready').hidden=stage!=='ready';
  $('begin').disabled=intro.status==='loading';
  $('beginLabel').textContent=intro.status==='paused'?text.resume:text.play;
  $('prologue').hidden=stage!=='story';
  $('header').hidden=stage!=='controls';
  if(stage!=='controls'){
    clearTimeout(hideTimer);body.classList.remove('playing','idle');
    $('start').hidden=$('running').hidden=$('settings').hidden=$('drop').hidden=true;
    return;
  }
  const bg=!mode&&intro.status==='playing';
  const track=mode==='track',live=!!stream,playing=bg||live||(track&&!audio.paused);
  icon($('score'),bg?'Pause':'Play',`${bg?text.pause:text.play} · ${text.score}`);
  $('storyTools').hidden=!!mode;
  $('start').hidden=!!mode;$('running').hidden=!mode;$('player').hidden=!track;$('live').hidden=!live;
  $('state').textContent=live?text.listening:playing?text.playing:track&&audio.ended?text.ended:track||intro.status==='paused'?text.paused:text.idle;
  body.classList.toggle('playing',playing);
  if(track){icon($('toggle'),playing?'Pause':'Play',playing?text.pause:text.play);clock()}
  // Let the first menu stay visible until the listener interacts with it.
  if(previous==='controls')wake();
}
$('score').onclick=()=>intro.toggle();
$('replay').onclick=()=>{token++;panel(false);notify('');intro.start(true)};
function stop(){
  token++;mode='';ear.detach();
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  audio.pause();if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
  if(url){URL.revokeObjectURL(url);url=null}
  notify('');show();
}
$('stop').onclick=$('close').onclick=stop;
window.addEventListener('pagehide',()=>{if(stage==='story')intro.toggle();else if(stage==='controls'){intro.retire();stop()}});
$('seek').oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*$('seek').value/1000;fill($('seek'))};
$('repeat').onclick=()=>{audio.loop=!audio.loop;$('repeat').setAttribute('aria-pressed',audio.loop)};
$('toggle').onclick=async()=>{
  if(!audio.paused){audio.pause();return}
  try{await ear.ctx.resume();await audio.play()}catch{notify(text.reopen)}
};
audio.onplay=audio.onpause=audio.onended=show;
audio.onplaying=()=>{if(mode==='track'&&intro.status!=='off')intro.retire()};
audio.onseeking=()=>ear.reset(ear.bias);
audio.ontimeupdate=audio.ondurationchange=clock;
audio.onerror=()=>{if(mode==='track'){stop();notify(text.badFile)}};
async function play(file){
  if(stage!=='controls')return;
  stop();const id=token;
  try{
    mode='track';const ready=ear.enable(audio);
    url=URL.createObjectURL(file);audio.src=url;
    $('title').textContent=file.name.replace(/\.[^.]+$/,'');
    $('title').title=$('title').textContent;
    ear.reset((file.size%137)*.041);show();
    await Promise.all([ready,audio.play()]);
  }catch{if(token===id){stop();notify(text.playError)}}
}
$('local').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];if(f)play(f);e.target.value=''};
window.ondragover=e=>{e.preventDefault();$('drop').hidden=stage!=='controls'};
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true};
window.ondrop=e=>{e.preventDefault();$('drop').hidden=true;const f=e.dataTransfer.files[0];if(f)play(f)};
async function capture(){
  if(stage!=='controls')return;
  const devices=navigator.mediaDevices;
  if(!devices?.getUserMedia){notify(text.noMic);return}
  const id=++token;notify('');
  let incoming;
  try{
    const ready=ear.enable(audio);
    const request=devices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
    incoming=await request;await ready;
    if(id!==token){incoming.getTracks().forEach(t=>t.stop());return}
    if(!incoming.getAudioTracks().length){incoming.getTracks().forEach(t=>t.stop());notify(text.noAudio);return}
    stream=incoming;mode='mic';
    for(const t of stream.getTracks())t.addEventListener('ended',()=>{if(token===id)stop()});
    ear.reset(0);ear.attach(stream);intro.retire();$('source').textContent=text.mic;lastSound=0;$('liveText').textContent=text.waiting;show();
  }catch(e){
    incoming?.getTracks().forEach(t=>t.stop());if(id!==token)return;
    stop();notify(text.micError);
  }
}
$('mic').onclick=()=>capture();
document.onkeydown=e=>{
  if(e.repeat&&e.code==='Space'){e.preventDefault();return}
  if(stage==='story'&&e.code==='Space'){
    e.preventDefault();intro.toggle();$('begin').focus({preventScroll:true});return;
  }
  if(stage!=='controls')return;
  if(e.key==='Escape')panel(false);
  if(e.code==='Space'&&!stream&&!e.target.closest('button,input')){e.preventDefault();$(mode==='track'?'toggle':'score').click()}
};
let draw;
try{draw=createScene($('scene'))}catch(e){console.error(e);$('toast').textContent=text.graphicsError;$('toast').hidden=false}
let prev=0;
function frame(now){
  requestAnimationFrame(frame);
  const active=!!stream||!audio.paused||intro.status==='playing';
  if(now-prev<(active?15:31))return;
  intro.tick();
  const dt=Math.min(.12,(now-prev)/1000);prev=now;
  const st=ear.update(dt,active,cfg.sensitivity,mode==='mic');
  if(stream){
    if(ear.sound)lastSound=now;
    const detected=lastSound&&now-lastSound<1100;
    const txt=detected?text.detected:text.waiting;
    if($('liveText').textContent!==txt)$('liveText').textContent=txt;
    body.classList.toggle('playing',!!detected);
  }
  $('led').style.opacity=.72+st.hit*.28;
  $('led').style.transform=`scale(${1+st.hit*.68})`;
  draw(st,cfg);
}
if(draw)requestAnimationFrame(frame);
else requestAnimationFrame(function captions(){intro.tick();requestAnimationFrame(captions)});
