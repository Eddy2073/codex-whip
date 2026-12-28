const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
module.exports=async function create(width=1280,height=800){
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-default-apps','--no-first-run','--disable-sync']});
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 page.on('pageerror',e=>console.log('ERROR',e)); page.on('console',m=>{ if(m.type()==='error')console.log('ERROR',m.text()) });
 const url=pathToFileURL(path.resolve(__dirname,'../out/Codex-Whip.html')).href;
 return {browser,page,url};
}
