/** Shared GLSL: noise, water, light, particles and film grain. Camera at the origin looking along +z. */
export const BASE = /* glsl */ `
#define PI 3.14159265
uniform float uHem, uT, uD, uFall, uPitch, uRoll; uniform vec2 uRes;
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }

// The four colours of the brief, by depth: #3EC6E0, #0B5C8A, #06263F, #01060D (linear light).
vec3 hue(float d){
  vec3 a=vec3(.048,.565,.745), b=vec3(.0033,.107,.254), c=vec3(.0018,.0194,.0497), e=vec3(.0003,.0018,.004);
  vec3 k = mix(a,b,smoothstep(5.,150.,d));
  k = mix(k,c,smoothstep(130.,520.,d));
  return mix(k,e,smoothstep(420.,1000.,d));
}
float sunK(){ return 1.-smoothstep(300.,1000.,uD); }
vec3 water(vec3 rd){
  float up = rd.y;
  vec3 c = mix(hue(uD+90.+uD*.5), hue(max(0.,uD*.45-6.)), smoothstep(-.55,.75,up));
  // Slow clouds of water, so the background is never a flat gradient.
  c *= .82+.36*fbm(rd.xy*2.2+vec2(uT*.03,-uFall*.05));
  // Light spreading from the sun, straight above and slightly to the right.
  float g = max(dot(rd,normalize(vec3(.2,1.,.55))),0.);
  c += mix(vec3(.3,.95,1.),vec3(.04,.3,.55),smoothstep(0.,300.,uD))*pow(g,5.)*sunK()*mix(.85,.22,smoothstep(20.,400.,uD));
  return c;
}
vec3 shafts(vec2 q){
  float k = sunK(); if (k<=0.) return vec3(0.);
  vec2 s = q-vec2(.22,1.75); float a = atan(s.x,-s.y), r = length(s);
  float w = n2(vec2(a*9.+uT*.12,1.+uT*.1))*n2(vec2(a*23.-uT*.17,7.));
  w = smoothstep(.12,.72,w)*(.55+.45*n2(vec2(a*50.,uT*.3)));
  float fall = exp(-r*mix(.55,1.1,smoothstep(20.,500.,uD)));
  return mix(vec3(.5,1.,1.),vec3(.1,.5,.8),smoothstep(5.,250.,uD))*w*fall*k*mix(1.5,.5,smoothstep(40.,400.,uD));
}
// Marine snow: five sheets at different distances. The near ones are big, soft and fast.
float snow(vec2 q, float amount){
  float s=0.;
  for(int i=0;i<5;i++){
    float f=float(i), sc=mix(3.2,17.,f/4.), sp=mix(1.,.16,f/4.);
    vec2 p=q*sc+vec2(sin(uT*.3+f)*.25+f*7.3,-uFall*sp*sc*.35); vec2 c=floor(p); 
    float h=h21(c+f*31.); vec2 o=vec2(h21(c+3.1+f),h21(c+9.7+f))*.6+.2;
    float r=mix(.10,.05,f/4.)*(.35+h), d=length(p-c-o);
    float soft=mix(1.,.55,f/4.);
    s+=step(h,.5)*smoothstep(r,r*(1.-soft),d)*mix(.10,.55,f/4.)*(.4+.6*h11(h*91.));
  }
  return s*amount;
}
vec3 tone(vec3 c){ c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 finish(vec3 c, vec2 q){
  c *= 1.-.5*smoothstep(.55,1.25,length(q*vec2(1.15,.82)));
  c = tone(c);
  float g = h31(vec3(gl_FragCoord.xy, mod(floor(uT*30.),61.)))-.5;
  return c+g*(.028+.022*(1.-c.g));
}
// Something thin and see-through that sways in the corners. Only a hint.
vec3 hem(vec2 q, vec3 c, float on){
  if(on<=0.) return c;
  for(int i=0;i<2;i++){
    float s=i==0?1.:-1.; vec2 p=vec2(q.x*s,-q.y*(i==0?1.:-.92));
    float e=p.x*.72+p.y*.62-(i==0?.93:1.03)+.05*sin(p.y*7.+uT*1.3+s)+.028*sin(p.x*17.-uT*1.9)+.012*sin(p.y*31.+uT*2.7);
    float in_=smoothstep(0.,.012,e), line=exp(-abs(e)*110.), fold=.5+.5*sin(e*46.+3.*n2(p*5.+uT*.2));
    c = mix(c, c*1.12+luma*.02, in_*.5) + (hue(uD)*.35+.006)*on*(line*1.1+in_*fold*.3);
  }
  return c;
}
`.replace("luma*.02", "vec3(.004,.006,.007)");

export const HEAD = /* glsl */ `
vec2 screen(){ return (gl_FragCoord.xy-.5*uRes)/uRes.y*2.; }
vec3 ray(vec2 q){ vec3 r=normalize(vec3(q,1.9)); r.xy=rot(uRoll)*r.xy; r.yz=rot(uPitch)*r.yz; return r; }
`;

