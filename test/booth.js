const create=require('./play.js'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {browser,page,url}=await create(1280,768),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const testDir='test/';
 try{
  const file=fs.readFileSync('audio/puff3.wav').toString('base64');
  await page.addInitScript(file=>{
   window.events=[];window.askCount=0;window.stops=0;
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(t){events.push(this.buffer.duration);return start.call(this,t)};
   // Stub the device interface with a previously created sound effect. No mic access.
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
    window.askCount++;return {getTracks:()=>[{stop:()=>window.stops++}]};
   }}});
   window.MediaRecorder=class {
    constructor(){this.state='inactive';this.mimeType='audio/wav'}
    start(){this.state='recording'}
    stop(){
     this.state='inactive';this.ondataavailable?.({data:new Blob([Uint8Array.from(atob(file),c=>c.charCodeAt(0))],{type:'audio/wav'})});
     setTimeout(()=>this.onstop?.(),0)
    }
   }
  },file);
  await page.goto(url);
  const click=id=>page.locator('#'+id).click({timeout:2500});
  const wait=t=>page.waitForTimeout(t);
  const shot=name=>page.screenshot({path:testDir+name+'.png'});
  await shot('initial');
  await click('editZh');await wait(100);await shot('panel');
  console.log('panel',await page.evaluate(()=>[bList.scrollHeight,bList.clientHeight,document.querySelector('.bSession').scrollHeight,document.querySelector('.bSession').clientHeight]));
  assert.equal(await page.evaluate(()=>window.askCount),0);
  await click('bRecord');await wait(250);await click('bRecord');
  await wait(400);
  console.log('recorded',await page.evaluate(()=>[bNotice.textContent,bCount.textContent,bFile.textContent,window.askCount,window.stops]));
  assert.equal(await page.evaluate(()=>window.stops),1);
  assert.equal(await page.evaluate(()=>bCount.textContent),'已配 1 / 22 句');
  await shot('saved');
  await click('bHear');await wait(300);
  await click('bNext');
  await page.locator('#bAudio').setInputFiles('audio/puff2.wav');
  await wait(200);
  assert.equal(await page.evaluate(()=>bCount.textContent),'已配 2 / 22 句');
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:4000}),click('bSave')]);
  await download.saveAs(testDir+'userclip.json');
  assert.equal(await page.evaluate(()=>events.length),0);
  await click('bTry');await wait(1000);
  console.log('trial',await page.evaluate(()=>[events,dialog.textContent,counter.textContent]));
  assert.equal(await page.evaluate(()=>events.length),3);
  assert.equal(await page.evaluate(()=>dialog.textContent),'没摸鱼！');
  await click('editZh');await click('bRemove');await click('bPrev');await click('bRemove');
  assert.equal(await page.evaluate(()=>bCount.textContent),'已配 0 / 22 句');
  await page.locator('#bPack').setInputFiles(testDir+'userclip.json');await wait(150);
  assert.equal(await page.evaluate(()=>bCount.textContent),'已配 2 / 22 句');
  await click('bClose');await page.reload();await click('editZh');
  assert.equal(await page.evaluate(()=>bCount.textContent),'已配 2 / 22 句');
  await click('bRecord');await click('bClose');await wait(100);
  assert.equal(await page.evaluate(()=>window.stops),1);
  await click('en');await click('act');await wait(900);
  assert.equal(await page.evaluate(()=>events.length),3);
  assert.equal(await page.evaluate(()=>dialog.textContent),'Got it!');
  await click('zh');
  for(const [width,height] of [[390,844],[320,570],[914,532]]){
    await page.setViewportSize({width,height});await wait(200);await shot('initial'+width);
    await click('editZh');await wait(150);await shot('panel'+width);
    await click('bClose');
  }
  console.log('errors',errors);assert.equal(errors.length,0);
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
