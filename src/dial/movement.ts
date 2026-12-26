/* The opening film: a movement hangs in the dark, taken apart. Its layers settle one on top of the other, the dial closes
   over them, its lacquer flows out over the whole page and the hand comes down on it. The last frame is the page itself.
   Every part is a flat plate with a thickness, met by the ray where it really stands, so the eye is free to move. Each
   one has a small program of its own: together in a single one they would take seconds to compile. */
import { COMMON, EYE } from './glsl.ts';

const PLACES = `
const vec2 BAR=vec2(.34,.36),THI=vec2(-.36,.20),FOU=vec2(-.62,-.02),ESC=vec2(-.49,-.265),BAL=vec2(-.40,-.44),MOO=vec2(0.,-.372);`;

const TOOLS = `
out vec4 o;
uniform vec4 uBeat; uniform float uZ[8],uClick;
vec3 K1,K2; float lit;
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float wheel(vec2 p,float R,float n,float deep,float a,float rim,float arms,float hub){
  float r=length(p); if(r>R+.05)return r-R;
  float th=ang(p)-a,pitch=TAU*r/n,t=th/TAU*n,x=abs(t-floor(t+.5))*pitch,k=clamp((r-R+deep)/deep,0.,1.);
  float d=min(r-R+deep,max(x-pitch*mix(.31,.12,k),r-R));
  if(arms>.5){
    float s=th/TAU*arms,y=abs(s-floor(s+.5))/arms*TAU,arm=r*sin(min(y,1.57))-mix(.032,.016,r/R);
    d=max(d,-smax(smax(r-(R-deep-rim),hub-r,.020),-arm,.020));
  }
  return d;
}
float plates(vec2 p){float d=smax(length(p)-.985,.405-length(p-BAL),.03);d=smax(d,.215-length(p-THI),.03);return smax(d,.235-length(p-BAR),.03);}
/* the lamp hangs close to the work, so that no surface is lit evenly */
void lamp(vec2 p,float z){lit=uCam.w;K1=normalize(vec3(dir(uLight)*2.0-p,1.75-z*.35));K2=normalize(vec3(dir(uLight+2.6)*2.4-p,.95-z*.2));}
float glow(vec3 r,vec3 d,float w,float e){return smoothstep(w-e,w+e,dot(r,d));}
/* what a polished surface sees of the room: a long light on one side, a small one behind, and darkness between them */
vec3 polished(vec3 n,vec3 tint){
  vec3 r=reflect(-V,n); float up=.5+.5*r.z;
  return tint*(.014+.17*up*up*lit+.075*max(-r.z,0.)*lit+2.5*glow(r,K1,.89,.10)*(.35+.65*lit)+.95*glow(r,K2,.91,.06));
}
/* a brushed one spreads the same light across its lines */
vec3 brushed(vec2 t,vec3 tint,float k){
  vec3 T=vec3(t,0.); float a=dot(T,normalize(V+K1)),b=dot(T,normalize(V+K2));
  return tint*(.016+.075*lit+1.18*pow(max(1.-a*a,0.),k)*lit+.26*pow(max(1.-b*b,0.),k*1.7)*(.4+.6*lit));
}
vec3 gilt(){return vec3(1.18,.71,.25);}
vec3 steel(){return mix(cMetal,vec3(.74),.25)*mix(.95,1.7,uPale);}
vec3 jewel(vec3 c,vec2 p,float R){
  float r=length(p); if(r>R*1.8)return c;
  vec2 n=p/max(r,1e-4);
  c*=1.-.45*smoothstep(R*1.75,R*1.45,r);
  c=mix(c,polished(normalize(vec3(-n*.55*sign(r-R*1.22),1.)),gilt()),cov(r-R*1.45));
  float z=sqrt(max(0.,1.-r*r/(R*R)));
  vec3 ruby=vec3(.46,.004,.030)*(.25+1.1*pow(max(dot(-n,K1.xy)*r/R,0.),1.5)+.22*z)+vec3(1.,.5,.55)*pow(max(dot(normalize(vec3(n*r/R,z)),normalize(V+K1)),0.),70.);
  c=mix(c,ruby,cov(r-R)); return mix(c,vec3(.006),cov(r-R*.20));
}
vec3 screw(vec3 c,vec2 p,float a){
  const float R=.034; float r=length(p); if(r>R*1.5)return c;
  vec2 n=p/max(r,1e-4),u=dir(a);
  c*=1.-.5*smoothstep(R*1.4,R,r);
  vec3 blue=polished(normalize(vec3(n*.9*smoothstep(R*.66,R,r),1.)),vec3(.10,.24,.95))+vec3(.003,.012,.06);
  blue=mix(blue,vec3(.003),cov(max(abs(dot(p,vec2(u.y,-u.x)))-.0046,r-R*.86)));
  return mix(c,blue,cov(r-R));
}
/* how much of the lamp is kept away by a part above, known here only by its outline */
float under(float d,float up){float w=.012+.17*up;return 1.-.78*smoothstep(w,-w,d)/(1.+up*.9);}
float shade(vec2 p,float z){
  float s=1.; vec2 l=K1.xy/K1.z;
#if PART<1
  {float up=uZ[1]-z;vec2 q=p+l*up;s*=under(min(min(length(q-BAR)-.40,length(q-THI)-.30),length(q-ESC)-.10),up);}
#endif
#if PART<2
  {float up=uZ[2]-z;vec2 q=p+l*up;s*=under(min(min(abs(length(q)-.335)-.026,length(q)-.08),min(abs(length(q-FOU)-.225)-.018,length(q-FOU)-.05)),up);}
#endif
#if PART<3
  {float up=uZ[3]-z;s*=under(plates(p+l*up),up);}
#endif
#if PART==3
  {float up=uZ[4]-z;s*=under(abs(length(p+l*up-BAL)-.30)-.024,up);}
#endif
#if PART>2&&PART<5
  {float up=uZ[5]-z;s*=under(length(p+l*up-MOO)-.31,up);}
#endif
  {float up=uZ[6]-z;s*=under(length(p+l*up)-1.03,up);}
  return s;
}`;

