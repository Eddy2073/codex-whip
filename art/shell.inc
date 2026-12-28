 const int a[]={pearl,0xf7f6f0,0x404859,milky,scarlet,0xa38eff};
 const int b[]={0xb9d2ec,0x243f9c,0x252936,0xaba28e,0x212b3c,0x3b2f71};
 const int trim[]={0x0b8dff,0xff9220,0xff8524,coral,pearl,0xee92ff};
 const int pc[]={0xc3d2e1,0x2558d4,0x242835,0xe7d7b9,0xdf1032,0x8264db};
 int outer=a[type],under=b[type],mark=trim[type];
 bool rough=type==2,retro=type==3;
 if(doIt("body")){
  anchor({405,381,0},-4,-4);
  add(SHELL,{0,4,0},{95,84,73},outer,HELMET);
  puck({0,-54,0},76,28,11,ink,DARK,rot(90));
  puck({0,-48,0},77,9,4,mark,SIGNAL,rot(90));
  for (int d:{-1,1}){
   add(BALL,{d*87.,-11,0},{38,44,42},under,DARK);
   add(BALL,{d*88.,-12,21},{40,36,39},outer,SATIN);
   if(rough||retro)bevel({d*100.,-6,10},{30,32,40},under,10,ANOD);
  }
  render("body",239,282,332,200,s,q);
 }
 if(doIt("feet")){
  for(int d:{-1,1}){
   anchor({405.+d*134.,424,0},-8,d*14,d*7);
   add(SHELL,{d*-24.,-8,-8},{63,39,55},under,DARK);
   if(!rough&&!retro){
    add(SHELL,{0,-13,9},{41,40,50},outer,SATIN);
    add(SHELL,{d*3.,-.6,43},{45,37,48},outer,type==5?IRIS:HELMET);
    cube({d*4.,23,39},{44.5,13,54},under,12,SOLE);
    cube({d*4.,31,39},{44.,12,55},type==0?0xbabfc9:steel,11,SOLE);
    cube({d*4.,36,39},{39,9,51},type==0?0x506583:ink,8,SOLE);
    if(type==0){
     pill({d*0.,-3,90},{d*18.,-3,86.5},3.2,0x5387c9,ANOD);
     pill({d*0.,-3,92},{d*12.,-3,90},1.6,ice,SIGNAL);
    }else if(type==1){
     cube({d*4.,11,81},{33,7,9},navy,6,ANOD);
     cube({d*4.,10,90},{19,3,3},mark,2.5,SIGNAL);
    }else if(type==4){
     for(int i:{-1,1})cube({d*6.+i*6,-5.,90},{3.5,11,3.9},pearl,3.4,HELMET,rot(0,0,d*18));
     cube({d*5.,15,84},{32,6,10},ink,5,GRILLE);
    }else{
     for(int i=0;i<3;i++)cube({d*(5.+10*i),4,90.-i*2},{2.7,7.+i*2,3.4},i==0?pink:0x7142d3,2.5,i==0?SIGNAL:ANOD,rot(0,0,d*26));
    }
   }else if(rough){
    bevel({0,-4,1},{44,44,40},ink,9,ANOD);
    bevel({0,3,47},{48,36,41},outer,10,ANOD);
    bevel({0,4,87},{37,21,6},ink,4,GRILLE);
    cube({0,-10,92},{26,3,3},mark,2.5,SIGNAL);
    bevel({0,32,37},{47,14,56},ink,6,DARK);
    for(int j=-1;j<2;j++)cube({j*19.,34,92},{6.5,6,3},outer,2.4,ANOD);
   }else{
    cube({0,-2,10},{44,45,45},under,15);
    cube({0,3,49},{45,36,42},outer,15);
    cube({0,32,45},{44,13,50},0x514a42,9,SOFT);
    for(int j=-1;j<=1;j++)slot({j*15.,1,91},3.7,12,0x665f56,SOFT);
   }
  }
  render("feet",199,351,417,145,s,q);
 }
 for(int d:{-1,1}){
  string name=d==-1?"palmL":"palmR";
  if(doIt(name)){
   anchor({405.+d*129,383,0},-13,d*12,d*9);
   add(BALL,{d*2.,-10,-3},{29,26,23},under,DARK);
   add(SHELL,{d*4.,-11,7},{28,24,24},rough?ink:outer,HELMET);
   add(BALL,{d*18.,-14,21},{11,17,11},outer,ENAMEL,0,rot(0,0,d*8));
   for(int i=0;i<3;i++){
    double x=(i-1)*14.5*-d;
    int hand=type==2?0x657187:type==3?milky:type==4?0xf2f6ff:pearl;
    if(rough||retro)cube({x,-13.+abs(i-1)*2.,27-abs(i-1)*3.},{8.4,13.2-abs(i-1)*.9,11.9},hand,5,rough?ANOD:SATIN,rot(0,0,i*4-4));
    else add(SHELL,{x,-14.+abs(i-1)*3.,27-abs(i-1)*3.},{8.9,12.9-abs(i-1)*.9,11.9},hand,SATIN,0,rot(0,0,i*5-5));
   }
   if(rough||type==4)cube({0,-27,26},{14,3.5,4},mark,3,rough?SIGNAL:SATIN);
   render(name,405+d*129-47,334,94,86,s,q);
  }
 }
 if(doIt("pc")){
  anchor({405,393,0},-5,0);
  const double edge=type==0?11.5:retro?8:9.8;
  if(rough){
   bevel({0,-4,0},{119,61,13},ink,6,DARK);
   bevel({0,-5,4},{117,60,11},0x525e6e,8,ANOD);
   bevel({0,-4,7},{115,58,10},pc[type],7,DISPLAY);
   for(int d:{-1,1}){
    bevel({d*91.,-3,17},{9,34,3},0x131620,2,GRILLE);
    cube({d*91.,-20,20},{3,12,2},mark,1.8,SIGNAL);
   }
  }else{
   cube({0,-4,0},{123,62,13},under,edge,SOFT);
   cube({0,-5,4},{122.5,61,13},retro?0x706454:type==4?0xffb9b9:0xd1dff1,edge,retro?SATIN:STEEL);
   cube({0,-4,7},{121,60,12},pc[type],edge,DISPLAY);
  }
  anchor({405,450,0},-9,0);
  cube({0,7,0},{132,8,34},under,6.5,SATIN);
  cube({0,1,0},{137,9,36},rough?0x464d5e:retro?clay:0xadc6ed,7.7,retro?SATIN:ANOD);
  cube({0,-4,0},{133,4.5,34},rough?under:retro?milky:0xdbe6fa,4,retro?SATIN:STEEL);
  cube({0,-3,33},{32,5,5},rough?ink:retro?0x6d6253:0x445478,5,SATIN);
  for(int i=0;i<3;i++)cube({-104.+i*10,1.3,35},{2.7,2.7,2.4},ink,2.4,DARK);
  cube({96,1.7,36},{11,3.8,2.6},ink,2.4,DARK);
  render("pc",255,309,300,171,s,q);
 }