/** 0-4 s: through the surface. Seen from above first, then from below with bubbles. */
export const SURFACE = /* glsl */ `
uniform float uH;
float wave(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ p=rot(.9)*p; s+=a*(1.-abs(2.*n2(p+vec2(uT*.55,uT*.3)*(1.+float(i)*.35))-1.)); p*=1.95; a*=.47; } return s; }
vec3 waveN(vec2 p,float k){ float e=.03; float h=wave(p); return normalize(vec3((h-wave(p+vec2(e,0.)))*k,e*1.0,(h-wave(p+vec2(0.,e)))*k)); }
vec3 skyc(vec3 d){ float s=max(dot(d,normalize(vec3(.12,.62,.77))),0.);
  return mix(vec3(.62,.86,1.),vec3(.12,.42,.85),pow(max(d.y,0.),.6))+vec3(1.,.86,.62)*(pow(s,900.)*60.+pow(s,60.)*1.4+pow(s,8.)*.35); }
vec3 below(vec3 rd,vec2 q){
  vec3 c=water(rd); float h=max(uD,.25)*.42+.35;
  if(rd.y>.02){
    float t=h/rd.y; vec2 p=rd.xz*t; vec3 n=waveN(p*.75+3.,.16*mix(1.,.4,smoothstep(2.,14.,t)));
    vec3 r=refract(rd,-n,1.333); float fog=exp(-t*.13);
    vec3 s = dot(r,r)>.1 ? skyc(r)*vec3(.20,.62,.74) : mix(vec3(.01,.22,.36),vec3(.05,.45,.60),pow(max(0.,1.-n.y)*3.,.7));
    c=mix(c,s,fog*smoothstep(.02,.16,rd.y));
  }
  return mix(c,water(rd),smoothstep(2.6,4.1,uT));
}
// Calm sea from just above it.
vec3 above(vec3 rd){ if(rd.y>-.004) return skyc(rd)*vec3(.55,.8,.95); float t=uH/-rd.y; vec2 p=rd.xz*t; vec3 n=waveN(p*.55+3.,.075/(1.+t*.05)); vec3 r=reflect(rd,n); r.y=abs(r.y);
  float f=.03+.97*pow(1.-max(dot(n,-rd),0.),5.); vec3 deep=mix(vec3(.004,.10,.17),vec3(.02,.36,.45),pow(max(0.,1.-n.y)*7.,.8)+.25*exp(-t*.2)); return mix(mix(deep,min(skyc(r),vec3(2.2))*vec3(.55,.8,.95),f),skyc(vec3(rd.x,.02,rd.z))*vec3(.5,.78,.9),1.-exp(-t*.012)); }
vec4 bubbles(vec2 q,float amt){
  vec3 c=vec3(0.); float al=0.;
  for(int i=0;i<6;i++){
    float f=float(i), sc=mix(2.2,13.,f/5.); vec2 p=q*sc; p.y-=uT*mix(1.6,3.2,f/5.)*(1.+.2*f)+f*3.; p.x+=.16*sin(uT*3.+p.y*.8+f*2.)+f*5.1;
    vec2 id=floor(p); float h=h21(id+f*17.); if(h>.42*amt*(i<2?.55:1.)) continue;
    vec2 o=vec2(h21(id+1.7),h21(id+5.3))*.5+.25; float r=.06+.17*h11(h*77.+f); vec2 v=(p-id-o); v.y*=1.18+.1*sin(uT*9.+h*40.);
    float d=length(v)/r; if(d>1.) continue;
    float z=sqrt(1.-d*d), rim=pow(1.-z,2.2); 
    float hi=smoothstep(.34,.0,length(v/r-vec2(.32,.42)))*1.6+smoothstep(.2,.0,length(v/r-vec2(-.3,-.52)))*.5;
    float a=smoothstep(1.,.93,d); c=mix(c,vec3(.55,.95,1.)*(.10+rim*1.25)+hi,a); al=max(al,a*(.16+.84*clamp(rim*1.3+hi,0.,1.)));
  }
  return vec4(c,al);
}
void main(){
  vec2 q=screen(); vec3 rd=ray(q); vec3 c; float k=smoothstep(2.6,4.1,uT);
  if(uH>0.){ outColor=vec4(finish(above(rd),q),1.); return; }
  c=below(rd,q)*mix(.8,1.,k)+shafts(q)*mix(.35,.8,k)+vec3(.5,.95,1.)*snow(q,.35*k);
  float a=exp(-max(uT-.4,0.)*.62)*(1.-k);
  // Cloud of foam left by the splash, opening up and away.
  vec2 f=q-vec2(.05,.25+uT*.12); float cl=fbm(f*4.+vec2(0.,-uT*1.2))*1.2-length(f*vec2(.9,.75))*mix(.55,1.5,smoothstep(.4,3.,uT));
  c=mix(c,vec3(.75,1.05,1.1),clamp(smoothstep(.0,.8,cl)*a*.6+smoothstep(.75,.40,uT)*(.55+.6*fbm(q*5.+uT*3.)),0.,1.));
  vec4 b=bubbles(q,mix(.35,1.,a)); c=mix(c,b.rgb,b.a*(1.-smoothstep(3.,4.1,uT)));
  c=hem(q,c,uHem);
  outColor=vec4(finish(c,q),1.);
}`;

/** One creature or object per program: MAP returns distance, SHADE its colour. */
export const actor = (map: string, shade: string, o: { steps?: number; far: number; near: number; snow: string; extra?: string }) => /* glsl */ `
${map}
vec3 nor(vec3 p,float e){ vec2 k=vec2(1.,-1.); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
${shade}
void main(){
  vec2 q=screen(); vec3 rd=ray(q); vec3 bg=water(rd); vec3 c=bg; float t=${o.near.toFixed(2)}, edge=1e3; bool hit=false;
  for(int i=0;i<${o.steps ?? 90};i++){ float d=map(rd*t); edge=min(edge,d/t); if(d<.0012*t){ hit=true; break; } t+=d*.8; if(t>${o.far.toFixed(2)}) break; }
  if(hit) c=shade(rd*t,rd,t,bg);
  c+=shafts(q)*(hit?.10:.8);
  ${o.extra ?? ""}
  c+=${o.snow}; c=hem(q,c,uHem);
  outColor=vec4(finish(c,q),1.);
}`;