/** The outline of each part, how thick it is, how wide its bevel, and the circle it fits in. */
const SHAPES = [
  'length(p)-1.', 'min(min(wheel(p-BAR,.40,84.,.020,-uBeat.x*.35,0.,0.,0.),wheel(p-THI,.30,66.,.018,-uBeat.x*2.6,.028,5.,.062)),wheel(p-ESC,.12,15.,.036,-uBeat.x*9.,.012,4.,.030))',
  'min(wheel(p,.36,76.,.020,uBeat.x,.032,5.,.080),wheel(p-FOU,.24,56.,.016,uBeat.x*4.6,.024,4.,.048))', 'plates(p)', 'balance(p-BAL)', 'wheel(p-MOO,.31,96.,.010,uBeat.x*.5,0.,0.,0.)',
];
const THICK = ['.085', '.030', '.028', '.058', '.032', '.014'], BEVEL = ['.020', '.0085', '.0085', '.016', '.0075', '.005'], ROUND = ['1.', '1.', '.9', '1.', '.80', '.70'];
const TINT = ['steel()', 'gilt()*1.1', 'gilt()*1.1', 'steel()', 'gilt()*1.15', 'gilt()'];

const FACES = [`
  // round spots brushed row over row, each one lying on the one before
  vec3 tint=mix(cMid*1.7,steel(),.17)*mix(1.,.62,uPale); const float S=.088; vec2 g=p/S;
  for(int k=0;k<3;k++){
    float row=floor(g.y)+1.-float(k),x=g.x+mod(row,2.)*.5,m=length(vec2(x-floor(x+.5),g.y-row)); vec2 v=vec2(x-floor(x+.5),g.y-row);
    if(m<.82){vec3 s=brushed(vec2(-v.y,v.x)/max(m,1e-3),tint,10.)*(.72+.36*smoothstep(.82,.55,m));c=mix(c,s,smoothstep(.82,.77,m));}
  }
  float ring=min(min(abs(length(p-BAR)-.43),abs(length(p-THI)-.33)),min(abs(length(p-FOU)-.27),abs(length(p-BAL)-.37)));
  c*=1.-.65*smoothstep(.014,.002,ring);
  c=mix(c,brushed(vec2(-n.y,n.x),tint*1.2,14.),smoothstep(.925,.930,r)); c*=1.-.6*smoothstep(.007,.001,abs(r-.927));
  c=screw(c,p-dir(.9)*.86,.4);c=screw(c,p-dir(2.75)*.86,1.9);c=screw(c,p-dir(-1.25)*.90,2.6);
  c=jewel(c,p,.036);c=jewel(c,p-ESC,.026);`, `
  bool barrel=length(p-BAR)<.41; vec2 q=barrel?p-BAR:length(p-ESC)<.125?p-ESC:p-THI; float s=length(q); vec2 m=q/max(s,1e-4),t=vec2(-m.y,m.x);
  c=brushed(t,gilt(),11.);
  if(barrel){
    // the barrel: a snailed lid with a steel ratchet wheel on it
    c*=.88+.12*sin(s*240.)*smoothstep(.004,.0015,px);
    float w=wheel(q,.225,40.,.016,uBeat.x*.35,0.,0.,0.);
    c*=1.-.55*smoothstep(.024,-.004,w+dot(m,K1.xy)*.014);
    c=mix(c,mix(polished(normalize(vec3(m*.9,1.)),steel()),brushed(t,steel(),11.),smoothstep(-.002,-.010,w)),cov(w)); c=screw(c,q,.7);
  } else {float h=s<.13&&length(p-ESC)<.125?.018:.026;c=mix(c,polished(normalize(vec3(m*.8*smoothstep(h*.5,h,s),1.)),steel()),cov(s-h));}`, `
  bool mid=length(p-FOU)>.25; vec2 q=mid?p:p-FOU; float s=length(q),h=mid?.034:.024; vec2 m=q/max(s,1e-4);
  c=brushed(vec2(-m.y,m.x),gilt(),11.); c=mix(c,polished(normalize(vec3(m*.8*smoothstep(h*.5,h,s),1.)),steel()),cov(s-h));`, `
  // each stripe is a shallow hollow left by a turning wheel
  float f=fract(p.x/.118+.5)-.5; c=brushed(normalize(vec2(f*1.7,1.)),steel(),5.)*(.88+.34*f)*(1.-.45*smoothstep(.43,.5,abs(f)));
  c=jewel(c,p,.040);c=jewel(c,p-FOU,.030);c=jewel(c,p-vec2(.10,.74),.026);c=jewel(c,p-vec2(.47,-.28),.034);
  c=screw(c,p-dir(.32)*.885,.5);c=screw(c,p-dir(1.62)*.885,2.2);c=screw(c,p-dir(2.72)*.885,1.2);c=screw(c,p-dir(-1.02)*.885,2.9);c=screw(c,p-vec2(.70,-.02),.9);`, `
  vec2 q=p-BAL; float s=length(q); vec2 m=q/max(s,1e-4); c=brushed(vec2(-m.y,m.x),gilt()*1.1,14.);
  if(s<.047){c=polished(normalize(vec3(m*.7*smoothstep(.030,.046,s),1.)),steel());c=jewel(c,q,.020);}`, `
  vec2 q=rot(-uBeat.x*.5)*(p-MOO); float s=length(q),e=min(length(q-vec2(0.,.165)),length(q+vec2(0.,.165))); vec2 m=q/max(s,1e-4);
  c=goldstone(q*1.2+5.,ang(q))*(.5+1.1*lit); c=mix(c,polished(normalize(vec3((e<.09?1.:0.)*normalize(q-vec2(0.,q.y>0.?.165:-.165))*.8*smoothstep(.0,.085,e),1.)),vec3(1.,.84,.58))+vec3(.52,.42,.27)*(.35+.65*lit)*(1.-4.*e),cov(e-.082));
  c=mix(c,brushed((p-MOO).yx*vec2(-1.,1.)/max(s,1e-4),gilt(),11.),smoothstep(.283,.287,s));`,
];
const SPRING = `
  // the hairspring breathes with the balance
  vec2 y=p-BAL; float sp=length(y),pitch=.0165*(1.+.10*uBeat.z);
  if(sp<.19&&sp>.04){float t=sp/pitch-(ang(y)-uBeat.y*.12)/TAU,b=cov(abs(fract(t)-.5)*pitch-.0022)*smoothstep(.185,.178,sp)*(1.-all);c=(c*all+(polished(normalize(vec3(y/sp*.7,1.)),vec3(.18,.34,1.))+vec3(.004,.014,.06))*b)/max(all+b,1e-4);all+=b;}`;

