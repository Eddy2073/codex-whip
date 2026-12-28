// Draw the Finder icon from the same live face and shell as the pet.
const fs = require('node:fs')
const sharp = require('sharp')
const {specs,draw}=require('../src/models.cjs')
const src=draw(specs[3])
const defs=src.match(/<defs>[\s\S]*?<\/defs>/)[0]
const face=src.slice(src.indexOf('<g data-j="head"'),src.indexOf('</g><g data-j="pc"'))
if(!face||!face.includes('data-j="normal"'))throw Error('Terminal rig not found')
const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" height="1024" width="1024" viewBox="0 0 1024 1024">
${defs}
<defs>
 <linearGradient id="tile" x1=".23" x2=".58" y1="0" y2="1"><stop stop-color="#fff4c1"/><stop offset=".46" stop-color="#ffce5d"/><stop offset="1" stop-color="#ff8129"/></linearGradient>
 <linearGradient id="bevel" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="white"/><stop offset=".7" stop-color="#ffc844"/><stop offset="1" stop-color="#df682e"/></linearGradient>
 <radialGradient id="contact"><stop stop-color="#481908" stop-opacity=".65"/><stop offset=".56" stop-color="#a22d0c" stop-opacity=".28"/><stop offset="1" stop-color="#dd5a19" stop-opacity="0"/></radialGradient>
 <path id="tileShape" d="M390 99H634Q739 99 791 117C859 140 903 193 917 270Q925 310 925 390V634Q925 739 907 791C884 859 831 903 754 917Q714 925 634 925H390Q285 925 233 907C165 884 121 831 107 754Q99 714 99 634V390Q99 285 117 233C140 165 193 121 270 107Q310 99 390 99"/>
</defs>
<use href="#tileShape" fill="#182244" opacity=".16" transform="translate(0 10)"/>
<use href="#tileShape" fill="url(#tile)" stroke="url(#bevel)" stroke-width="5"/>
<ellipse cx="510" cy="822" rx="309" ry="62" fill="url(#contact)"/>
<g transform="translate(520 477) scale(1.99) rotate(-2) translate(-405 -181)" stroke-linejoin="round" stroke-linecap="round">
 ${face}
</g>
</svg>`.replaceAll(' href=', ' xlink:href='))
const pack=(tag,data)=>{
 const bytes=Buffer.alloc(8);bytes.write(tag,0,'ascii');bytes.writeUInt32BE(data.length+8,4)
 return Buffer.concat([bytes,data])
}
;(async()=>{
 for(const s of specs){
  const xml=draw(s).replace('<svg ','<svg width="500" height="500" xmlns:xlink="http://www.w3.org/1999/xlink" ').replaceAll(' href=',' xlink:href=')
  await sharp(Buffer.from(xml),{density:140}).resize(300).png().toFile('art/skin-'+s.code+'.png')
 }
 const original=await sharp(svg,{density:144}).png().toBuffer()
 const tiles=await Promise.all([16,32,64,128,256,512,1024].map(n=>sharp(original).resize(n).png().toBuffer()))
 fs.writeFileSync('art/icon.png',tiles[6])
 const parts=[['icp4',0],['ic11',1],['icp5',1],['ic12',2],['ic07',3],['ic13',4],['ic08',4],['ic14',5],['ic09',5],['ic10',6]].map(([tag,i])=>pack(tag,tiles[i]))
 fs.writeFileSync('art/Whip.icns',pack('icns',Buffer.concat(parts)))
})().catch(e=>{console.error(e);process.exit(1)})
