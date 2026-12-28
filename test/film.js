const create=require('./play.js'), fs=require('node:fs'),assert=require('node:assert/strict');
const bank=require('../audio/bank.json');
const names=[...bank.snaps,...bank.voices.map(v=>v.id)];
(async()=>{
 const {browser,page,url}=await create(1280,768);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(names=>{
    window.t=0;window.queue=[];window.calls=[];
    window.requestAnimationFrame=(f)=>queue.push(f);
    Object.defineProperty(performance,'now',{value:()=>window.t});
    const buffers=new Map();
    const timings=[];
    let originalAtob=window.atob,currentName;
    window.atob=b=>{
     currentName=Object.keys(clips).find(k=>clips[k]===b) || Object.keys(spoken).find(k=>spoken[k]===b);
     return originalAtob(b)
    };
    window.finishPlayers=()=>{
      for(const item of timings)if(!item.ended&&item.end<=window.t){
       item.ended=true;item.player.onended?.()
      }
    };
    const create=AudioContext.prototype.createBuffer;
    AudioContext.prototype.createBuffer=function(...args){
     const b=create.call(this,...args);buffers.set(b,currentName||names[buffers.size]);return b;
    };
    AudioBufferSourceNode.prototype.stop=function(){};
    AudioBufferSourceNode.prototype.start=function(at){
      calls.push({ms:window.t,file:buffers.get(this.buffer),at,duration:this.buffer.duration});
      timings.push({player:this,end:window.t+this.buffer.duration*1000});
    };
  },names);
  await page.goto(url);

  await page.addStyleTag({content:'*{transition:none!important}'});
  await page.evaluate(()=>{
    const cursor=document.createElement('div');
    cursor.id='cursor';cursor.style='position:fixed;left:0;top:0;z-index:10;pointer-events:none;transform-origin:4px 3px';
    cursor.innerHTML='<svg width="38" height="44" viewBox="0 0 38 44"><path d="M4 3 5 35l9-8 7 13 7-4-7-13 12-1Z" fill="#15213b" stroke="white" stroke-width="3.5" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cursor);
  });
  const fps=30,total=352,strikes=[100,182,191,200,286],switches=[32,72,123,155,221,254];
  for(let f=0;f<total;f++){
    await page.evaluate(({f,fps,strikes,switches})=>{
     window.t=f*1000/fps;window.finishPlayers();
     const el=id=>document.getElementById(id);
     const where=n=>{const b=n.getBoundingClientRect();return [b.x+b.width*.55,b.y+b.height*.57]};
     const button=where(el('skins')),cursor=el('cursor'),panel=el('skinPicker');
     const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
     let x=878,y=610;
     const move=(s,e,[tx,ty])=>{
       const a=smooth((f-s)/(e-s));x=x*(1-a)+a*tx;y=y*(1-a)+a*ty;
     };
     move(7,32,button);
     if(f>=33)move(44,72,targets.B);
     move(78,99,[695,472]);
     move(105,123,button);
     if(f>=124)move(131,155,targets.C);
     move(160,182,[697,476]);
     move(205,221,button);
     if(f>=222)move(232,254,targets.D);
     move(260,286,where(el('act')));
     move(310,338,[946,550]);
     const p=[...strikes,...switches].reduce((m,n)=>Math.min(m,Math.abs(f-n)),100);
     cursor.style.transform='translate('+x+'px,'+y+'px) scale('+(.69+.31*smooth(p/6))+')';
     window.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:x,clientY:y}));
     if(strikes.includes(f))el(f===286?'act':'playfield').click();
     const a=switches.indexOf(f);
     if(a!==-1){
      if(a%2===0){
       el('skins').click(); panel.appendChild(cursor);
       window.targets=Object.fromEntries([...document.querySelectorAll('[data-choice]')].map(n=>[n.dataset.choice,where(n)]))
      }else{
       document.querySelector('[data-choice='+({1:'B',3:'C',5:'D'}[a])+']').click();
       document.body.appendChild(cursor)
      }
     }
     for(const fn of window.queue.splice(0))fn(window.t);
    },{f,fps,strikes,switches});
    await page.screenshot({type:'jpeg',quality:95,path:'film/f'+String(f).padStart(4,'0')+'.jpg'});
    if(f%200===0)console.log('frame',f);
  }
  const calls=await page.evaluate(()=>window.calls);
  console.log('audio',calls.map(c=>c.file).join(' '),'errors',errors);
  assert.equal(calls.length,2*strikes.length);assert.deepEqual(errors,[]);
  fs.writeFileSync('film/cues.json',JSON.stringify({fps,total,strikes,calls}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
