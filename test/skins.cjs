const create=require('./play.js'),assert=require('node:assert/strict')
;(async()=>{
 const {browser,page:p,url}=await create(1376,850)
 const failures=[]
 p.on('pageerror',e=>failures.push(e.message))
 p.setDefaultTimeout(3500)
 const click=s=>p.locator(s).click()
 const shot=id=>p.screenshot({path:'test/'+id+'.png',omitBackground:true})
 const skin=async code=>{
   const a=await p.evaluate(()=>[document.documentElement.dataset.skin,...[...document.querySelectorAll('#scene [data-skin]')].filter(el=>getComputedStyle(el).display!=='none').map(el=>el.dataset.skin),document.querySelector('[data-choice][aria-pressed="true"]').dataset.choice])
   assert.deepEqual(a,[code,code,code])
 }
 const fit=async()=>{
   const layout=await p.evaluate(()=>{
    const d=document.getElementById('skinPicker'),b=d.getBoundingClientRect()
    const c=document.querySelector('.controls').getBoundingClientRect()
    const rc=document.querySelector('h1').getBoundingClientRect()
    const buttons=[...d.querySelectorAll('button')].map(el=>el.getBoundingClientRect())
    return [innerWidth,innerHeight,Math.round(c.left-rc.right),Math.round(innerWidth-c.right),Math.round(b.height),d.scrollHeight-d.clientHeight,Math.round(b.bottom-Math.max(...buttons.map(b=>b.bottom)))]
   })
   console.log('bounds',JSON.stringify(layout))
   if(layout[2]<0||layout[3]<0||layout[5]>2||layout[6]<0)failures.push(layout)
 }
 try {
  await p.goto(url);await p.waitForTimeout(275);await skin('D')
  await shot('first');await click('#skins');await fit();await shot('panel6')
  await click('[data-choice="B"]');await skin('B')
  await click('#act');await p.waitForTimeout(210);await shot('hitB')
  await click('#skins');await click('[data-choice="C"]')
  assert.equal(await p.locator('#counter').textContent(),'1')
  await skin('C');await p.reload();await skin('C')
  for(const code of 'ABCDEF'){
    await p.keyboard.press(code.toLowerCase());await skin(code)
    await p.waitForTimeout(100);await shot('id'+code)
  }
  await click('#skins');await p.keyboard.press('Escape');assert.equal(await p.locator('#skinPicker').isVisible(),false)
  await click('#skins');await p.keyboard.press('ArrowLeft');await p.keyboard.press('Enter');await skin('E')
  assert.equal(await p.locator('#counter').textContent(),'0')
  await click('#en');await click('#skins');await shot('en-picker')
  await click('[data-choice="D"]');await skin('D')
  await click('#act');await p.waitForTimeout(860);await shot('en-voice')
  for(const [w,h] of [[320,570],[365,730],[390,844],[440,790],[480,690],[536,670],[600,718],[760,340],[858,450]]){
    await p.setViewportSize({width:w,height:h})
    await click('#skins');await fit()
    if([320,390,760].includes(w))await shot('pick'+w)
    await click('#skinClose')
  }
  await p.evaluate(()=>localStorage.setItem('codex.whip.skin','wrong'));await p.reload();await skin('D')
  await p.addInitScript(()=>{window.posts=[];window.petSkin='D';window.petLanguage='en';window.webkit={messageHandlers:{companion:{postMessage:x=>posts.push(x)}}}})
  for(const w of [285,370,490]){
    await p.setViewportSize({width:w,height:24+Math.round(w*545/900)})
    await p.reload();await skin('D');await p.waitForTimeout(60);await shot('pet'+w)
    await click('#skins');await fit();await shot('petPanel'+w)
    await click('[data-choice="A"]');await skin('A')
    assert(await p.evaluate(()=>posts.some(v=>v.skin==='A')&&posts.some(v=>v.wardrobe===true)&&posts.some(v=>v.wardrobe===false)))
    assert(await p.evaluate(()=>window.choosePetSkin('F')));await skin('F')
  }
  console.log('problems',failures);assert.deepEqual(failures,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
