const int ink=0x101829,carbon=0x222934,steel=0xa6b6c8,grey=0x546179,pearl=0xf6f8ff,snow=0xe4edf7,royal=0x2456e9,navy=0x172a60,ice=0x48eeff,coral=0xfc4a12,amber=0xffb341,gold=0xdd8d38;
const int milky=0xf3dfbf,clay=0xb7ad99,teal=0x44f7bd,violet=0x7754ff,orchid=0xd4b9ff,pink=0xff71f7,scarlet=0xed2033;
void cube(V o,V e,int c,double r,Finish f=SATIN,Rotation t=rot()){add(BOX,o,e,c,f,r,t);}
void bevel(V o,V e,int c,double r,Finish f=SATIN,Rotation t=rot()){add(CUT,o,e,c,f,r,t);}
void orb(V o,double radius,int c,Finish f=ENAMEL){add(BALL,o,{radius,radius,radius},c,f);}
void rim(V o,double r,double w,int c,Finish f=ENAMEL,Rotation t=rot()){add(TORUS,o,{r,r,w},c,f,w,t);}
void slot(V o,double x,double y,int c,Finish f=SOFT,Rotation t=rot()){
 cube(o,{x,y,y},c,min(x,y)*.93,f,t);
}
void disc(int d,double x,double y,double z,double r,double thickness,double round,int c,Finish f=SATIN,double face=0){
 puck({d*x,y,z},r,thickness,round,c,f,rot(0,d*(90-face)));
}
void designA(){
 anchor({406,197,0},-3.7,-8.2);
 add(PEDAL,{0,0,0},{187,148,129},pearl,HELMET);
 for(int d:{-1,1}){
  disc(d,169,10,-4,53,29,12,0x233052);
  disc(d,178,10,-4,47,20,8,0x2865ec,ENAMEL);
  disc(d,186,10,-4,38,12,5,0xc0d0ed,STEEL);
  disc(d,190,10,-4,33,10,4,pearl,ENAMEL);
 }
 add(PEDAL,{0,-4,74},{172,116,76},ink,FACE);
}
void designB(){
 anchor({405,210,0},-5,-7);
 add(BALL,{0,-1,0},{149,142,136},navy,HELMET);
 for(int d:{-1,1}){
  disc(d,134,7,0,62,28,11,ink,SOFT,6);
  disc(d,143,7,0,60,30,13,steel,ANOD,6);
  disc(d,158,7,1,55,33,10,pearl,ENAMEL,6);
  disc(d,168,7,2,44,23,7,0x1b3978,ANOD,6);
  disc(d,176,7,3,37,15,6,0xffa531,ENAMEL,6);
  disc(d,181,7,4,22,10,5,0xffd1a0,MINT,6);
  cube({d*105.,-78,6},{19,35,32},snow,12,HELMET,rot(0,0,37*d));
 }
 add(BALL,{0,-5,55},{139,129,100},navy,FACE);
}
void orbit(){
 anchor({404,66,-10},76,0,-9);
 rim({0,0,0},108,7.65,0x3668ea,ANOD);
 rim({0,0,4},108,4.65,0x49f2ff,SIGNAL);
 rim({0,0,-4},108,3.9,0xeafaff,STEEL);
 orb({93,-54,2},16.1,0xff9819,AMBER);
 orb({-98,45,4},9,0xe4faff,ENAMEL);
}
void designC(){
 anchor({406,211,1},-5,-7);
 bevel({0,0,0},{149,126,95},carbon,16,ANOD);
 bevel({0,-10,84},{153,93,21},0x464d59,12,ANOD);
 bevel({0,-10,95},{147,87,29},ink,9,FLAT);
 for(int d:{-1,1}){
  // Folded graphite fin, narrow copper fillet and sandblasted shell.
  bevel({d*152.,-98,-14},{23,86,16},0x343c4f,6,ANOD,rot(5,0,21*d));
  bevel({d*158.,-108,3},{14,71,4},0x171f2d,3,SOFT,rot(5,0,21*d));
  cube({d*171.,-146,11},{5,24,3},0xff8b27,3,SIGNAL,rot(5,0,21*d));
  bevel({d*156.,2,5},{32,75,63},ink,8,DARK);
  bevel({d*179.,5,14},{22,63,58},0x394253,6,ANOD);
  bevel({d*186.,1,52},{19,40,24},0x161c28,4,DARK);
  for(int i=0;i<3;i++)cube({d*186.,-19.+16*i,76},{10,4,3},i==0?0xff8c31:0x495568,2.7,i==0?SIGNAL:ANOD,rot(0,0,-16*d));
  bevel({d*153.,-4,76},{13,57,12},0x68717d,4,ANOD);
  bevel({d*126.,78,79},{44,23,35},0x414755,6,ANOD,rot(0,0,-38*d));
  bevel({d*129.,77,113},{29,8,4},ink,3,DARK,rot(0,0,-38*d));
  bevel({d*130.,76,117},{17,3.3,2},0xff8821,1.8,SIGNAL,rot(0,0,-38*d));
  bevel({d*101.,-98,78},{31,13,36},0x424a5a,6,ANOD,rot(0,0,3*d));
  puck({d*112.,-95,114},4.9,2.7,1,ink,SOFT);
 }
 bevel({0,-112,76},{58,18,37},0x333945,6,ANOD);
 bevel({0,-111,113},{28,6,4},0x101726,3,SOFT);
 slot({0,-111,117},16,2.2,0xffab31,SIGNAL);
 bevel({0,104,83},{71,20,31},0x242c37,7,SATIN);
 bevel({0,105,113},{39,12,4},0x121720,2,GRILLE);
}
void designD(){
 anchor({405,208,0},-3.8,-10);
 cube({0,0,-8},{161,131,106},0x514d49,29,SOFT);
 cube({0,-1,0},{164,134,99},0xc0b293,29,SATIN);
 cube({0,-2,38},{166,133,74},milky,27,SATIN);
 cube({0,-16,97},{149,103,21},0xb29e81,19,SOFT);
 cube({0,-16,101},{145,99,20},0x443f35,17,GRILLE);
 add(SQUARED,{0,-16,104},{144,99,44},ink,FACE);
 for(int d:{-1,1}){
   cube({d*162.,16,-17},{15,63,54},0x635f56,10,SOFT);
   cube({d*176.,16,-19},{13,56,44},clay,7,SATIN);
   for(int i=0;i<5;i++)cube({d*176.,-14.+i*14,23},{7.5,3.2,3.5},0x343336,2,SOFT);
 }
 cube({-93,105,111},{44,9,3},0x595549,2.7,SOFT);
 for(int j=0;j<7;j++)slot({-121.+9.5*j,105,114},2.2,6,clay,SATIN);
 for(int i=0;i<3;i++) {
  cube({74.+24*i,104,112},{11,10.8,3},0x786e59,2.7,DARK);
  cube({74.+24*i,103,114},{8,8,4},i==2?coral:i==1?0x90ada6:0x514d49,3,ENAMEL);
 }
 cube({-114,-134,-8},{22,10,21},0x665f52,6,DARK);
 cube({-114,-140,-8},{14,8,13},0xb8bdbe,5,ANOD);
}
void aerial(){
 anchor({291,75,0},0,0,-31);
 pill({0,5,0},{0,-54,0},4.3,0xbec9c9,STEEL);
 pill({0,0,0},{0,-23,0},7.4,0x4c4845,SOFT);
 orb({0,-52,0},15.5,0xff5a22,ENAMEL);
}
void designE(){
 anchor({405,202,0},-5.2,-7);
 add(PEDAL,{0,-1,0},{165,137,121},scarlet,RACER);
 add(SHELL,{0,10,74},{171,81,69},0x1a2432,FACE);
 for(int d:{-1,1}){
  disc(d,148,6,0,52,36,9,ink,ANOD,9);
  disc(d,164,6,3,47,32,10,scarlet,ENAMEL,9);
  disc(d,170,6,4,29,26,7,ink,SOFT,9);
  disc(d,180,6,5,19,13,5,0xe6e8ea,ANOD,9);
  disc(d,184,6,6,11,10,4,scarlet,ENAMEL,9);
  bevel({d*170.,-54,-27},{57,16,49},0x272833,8,ANOD,rot(0,0,-23*d));
  bevel({d*170.,-65,-27},{58,12,51},scarlet,7,ENAMEL,rot(0,0,-23*d));
  cube({d*182.,-70,25},{32,4,3},pearl,2.8,ENAMEL,rot(0,0,-23*d));
  bevel({d*93.,90,57},{54,14,19},scarlet,10,ENAMEL,rot(0,0,-23*d));
  bevel({d*78.,94,79},{28,7,7},0x201d31,5,GRILLE,rot(0,0,-23*d));
 }
 add(SHELL,{0,109,53},{71,33,48},scarlet,RACER);
 bevel({0,106,99},{36,12,7},0x161923,5,GRILLE);
}
void designF(){
 anchor({405,212,0},-4,-7);
 // Continuous stereo headband, cushioned earpads and a short boom mic.
 add(ARCH,{0,-6,-17},{164,10,24},0xb3c1e3,ANOD,6);
 add(ARCH,{0,-6,-17},{162,7,28},0x9882fe,BAND,6);
 add(ARCH,{0,-6,-17},{151,7,19},ink,STRAP,5);
 add(SHELL,{0,4,0},{153,121,112},0xc5bbeb,IRIS);
 add(SHELL,{0,1,83},{142,96,53},0x21114a,FACE);
 for(int d:{-1,1}){
  disc(d,149,13,2,75,35,15,0x271f44,STRAP,7);
  disc(d,165,13,0,77,22,10,0x7254ba,HELMET,7);
  disc(d,174,13,1,72,18,8,0xf86bff,SIGNAL,7);
  disc(d,183,13,1,68,28,13,0xa495ea,IRIS,7);
  disc(d,192,13,0,56,18,9,0x452580,ANOD,7);
  disc(d,199,13,1,39,11,5,0xce9af3,IRIS,7);
  cube({d*157.,-53,3},{17,29,30},0x6a55b8,9,ANOD,rot(0,0,-d*19));
 }
 pill({152,50,79},{135,82,124},6,0x5328aa,ANOD);
 pill({135,82,124},{95,100,141},6,0x4c3582,ANOD);
 add(SHELL,{92,100,141},{26,15,15},0x251f41,GRILLE,0,rot(0,0,-14));
 orb({76,106,154},3.5,0xe994ff,SIGNAL);
}
int main(int argc,char** argv){
 int s=argc>1?atoi(argv[1]):1, q=argc>2?atoi(argv[2]):1;
 string focus=argc>3?argv[3]:"all",codes=argc>4?argv[4]:"ABCDEF";
 auto doIt=[&](string n){return focus=="all"||focus==n;};
 void (*designs[])()={designA,designB,designC,designD,designE,designF};
 for(char c:codes){
  type=c-'A'; if(type<0||type>=6)return 2;
  if(doIt("head")){
   designs[type]();
   render("head",166,6,478,377,s,q);
   if(type==1){orbit();render("halo",264,2,278,130,s,q);}
   if(type==3){aerial();render("aerial",225,-5,95,115,s,q);}
  }
  #include "shell.inc"
 }
}