const part = (n: number): string => `#version 300 es
#define PART ${n}
${COMMON}${EYE}${PLACES}${TOOLS}
${n === 4 ? `float balance(vec2 q){
  float s=length(q),th=ang(q)-uBeat.y,t=th/TAU*3.,y=abs(t-floor(t+.5))/3.*TAU,u=th/TAU*12.,w=(u-floor(u+.5))/12.*TAU;
  float d=min(min(max(s*sin(min(y,1.57))-.014,s-.30),s-.046),abs(s-.300)-.019);
  return min(d,length(vec2(s*sin(w),s*cos(w)-.330))-.0135);
}` : ''}
float shape(vec2 p){return ${SHAPES[n]};}
void main(){
  aim(); vec3 c=vec3(0.); float all=0.;
  if(D.z<-.02){
    float z=uZ[PART]; vec2 p=meet(z); float r=length(p); vec2 n=p/max(r,1e-4);
    if(r<${ROUND[n]}+.03+${THICK[n]}*skew){
      lamp(p,z);
      float d=shape(p),a=cov(d),deep=0.,e=d; vec2 w=p;
      // past the edge of the face the ray goes on through the thickness and may still meet the side
      for(int k=0;k<6;k++){if(a>=1.||e<px*.35||deep>${THICK[n]})break;deep+=max(e,.0014)/max(skew,.02);w=p+run*deep;e=shape(w);}
      float b=a<1.&&e<px*1.5?clamp((${THICK[n]}-deep)/px*max(skew,.2)+.5,0.,1.)*clamp(1.5-e/px,0.,1.):0.; all=a+(1.-a)*b;
      if(all>.003){
        vec2 g=vec2(0.); if(d>-${BEVEL[n]}){float q=max(px*.7,.0025);g=vec2(shape(w+vec2(q,0.))-e,shape(w+vec2(0.,q))-e);g/=max(length(g),1e-5);}
        vec3 side=polished(vec3(g,0.),${TINT[n]}*.8)*mix(1.,.40,deep/${THICK[n]});
        if(a>0.){${FACES[n]}
          c=mix(c,polished(normalize(vec3(g*1.05,1.)),${TINT[n]})*(1.+2.*uClick),smoothstep(0.,.25,clamp(1.+d/${BEVEL[n]},0.,1.)));
        }
        c=mix(side,c,a/all)*mix(.16,1.,shade(w,z-deep));
      }
${n === 4 ? SPRING : ''}
    }
  }
${n === 0 ? `  vec2 q=(gl_FragCoord.xy-uAt.xy)/uAt.z-vec2(0.,.1);
  vec3 ground=cPage*mix(1.,mix(.30,.78,uPale),uBeat.w)+(cMid*.20+cHi*.012)*exp(-dot(q,q)*.34)*uCam.w*(1.-uPale);
  c=mix(ground,c,all); all=1.;` : ''}
  o=vec4(encode(c,gl_FragCoord.xy),all);
}`;
export const PARTS = SHAPES.map((_, n) => part(n));

