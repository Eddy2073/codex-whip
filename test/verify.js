const create=require('./play.js'), assert=require('node:assert/strict');
(async()=>{
 const {browser,page,url}=await create(1280,768),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{
  await page.addInitScript(()=>{
   window.calls=[];window.contexts=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(t){
    calls.push([this.buffer, t]);contexts.push(this.context);return start.call(this,t)
   };
  });
  await page.goto(url);
  const hits=async()=>Number(await page.locator('#counter').textContent());
  const count=()=>page.evaluate(()=>calls.length);
  const click=id=>page.locator('#'+id).click({timeout:2500});
  const lang=()=>page.evaluate(()=>document.documentElement.lang);
  const shot=name=>page.screenshot({path:'test/'+name+'.png'});
  await shot('zh');
  assert.equal(await lang(),'zh-CN');
  await click('en');
  assert.equal(await lang(),'en');
  assert.equal(await hits(),0);assert.equal(await count(),0);
  await page.mouse.click(600,410);
  await page.waitForTimeout(190);
  await shot('enhit');
  assert.equal(await hits(),1);assert.equal(await count(),2);
  assert.equal(await page.locator('#unit').textContent(),'hit');
  assert.equal(await page.locator('#dialog').textContent(),'Got it!');
  assert.equal(await page.evaluate(()=>contexts[0].state),'running');
  await click('zh');
  assert.equal(await page.locator('#dialog').textContent(),'写！马上写！');
  assert.equal(await hits(),1);assert.equal(await count(),2);
  await click('en');
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#unit').textContent(),'hits');
  assert.equal(await hits(),2);assert.equal(await count(),4);
  await shot('combo');
  await click('sound');await click('act');await page.waitForTimeout(210);
  assert.equal(await hits(),3);assert.equal(await count(),4);
  await click('reset');assert.equal(await hits(),0);
  await page.reload();assert.equal(await lang(),'en');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  await click('sound');
  await click('act');await page.waitForTimeout(870);
  assert.equal(await count(),3);assert.equal(await hits(),1);
  await shot('speaking');await click('speech');await click('act');await page.waitForTimeout(870);
  assert.equal(await hits(),2);assert.equal(await count(),5);
  await page.reload();assert.equal(await page.locator('#speech').getAttribute('aria-pressed'),'false');
  await click('speech');await click('zh');assert.equal(await page.locator('#speech').isVisible(),false);
  await click('act');await page.waitForTimeout(870);
  assert.equal(await count(),2);
  await click('reset');
  console.log('language persistence, counter, sound and mid-hit switch pass');
  for(const [width,height] of [[1280,768],[920,520],[320,575],[366,730],[390,844],[416,788],[480,690],[760,340]]){
   await page.setViewportSize({width,height});
   for(const key of ['zh','en']){
    await click(key);
    const view=await page.evaluate(()=>{
     const r=k=>document.querySelector(k).getBoundingClientRect();
     return {space:r('.controls').left-r('h1').right, right:innerWidth-r('.controls').right,bottom:innerHeight-r('#act').bottom};
    });
    if(Math.min(...Object.values(view))<3)console.log('layout issue',width,key,view);
    if([320,390,416,1280].includes(width))await shot(key+width);
   }
  }
  await page.setViewportSize({width:1280,height:768});await page.reload();
  await page.mouse.click(580,412);
  for(let i=1;i<32;i++)await page.mouse.click(580,412);
  await page.waitForFunction(()=>document.getElementById('counter').textContent==='32',null,{timeout:12000});
  const report=await page.evaluate(()=>{
    const buffers=calls.map(c=>c[0]);
    const v=buffers.filter((_,i)=>i%2===1),s=buffers.filter((_,i)=>!(i%2));
    return {total:calls.length,first:new Set(v.slice(0,16)).size,second:new Set(v.slice(16)).size,snaps:new Set(s).size,
      sameVoice:v.some((c,i)=>v.slice(Math.max(0,i-4),i).includes(c)),sameSnap:s.some((c,i)=>s[i-1]===c)};
  });
  console.log('rapid input',report);
  assert.deepEqual(report,{total:64,first:16,second:16,snaps:4,sameVoice:false,sameSnap:false});
  await page.waitForTimeout(900);
  assert.equal(await count(),65,'one line after a rapid series');
  await click('reset');await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('Space');await page.waitForTimeout(200);assert.equal(await hits(),1);
  console.log('errors',errors);assert.equal(errors.length,0);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
