const place=(node,x,y,a=0,cx=0,cy=0)=>{
 if(node)node.setAttribute('transform','translate('+round(x)+' '+round(y)+') rotate('+round(a)+' '+cx+' '+cy+')');
};
function changeFace(state,speaking){
 const {j}=rig;
 if(rig.mood!==state){
  j[rig.mood].style.display='none';j[state].style.display='';rig.mood=state;
 }
 if(speaking!==rig.speaking){
  for(const lip of rig.lips)lip.style.display=speaking?'none':'';
  j.voice.style.display=speaking?'':'none';rig.speaking=speaking;
 }
}
function paint(t){
 const {j}=rig;
 const dt=t-start,d=t-last,idle=red.matches?0:t,kick=red.matches?0:1;
 const strike=d>=0&&d<367,windup=dt>=47&&dt<HIT&&d>500;
 const panic=streak>2&&d>=0&&d<765;
 const busy=kick*smooth((d-285)/200)*(1-smooth((d-1250)/700));
 const breath=kick*Math.sin(idle*.00277),run=Math.sin(d*.046)*busy;
 const jump=kick*Math.sin(Math.PI*clamp((d-14)/294)),bounce=kick*Math.sin(Math.PI*clamp((d-307)/189));
 const squash=kick*(Math.sin(Math.PI*clamp(d/81))+.6*Math.sin(Math.PI*clamp((d-281)/120)));
 const shake=kick*clamp(1-d/202)**2;
 const x=-jump*33-bounce*4+run*2.1,y=-jump*29-bounce*8+squash*9;
 const blink=kick*Math.max(lid(idle%4830,2800,160),lid(idle%8600,5430,150),lid(idle%8600,5660,153));
 const level=mouthLevel(t);
 const lockedIn=!panic&&d>=350&&d<972,worried=d>=972&&d<1470,pleased=d>=1470&&d<2090;
 const state=panic?'spiral':strike?'ouch':windup?'wait':lockedIn?'focus':worried?'worried':pleased?'happy':'normal';
 const speaking=level>.047&&!strike&&!panic&&(currentSkin!=='F'||state!=='normal');
 const daydream=kick*(d>2260?smooth((idle%7300-4830)/280)*(1-smooth((idle%7300-5840)/300)):0);
 const tilt=-2+breath*1.57+px*3.3*kick+jump*4.2+run*1.45+daydream*4.6;
 move('shake',Math.sin(d*.158)*7*shake,Math.cos(d*.131)*6*shake);
 const body='translate('+round(x)+' '+round(y)+') rotate('+round(-jump*9+bounce*4.4)+' 405 338)';
 j.body.setAttribute('transform',body);j.hands.setAttribute('transform',body);
 place(j.feet,0,-12-jump*6,-jump*1.4,405,462);
 move('lead',-jump*6,0,-jump*3.5,646,455);
 const offsetX=round(px*4*kick+run*1.4),offsetY=round(breath*3.7+py*3*kick+run*3+daydream*-2+jump*4);
 const sx=(1+.032*squash-.018*jump).toFixed(4),sy=(1-.06*squash+.014*jump).toFixed(4);
 j.head.setAttribute('transform','translate('+offsetX+' '+offsetY+') translate(405 315) rotate('+round(tilt)+') scale('+sx+' '+sy+') translate(-405 -315)');
 place(j.aerial,0,jump*4,breath*4+kick*22*Math.sin(d*.038)*clamp(1-d/548)+run*8-daydream*5,291,75);
 place(j.halo,0,breath*2.1+8*jump,-1.8*breath+7*jump,404,37);
 changeFace(state,speaking);
 place(j.face,windup?12:daydream*8+(lockedIn?run*4.8:px*11*kick*(strike?.15:1)),windup?-5:lockedIn?7:py*7*kick*(strike?.15:1)-daydream*7+busy*2);
 if(state==='normal')j.eyes.setAttribute('transform','scale(1 '+(1-.925*blink).toFixed(3)+')');
 if(panic)for(const sw of rig.twists)place(sw,0,0,kick*d*.53);
 if(speaking)j.voice.setAttribute('transform','translate(0 31) scale('+(1.02+level*.19)+' '+(.2+level*.86)+') translate(0 -31)');
 rig.bars.forEach((el,i)=>el.setAttribute('transform','translate(0 31) scale(1 '+(1+kick*.37*Math.sin(idle*.011+i*2.1)+level*1.25).toFixed(2)+') translate(0 -31)'));
 const sweating=d>=290&&d<1512;
 j.sweat.style.display=sweating?'':'none';
 if(sweating){
  const u=clamp((d-290)/1222);
  place(j.sweat,(7*u)*kick,(48*u*u+6*Math.sin(u*11))*kick,13*u*kick,532,145);
  j.sweat.style.opacity=smooth(u*8)*(1-smooth((u-.84)/.16));
 }
 const typing=busy>.001?run:Math.sin(idle*.012)*.45*kick;
 for(let idx=0;idx<2;idx++){
  const side=idx?1:-1,homeX=405+side*129;
  const dx=side*(-5+26*jump+Math.abs(typing)*1.75);
  const dy=10*(1-jump)-(idx?47:31)*jump-17*Math.max(0,typing*-side)+breath*1.3;
  place(idx?j.R:j.L,dx,dy,side*jump*35-typing*7,homeX,378);
  const path='M'+(405+side*97)+' 355Q'+(homeX+side*11+dx*.4)+' '+round(374+dy*.38)+' '+round(homeX+dx)+' '+round(374+dy);
  rig.arms[idx].setAttribute('d',path);
 }
 place(j.pc,0,-Math.abs(run)*2.4+shake*3,run*.46+shake*1.1,405,464);
 show('keys',busy>.067&&Math.abs(run)>.22);
 j.led.style.opacity=busy>.1&&run>0?'.22':'1';
 move('cup',0,-jump*12,jump*8,157,465);
 move('steam',0,-jump*11+breath*7,jump*9+breath*3,158,391);
 alpha('steam',.54-.2*breath);alpha('decor',1-.64*jump);
 if(d>2240&&!activeSpeech){line('idle',Math.floor(idle/6700)%phrase.idle.length);if(statusType==='hit')statusType=''}
 const pop=1+kick*(-.14*Math.sin(Math.PI*clamp(d/190))+.083*Math.sin(Math.PI*clamp((d-190)/175)));
 transform('bubble','translate('+round(132-jump*16)+' '+round(126+breath*4-jump*18)+') rotate('+round(-6-breath*1.4+jump*4)+') scale('+pop+') translate(-172 -143)');
 $('act').classList.toggle('pressed',dt<150);
 drawLash(dt,idle);effects(d);
}
function lid(t,start,n){return smooth((t-start)/(.44*n))*(1-smooth((t-start-n*.56)/(.44*n)))}
