const fs=require('node:fs')
const coords=new Map(fs.readFileSync('art/coords','utf8').trim().split('\n').map(line=>[line.split(' ')[0],line.split(' ').slice(1)]))
const specs=[
 ['A','白瓷','一体式白色外壳，宽幅曲面玻璃，耳机收进两侧。',391,200,61,'#74fbff','#08bbfb','#eaffff','#102239','#c5d8ee'],
 ['B','星环','球形太空头盔，上方的发光轨道会轻轻浮动。',392,214,52,'#4dffff','#14a6ff','#e6ffff','#f4fbff','#337afa'],
 ['C','黑曜','切角装甲、双侧天线和琥珀色灯带。',391,209,62,'#ffb439','#ff5e13','#fff2ac','#fff1d8','#505d72'],
 ['D','终端','复古电脑的方屏，薄荷绿点阵表情，单根伸缩天线。',382,200,60,'#6bffb3','#00dda5','#adffd5','#453e34','#b9af95'],
 ['E','竞速','红白赛车头盔，低矮的横向面罩和两片尾翼。',391,220,64,'#9bfaff','#19bfff','#ffffff','#fffafb','#ef3141'],
 ['F','声波','偏光耳机配短麦克风，嘴巴是一排跳动的声波。',391,218,58,'#e9aaff','#974dff','#fff8ff','#fdfaff','#9b82ed']
].map(([code,name,desc,x,y,gap,light,edge,white,logo,sleeve])=>({code,name,desc,x,y,gap,light,edge,white,logo,sleeve}))
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function draw(m){
 const {code:c,x,y,gap:g,light:l,edge:e,white:w,sleeve}=m
 function asset(n){
  const id=c+'-'+n,[ax,ay,aw,ah]=coords.get(id)
  return '<image x="'+ax+'" y="'+ay+'" width="'+aw+'" height="'+ah+'" href="data:image/png;base64,'+fs.readFileSync('art/'+id+'.png').toString('base64')+'"/>'
 }
 const rect=(a,b,h,v,r,f,ext='')=>'<rect x="'+a+'" y="'+b+'" width="'+h+'" height="'+v+'" rx="'+r+'" fill="'+f+'" '+ext+'/>'
 const path=(d,f,ext='')=>'<path d="'+d+'" fill="'+f+'" '+ext+'/>'
 const line=(d,color,sw)=>path(d,'none','stroke="'+color+'" stroke-width="'+sw+'"')
 const group=(tr,content)=>'<g transform="'+tr+'">'+content+'</g>'
 const at=(dx,dy,content)=>group('translate('+dx+' '+dy+')',content)
 const circle=(dx,dy,r,f,opacity=1)=>'<circle cx="'+dx+'" cy="'+dy+'" r="'+r+'" fill="'+f+'" opacity="'+opacity+'"/>'
 const ellipse=(dx,dy,rx,ry,fill,opacity=1)=>'<ellipse cx="'+dx+'" cy="'+dy+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" opacity="'+opacity+'"/>'
 const def=(id)=>'url(#'+c+id+')'
 const radial=(id,color,opacity)=>'<radialGradient id="'+c+id+'"><stop stop-color="'+color+'" stop-opacity="'+opacity+'"/><stop offset=".52" stop-color="'+color+'" stop-opacity="'+opacity*.32+'"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>'
 const grad=(id,cl)=>'<linearGradient id="'+c+id+'" x1="0" y1="0" x2=".1" y2="1">'+cl.map(([n,hue])=>'<stop offset="'+n+'" stop-color="'+hue+'"/>').join('')+'</linearGradient>'
 const defs='<defs>'+radial('full',l,.54)+radial('halo',e,.5)+radial('shade','#12213e',.67)+grad('LED',[[0,w],[.32,l],[.67,l],[1,e]])+grad('sleeve',[[0,sleeve],[.33,'#e6edff'],[.5,sleeve],[1,'#24304d']])+'</defs>'
 const glow=def('full'),led=def('LED')
 function eye(side){
  let result=ellipse(0,0,54,63,def('halo'),.7)+ellipse(0,0,43,51,glow,.8)
  if(c==='A'){
   result+=rect(-16,-32,32,64,16,led)+rect(-11,-26,22,51,11,'#efffff','opacity=".22"')+line('M-8 -22Q-2 -29 6 -26',w,2.7)
  }
  if(c==='B'){
   result+=ellipse(0,0,25,32,led)+ellipse(0,-3,19,25,'#09527a')+ellipse(0,-3,15,21,'#06314f')+ellipse(0,-1,11,16,led)+circle(-7,-12,6,w)+circle(8,5,3,w)+line('M-13 23Q0 34 13 23',w,2.3)
  }
  if(c==='C'){
   result=ellipse(0,0,60,42,glow,.83)+group('scale('+(-side)+' 1)',path('M-31 -20L32 -5 25 15 0 15 -24 6Z',led)+path('M-24 -14L26 -3 22 4 -18 -3Z',w)+line('M-38 -17L-34 -5',l,4))
  }
  if(c==='D'){
   result+=seq(7,row=>seq(4,col=>rect(-17+9*col,-31+9*row,7.9,7.9,1.6,row<2?w:l)))
  }
  if(c==='E'){
   result=ellipse(0,0,52,47,glow,.85)+group('rotate('+(-side*14)+')',rect(-19,-24,38,48,16,led)+rect(-11,-18,22,31,11,w,'opacity=".59"')+rect(-36,-26,72,8,4,w))
  }
  if(c==='F'){
   result+=rect(-18,-31,36,61,17,led)+rect(-10,-23,20,45,10,'#fff8fe','opacity=".56"')+circle(-4,-18,5,w)+circle(7,-8,3,w)
  }
  return at(side*g,0,result)
 }
 let mouth=ellipse(0,34,39,22,glow,.28)
 if(c==='A')mouth+=line('M-21 26Q0 53 21 26',l,7.4)
 if(c==='B')mouth+=line('M-17 30Q0 55 17 30',l,6.4)
 if(c==='C')mouth+=rect(-15,29,30,5,2.5,l)
 if(c==='D')mouth+=[0,8,16,16,16,8,0].map((t,i)=>rect(-31+9*i,24+t,8,7.7,1.55,l)).join('')
 if(c==='E')mouth+=line('M-15 24Q1 34 19 18',w,6.4)
 if(c==='F')mouth+=[6,13,21,11,26,17,9,13,6].map((sz,i)=>rect((i-4)*7.3-2.4,31-sz/2,4.8,sz,2.4,i%2?w:l,'data-bar="'+i+'"')).join('')
 // Keep the same face as the design sheet at rest. Mouth motion is driven by the audio envelope.
 const dots=(rows,unit=8.4)=>rows.map((row,j)=>row.split('').map((p,i)=>p==='.'?'':rect((i-row.length*.5)*unit,(j-rows.length*.5)*unit,unit-.85,unit-.85,1.3,l)).join('')).join('')
 const pixel=c==='D'
 const baseEyes=eye(-1)+eye(1)
 const normal='<g data-j="normal"><g data-j="eyes">'+baseEyes+'</g><g data-j="rest">'+mouth+'</g></g>'
 const state=(name,eyes,mouth)=>'<g data-j="'+name+'" style="display:none">'+at(-g,0,ellipse(0,0,43,43,glow,.55)+eyes)+at(g,0,group('scale(-1 1)',ellipse(0,0,43,43,glow,.55)+eyes))+'<g data-lip="1">'+mouth+'</g></g>'
 const gapLip=ellipse(0,30,10,13,'none').replace('/>',' stroke="'+l+'" stroke-width="5"/>')
 const pixelO=at(0,30,dots(['.##.','#..#','#..#','.##.'],7.3))
 const happy=state('happy',pixel?dots(['..##..','.#..#.','#....#']):line('M-21 6Q0 -31 21 6',l,8),pixel?mouth:line('M-20 22Q0 54 20 22',l,7))
 const ouch=state('ouch',pixel?dots(['##....','..##..','....##','..##..','##....']):line('M-22 -16L19 0 -22 17',l,9),pixel?pixelO:gapLip)
 const tense=pixel?at(0,34,dots(['.##.##.','#..#..#'],7.5)):line('M-20 37Q-14 24-8 33T4 33T18 33',l,5.8)
 const spiral=state('spiral','<g data-twist="1">'+line('M0 0Q9 -7 12 4C13 18-11 18-15 1C-18-19 6-27 21-12C37 8 16 30-2 28',l,6.7)+'</g>',tense)
 const focus=state('focus',pixel?dots(['##....','..##..','..####','..###.','..###.']):line('M-23 -17L20 0',l,8)+rect(-10,-6,23,28,10,led),tense)
 const worried=state('worried',pixel?dots(['....##','..##..','##....','......','.####.','.####.','.####.','.####.','.####.']):line('M-19 -31Q0 -30 12 -44',l,5.4)+ellipse(0,4,17,23,led)+circle(-4,-5,5,w),tense)
 const waiting=state('wait',pixel?dots(['.###.','#...#','#...#','#...#','.###.']):circle(0,0,18,l)+circle(0,0,11,'#122435'),pixel?pixelO:gapLip)
 const speaking='<g data-j="voice" style="display:none">'+(pixel?at(0,31,dots(['.####.','#....#','#....#','.####.'],7.2)):path('M-17 21Q0 18 17 21Q16 45 0 45Q-16 45 -17 21Z','#252040','stroke="'+l+'" stroke-width="4"')+path('M-11 36Q0 29 11 36Q2 47 -11 36Z','#fc8792'))+'</g>'
 const expression=at(x,y,'<g data-j="face">'+normal+ouch+spiral+happy+focus+worried+waiting+speaking+'</g>')
 const starMini=(xx,yy,scale)=>group('translate('+xx+' '+yy+') scale('+scale+')',path('M0 -7Q1 -1 7 0Q1 1 0 7Q-1 1-7 0Q-1 -1 0 -7',w))
 let plate="",extra="",hat=""
 if(c==='A'){
   plate=rect(371,319,43,6,3,'#425781')+rect(380,320,25,3.8,1.9,l)+ellipse(392,322,23,9,glow,.47)
 }
 if(c==='B'){
   hat='<g data-j="halo">'+group('translate(404 37) scale(.91 .62) translate(-404 -65)',asset('halo'))+'</g>'
   plate=seq(3,i=>circle(x-9+i*9,332,2.7,i===1?'#ffb44a':'#6798d4'))+starMini(316,162,.84)+starMini(466,253,.68)+circle(474,246,1.6,w)+circle(335,155,1.5,w)
 }
 if(c==='C'){
   plate=[-1,1].map(d=>at(x+d*111,y+34,seq(3,i=>line('M'+(i*7)+' 3l3 -6',l,2.7)))).join('')
 }
 if(c==='D'){
   hat='<g data-j="aerial">'+asset('aerial')+'</g>'
   plate=circle(431,320,5,'#403930')+circle(431,320,3.1,'#73ff95')+ellipse(431,320,12,12,glow)
 }
 if(c==='E'){
   plate=[-1,1].map(d=>group('translate('+(x+d*124)+' '+(y+6)+') scale('+(-d)+' 1)',seq(2,i=>line('M'+(i*11)+' -6 l6 7 -6 7','#ff8e7b',3.7)))).join('')
 }
 if(c==='F'){
   plate=[-1,1].map(d=>at(x+d*95,y+29,seq(3,i=>rect(-9+i*7,-[5,9,4][i],3,[10,18,8][i],1.5,l,'opacity=".78"')))).join('')
 }
 extra='<g data-j="sweat" style="display:none">'+path('M516 157C504 146 517 129 530 113C536 139 544 161 527 163Q521 163 516 157Z','url(#drop)','stroke="#f2fdff" stroke-width="2.6"')+line('M520 147Q520 143 526 135','#fff',4)+'</g>'
 const head='<g data-j="head" transform="rotate(-2 405 315)">'+group("translate(405 43) scale(.956) translate(-405 -43)",hat+asset("head")+plate+expression+extra)+'</g>'
 const dark=c==='A'||c==='D'
 const brand=(col)=>line('M-65 -9l11 10 -11 10m18 0h11',col,5.3)+'<text x="20" y="11" font-family="'+(c==='D'?'Menlo,monospace':'Arial Rounded MT Bold,Arial,sans-serif')+'" font-size="'+(c==='D'?29:33)+'" letter-spacing="-.8" font-weight="900" text-anchor="middle" fill="'+col+'">Codex</text>'
 let decal=at(405,389,group('translate(0 1.85)',brand(dark?'#e5e2db':'#14254277'))+brand(m.logo))
 if(c==='C')decal=group('translate(405 389) scale(.9) translate(-405 -389)',decal)
 if(c==='D')decal+=rect(484,420,19,6,1,'#f6602b')+rect(463,420,19,6,1,'#506677')
 const laptop='<g data-j="pc">'+group('translate(405 465) scale(.951 .87) translate(-405 -465)',asset('pc')+decal+'<g data-j="led">'+line('M495 457.3h12',l,3.2)+'</g>')+'</g>'
 const arms=['L','R'].map((n,i)=>'<path data-arm="'+n+'" d="M'+(i?492:318)+' 359L'+(i?531:279)+' 377" fill="none" stroke="'+def('sleeve')+'" stroke-width="32"/>').join('')
 const hands=['L','R'].map(n=>'<g data-j="'+n+'">'+asset('palm'+n)+'</g>').join('')
 const base=ellipse(405,472,220,22,def('shade'),.6)+ellipse(405,467,178,11,def('shade'),.85)+ellipse(274,468,80,14,def('shade'),.47)+ellipse(536,468,80,14,def('shade'),.47)
 return '<svg class="model" xmlns="http://www.w3.org/2000/svg" viewBox="155 -2 500 500" data-code="'+c+'" aria-label="'+m.name+'" stroke-linecap="round" stroke-linejoin="round">'+defs+base+'<g data-j="feet" transform="translate(0 -12)">'+asset('feet')+'</g><g data-j="body">'+asset('body')+ellipse(405,334,115,32,def('shade'),.78)+arms+head+'</g>'+laptop+'<g data-j="hands">'+hands+'</g></svg>'
}
module.exports={specs,draw}
