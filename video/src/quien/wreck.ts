import { actor } from "./water";
/** 22-29 s. Bow of a huge wreck, uncovered by drifting bioluminescent lights. */
const map = /* glsl */ `
uniform vec3 uPos; uniform vec3 uTurn; uniform vec4 uLamp[6]; uniform float uSeen;
vec3 local(vec3 p){ p-=uPos; p.xz=rot(uTurn.y)*p.xz; p.xy=rot(uTurn.z)*p.xy; return p; }
float deck(float z){ return 1.55+.020*pow(max(0.,9.-z),1.55); }
// Half beam: sharp stem, wider towards the deck.
float beam(float z,float y){ float u=max(z+.02,0.); float full=1.-exp(-u*mix(.07,.22,smoothstep(-5.,2.,y))); return 3.4*full; }
float hullD(vec3 p){ float dk=deck(p.z)-(p.z>7.?.9*smoothstep(7.,7.15,p.z):0.); float st=-(p.z-.05*max(0.,-p.y)*.3);
  float d=max(max((abs(p.x)-beam(p.z,p.y))*.80,p.y-dk),st); return d; }
float map(vec3 w){
  vec3 p=local(w); float d=hullD(p); if(d>1.6) return d*.75;
  float dk=deck(p.z), bw=beam(p.z,p.y);
  // Rust hanging down the plates.
  float ru=n2(vec2(p.z*5.,p.y*.5))*.5+n2(vec2(p.z*13.,p.y*1.1))*.3; d-=.10*ru*smoothstep(-6.,1.4,p.y)*step(p.y,dk-.03);
  // Bulwark plate edge and rails.
  float side=abs(p.x)-bw; float z=p.z; 
  d=min(d,max(length(vec2(side+.02,p.y-dk))-.055,-z-.05));
  if(z<7.){ float r=min(length(vec2(side+.05,p.y-dk-.42))-.022,length(vec2(side+.05,p.y-dk-.22))-.015); 
    vec2 k=vec2(mod(z,.42)-.21,side+.05); float post=max(length(k)-.018,abs(p.y-dk-.2)-.23); float gone=smoothstep(.0,.1,n2(vec2(z*.9,3.))-.72); d=min(d,max(min(r,post),-z)+gone*.3); }
  // Fallen mast, hatch, winches and first deckhouse.
  d=min(d,cone(p,vec3(.25,dk+.12,4.4),vec3(-.4,4.2,15.),.16,.11));
  d=min(d,max(max(abs(p.x)-.62,abs(z-3.6)-.5),p.y-dk-.20)); d=min(d,length(vec3(abs(p.x)-.75,p.y-dk-.13,z-2.35))-.2);
  vec3 b=p-vec3(0.,dk+.35,12.8); d=min(d,max(max(abs(b.x)-2.0,abs(b.y)-1.2),abs(b.z)-2.6)-.04);
  // Anchor under the hawse hole.
  vec3 a=vec3(abs(p.x)-beam(1.5,.75)-.10,p.y-.72,z-1.5); d=min(d,min(max(length(a.xz)-.07,abs(a.y)-.34),max(abs(length(a.yz-vec2(.02,0.))-.32)-.06,max(a.y+.02,abs(a.x)-.08))));
  return d*.75;
}`;
const shade = /* glsl */ `
vec3 shade(vec3 w,vec3 rd,float t,vec3 bg){
  vec3 p=local(w), n=nor(w,.006); float dk=deck(p.z);
  float st=n2(vec2(p.z*7.,p.y*.7)), st2=n2(vec2(p.z*21.,p.y*1.6)); 
  vec3 a=mix(vec3(.20,.20,.22),vec3(.34,.19,.15),smoothstep(.35,.75,st*.65+st2*.35)); a=mix(a,vec3(.40,.38,.36),smoothstep(.55,.9,fbm(p.zy*vec2(3.,2.)+5.))*.5);
  a*=.75+.25*smoothstep(.0,.03,abs(fract(p.y*1.1)-.5)-.012);
  if(n.y>.6) a=mix(vec3(.30,.29,.25),a,.35);
  // Two rows of portholes.
  if(p.z>1.9 && p.y<dk-.2 && abs(n.y)<.6){ for(int i=0;i<2;i++){ vec2 u=vec2(mod(p.z,.72)-.36,p.y-(i==0?.72:-.12)-.02*p.z*0.); float r=length(u); a=mix(a,vec3(.004),smoothstep(.105,.09,r)); a+=vec3(.10,.09,.07)*smoothstep(.02,.0,abs(r-.12)); } }
  vec3 c=vec3(0.);
  for(int i=0;i<6;i++){ vec3 l=uLamp[i].xyz-w; float r2=dot(l,l); vec3 L=l/sqrt(r2); 
    vec3 k=mix(vec3(.10,.72,1.),vec3(.16,.95,.88),fract(float(i)*.37)); float wr=max(dot(n,L)*.85+.15,0.);
    c+=a*k*wr*uLamp[i].w*7./(1.+r2*1.7); c+=k*pow(max(dot(reflect(rd,n),L),0.),14.)*uLamp[i].w*.35/(1.+r2); }
  float ao=clamp(map(w+n*.3)/.22,.2,1.); c*=ao;
  // Cold rim light against the dark water.
  float fr=pow(1.-max(dot(n,-rd),0.),4.); c+=vec3(.010,.055,.085)*fr*(.5+.5*n.y)*1.6; c+=a*vec3(.012,.04,.06)*(.6+.4*n.y);
  return mix(bg,mix(vec3(.0004,.003,.006),c,exp(-t*.055)),uSeen);
}`;
const extra = /* glsl */ `
  float far_=hit?t:60.;
  for(int i=0;i<6;i++){ vec3 l=uLamp[i].xyz; vec3 k=mix(vec3(.10,.72,1.),vec3(.16,.95,.88),fract(float(i)*.37)); float b=dot(rd,l); float h=length(l-rd*b); if(b>far_+.4) continue;
    c+=k*uLamp[i].w*(.0055/(h*h+.004)*.55+.03*exp(-h*1.7)); 
    // Little jelly shape: bell and threads.
    vec3 up=vec3(0.,1.,0.); vec3 r=normalize(cross(up,rd)); vec3 d=rd*b-l; vec2 v=vec2(dot(d,r),d.y)/.16; 
    float bell=smoothstep(1.,.75,length(v*vec2(1.,1.35)))*step(-.12,v.y); float ed=smoothstep(.6,1.,length(v*vec2(1.,1.35)))*bell; 
    float th=0.; for(int j=0;j<4;j++){ float x=(float(j)-1.5)*.42; th+=smoothstep(.09,.0,abs(v.x-x-.16*sin(v.y*2.4+uT*2.+float(j)))) * smoothstep(-3.6-.4*float(j),-.4,v.y)*step(v.y,-.05); }
    c+=k*uLamp[i].w*(bell*.35+ed*1.1+th*.30); }
`;
export const WRECK = actor(map, shade, { near: 0.5, far: 34, steps: 130, snow: "vec3(.25,.6,.7)*snow(q,.16)", extra });
