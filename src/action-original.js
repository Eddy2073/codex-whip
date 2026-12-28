(() => {
'use strict';
const $ = id => document.getElementById(id);
const pet = Boolean(window.webkit?.messageHandlers?.companion);
const red = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI*2, clamp = (v,min=0,max=1) => Math.max(min,Math.min(v,max));
const mix=(a,b,t)=>a+(b-a)*t, smooth = t => (t=clamp(t),t*t*(3-2*t));
const round = x=>Math.round(x*10)/10;
const transform=(id,val)=>$(id).setAttribute('transform',val);
const move=(id,x,y,angle=0,cx=0,cy=0)=>transform(id,'translate('+round(x)+' '+round(y)+') rotate('+round(angle)+' '+cx+' '+cy+')');
function show(id,v){$(id).style.display=v?'':'none'}
function alpha(id,v){$(id).style.opacity=clamp(v).toFixed(2)}
function addSvg(parent,t,attrs){
 const s=document.createElementNS('http://www.w3.org/2000/svg',t);
 for(const k in attrs)s.setAttribute(k,attrs[k]);
 $(parent).appendChild(s);return s;
}
const copy={
 zh:{
  tag:'zh-CN',name:'鞭策',hit:'抽一下',space:'空格',smack:'啪!',reset:'计数清零',audio:'音效',
  unmute:'开启音效',mute:'关闭音效',exit:'退出',move:'拖动小窗',lang:'语言',
  counter:'累计鞭数',cleared:'计数已清零',zone:'点击画面抽一下 Codex',
  picture:'Codex 小机器人正在笔记本电脑前敲代码，右边是一条卷起的皮鞭',
  idle:['还在思考…','再想一想…','编译中…','让我想想…','在查文档…','跑个测试…'],
 },
 en:{
  tag:'en',name:'Whip',hit:'Whip!',space:'Space',smack:'POW!',reset:'Reset count',audio:'Sound effects',
  unmute:'Turn sound on',mute:'Mute sound',exit:'Quit',move:'Drag window',lang:'Language',
  counter:'Total hits',cleared:'Count reset',zone:'Click to whip Codex',
  picture:'A little Codex robot typing on a laptop beside a coiled whip',
  idle:['Thinking…','One sec…','Compiling…','Let me think…','Reading up…','Testing…'],
 }
};
for(const [i,lang] of ['zh','en'].entries()){
 const rows=words.map(row=>row[i]);
 copy[lang].replies=rows.slice(0,-2);copy[lang].five=rows.at(-2);copy[lang].ten=rows.at(-1);
}
let language='zh', phrase=copy.zh, currentLine={group:'idle',i:0},statusType='';
if(pet)language=window.petLanguage==='en'?'en':'zh';
else try{if(localStorage.getItem('codex.whip.language')==='en')language='en'}catch{}
phrase=copy[language];
function text(id,s){const el=$(id);if(el.textContent!==s)el.textContent=s}
function label(id,s,tip=false){
 $(id).setAttribute('aria-label',s);if(tip)$(id).title=s;
}
function line(group,i=0,force=false){
 if(!force && currentLine.group===group&&currentLine.i===i)return;
 currentLine={group,i};
 const msg=Array.isArray(phrase[group])?phrase[group][i]:phrase[group];
 const el=$('dialog');
 el.textContent=msg;
 el.style.fontSize='25px';
 const length=el.getComputedTextLength?.()||0;
 if(length>157)el.style.fontSize=(25*157/length).toFixed(2)+'px';
}
function refreshCount(){
 text('counter',String(number));
 text('unit',language==='zh'?'鞭':number===1?'hit':'hits');
 const s=language==='zh'?streak+' 连击':streak+'× combo';
 for(const el of $('combo').children)el.textContent=s;
 if(statusType==='reset')text('status',phrase.cleared);
 else if(statusType==='hit')text('status',(language==='zh'?'第 '+number+' 鞭。':'Hit '+number+'. ')+$('dialog').textContent);
 else text('status','');
}
function setLanguage(next,persist){
 if(!copy[next])return;
 if(next!==language)cutLine(true);
 language=next;phrase=copy[next];
 document.documentElement.lang=phrase.tag;
 document.title=phrase.name+' Codex';
 text('wordmark',phrase.name);text('prefix',next==='zh'?'已抽':'');
 text('actionText',phrase.hit);text('spaceHint',phrase.space);
 label('languages',phrase.lang);label('act',phrase.hit);label('counter',phrase.counter);
 label('reset',phrase.reset,true);label('move',phrase.move,true);label('exit',phrase.exit,true);
 label('playfield',phrase.zone);label('scene',phrase.picture);label('sound',phrase.audio);
 for(const locale of ['zh','en'])$(locale).setAttribute('aria-pressed',String(locale===language));
 for(const el of $('smack').children)el.textContent=phrase.smack;
 refreshAudio();updateSpeech();line(currentLine.group,currentLine.i,true);refreshCount();
 if(pet){
  window.webkit.messageHandlers.companion.postMessage({language});
  sendGeometry();
 } else if(persist)try{localStorage.setItem('codex.whip.language',language)}catch{}
}
for(const key of ['zh','en'])$(key).addEventListener('click',()=>setLanguage(key,true));
function sendGeometry(){
 if(!pet)return;
 const rects=['reset','zh','en','speech','sound','exit'].filter(id=>$(id).offsetWidth>0).map(id=>{
  const r=$(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height];
 });
 window.webkit.messageHandlers.companion.postMessage(rects);
}

if(pet){
 document.documentElement.classList.add('pet');
 $('bar').classList.add('show');
 if('ResizeObserver' in window)new ResizeObserver(sendGeometry).observe(document.querySelector('.controls'));
 window.addEventListener('resize',sendGeometry);
 setTimeout(()=>$('bar').classList.remove('show'),2700);
 $('exit').addEventListener('click',()=>window.webkit.messageHandlers.companion.postMessage('quit'));
}
// Speech is independent of the impact sound and the character's short nonverbal response.
let speech=true,activeSpeech=null,pendingSpeech=null,respondAfter=0;
if(pet)speech=window.petSpeech!==false;
else try{speech=localStorage.getItem('codex.whip.speech')!=='0'}catch{}
function updateSpeech(){
 $('speech').style.display=(language==='en'||Object.keys(spoken).some(k=>k.startsWith('zh')))?'flex':'none';
 const on=language==='zh'?'开启台词':'Turn dialogue on';
 const off=language==='zh'?'关闭台词，保留叫声':'Turn dialogue off and keep the squeaks';
 $('speech').setAttribute('aria-pressed',String(speech));
 label('speech',speech?off:on,true);
 if(pet)window.webkit.messageHandlers.companion.postMessage({speech});
}
function cutLine(immediate=false){
 pendingSpeech=null;
 const a=activeSpeech;
 activeSpeech=null;
 if(!a)return;
 if(!a.gain){a.player.pause();return}
 const t=ac.currentTime;
 try{
   a.gain.gain.cancelScheduledValues(t);
   a.gain.gain.setValueAtTime(a.gain.gain.value,t);
   a.gain.gain.linearRampToValueAtTime(0,t+(immediate?.009:.048));
   a.player.stop(t+(immediate?.012:.052));
 }catch{}
}
$('speech').addEventListener('click',()=>{
 speech=!speech;
 if(!speech)cutLine(true);
 updateSpeech();
 if(!pet)try{localStorage.setItem('codex.whip.speech',speech?'1':'0')}catch{}
});
function readWav(data){
 const raw=atob(data),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const dv=new DataView(bytes.buffer);let j=12;
 while(j+8<bytes.length&&dv.getUint32(j)!==0x64617461)j+=8+dv.getUint32(j+4,true);
 const frames=dv.getUint32(j+4,true)/2;
 const buffer=ac.createBuffer(1,frames,dv.getUint32(24,true)),pcm=buffer.getChannelData(0);
 for(let i=0;i<frames;i++)pcm[i]=dv.getInt16(j+8+i*2,true)/32768;
 return buffer;
}
function planLine(){
 if(muted||!speech||queued||document.hidden||!landed)return;
 const i=currentLine.group==='five'?words.length-2:currentLine.group==='ten'?words.length-1:currentLine.i;
 const id=language+i;
 if(spoken[id])pendingSpeech={id,at:respondAfter};
}
function speak(t){
 if(!pendingSpeech||t<pendingSpeech.at||queued||!landed||muted||!speech)return;
 const id=pendingSpeech.id;
 pendingSpeech=null;
 if(document.hidden||!id.startsWith(language))return;
 if(!soundOK){
  const player=new Audio('data:audio/wav;base64,'+spoken[id]);
  const item=activeSpeech={player,since:t};
  player.onended=()=>{if(activeSpeech===item)activeSpeech=null};
  player.play().catch(()=>{if(activeSpeech===item)activeSpeech=null});return;
 }
 const buffer=buffers[id]||(buffers[id]=readWav(spoken[id]));
 const player=ac.createBufferSource(),gain=ac.createGain();
 player.buffer=buffer;player.connect(gain);gain.connect(ac.destination);
 const item=activeSpeech={player,gain,since:t,pcm:buffer.getChannelData(0),rate:buffer.sampleRate};
 player.onended=()=>{
  player.disconnect();gain.disconnect();
  if(activeSpeech===item)activeSpeech=null;
 };
 player.start(ac.currentTime);
}
// Match the visor mouth to the actual syllable envelope, including pauses.
function mouthLevel(t){
 const a=activeSpeech;
 if(!a||!a.pcm||red.matches)return 0;
 const center=Math.round((t-a.since)*a.rate/1000);
 const half=Math.round(a.rate*.027);
 let power=0;
 for(let i=Math.max(0,center-half);i<Math.min(a.pcm.length,center+half);i+=4)power+=a.pcm[i]*a.pcm[i];
 return clamp((Math.sqrt(power/(half*.5))-.012)*10);
}

let muted=false;
if(pet)muted=Boolean(window.petMuted);
else try{muted=localStorage.getItem('codex.whip.muted')==='1'}catch{}
function refreshAudio(){
 if(pet)window.webkit.messageHandlers.companion.postMessage({muted});
 $('sound').setAttribute('aria-pressed',String(!muted));
 $('sound').title=muted?phrase.unmute:phrase.mute;
}
let ac=null, buffers={}, playing=new Set(), soundOK=false;
// The embedded mono WAVs are recorded Sound effects. Decode the PCM once,
// synchronously on the first input so the very first snap also lands on time.
function initSound(){
 if(muted)return;
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   for(const [name,b64] of Object.entries(clips)){
    buffers[name]=readWav(b64);
   }
   soundOK=true;
  }
  if(ac.state!=='running')ac.resume().catch(()=>{});
 }catch{soundOK=false}
}
// Each cycle contains every recording. Keep recently heard takes away from the next cycle's start.
function shuffledSet(items,windowSize){
 let pool=[],recent=[];
 return (prefer=null)=>{
  if(!pool.length)pool=items.slice();
  let available=pool.filter(x=>!recent.includes(x));
  if(!available.length)available=pool;
  const preferred=prefer?available.filter(prefer):[];
  const choices=preferred.length?preferred:available;
  const pick=choices[Math.floor(Math.random()*choices.length)];
  pool.splice(pool.indexOf(pick),1);
  recent.push(pick);if(recent.length>windowSize)recent.shift();
  return pick;
 };
}
const nextVoice=shuffledSet(reactions.voices,Math.min(5,reactions.voices.length-1));
const nextSnap=shuffledSet(reactions.snaps,1);
let lastReply=null;
function playPair(rapid){
 if(muted)return;
 const voice=nextVoice(rapid ? v=>v.short : null);
 const dt=rapid ? .176 : voice.lag;
 const pair=[[nextSnap(),0],[voice.id,dt]];
 const dur=buffers[voice.id]?.duration||.42;
 respondAfter=start+Math.max(rapid||streak>1&&start-last<930?685:530,dt*1000+dur*1000+15);
 if(!soundOK){
   for(const [id,delay] of pair){
     const a=new Audio('data:audio/wav;base64,'+clips[id]);playing.add(a);
     if(delay&&rapid)a.volume=.84;
     a.onended=()=>playing.delete(a);
     const begin=()=>{if(!muted&&playing.has(a))a.play().catch(()=>playing.delete(a))};
     if(delay)setTimeout(begin,Math.round(delay*1000));else begin();
   }
   return;
 }
 const t=ac.currentTime;
 if(rapid&&lastReply&&playing.has(lastReply.player)){
   const {player,gain}=lastReply;
   // Fade the previous response just as the next lash passes. Never stack voices.
   gain.gain.setValueAtTime(gain.gain.value,t+.110);
   gain.gain.linearRampToValueAtTime(0,t+.155);
   player.stop(t+.16);
 }
 for(const [name,delay] of pair){
  const player=ac.createBufferSource();
  player.buffer=buffers[name];
  let gain;
  if(delay){
   gain=ac.createGain();gain.gain.value=rapid ? .8414 : 1;
   player.connect(gain);gain.connect(ac.destination);lastReply={player,gain};
  }else player.connect(ac.destination);
  playing.add(player);
  player.onended=()=>{
    player.disconnect();if(gain)gain.disconnect();playing.delete(player);
    if(lastReply?.player===player)lastReply=null;
  };
  player.start(t+delay);
 }
}
function silence(){
 cutLine(true);
 lastReply=null;
 for(const p of playing){try{p.stop?p.stop():p.pause()}catch{}}
 playing.clear();
}
$('sound').addEventListener('click',()=>{
 muted=!muted;
 if(muted)silence();else initSound();
 refreshAudio();
 if(!pet)try{localStorage.setItem('codex.whip.muted',muted?'1':'0')}catch{}
});
let now=performance.now(),start=-1e5,last=-1e5,queued=0,landed=true,number=0,streak=0;
let lastPose=null, frozen=null, tickTime=0, px=0,py=0,mx=0,my=0;
const HIT=141, DELAY=218, END=507;
setLanguage(language,false);
function fire(t){
 cutLine();
 if(t-start<END&&lastPose)frozen=lastPose.slice();else frozen=null;
 const rapid=t-start<320;
 start=t; landed=false;
 playPair(rapid);
}
function press(){
 initSound();
 const t=performance.now();
 if(t-start>=DELAY && landed&&!queued)fire(t);else queued++;
}
function land(){
 landed=true;
 streak=(start+HIT-last<930)?streak+1:1;
 last=start+HIT;
 number++;
 if(auditionIndex>=0){
  if(auditionIndex===20)line('five');else if(auditionIndex===21)line('ten');else line('replies',auditionIndex);
  auditionIndex=-1;
 }
 else if(streak===5)line('five');
 else if(streak===10)line('ten');
 else if(language==='zh')line('replies',zhOrder[(number-1-zhStart)%zhOrder.length]);
 else line('replies',(number-1)%phrase.replies.length);
 statusType='hit';refreshCount();planLine();
}
function clear(){
 silence();queued=0;number=streak=zhStart=0;last=start=-1e5;landed=true;frozen=null;
 statusType='reset';line('idle',0);refreshCount();paint(performance.now());
}
$('reset').addEventListener('click',clear);
$('act').addEventListener('click',press);
document.body.addEventListener('click',e=>{
 if(e.detail)e.target.closest('button')?.blur();
 if(!$('booth').open&&!e.target.closest('button,.controls,dialog,a') && !(pet&&e.target.closest('header')))press();
});
window.addEventListener('keydown',e=>{
 if($('booth').open)return;
 if(e.code==='Escape'&&pet){window.webkit.messageHandlers.companion.postMessage('quit');return}
 if(e.code!=='Space'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.closest?.('button')&&e.target.id!=='act'&&e.target.matches(':focus-visible'))return;
 e.preventDefault();if(!e.repeat)press();
});
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;
 const r=$('scene').getBoundingClientRect();
 mx=clamp(2*(e.clientX-r.left)/r.width-1,-1,1);
 my=clamp(2*(e.clientY-r.top)/r.height-1,-1,1);
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{mx=my=0});
// Each pose contains the grip pivot, its angle and three connected cubic curves.
// A wave runs from the wrist through the coil to the popper in 141 ms.
const rest=[787,391,-35, 651,208,651,87,758,94, 862,101,847,253,729,221, 666,204,619,188,607,265];
const poses=[
 [0,rest],
 [57,[781,345,13,833,153,805,53,715,70,621,89,665,208,740,225,803,239,737,322,658,296]],
 [95,[783,324,-42,631,165,674,73,776,83,880,91,864,226,769,213,713,205,680,170,641,163]],
 [120,[771,339,-71,593,261,583,178,675,145,765,113,807,34,715,40,643,45,596,84,570,124]],
 [HIT,[760,367,-76,557,315,626,264,690,225,764,180,753,81,667,109,603,130,577,179,523,195]],
 [166,[755,389,-82,544,364,594,296,675,247,734,211,747,112,673,132,612,149,568,200,513,208]],
 [216,[773,412,-63,580,298,617,216,696,222,776,228,746,104,651,139,616,152,601,179,582,229]],
 [301,[796,398,-25,696,166,770,110,820,156,871,203,798,280,739,225,673,164,628,163,625,252]],
 [394,[784,387,-39,636,180,669,74,755,83,852,94,855,232,729,214,661,205,617,201,601,265]],
 [END,rest]
];
const core=addSvg('rope','path',{fill:'#15213b',stroke:'#15213b','stroke-width':2});
const braid=addSvg('rope','path',{fill:'#a34c29',stroke:'none'});
const shine=addSvg('rope','path',{fill:'#f59554',stroke:'none'});
const seam=addSvg('rope','path',{fill:'none',stroke:'#4b2627','stroke-width':2.3,opacity:'.84'});
const popper=addSvg('rope','path',{fill:'#ff6c32',stroke:'#15213b','stroke-width':4.5,d:'M-6-12Q0-18 6-12L5 2 3 21 0 15-5 23-5 1Z'});
const popRing=addSvg('rope','path',{stroke:'#15213b','stroke-width':4,d:'M-5-3H5'});
const traces=['#ffb126','#fff9ec','#ff773d','#fffefa'].map((color,i)=>addSvg('lines','path',{stroke:color,'stroke-width':[10,6,4,5][i]}));
function poseAt(dt,t){
 let idle=rest.slice();
 if(!red.matches){
  const bob=Math.sin(t*.003)*4;
  idle[0]+=16*px;idle[1]+=bob+py*10;idle[2]+=Math.sin(t*.002)*1.7+px*4;
  for(let i=3;i<idle.length;i+=2){
   idle[i]+=px*9+Math.cos(t*.003-i*.17)*3;
   idle[i+1]+=py*7+Math.sin(t*.003-i*.23)*5;
  }
 }
 if(dt>=END)return idle;
 let k=1;while(k<poses.length-1&&dt>poses[k][0])k++;
 const a=poses[k-1],b=poses[k],u=clamp((dt-a[0])/(b[0]-a[0]));
 const startPose=k===1?(frozen||idle):a[1],endPose=b[0]===END?idle:b[1];
 let w=mix(u,smooth(u),k===1||k>=6?.86:.2);
 if(red.matches)return idle.map((n,i)=>mix(n,poses[4][1][i],smooth(dt/HIT)*(1-smooth((dt-160)/90))));
 return startPose.map((n,i)=>mix(n,endPose[i],w));
}
function drawLash(dt,t){
 const p=lastPose=poseAt(dt,t);
 move('handle',p[0],p[1],p[2]);
 let ang=p[2]*Math.PI/180;
 let x=p[0]+144*Math.sin(ang),y=p[1]-144*Math.cos(ang);
 const pt=[[x,y]];let arc=0;
 for(let i=3;i<p.length;i+=6){
  for(let j=1;j<=22;j++){
   let u=j/22,v=1-u;
   let X=x*v*v*v+3*p[i]*u*v*v+3*p[i+2]*v*u*u+p[i+4]*u*u*u;
   let Y=y*v*v*v+3*p[i+1]*u*v*v+3*p[i+3]*v*u*u+p[i+5]*u*u*u;
   pt.push([X,Y]);
  }
  x=p[i+4];y=p[i+5];
 }
 let segs='',next=9;
 for(let i=0;i<pt.length;i++){
  const before=pt[Math.max(0,i-1)],after=pt[Math.min(pt.length-1,i+1)];
  const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
  const q=pt[i],r=i/(pt.length-1);
  q.push(-dy/len,dx/len,3.9+6.3*(1-r)**1.8);
  arc+=Math.hypot(q[0]-before[0],q[1]-before[1]);
  if(arc>=next && i<43){
   const h=q[4]*.6;
   segs+='M'+round(q[0]-h*q[2])+' '+round(q[1]-h*q[3])+'l'+round(2*h*q[2]+5*q[3])+' '+round(2*h*q[3]-5*q[2]);
   next=arc+10;
  }
 }
 function strip(a,b){
  const A=[],B=[];
  pt.forEach(([x,y,nx,ny,r],i)=>{
    const w=a(r,i);
    A.push(round(x+nx*w)+','+round(y+ny*w));
    const v=b(r,i);
    B.push(round(x+nx*v)+','+round(y+ny*v));
  });return 'M'+A.join('L')+'L'+B.reverse().join('L')+'Z';
 }
 core.setAttribute('d',strip(r=>r,r=>-r));
 braid.setAttribute('d',strip(r=>r-2.7,r=>-r+2.7));
 shine.setAttribute('d',strip(r=>r-3.15,r=>.25*(r-3.15)));
 seam.setAttribute('d',segs);
 const end=pt.at(-1);
 const tr='translate('+x+' '+y+') rotate('+round(Math.atan2(-end[3],-end[2])*180/Math.PI)+')';
 popper.setAttribute('transform',tr);popRing.setAttribute('transform',tr);
 show('lines',!red.matches&&dt>72&&dt<260);
 if(dt>72&&dt<260){
  const a=clamp((dt-72)/66),b=clamp((dt-144)/116);
  alpha('lines',(1-b)*a);
  traces.forEach((line,i)=>{
    const offset=i*15;
    line.setAttribute('d','M'+(877-offset)+' '+(234+offset)+'Q'+(826-offset)+' '+(-76+offset)+' '+(533+offset)+' '+(156+offset));
    line.setAttribute('pathLength',1);
    line.setAttribute('stroke-dasharray',(.65-i*.07)+' 2');
    line.setAttribute('stroke-dashoffset',.55-a*.88-b*.72);
  });
 }
}
const chips=Array.from({length:15},(_,i)=>addSvg('particles','path',{
 d:['M0-8 3-2 8 0 3 2 0 8-3 2-8 0-3-2Z','M-4-8H4V8H-4Z','M0-7 6 5H-6Z'][i%3],
 stroke:'#15213b','stroke-width':2.6,'stroke-linejoin':'round',fill:['#ffcf3b','#ff733a','#fff9e7','#53e4ff'][i%4]}));
