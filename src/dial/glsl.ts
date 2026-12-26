/* The dial as one fragment shader. Lengths are in radii of the dial, angles run clockwise from noon at the top, and the
   light comes from where the sun stands on it, a little behind the hand, so the bright ray always points at the hour. */

export const MAX_ARCS = 32;
export const MAX_BEADS = 24;
export const MAX_SEGMENTS = 24;

export const VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.,1.); }`;

export const COMMON = `
precision highp float;
precision highp int;
uniform vec3 cPage,cDeep,cMid,cHi,cInk,cMetal,cHand,cAccent,cNight;
uniform float uPale,uLight,uDay,uGold,uNow,uReal,uSweep,uGleam,uHand,uBare,uBlank;
uniform vec2 uSleep,uNap,uSun;
uniform int uArcs; uniform vec4 uArc[${MAX_ARCS}]; uniform vec3 uArea[7];
uniform int uBeads; uniform vec4 uBead[${MAX_BEADS}];
uniform float uSegment[${MAX_SEGMENTS}];
uniform vec4 uSub;
uniform vec3 uNear;
uniform sampler2D uPrint;
const float PI=3.14159265,TAU=6.2831853;
float px=.005;
uint mixer(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float rnd(uint x){return float(mixer(x)>>8)/16777215.;}
float rnd2(ivec2 c){return rnd(uint(c.x+4096)*7919u+uint(c.y+4096)*104729u);}
float cov(float d){return clamp(.5-d/px,0.,1.);}
float ang(vec2 p){return atan(p.x,p.y);}
float turn(float a){return mod(a+PI,TAU)-PI;}
vec2 dir(float a){return vec2(sin(a),cos(a));}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}

float lines(float th,float n){
  float a=(th/TAU+.5)*n,i=floor(a),f=a-i; uint s=uint(n)*7919u;
  return mix(rnd(s+uint(mod(i,n))),rnd(s+uint(mod(i+1.,n))),f*f*(3.-2.*f));
}
// brushed from the centre outwards; a line thinner than a pixel is left out instead of shimmering
float fibre(float th,float r){
  float w=TAU*r/px,a=0.;
  a+=(lines(th,1500.)-.5)*.95*smoothstep(1700.,3600.,w);
  a+=(lines(th,640.)-.5)*.62*smoothstep(760.,1700.,w);
  a+=(lines(th,210.)-.5)*.20;
  return a*smoothstep(.02,.22,r)*(1.-.45*smoothstep(.9,2.2,r));
}
vec3 lacquer(float r,float th){
  vec3 c=mix(cMid,cDeep,smoothstep(.05,1.30,r));
  float k=cos(th-uLight),side=cos(th-uLight-1.15),other=cos(th-uLight+.95);
  float s=.95*pow(max(k,0.),6.)+.42*pow(max(-k,0.),9.)+.10*pow(abs(side),34.)+.08*pow(abs(other),52.);
  s*=mix(.30,1.,smoothstep(0.,.34,r))*(1.-.95*smoothstep(.34,1.52,r));
  float f=fibre(th,r);
  vec3 hi=mix(cHi,cHi*vec3(1.30,.98,.68),uGold*.55);
  c+=hi*s*mix(.46,1.,uDay)*(.40+.34*f);
  c*=1.+f*mix(.13,.045,uPale);
  return c;
}
// turned grooves throw the light across it, not along it
vec3 turned(float r,float th,float R,vec3 base,float amount){
  float s=pow(abs(sin(th-uLight)),9.);
  float g=.5+.5*sin(r/R*TAU*11.);
  float show=smoothstep(2.2,5.,R/11./px);
  return base+(cHi*.55+cMid*.5)*s*amount*mix(.45,1.,uDay)*(1.-.35*g*show)-base*.16*g*show;
}
vec3 goldstone(vec2 p,float th){
  vec3 c=cNight*(1.+.5*pow(max(cos(th-uLight),0.),3.));
  for(int k=0;k<2;k++){
    float n=k==0?46.:78.;
    vec2 g=p*n+float(k)*17.3; ivec2 i=ivec2(floor(g)); vec2 f=g-vec2(i);
    float a=rnd2(i),b=rnd2(i+37),e=rnd2(i+91);
    float d=length(f-vec2(.2+.6*b,.2+.6*e)),size=mix(.05,.17,a*a);
    float glint=pow(.5+.5*cos(uLight*(3.+6.*b)+e*TAU),3.);
    c+=mix(vec3(1.,.82,.58),vec3(.70,.86,1.),b)*smoothstep(size+px*n*.6,size*.2,d)*smoothstep(.45,.95,a)*(.10+.95*glint);
  }
  return c;
}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float box(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}