/** Where everything stands at a moment of the film. */
export interface Pose {
  tilt: number; yaw: number; light: number; dark: number;
  /** From close to the wheels back to the whole movement, and from there to the place of the dial on the page. */
  back: number; land: number;
  z: number[]; click: number[];
  turned: number; balance: number; breath: number;
  flow: number; blank: number;
}
const between = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** A part lowered by hand: slow to leave, quick on the way, then set down. */
const lower = (k: number) => { const s = Math.pow(k, 1.3); return s * s * (3 - 2 * s); };

/** Above the plate, taken apart and in place: two trains of wheels, the bridge, the balance, the moon, the dial, the hand. */
const APART = [0, 0.46, 0.84, 1.30, 1.70, 2.02, 2.46, 2.92], TOGETHER = [0, 0.055, 0.088, 0.125, 0.140, 0.155, 0.180, 0.180];
const WHEN: [number, number][] = [[0, 0], [1.60, 2.10], [1.80, 2.32], [2.02, 2.60], [2.28, 2.82], [2.46, 3.00], [2.66, 3.40], [3.62, 4.20]];
/** Seconds until the last frame, which is the page. */
export const FILM_LENGTH = 4.35;

export function pose(t: number): Pose {
  const plate = mix(-1.48, -0.18, smooth(between(t, 1.5, 3.35)));
  return {
    tilt: mix(mix(1.16, 1.02, between(t, 0, 2.5)), 0, smooth(between(t, 2.45, 3.85))),
    yaw: -1.75 * Math.pow(1 - between(t, 0, 4.05), 1.9),
    light: 1 - Math.pow(1 - between(t, 0.1, 1.5), 2), dark: smooth(between(t, 0, 0.5)),
    back: smooth(between(t, 0.55, 2.05)), land: smooth(between(t, 2.45, 3.9)),
    z: APART.map((far, i) => { const [a, b] = WHEN[i] ?? [0, 0]; return plate + mix(far, TOGETHER[i] ?? 0, i ? lower(between(t, a, b)) : 1); }),
    click: WHEN.map(([, b], i) => (i && t > b ? Math.exp(-(t - b) * 6) : 0)),
    turned: 0.42 * t + 0.5 * Math.pow(between(t, 1.6, 3.2), 2), balance: Math.sin(t * 9.2) * 2.4, breath: Math.cos(t * 9.2),
    flow: t < 3.45 ? 1 : t >= FILM_LENGTH ? 99 : 1 + 3.4 * Math.pow(between(t, 3.45, 4.32), 1.7),
    blank: 1 - smooth(between(t, 3.25, 4.25)),
  };
}