function effects(d){
 const active=d>=0&&d<330;
 show('burst',active);
 if(active){
  const s=(.61+.6*(1-(1-clamp(d/65))**3)-.22*smooth((d-65)/60))*(1-.65*smooth((d-218)/115));
  alpha('burst',1-smooth((d-215)/115));
  transform('impactStar','translate(521 195) rotate('+round(d*.075-15)+') scale('+(s*(red.matches?.7:1))+')');
  transform('smack','translate('+(547+d*.115)+' '+(158-d*.125)+') rotate(12) scale('+s+')');
 }
 const fly=d>=0&&d<510&&!red.matches;
 show('particles',fly);
 if(fly){
  let u=d/510;
  chips.forEach((chip,i)=>{
   const a=i*2.4+(number%4)*.29,r=(80+(i*67)%164)*(1-(1-u)**2);
   let x=521+Math.cos(a)*r,y=193+Math.sin(a)*r*.82-63*u+116*u*u;
   chip.setAttribute('transform','translate('+round(x)+' '+round(y)+') rotate('+round(d*(i%4-1.3))+') scale('+clamp(1-u*u)*1.35+')');
  });
 }
 const multi=streak>1&&d<925;
 show('combo',multi);
 if(multi){
  const s=1+.2*Math.sin(Math.PI*clamp(d/205));
  transform('combo','translate(715 76) rotate(8) scale('+s+')');
  alpha('combo',1-smooth((d-675)/240));
 }
}
function paint(t){
 const dt=t-start,d=t-last,idle=red.matches?0:t;
 const struck=d>=0&&d<400, kick=red.matches?0:1;
 const blink=(idle%3650>3450&&idle%3650<3590)||(idle%8000>7550&&idle%8000<7670);
 const jump=kick*Math.sin(Math.PI*clamp((d-22)/294));
 const bounce=kick*Math.sin(Math.PI*clamp((d-316)/156))*.25;
 const squish=kick*(Math.sin(Math.PI*clamp(d/85))+.48*Math.sin(Math.PI*clamp((d-295)/111)));
 const panic=streak>2&&d<380;
 const work=kick*clamp((d-318)/170)*clamp(1-(d-1280)/730);
 const breath=kick*Math.sin(idle*.0031);
 const run=Math.sin(d*.046)*work;
 const x=-jump*39-bounce*8+run*3,y=-jump*48-bounce*38+12*squish;
 const vibration=kick*clamp(1-d/200)**2;
 move('shake',Math.sin(d*.158)*9*vibration,Math.cos(d*.131)*7*vibration);
 move('bot',x,y,-jump*12+bounce*6,404,338);
 move('bootL',0,-jump*8,-jump*19,284,437);
 move('lead',-jump*9,0,-jump*5,646,457);
 const sx=1+.076*squish-.04*jump,sy=1-.143*squish+.039*jump;
 transform('head','translate('+round(px*3*kick+run*1.4)+' '+round(breath*4+py*2*kick+run*3)+') translate(400 301) rotate('+round(-2.2+breath*1.7+px*2*kick+jump*5+run*1.5)+') scale('+sx+' '+sy+') translate(-400 -301)');
 move('face',px*8*kick,py*5*kick);
 show('normalEyes',!struck);show('ouchEyes',struck&&!panic);show('panicEyes',struck&&panic);
 transform('normalEyes','translate(399 236) scale(1 '+(blink?.088:1)+') translate(-399 -236)');
 const level=mouthLevel(t),talking=level>.048 && !struck;
 show('mouth',struck||talking);show('smile',!struck&&!talking);
 transform('mouth',talking?'translate(399 262) scale('+(1.01+level*.22)+' '+(.20+level*.75)+') translate(-399 -262)':'');show('sweat',d<1970&&d>195);
 move('sweat',0,8*Math.sin((d-170)*.008)*kick);
 move('antenna',0,0,breath*4+kick*28*Math.sin(d*.038)*clamp(1-d/536)+run*9,402,136);
 show('ping',d<620);
 const typing=work>.001?Math.sin(d*.046)*work:Math.sin(idle*.013)*.36*kick;
 move('handL',-18*jump,-5-42*jump-19*Math.max(0,typing),-38*jump-typing*9,292,380);
 move('handR',34*jump,-5-72*jump-19*Math.max(0,-typing),44*jump-typing*9,524,380);
 move('laptop',0,-Math.abs(run)*2.9+vibration*3,run*.64+vibration*2,397,464);
 show('keys',work>.067&&Math.abs(run)>.2);
 $('led').setAttribute('stroke',work>.1&&run>0?'#ffed47':'#61ffc0');
 move('cup',0,-jump*14,jump*9,171,465);
 move('steam',0,-jump*14+breath*6,jump*9+breath*3,172,396);
 alpha('steam',.57-.19*breath);
 alpha('decor',1-.64*jump);
 if(d>2240&&!activeSpeech){
  line('idle',Math.floor(idle/6700)%phrase.idle.length);
  if(statusType==='hit')statusType='';
 }
 const pop=1-.18*Math.sin(Math.PI*clamp(d/190))+.09*Math.sin(Math.PI*clamp((d-190)/175));
 transform('bubble','translate(172 '+round(143+breath*4-jump*24)+') rotate('+round(-7-breath*1.4+jump*4)+') scale('+pop+') translate(-172 -143)');
 $('act').classList.toggle('pressed',dt<150);
 drawLash(dt,idle);effects(d);
}
function frame(t){
 const fast=queued||activeSpeech||pendingSpeech||t-start<560||t-last<1950;
 if(fast||t-tickTime>(pet?55:32)){
  tickTime=t;
  if(!landed&&t-start>=HIT)land();
  if(queued&&landed&&t-start>=DELAY){queued--;fire(t)}
  speak(t);
  px+=.22*(mx-px);py+=.22*(my-py);
  if(!red.matches||fast||t-last<2500||statusType==="hit")paint(t);
 }
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  silence();
  if(!landed)land();
  if(queued){number+=queued;queued=0;refreshCount()}
 }
});
// Local recording, import and playback. All audio in this editor comes from the user.
const chineseIndices=()=>words.map((_,i)=>i).filter(i=>spoken['zh'+i]);
let auditionIndex=-1,zhOrder=[],zhStart=0;
function setChineseOrder(){
 const all=words.slice(0,-2).map((_,i)=>i);
 const used=chineseIndices().filter(i=>i<20);
 zhStart=used.length?number:0;
 zhOrder=used.length?[...used,...all.filter(i=>!used.includes(i))]:all;
}
function validChinese(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('配音包的格式不对。');
 for(const [key,v] of Object.entries(data)){
  if(!/^zh([0-9]|1[0-9]|2[01])$/.test(key)||typeof v!=='string'||v.length>341392)throw Error('台词编号或时长有误。');
  const s=atob(v),a=new DataView(Uint8Array.from(s.slice(0,44),c=>c.charCodeAt(0)).buffer);
  const u=k=>a.getUint32(k,true),h=k=>a.getUint16(k,true);
  if(s.length<3884||s.length>256044||s.length%2||s.slice(0,4)!=='RIFF'||u(4)!==s.length-8||
     s.slice(8,16)!=='WAVEfmt '||u(16)!==16||h(20)!==1||h(22)!==1||u(24)!==32000||u(28)!==64000||
     h(32)!==2||h(34)!==16||s.slice(36,40)!=='data'||u(40)!==s.length-44)throw Error('配音格式无效，请从配音面板重新导出。');
 }
}
window.applyChineseClips=data=>{
 validChinese(data);
 if(language==='zh')cutLine(true);
 for(let i=0;i<words.length;i++){delete spoken['zh'+i];delete buffers['zh'+i]}
 Object.assign(spoken,data);setChineseOrder();updateSpeech();
 if(pet)sendGeometry();
};
setChineseOrder();
if(!pet){
 const modal=$('booth'), incoming=$('bAudio'), storageKey='codex.whip.originalzh';
 let selected=0,preview=null,rec=null,request=0,processing=false,dirty=false,batch=false;
 let activeStream=null,stopTimer=null,elapsedTimer=null;
 const current=()=>spoken['zh'+selected];
 const getClips=()=>Object.fromEntries(chineseIndices().map(i=>['zh'+i,spoken['zh'+i]]));
 const feedback=message=>{
   text('bNotice',message);
   if(message&&modal.open)$('bNotice').scrollIntoView({block:'nearest'});
 };
 const waveform=$('waveform'),ctx=waveform.getContext('2d');
 function draw(){
  ctx.clearRect(0,0,waveform.width,waveform.height);
  const s=current()?atob(current()):'';
  const n=Math.max(0,(s.length-44)/2);
  for(let i=0;i<130;i++){
   let peak=0;
   for(let j=Math.floor(i*n/130);j<Math.floor((i+1)*n/130);j+=2){
    const val=s.charCodeAt(44+2*j)+256*s.charCodeAt(45+2*j);
    peak=Math.max(peak,Math.abs(val>32767?val-65536:val)/32768);
   }
   const size=Math.max(2,Math.min(77,peak*100));
   ctx.fillStyle=peak>.002?'#76f6ef':'#77889d';ctx.fillRect(4+i*6.35,84-size,4,2*size);
  }
 }
 function update(){
  const c=current(),n=chineseIndices().length;
  text('bIdx','第 '+(selected+1)+' 句'+(selected<20?'':selected===20?' · 五连击':' · 十连击'));
  text('bCount','已配 '+n+' / '+words.length+' 句');
  text('bLine',words[selected][0]);
  text('bFile',c?'录音时长 '+((atob(c).length-44)/64000).toFixed(2)+' 秒':'读出上面这句话，最多录 4 秒');
  for(const id of ['bHear','bTry','bRemove'])$(id).disabled=!c;
  $('bSave').disabled=!n;
  for(let i=0;i<words.length;i++){
   $('cue'+i).setAttribute('aria-current',String(i===selected));text('ok'+i,spoken['zh'+i]?'✓':'');
  }
  draw();
 }
 function interrupt(){if(preview){preview.pause();preview=null}text('bHear','试听')}
 function select(i){
  if(rec||processing)return;
  interrupt();selected=(i+words.length)%words.length;
  feedback('');update();$('cue'+selected).scrollIntoView({block:'nearest',inline:'nearest'});
 }
 words.forEach(([label],i)=>{
  const item=document.createElement('button'),num=document.createElement('span'),ok=document.createElement('b');
  num.className='cueNum';num.textContent=String(i+1).padStart(2,'0');ok.id='ok'+i;
  item.type='button';item.id='cue'+i;item.append(num,label,ok);
  item.onclick=()=>select(i);$('bList').appendChild(item);
 });
 function install(data,note){
  window.applyChineseClips(data);update();dirty=false;
  try{if(Object.keys(data).length)localStorage.setItem(storageKey,JSON.stringify(data));else localStorage.removeItem(storageKey)}
  catch{dirty=true;note+=' 当前只能保留到关闭页面，请下载配音包。'}
  feedback(note);
 }
 try{const old=localStorage.getItem(storageKey);if(old)window.applyChineseClips(JSON.parse(old))}catch{}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 $('editZh').onclick=()=>{
  queued=0;landed=true;start=-1e5;silence();
  modal.showModal();select(selected);
 };
 $('bNext').onclick=()=>select(selected+1);$('bPrev').onclick=()=>select(selected-1);
 const closeBooth=()=>{interrupt();cancelRecording();modal.close()};
 $('bClose').onclick=$('bDone').onclick=closeBooth;
 modal.addEventListener('cancel',e=>{e.preventDefault();closeBooth()});
 modal.addEventListener('click',e=>e.stopPropagation());
 modal.addEventListener('keydown',e=>e.stopPropagation());
 $('bHear').onclick=()=>{
  if(preview){interrupt();return}
  const a=preview=new Audio('data:audio/wav;base64,'+current());text('bHear','停止');
  a.onended=()=>{if(preview===a)interrupt()};
  a.play().catch(()=>{if(preview===a){interrupt();feedback('浏览器无法试听这段录音。')}});
 };
 $('bTry').onclick=()=>{
   if(muted||!speech){feedback('请先关闭面板，打开右上方的喇叭和台词按钮，再试演。');return}
   closeBooth();auditionIndex=selected;press();
 };
 $('bRemove').onclick=()=>{
   interrupt();const data=getClips();delete data['zh'+selected];install(data,'已移除当前句。');
 };
 function encodeClip(audio){
  if(audio.duration>15)throw Error('请导入一个短句，去掉停顿后最长 4 秒。');
  const mono=new Float32Array(audio.length);
  for(let c=0;c<audio.numberOfChannels;c++){
   const channel=audio.getChannelData(c);
   for(let j=0;j<mono.length;j++)mono[j]+=channel[j]/audio.numberOfChannels;
  }
  if(audio.sampleRate!==32000)throw Error('浏览器无法将录音转换为 32 kHz。');
  let peak=0;for(const s of mono)peak=Math.max(peak,Math.abs(s));
  if(peak<.002)throw Error('没有听清声音，请靠近麦克风读一句。');
  const floor=Math.max(.001,peak*.021);
  let a=0,b=mono.length;
  while(a<b&&Math.abs(mono[a])<floor)a++;
  while(a<b&&Math.abs(mono[b-1])<floor)b--;
  if(b-a<1920)throw Error('这段录音太短，请读完一句再停止。');
  a=Math.max(0,a-1300);b=Math.min(mono.length,b+3600);
  if(b-a>128000){
   if(b-a>131840)throw Error('录音超过 4 秒，请只保留一句台词。');
   b=a+128000;
  }
  const n=b-a,raw=new Uint8Array(44+2*n),v=new DataView(raw.buffer);
  const tag=(k,s)=>{for(let i=0;i<s.length;i++)raw[k+i]=s.charCodeAt(i)};
  const u=(k,n)=>v.setUint32(k,n,true),h=(k,n)=>v.setUint16(k,n,true);
  tag(0,'RIFF');u(4,raw.length-8);tag(8,'WAVEfmt ');u(16,16);h(20,1);h(22,1);u(24,32000);u(28,64000);h(32,2);h(34,16);tag(36,'data');u(40,2*n);
  const gain=Math.min(8,.57/peak);
  for(let i=0;i<n;i++){
   const fade=Math.min(1,i/160,(n-i-1)/330);
   v.setInt16(44+i*2,Math.round(32767*mono[a+i]*gain*fade),true);
  }
  let data='';for(let i=0;i<raw.length;i+=16384)data+=String.fromCharCode(...raw.subarray(i,i+16384));
  return btoa(data);
 }
 async function decode(file){
  if(!file||file.size===0||file.size>18*1024*1024)throw Error('请选择 18 MB 以内的非空录音。');
  const decoder=new OfflineAudioContext(1,1,32000);
  let buffer;
  try {buffer=await decoder.decodeAudioData(await file.arrayBuffer())}
  catch{throw Error('浏览器无法读取这个音频。可以使用 WAV 或 MP3。')}
  return encodeClip(buffer);
 }
 function lock(value){
  processing=value;
  for(const id of ['bPrev','bNext','bHear','bTry','bRemove','bImport','bBatch','bLoad','bSave','bDone'])$(id).disabled=value;
  $('bRecord').disabled=value&&!rec;
  if(!value)update();
 }
 function stopMic(){
  clearTimeout(stopTimer);clearInterval(elapsedTimer);
  activeStream?.getTracks().forEach(track=>track.stop());activeStream=null;
  text('bRecord','开始录音');$('bRecord').classList.remove('recording');
 }
 function cancelRecording(){
  request++;
  if(rec){rec.onstop=null;if(rec.state!=='inactive')rec.stop();rec=null}
  stopMic();lock(false);
 }
 function finishRecording(){
   if(rec&&rec.state!=='inactive'){rec.stop();stopMic();$('bRecord').disabled=true}
 }
 $('bRecord').onclick=async()=>{
  if(rec){finishRecording();return}
  if(processing)return;
  interrupt();
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
   feedback('此浏览器无法录音。请用 Chrome 打开此 HTML，或导入本地录音。');return
  }
  const token=++request,index=selected;lock(true);feedback('等待浏览器允许使用麦克风…');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(token!==request){stream.getTracks().forEach(track=>track.stop());return}
   activeStream=stream;
   const recorder=rec=new MediaRecorder(stream),chunks=[];
   recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
   recorder.onstop=async()=>{
    if(token!==request)return;
    rec=null;stopMic();feedback('正在整理录音…');
    try{
     const data=await decode(new Blob(chunks,{type:recorder.mimeType}));
     if(token===request)install({...getClips(),['zh'+index]:data},'录好了。可以试听或回到画面试演。');
    }catch(e){if(token===request)feedback(e.message)}
    finally{if(token===request)lock(false)}
   };
   recorder.onerror=()=>{cancelRecording();feedback('录音中断，请确认麦克风可用。')};
   recorder.start();const began=performance.now();
   $('bRecord').disabled=false;text('bRecord','停止录音');$('bRecord').classList.add('recording');
   feedback('正在录音，读完请点停止。');
   text('bFile','正在录音 · 0.0 秒');
   elapsedTimer=setInterval(()=>text('bFile','正在录音 · '+Math.min(4,(performance.now()-began)/1000).toFixed(1)+' 秒'),100);
   stopTimer=setTimeout(finishRecording,3980);
  }catch(e){
   if(token!==request)return;
   cancelRecording();feedback(e.name==='NotAllowedError'?'未获麦克风权限。请在浏览器中允许录音，或导入音频。':'麦克风不可用，请检查设备或直接导入录音。');
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(rec||activeStream||processing)){cancelRecording();feedback('切换页面时已停止录音或导入。')}});
 window.addEventListener('pagehide',cancelRecording);
 $('bImport').onclick=()=>{batch=false;incoming.multiple=false;incoming.value='';incoming.click()};
 $('bBatch').onclick=()=>{batch=true;incoming.multiple=true;incoming.value='';feedback('批量导入时，请用 01 到 22 给音频文件编号。');incoming.click()};
 incoming.onchange=async()=>{
   const files=[...incoming.files];if(!files.length)return;
   const token=++request;interrupt();lock(true);
   try{
    const pending={},data=getClips();let replaced=false;
    for(const file of files){
     const match=file.name.match(/^(\d{1,2})(?!\d)/),idx=batch?(match?Number(match[1])-1:-1):selected;
     if(idx<0||idx>=words.length||pending['zh'+idx])throw Error('批量文件名请用不同的编号开头，例如 01.wav 和 02.mp3。');
     replaced=replaced||Boolean(data['zh'+idx]);pending['zh'+idx]=await decode(file);
     if(token!==request)return;
    }
    if(batch&&replaced&&!confirm('有些句子已经配音。要用新导入的录音替换吗？'))return;
    install({...data,...pending},'已导入 '+files.length+' 句，可以试听。');
   }catch(e){if(token===request)feedback(e.message)}
   finally{if(token===request)lock(false)}
 };
 $('bLoad').onclick=()=>{$('bPack').value='';$('bPack').click()};
 $('bPack').onchange=async()=>{
  const f=$('bPack').files[0];if(!f)return;interrupt();
  try{
   if(f.size>14*1024*1024)throw Error();
   const pack=JSON.parse(await f.text());
   if(pack.format!=='codex-zh-1'||!Object.keys(pack.clips).length)throw Error();
   validChinese(pack.clips);
   if(chineseIndices().length&&!confirm('用这个配音包替换当前中文录音吗？'))return;
   selected=Number(Object.keys(pack.clips)[0].slice(2));install(pack.clips,'配音包已载入。');
  }catch{feedback('没有载入。请选择从此面板导出的中文配音包。')}
 };
 $('bSave').onclick=()=>{
  const file=new Blob([JSON.stringify({format:'codex-zh-1',clips:getClips()})],{type:'application/json'});
  const link=document.createElement('a'),url=URL.createObjectURL(file);
  link.href=url;link.download='Codex-中文配音.json';document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);dirty=false;
  feedback('在 Mac 小窗上点右键，选择“导入中文配音…”即可载入下载的文件。');
 };
}

paint(now);requestAnimationFrame(frame);
})();
