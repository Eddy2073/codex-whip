// Offline ray-marched, orthographic toy parts. Positive y is down, positive z is toward the camera.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <string>
#include <thread>
#include <atomic>
#include <algorithm>
#include <png.h>
using namespace std;
struct V {
 double x=0,y=0,z=0;
 V operator+(V a)const{return{x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return{x-a.x,y-a.y,z-a.z};}
 V operator*(double a)const{return{x*a,y*a,z*a};}
 V operator*(V a)const{return{x*a.x,y*a.y,z*a.z};}
 V operator/(V a)const{return{x/a.x,y/a.y,z/a.z};}
 double len()const{return sqrt(x*x+y*y+z*z);}
 V unit()const{return (*this)*(1/max(1.e-12,len()));}
 V ab()const{return{fabs(x),fabs(y),fabs(z)};}
};
V W{1,1,1},E{0,0,1},X{1,0,0},Y{0,1,0};
double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
double sat(double n){return clamp(n,0.,1.);}
double sq(double x){return x*x;}
double step(double a,double b,double x){double t=sat((x-a)/(b-a));return t*t*(3-2*t);}
double glint(double x,double w){return exp(-sq(x/w));}
V mix(V a,V b,double t){return a*(1-t)+b*t;}
V rgb(int c){V v{double((c>>16)&255),double((c>>8)&255),double(c&255)}; v=v*(1/255.);return v*v;}
struct Rotation {
 V a,b,c;
 V mul(V p)const{return a*p.x+b*p.y+c*p.z;}
 V inv(V p)const{return {dot(a,p),dot(b,p),dot(c,p)};}
};
Rotation rot(double x=0,double y=0,double z=0) {
 const double k=M_PI/180; x*=k;y*=k;z*=k;
 auto f=[&](V p)->V {
  p={p.x,p.y*cos(x)-p.z*sin(x),p.y*sin(x)+p.z*cos(x)};
  p={p.x*cos(y)+p.z*sin(y),p.y,-p.x*sin(y)+p.z*cos(y)};
  return {p.x*cos(z)-p.y*sin(z),p.x*sin(z)+p.y*cos(z),p.z};
 };
 return {f(X),f(Y),f(E)};
}
Rotation chain(Rotation a, Rotation b){return {a.mul(b.a),a.mul(b.b),a.mul(b.c)};}
int type=0;
enum Geo {PEDAL,TABLET,CUT,SPORT,ARCH,BALL,SHELL,SQUARED,BOX,CYLINDER,TORUS,ROD};
enum Finish {ENAMEL,SATIN,DARK,STEEL,GLASS,MINT,AMBER,SOFT,FACE,CHROME,HELMET,SOLE,DISPLAY,ANOD,SIGNAL,GRILLE,RACER,FLAT,IRIS,STRAP,BAND,BLACKCHROME,EMBOSS};
struct Solid {
 V origin,r; Rotation transform;
 Geo geo;Finish finish;V base;double rounding,small;V limit;
 V loc(V p) const {return transform.inv(p-origin);}
 double sd(V p) const {
  V v=loc(p).ab();
  if(geo==BOX && r.x>=110 && r.y>30 && origin.y>355) v.x/=1.-(loc(p).y)*.00134;
  V edge=v-r;
  double k=max(edge.x,max(edge.y,edge.z));
  if(geo==TABLET){
    double x=max(0.,v.x-r.x+r.y);
    return (sqrt(sq(x/r.y)+sq(v.y/r.y)+sq(v.z/r.z))-1.)*min(r.y,r.z);
   }
   if(geo==CUT||geo==SPORT){
    double rad=rounding;
    double k=(geo==SPORT? .42:.31)*min(r.x,r.y);
    V h=edge+W*rad;
    double a=max(max(h.x,h.y),.70710678*(h.x+h.y+k));
    if(geo==SPORT)a=max(a, (.92*h.x+.39*h.y+8.));
    double b=h.z;
    return min(0.,max(a,b))+sqrt(sq(max(0.,a))+sq(max(0.,b)))-rad;
   }
   if(geo==ARCH){
    double d=sqrt(sq(v.x)+sq(v.y))-r.x;
    double a=abs(d)-r.y+rounding,b=edge.z+rounding;
    return max(loc(p).y,min(max(a,b),0.)+sqrt(sq(max(a,0.))+sq(max(b,0.)))-rounding);
   }
   if (geo==SHELL || geo==SQUARED || geo==BALL || geo==PEDAL){
   V t=v/r;
   if(geo==BALL)return (t.len()-1)*small;
   if(geo==PEDAL)return (pow(pow(t.x,2.45)+pow(t.y,2.45)+pow(t.z,2.45),1./2.45)-1)*small;
   if(geo==SHELL)return (cbrt(t.x*t.x*t.x+t.y*t.y*t.y+t.z*t.z*t.z)-1)*small;
   return (sqrt(sqrt(sq(sq(t.x))+sq(sq(t.y))+sq(sq(t.z))))-1)*small;
  }
  if(geo==BOX){
   V e=edge+W*rounding;
   return min(k+rounding,0.)+V{max(e.x,0.),max(e.y,0.),max(e.z,0.)}.len()-rounding;
  }
  if(geo==ROD)return V{v.x,v.y,max(0.,v.z-r.z)}.len()-r.x;
  if(geo==TORUS)return sqrt(sq(sqrt(v.x*v.x+v.y*v.y)-r.x)+sq(v.z))-rounding;
  double a=sqrt(v.x*v.x+v.y*v.y)-r.x+rounding,b=edge.z+rounding;
  return min(max(a,b),0.)+sqrt(sq(max(a,0.))+sq(max(b,0.)))-rounding;
 }
};
vector<Solid> objects;
V pivot;
Rotation parent=rot();
void anchor(V center={},double x=0,double y=0,double z=0){pivot=center;parent=rot(x,y,z);}
void add(Geo g, V p, V r, int color, Finish f=ENAMEL, double rounded=0, Rotation turn=rot()){
 auto t=chain(parent,turn);
 V m=r;
 if(g==TORUS)m={r.x+rounded,r.x+rounded,rounded};
 if(g==ARCH)m={r.x+r.y,r.x+r.y,r.z};
 if(g==ROD)m.z+=r.x;
 if(g==BOX)m.x*=1.14;
 V lim=t.a.ab()*m.x+t.b.ab()*m.y+t.c.ab()*m.z+W*.05;
 objects.push_back({pivot+parent.mul(p),r,t,g,f,rgb(color),rounded,min(r.x,min(r.y,r.z)),lim});
}
void pill(V a,V b,double radius,int col,Finish f=ENAMEL){
 V d=b-a,v=d.unit(),u={v.z,0,-v.x};if(u.len()<.001)u=X;u=u.unit();
 V w={v.y*u.z-v.z*u.y,v.z*u.x-v.x*u.z,v.x*u.y-v.y*u.x};
 add(ROD,(a+b)*.5,{radius,radius,d.len()/2},col,f,0,{u,w,v});
}
void puck(V p,double radius,double length,double round,int col,Finish f=ENAMEL,Rotation turn=rot()){add(CYLINDER,p,{radius,radius,length*.5},col,f,round,turn);}
double distanceTo(V p,int* id=nullptr) {
 double m=1e7;
 for(int i=0;i<(int)objects.size();i++){
  const Solid& s=objects[i]; V edge=(p-s.origin).ab()-s.limit;
  double bound=max(edge.x,max(edge.y,edge.z));
  if(bound>m) continue;
  double d=max(bound,s.sd(p));
  if(d<m){m=d;if(id)*id=i;}
 }
 return m;
}
V key=V{-.64,-.94,.55}.unit(), bounce=V{.89,-.37,.18}.unit(),topRim=V{.37,-.65,-.76}.unit();
double ao(V p,V n){
 double f=0;
 for(double l:{2.0,6.0,15.0,35.0})f+=sat((l-distanceTo(p+n*l))/l);
 return exp(-f*.37);
}
double visibility(V p,V n,V dir){
 double t=1.5,res=1; p=p+n*.45;
 for(int i=0;i<13&&t<123;i++){
  double d=distanceTo(p+dir*t);
  res=min(res,2.2*d/t);
  if(d<.02) return 0;
  t+=max(1.4,d*1.22);
 }
 return sat(res);
}
double rect(double a,double b,double x,double y,double soft){return step(1+soft,1-soft,max(abs(a)/x,abs(b)/y));}
V shade(V p,int id){
 const Solid&o=objects[id];const V q=o.loc(p);
 auto deriv=[&](V t){return o.sd(p+t*.075)-o.sd(p-t*.075);};
 V n=V{deriv(X),deriv(Y),deriv(E)}.unit();
 V R=n*(2*dot(E,n))-E;
 double view=sat(n.z),fr=pow(1-view,3.),shadeUp=sat(.5-.5*n.y);
 V b=o.base;
 double occ=ao(p,n);
 double lit=sat(dot(key,n));
 double vis=lit>0?visibility(p,n,key):1.;
 double k=lit*(.1+.9*vis);
 double fill=sat(dot(bounce,n));
 double rim=sat(dot(topRim,n));
 V env=mix(V{.205,.244,.342},V{.62,.65,.73},shadeUp);
 V light=env+V{.93,.89,.84}*k+V{.23,.34,.59}*fill+V{.54,.73,1.05}*rim;
 V res=b*light*occ;
 double a=dot(R,V{-.62,-.65,.44}.unit());
 double h=dot(R,V{.76,-.53,.33}.unit());
 double roll=n.x*.26+n.y;
 double spec=pow(sat(a),28.)*.68+pow(sat(h),34.)*.58+pow(sat(dot(R,V{.75,.38,-.51}.unit())),42.)*.19;
 double st=rect(R.x+.58, R.y+.61+R.x*.16,.28,.107,.24)*step(-.04,.42,R.z);
 double edge=rect(R.x-.88,R.y+.14,.072,.43,.32)*step(-.44,.22,R.z);
 double gloss=.25;
 switch(o.finish){
 case SATIN: gloss=.11;break;
 case SOFT:gloss=.046;break;
 case STEEL:res=res*1.24+V{.2,.26,.33}*(.33*step(.64,.9,-R.y)+.5*glint(R.y+.12,.12)+.38*glint(R.y-.8,.2))*occ;gloss=.5;break;
 case DARK:gloss=.075;break;
 case CHROME:res=(b*mix(V{.2,.29,.55},V{.88,.92,1},step(.6,.85,abs(R.y)))+W*glint(R.y+.06,.16)*.34)*occ;gloss=.8;break;
 case MINT: return b*(.52+.38*view)+W*(st*.4+fr*.16);
 case AMBER: res=b*(.57+k*.6+view*.06)+V{1,.38,.04}*(step(.45,.92,n.y)*.76);gloss=1.13;break;
 case HELMET:case RACER:{
  gloss=.33;
  if(o.finish==RACER){
    double x=abs(q.x);double cut=step(20,19.,x)+step(24.,25.,x)*step(29,28,x);
    res=mix(res,rgb(0xf0f6ff)*light*occ,cut);
    if(q.y>1.)res=mix(res,rgb(0x181d2e)*light*occ,step(33.,34.,q.y)*step(62.,61.,q.y));
    gloss=.57;
  }
  double seam=glint(q.z+5,1.7);
  res=res*(1-.44*seam)+V{.025,.036,.052}*step(.4,1.,n.y);
  break;
 }
 case SOLE:gloss=.07;break;
 case SIGNAL: return b*(.86+.35*view+.24*k)+W*(.21*st+.115*fr);
 case GRILLE: {
   double d=hypot(remainder(q.y,5.2),remainder(q.x+(int(round(q.y/5.2))%2)*2.6,5.2));
   res=res*(.27+.73*step(1.3,1.82,d));gloss=.04;break;
 }
 case BAND:{
   double d=abs(q.z);
   res=mix(res,rgb(0x9d6df3)*light*occ,step(17.,18.,d)*step(21.,20.,d));
   gloss=.3;break;
 }
 case IRIS: {
   double hue=.5+.5*sin(4*n.y+2.6*n.x+.94);
   res=mix(rgb(0x8478f2),rgb(0xcafcff),hue)*light*occ+V{.56,.27,.14}*(.5+.5*cos(2*n.x-5*n.y+.3))*occ;
   gloss=.5; break;
 }
 case ANOD:case BLACKCHROME:{
   double metallic=.13+.37*shadeUp+.46*pow(sat(-R.y),3.)+1.28*glint(R.y+.24,.13)+.68*glint(R.y-.79,.29);
   double small=.3*glint(R.x+.83,.08)*step(.06,.51,R.z);
   res=(b*(metallic*1.31+.27*k+.12*fill)+V{.53,.69,1.}*(small+.24*pow(1-view,2.)))*occ;
   if(o.finish==BLACKCHROME)res=res*.45;
   gloss=o.finish==BLACKCHROME?.44:.21;break;
 }
 case STRAP: {
   gloss=.026;double f=.5+.5*cos(2.4*q.y+2.*q.x)*sin(2.4*q.y-2.*q.x);
   res=res*(.7+.3*f);break;
 }
 case DISPLAY: {
  gloss=.17;res=b*mix(V{1.19,1.27,1.23},V{.62,.68,.78},sat(q.y/115+.56))+V{.034,.04,.054}*step(15,-58,q.y)*step(0,-87,q.x);if(view<.98)res=res*(.64+.53*shadeUp);break;
 }
 case FLAT: case FACE:{
  // Optically curved visor with a chrome inner trim and a deep blue reflective substrate.
  double u=q.x/o.r.x,v=q.y/o.r.y,w=q.z/o.r.z;
  if(o.finish==FLAT){
   double x=abs(q.x)-o.r.x,y=abs(q.y)-o.r.y;
   double inset=-(o.geo==CUT ? max(max(x,y),(x+y+.31*min(o.r.x,o.r.y))*.7071):max(x,y));
   w=.45+.55*step(0,33,inset);
  }
  if (w<.295){gloss=.45;res=V{.008,.017,.042}*occ+V{.015,.056,.175}*step(.20,.32,w);break;}
  if(w<.432){
   double l=.6+.4*sin(w*46.);
   res=(V{.055,.142,.285}+V{.48,.69,.92}*(l*.76))*occ*(.42+.58*shadeUp);gloss=.55;break;
  }
  if(w<.491){res=V{.005,.011,.028}*occ;gloss=.05;break;}
  const double m=max(0.,1.-w);
  V tint[]={V{.24,.69,1},V{.12,.78,1},V{1,.36,.054},V{.19,1,.51},V{.21,.73,1},V{.66,.37,1}};
  V accent=tint[type];
  V glass=mix(rgb(0x030711),rgb(0x141d32),step(.35,-1,v));
  if(type==3)glass=mix(rgb(0x071417),rgb(0x1a352f),step(.87,-1,v));
  if(type==2)glass=mix(rgb(0x07070e),rgb(0x231d22),step(.9,-1,v));
  if(type==5)glass=mix(rgb(0x0b0617),rgb(0x26194a),step(.78,-1,v));
  glass=glass+accent*.19*(.64*step(.09,.95,v)*(.66+.34*sq(u)));
  glass=glass+accent*.16*(.39*step(.51,.95,abs(u)));
  glass=glass+accent*.6*(.31*glint(w-.559,.044)*(.3+.7*abs(v)));
  glass=glass+accent*.26*glint(w-.518,.025)*step(.26,.97,v);
  glass=glass+accent*.23*glint(w-.63,.085)*step(.56,.96,v);
  double slope=v+.83-.26*sq(u)+.105*u;
  glass=glass+V{.115,.169,.24}*step(.37,-.1,slope)*(.83-.42*u)*step(.51,.78,w);
  glass=glass+V{.48,.66,.9}*glint(slope+.004,.037)*step(-.13,-.62,u)*step(.55,.71,w);
  glass=glass+V{.16,.23,.43}*glint(w-.607,.09)*step(.54,.96,u)*step(.39,-.26,v);
  double streak=glint(w-.69,.044)*step(-.24,-.69,v)*step(.2,-.7,u);
  glass=glass+V{.34,.4,.49}*(streak+.042*glint(u+.1+.32*v,.147)*step(.09,-.42,v));
  glass=glass+V{.32,.50,.82}*glint(w-.65,.019)*step(.6,.98,u)*step(.13,-.4,v);
  glass=glass+V{.37,.55,.78}*glint(w-.58,.014)*step(-.4,-.66,u)*step(-.22,-.8,v);
  glass=glass+V{.21,.56,.79}*glint(w-.593,.023)*step(.45,.97,v)*step(.32,.83,u);
  if(type==3)glass=glass*(.94+.06*cos(2.3*q.y));
  glass=glass+accent*.012*step(.04,.92,v);
  if(type==2)glass=mix(glass,rgb(0x0c101d),.48*step(-.15,.86,v));
  return glass;
 }
 default:break;
 }
 res=res+W*(gloss*(spec*.48+st*.69+edge*.51))*occ+
 V{.72,.88,1.}*(fr*(.065+gloss*.35)*(.53+shadeUp*.47))*occ+
 V{.43,.64,1.}*(pow(sat(-n.y*.76+n.x*.64),6)*.4*gloss);
 return res;
}
struct Sample{V color;double alpha;};
Sample cast(double x,double y){
 V p{x,y,245};
 int id=-1;
 for(int i=0;i<310&&p.z> -195;i++){
  double d=distanceTo(p,&id);
  if(d<.012)return{shade(p,id),1};
  p.z-=max(.025,d);
 }
 return {{},0};
}
double channel(double x){
 if(x>.82)x=.82+.18*(1-exp(-5.05*(x-.82)));
 return sqrt(sat(x));
}
void render(string name,int x0,int y0,int width,int height,int scale,int ss=1){
 const int w=width*scale,h=height*scale;
 vector<unsigned char> px(w*h*4);
 atomic<int> row{0};vector<thread> threads;
 for(int i=0;i<8;i++)threads.emplace_back([&]{
  for(;;){
   int y=row++;if(y>=h)return;
   for(int x=0;x<w;x++){
    V rgb{};double a=0;
    for(int sy=0;sy<ss;sy++)for(int sx=0;sx<ss;sx++){
     auto t=cast(x0+(x+(sx+.5)/ss)/scale,y0+(y+(sy+.5)/ss)/scale);
     rgb=rgb+t.color;a+=t.alpha;
    }
    if(a>0){
     rgb=rgb*(1/a);
     unsigned char* b=&px[4*(x+w*y)];
     b[0]=round(channel(rgb.x)*255);b[1]=round(channel(rgb.y)*255);b[2]=round(channel(rgb.z)*255);b[3]=round(a/(ss*ss)*255);
    }
   }
  }
 });
 for(auto& t:threads)t.join();
 png_image im{}; im.version=PNG_IMAGE_VERSION; im.width=w; im.height=h; im.format=PNG_FORMAT_RGBA;
 string output="art/"+string(1,'A'+type)+"-"+name+".png";
 if(!png_image_write_to_file(&im,output.c_str(),0,px.data(),0,nullptr)){fprintf(stderr,"error: %s\n",im.message);exit(1);}
 printf("%c-%s %d %d %d %d\n",65+type,name.c_str(),x0,y0,width,height);fflush(stdout);
 objects.clear();anchor();
}

#include "lineup.inc"