const float RM=.722,HW=.058;
vec3 arcs(vec3 c,vec2 p,float r,float th,vec2 l){
  vec2 n=p/max(r,1e-4),t=vec2(n.y,-n.x);
  for(int i=0;i<${MAX_ARCS};i++){
    if(i>=uArcs)break;
    vec4 a=uArc[i];
    float lane=floor(a.w*.1),state=a.w-lane*10.;
    float rm=lane<.5?RM:lane<1.5?RM+.0295:RM-.0295,hw=lane<.5?HW-.007:.0235;
    float w=(a.y-a.x)*.5,dt=turn(th-(a.x+a.y)*.5);
    vec2 q=vec2(dt*rm,r-rm),h=vec2(max(w*rm-.0045,.007),hw);
    float d=box(q,h,min(.016,h.x));
    if(d>.05)continue;
    float shown=smoothstep(-.02,.02,uSweep-th);
    if(shown<=0.)continue;
    vec3 e=uArea[int(a.z)];
    vec2 k=abs(q)-h; vec2 nn=k.y>k.x?n*sign(q.y):t*sign(q.x);
    float edge=1.-clamp(-d/.017,0.,1.),lit=dot(nn,l);
    float ghost=step(1.5,state)*step(state,2.5),duty=step(2.5,state)*step(state,3.5),past=step(3.5,state),done=step(.5,state)*step(state,1.5);
    // fired enamel is glass over metal: thick and bright once done, a thin tint of it while it only stands in the plan
    vec3 glass=e*(.92+.17*clamp(q.y/hw*dot(n,l)+q.x/max(w*rm,.05)*dot(t,l),-1.,1.));
    glass+=e*edge*lit*.42+vec3(1.)*pow(max(lit,0.),3.)*edge*edge*.30;
    float fill=mix(mix(.40,.95,done),.20,past);
    fill=mix(fill,.16,ghost);
    if(duty>.5){float z=(q.x+q.y)/.0125;float s=abs(fract(z)-.5)*.0125*1.42;fill=.10+.30*cov(s-.0016);}
    float inside=cov(d),wire=cov(abs(d+.0040)-.0029);
    c*=1.-.50*(1.-inside)*smoothstep(.026,0.,box(q+vec2(dot(l,t),dot(l,n))*.010,h,.016))*shown*(1.-uPale*.6);
    c=mix(c,glass,inside*fill*shown);
    vec3 rim=mix(mix(e,cMetal,.35)*(1.05+.75*lit),e*.55,past);
    float wa=mix(mix(.96,.45,past),.62,duty);
    if(ghost>.5)wa*=step(.42,fract(q.x/.026+.21))*step(k.x,k.y)+step(k.y,k.x);
    c=mix(c,rim,wire*wa*shown);
  }
  return c;
}
vec3 beads(vec3 c,vec2 p,vec2 l){
  for(int i=0;i<${MAX_BEADS};i++){
    if(i>=uBeads)break;
    vec4 b=uBead[i];
    vec2 q=p-dir(b.x)*(.6065-.036*b.w); float d=length(q);
    if(d>.06)continue;
    float shown=smoothstep(-.02,.02,uSweep-b.x);
    c*=1.-.55*smoothstep(.030,.012,length(q+l*.007))*shown*(1.-uPale*.5);
    vec3 e=uArea[int(b.z)];
    float R=.0175;
    vec2 m=q/R; float h=sqrt(max(0.,1.-dot(m,m))),lit=clamp(dot(vec3(m,h),normalize(vec3(l*.75,.75))),0.,1.);
    vec3 ball=mix(cInk,e,.25)*(.30+.72*lit)+vec3(1.)*pow(lit,26.)*.7;
    vec3 cup=mix(cDeep*.35,e*.5,.25);
    c=mix(c,mix(cup,ball,b.y),cov(d-R)*shown);
    c=mix(c,mix(e,cInk,.35)*(.75+.5*dot(q/max(d,1e-4),l)),cov(abs(d-R)-.0022)*shown);
  }
  return c;
}
vec3 well(vec3 c,vec2 q,float R,vec2 l,vec3 base){
  float r=length(q),d=r-R; if(d>.03)return c;
  vec2 n=q/max(r,1e-4); float side=dot(n,l),th=ang(q);
  vec3 w=turned(r,th,R,base,.15);
  w*=1.-.62*smoothstep(-.036,0.,d+.012*max(side,0.))*clamp(side,0.,1.);
  c=mix(c,w,cov(d));
  c=mix(c,cMetal*(.42-.55*side+.40*pow(max(-side,0.),6.)),cov(abs(d)-.0034)*.80);
  return c;
}
vec3 counter(vec3 c,vec2 q,vec2 l){
  c=well(c,q,.170,l,mix(cDeep,cMid,.30)*.82);
  float r=length(q),n=uSub.y;
  if(n<.5||r>.170)return c;
  float a=mod(ang(q),TAU)/TAU*n,i=floor(a),gap=n<1.5?0.:min(.0085,.9/n*.139);
  float edge=min(fract(a),1.-fract(a))/n*TAU*r,near=px<.0025?1.:0.;
  float d=max(abs(r-.139)-.0078,gap-edge); d=mix(d,-smin(-d,.0078-abs(r-.139),.004),near);
  float code=uSegment[int(min(i,23.))],on=floor(code*.1); vec3 e=uArea[int(code-on*10.)];
  // glass over metal again: a hollow for what is still to do, full enamel for what is done
  vec2 m=q/max(r,1e-4); float lit=dot(m,l)*sign(r-.139),deep=clamp(-d/.0078,0.,1.);
  vec3 full=e*(1.+.34*lit*(1.-deep))+vec3(1.)*pow(max(lit,0.),3.)*(1.-deep)*.22;
  vec3 hollow=mix(cInk*mix(.20,.34,uPale),e*.42,.55);
  float fill=on<.5?mix(.62,.5,near):on<1.5?1.:on<2.5?.62:.3;
  c=mix(c,on<.5||on>2.5?hollow:full,cov(d)*fill);
  c=mix(c,e*.9,cov(abs(d+.0012)-.0007)*near*step(on,.5)*.8);
  return c;
}
vec3 reserve(vec3 c,vec2 q,vec2 l){
  c=well(c,q,.170,l,mix(cDeep,cMid,.30)*.82);
  float r=length(q); if(r>.170)return c;
  float a=ang(q),span=2.30;
  float over=max(abs(a)-span,0.)*r,d=max(abs(r-.139)-.0040,over);
  c=mix(c,cInk*mix(.24,.36,uPale),cov(d)*.8);
  float to=mix(-span,span,uSub.z);
  float in1=max((a-to)*r,(-span-a)*r);
  c=mix(c,cInk,cov(max(abs(r-.139)-.0072,in1))*step(.004,uSub.z));
  float k=(a+span)/(2.*span)*7.;
  float tick=max(abs(k-floor(k+.5))/7.*2.*span*r-.0016,abs(r-.118)-.0062);
  c=mix(c,cInk*.8,cov(max(tick,over))*.7);
  vec2 m=dir(to)*.139; float dm=length(q-m);
  c=mix(c,cAccent,cov(dm-.0135)*step(.004,uSub.z));
  return c;
}
vec3 moon(vec3 c,vec2 q,vec2 l){
  float R=.170; c=well(c,q,R,l,cNight);
  float r=length(q); if(r>R)return c;
  float a=(uSub.w-.5)*2.45;
  vec2 m=q-vec2(sin(a)*.122,cos(a)*.128-.062);
  float d=length(m),MR=.066;
  vec3 sky=goldstone(q*1.35+3.,ang(q))*1.25;
  vec2 s=m/MR; float h=sqrt(max(0.,1.-dot(s,s)));
  float sea=0.; sea+=smoothstep(.42,.12,length(s-vec2(-.30,.28)))*.55; sea+=smoothstep(.34,.10,length(s-vec2(.22,.36)))*.42; sea+=smoothstep(.36,.10,length(s-vec2(-.10,-.32)))*.36; sea+=smoothstep(.20,.05,length(s-vec2(.46,-.10)))*.30;
  vec3 face=mix(vec3(.98,.93,.80),vec3(.60,.56,.47),sea)*(.42+.62*clamp(dot(vec3(s,h),normalize(vec3(l*.6,.8))),0.,1.));
  sky=mix(sky,face,cov(d-MR)); sky+=vec3(1.,.93,.76)*.10*smoothstep(.09,.0,d-MR)*(1.-cov(d-MR));
  // two hills and the ground under them hide the moon while it is new
  float hill=min(min(length(q-vec2(-.108,-.066))-.070,length(q-vec2(.108,-.066))-.070),q.y+.080);
  float in0=cov(r-R+.004);
  vec3 land=lacquer(.62,ang(q+vec2(0.,-.9)));
  float up=clamp((q.y+.066)/.07,-1.,1.);
  land*=.80+.30*up;
  sky*=1.-.55*smoothstep(.020,-.004,hill)*(1.-cov(hill));
  sky=mix(sky,land,cov(hill)); sky=mix(sky,cMetal*(.55+.5*up),cov(abs(hill)-.0026)*.9);
  return mix(c,sky,in0*(1.-smoothstep(-.012,0.,r-R)*.45));
}
float handShape(vec2 q){
  float w=q.y<.055?mix(.0085,.0255,smoothstep(-.175,.055,q.y)):q.y<.775?mix(.0255,.0068,(q.y-.055)/.72):mix(.0068,.0008,(q.y-.775)/.045);
  return max(max((abs(q.x)-w)*.97,q.y-.820),-.175-q.y);
}
vec4 hand(vec2 p,float a,vec2 l){
  vec2 u=dir(a),v=vec2(u.y,-u.x); vec2 q=vec2(dot(p,v),dot(p,u));
  float d=handShape(q); vec4 o=vec4(0.);
  if(d<.02){
    float s=sign(q.x)*dot(v,l),spine=smoothstep(.0035,0.,abs(q.x));
    vec3 m=cHand*(.30+.95*clamp(.5+.75*s,0.,1.))+vec3(1.)*spine*.16;
    m*=.90+.16*sin(q.y*9.+uLight*2.);
    vec3 tip=cAccent*(.80+.34*clamp(.5+.8*s,0.,1.));
    m=mix(m,tip,cov(.648-q.y));
    m=mix(m,cDeep*.5,cov(abs(q.y-.645)-.0025)*.8);
    o=vec4(m,cov(d));
  }
  float r=length(p),cap=r-.040;
  if(cap<.02){
    vec2 n=p/max(r,1e-4);
    vec3 m=cHand*(.46+.50*dot(n,l)*smoothstep(.012,.034,r))+cHand*.34*pow(abs(cos(ang(p)-uLight)),12.);
    m=mix(m,cHand*(.35-.35*dot(n,l)),cov(abs(r-.021)-.003));
    o=mix(o,vec4(m,1.),cov(cap));
  }
  return o;
}
// in the opening film the numerals and the batons are laid one by one around the dial; on the page all of them lie there
float laid(float place){return smoothstep(0.,.10,(1.-uBlank)*1.1-place);}
vec3 dial(vec2 p){
  float r=length(p),th=ang(p); vec2 l=dir(uLight),n=p/max(r,1e-4);
  vec3 c=lacquer(r,th),bare=c;
  if(r>1.03||uBare>.999)return c;
  float side=dot(n,l),dr=abs(r-RM)-HW;
  if(dr<.03){
    vec3 g=turned(r,th,.36,mix(cDeep,cMid,.22)*mix(.70,.86,uPale),.10);
    float a=turn(th-(uSleep.x+uSleep.y)*.5),w=(uSleep.y-uSleep.x)*.5;
    float inSleep=w>0.?cov((abs(a)-w)*r):0.;
    if(uNap.y>uNap.x){a=turn(th-(uNap.x+uNap.y)*.5);w=(uNap.y-uNap.x)*.5;inSleep=max(inSleep,cov((abs(a)-w)*r));}
    g=mix(g,goldstone(p,th),inSleep);
    float wall=r>RM?side:-side;
    g*=1.-.60*smoothstep(-.030,0.,dr)*clamp(wall,0.,1.);
    c=mix(c,g,cov(dr));
    c=mix(c,cMetal*(.34-.46*wall+.40*pow(max(-wall,0.),5.)),cov(abs(dr)-.0026)*.85);
    // each hour is marked on the ring itself, so an empty stretch can still be read
    float hq=(th/TAU+.5)*24.,hd=abs(hq-floor(hq+.5))/24.*TAU*r;
    c=mix(c,cInk,cov(max(hd-.0008,dr+.004))*.17);
  }
  c=arcs(c,p,r,th,l);
  c=beads(c,p,l);
  // the minute track: a mark every fifteen minutes, a longer one on the hour
  if(r>.93){
    float q=(th/TAU+.5)*96.,k=floor(q+.5),e=abs(q-k)/96.*TAU*r,hr=step(mod(k,4.),.5);
    float d=max(e-mix(.0019,.0032,hr),abs(r-mix(.977,.967,hr))-mix(.010,.020,hr));
    c=mix(c,cInk,cov(d)*mix(.50,.92,hr));
    // a hairline follows the daylight, from sunrise to sunset
    float mid=(uSun.x+uSun.y)*.5,half0=(uSun.y-uSun.x)*.5,dl=max((abs(turn(th-mid))-half0)*r,abs(r-.9415)-.0013);
    c=mix(c,cAccent,cov(dl)*.62);
    vec2 s=vec2(turn(th-uSun.x),turn(th-uSun.y))*r;
    c=mix(c,cAccent,cov(min(length(vec2(s.x,r-.9415)),length(vec2(s.y,r-.9415)))-.0082));
    float e2=abs(turn(th-uReal))*r,tri=max(e2-(r-.985)*.62,r-1.012);
    c=mix(c,cAccent,cov(tri)*step(.002,abs(turn(uReal-uNow))));
  }
  // polished batons, applied at the odd hours; the even ones are printed
  if(abs(r-.862)<.06){
    float q=(th/TAU+.5)*24.,k=floor((q-1.)*.5+.5)*2.+1.,da=(q-k)/24.*TAU*r,on=laid(mod(k,24.)/24.);
    vec2 t=vec2(n.y,-n.x),b=vec2(da,r-.862)/(2.3-1.3*on);
    c*=1.-.55*smoothstep(.014,-.004,box(b+vec2(dot(l,t),dot(l,n))*.011*(3.-2.*on),vec2(.0068,.027),.001))*(1.-uPale*.45)*on;
    float d=box(b,vec2(.0068,.027),.001),s=sign(b.x)*dot(t,l);
    vec3 m=cMetal*(.34+.80*clamp(.5+.8*s,0.,1.))+vec3(.35)*pow(clamp(.5+.6*s,0.,1.),6.);
    c=mix(c,m,cov(d)*on);
  }
  float ink=texture(uPrint,p/2.08+.5).r;
  c=mix(c,cInk,ink*.96*laid(mod(floor((th/TAU+.5)*12.+.5),12.)/12.));
  c=counter(c,p+vec2(.372,0.),l);
  c=reserve(c,p-vec2(.372,0.),l);
  c=moon(c,p+vec2(0.,.372),l);
  c+=cHi*uGleam*.55*pow(max(cos(th-uLight),0.),3.)*smoothstep(1.2,.2,r);
  // up close only the counter is in focus: the rest of the dial recedes into the lacquer
  c=mix(c,bare,uNear.z*smoothstep(.180,.262,length(p-uNear.xy)));
  return mix(c,bare,uBare);
}
vec3 encode(vec3 c,vec2 at){
  c=mix(c,1.-exp(-(c-.72)/.28)*.28,step(.72,c));
  c=pow(max(c,0.),vec3(1./2.2));
  return c+(rnd2(ivec2(at))-.5)/255.;
}`;

/* The eye. On a page it looks straight down and the dial lies flat on the glass; in the opening film it walks around it.
   `meet` gives the point where the ray goes through a height above the dial. */
export const EYE = `
uniform vec3 uAt; uniform vec4 uCam;
vec3 O,D,V; vec2 run; float skew,wide;
void aim(){
  vec2 q=(gl_FragCoord.xy-uAt.xy)/uAt.z; float s=sin(uCam.x),c=cos(uCam.x); mat2 yaw=rot(uCam.y);
  O=vec3(0.,-s,c)*uCam.z; D=vec3(q.x,q.y*c,q.y*s)-O; O.xy=yaw*O.xy; D.xy=yaw*D.xy;
  V=normalize(-D); run=D.xy/max(-D.z,.02); skew=length(run); wide=mix(1.,1./max(V.z,.2),.5);
}
vec2 meet(float z){float s=(z-O.z)/D.z;px=s/uAt.z*wide;return O.xy+D.xy*s;}`;

export const FLAT = `#version 300 es
${COMMON}${EYE}
out vec4 o; uniform vec2 uFade,uLift; uniform float uFlow,uRim;
void main(){
  aim(); vec2 l=dir(uLight),p=meet(uLift.x),u=dir(uNow),v=vec2(u.y,-u.x); vec3 c=cPage; float a=0.;
  if(D.z<-.02){
    float r=length(p),flow=smoothstep(1.,3.,uFlow); a=max(cov(r-1.03),smoothstep(0.,.35,uFlow-r)*step(1.001,uFlow));
    if(a>0.){
      c=dial(p);
      if(r<1.03&&uHand>.001){
        // held above the dial the hand throws its shadow further and softer
        float up=max(uLift.y-uLift.x,0.); vec2 s=p+l*(.020+up*.55);
        float dark=max(smoothstep(.024+up*.22,-.014-up*.05,handShape(vec2(dot(s,v),dot(s,u)))),smoothstep(.066+up*.2,.026,length(p+l*(.016+up*.55))))/(1.+up*2.6);
        c*=1.-.58*dark*(1.-uPale*.45)*uHand;
      }
      c*=mix(.16+.84*uCam.w,1.,flow);
      // the plate has an edge of its own until the lacquer runs over it
      vec2 n=p/max(r,1e-4); float k=dot(n,l);
      c=mix(c,cMetal*(.16+.9*pow(max(k,0.),3.)+.35*pow(max(-k,0.),8.)+uRim),smoothstep(.988,1.,r)*step(r,1.05)*(1.-smoothstep(1.,1.6,uFlow)));
      c=mix(cPage,c,mix(1.,smoothstep(uFade.x,uFade.y,gl_FragCoord.y),flow));
    }
    vec2 h=meet(uLift.y);
    if(length(h)<.9&&uHand>.001){vec4 m=hand(h,uNow,l);m.a*=uHand;c=mix(c,m.rgb*mix(.3+.7*uCam.w,1.,flow),a>0.?m.a:1.);a=max(a,m.a);}
  }
  o=vec4(encode(c,gl_FragCoord.xy),a);
}`;

/* The chronograph: one turn is an hour, the centre stays free for the digits, and a small pointer rides on the ring. */
export const CHRONO = `#version 300 es
${COMMON}
out vec4 o; uniform vec3 uAt; uniform vec2 uFade;
vec3 chrono(vec2 p){
  float r=length(p),th=ang(p); vec2 l=dir(uLight),n=p/max(r,1e-4);
  vec3 c=lacquer(r,th),bare=c;
  if(r>1.03||uBare>.999)return c;
  float side=dot(n,l),dr=abs(r-RM)-HW;
  if(dr<.03){
    vec3 g=turned(r,th,.36,mix(cDeep,cMid,.22)*mix(.70,.86,uPale),.10);
    float wall=r>RM?side:-side;
    g*=1.-.60*smoothstep(-.030,0.,dr)*clamp(wall,0.,1.);
    c=mix(c,g,cov(dr));
    c=mix(c,cMetal*(.34-.46*wall+.40*pow(max(-wall,0.),5.)),cov(abs(dr)-.0026)*.85);
    float hq=(th/TAU+.5)*12.,hd=abs(hq-floor(hq+.5))/12.*TAU*r;
    c=mix(c,cInk,cov(max(hd-.0010,dr+.004))*.22);
  }
  c=arcs(c,p,r,th,l);
  if(r>.93){
    // four marks for each minute, as on a watch that beats four times a second
    float q=(th/TAU+.5)*240.,k=floor(q+.5),e=abs(q-k)/240.*TAU*r,full=step(mod(k,4.),.5),five=step(mod(k,20.),.5);
    float d=max(e-mix(.0011,mix(.0021,.0034,five),full),abs(r-mix(.986,mix(.977,.967,five),full))-mix(.005,mix(.010,.020,five),full));
    c=mix(c,cInk,cov(d)*mix(.30,mix(.62,.95,five),full));
  }
  float ink=texture(uPrint,p/2.08+.5).r;
  c=mix(c,cInk,ink*.96);
  // the pointer: a polished wedge on the inner wall of the ring
  vec2 u=dir(uNow),v=vec2(u.y,-u.x),q=vec2(dot(p,v),dot(p,u));
  float w=max(abs(q.x)*.93+(q.y-.655)*.36,.520-q.y); w=max(w,q.y-.655);
  vec2 sq=q+vec2(dot(l,v),dot(l,u))*.014; float ws=max(max(abs(sq.x)*.93+(sq.y-.655)*.36,.520-sq.y),sq.y-.655);
  c*=1.-.5*smoothstep(.018,-.010,ws)*uHand;
  float s=sign(q.x)*dot(v,l);
  vec3 m=mix(cHand*(.34+.92*clamp(.5+.75*s,0.,1.)),cAccent*(.80+.34*clamp(.5+.8*s,0.,1.)),step(.575,q.y));
  c=mix(c,m,cov(w)*uHand);
  // the needle over the ring, thin enough to read the minute under it
  float needle=max(abs(q.x)-.0030,abs(q.y-.735)-.095);
  c=mix(c,cAccent,cov(needle)*uHand);
  c+=cHi*uGleam*.55*pow(max(cos(th-uLight),0.),3.)*smoothstep(1.2,.2,r);
  return mix(c,bare,uBare);
}
void main(){
  px=1./uAt.z; vec2 p=(gl_FragCoord.xy-uAt.xy)/uAt.z;
  vec3 c=chrono(p);
  c=mix(cPage,c,smoothstep(uFade.x,uFade.y,gl_FragCoord.y));
  o=vec4(encode(c,gl_FragCoord.xy),1.);
}`;
