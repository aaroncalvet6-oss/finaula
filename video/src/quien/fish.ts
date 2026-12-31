import { actor } from "./water";
/** 29-35 s. Hadal snailfish: small, pale, no scales, see-through fins. */
const map = /* glsl */ `
uniform vec3 uPos; uniform vec3 uTurn; uniform vec2 uLook; uniform float uSeen;
vec3 local(vec3 p){ p-=uPos; p.xz=rot(uTurn.y)*p.xz; p.yz=rot(uTurn.x)*p.yz; p.xy=rot(uTurn.z)*p.xy; 
  float b=max(0.,.25-p.z); p.x+=.105*b*sin(b*2.1-uT*3.4)+.10*b*b*sin(uT*.6+.5); return p; }
float bodyD(vec3 p){
  float d=ell(p-vec3(0.,.02,.20),vec3(.33,.30,.44)); d=smin(d,ell(p-vec3(0.,-.03,.52),vec3(.235,.17,.19)),.16);
  d=smin(d,ell(p-vec3(0.,-.09,-.10),vec3(.27,.26,.50)),.2);
  vec3 k=p*vec3(1.5,1.,1.); d=smin(d,cone(k,vec3(0.,0.,-.2),vec3(0.,.03,-1.75),.25,.03)*.8,.22);
  // Mouth: a soft crease that turns slightly down.
  float mx=abs(p.x); float my=-.115-.35*mx*mx; d+=.022*exp(-pow((p.y-my)/.014,2.))*smoothstep(.2,.13,mx)*smoothstep(.45,.6,p.z);
  return d;
}
float finD(vec3 p){ // Long fin above and below the tail.
  float z=-p.z; float h=(.10*smoothstep(.05,.5,z)*smoothstep(2.0,1.3,z)+.07)*step(0.,1.)+.02*sin(z*26.+uT*5.); 
  float w=max(abs(p.x)-.012,max(abs(p.y-.02)-h-mix(.22,.03,smoothstep(0.,1.7,z)),max(-z,z-1.95))); return w*.7; }
float pecD(vec3 p){ vec3 m=vec3(abs(p.x),p.yz)-vec3(.27,-.10,.18); float s=sign(p.x); m.xz=rot(-.75-.28*sin(uT*2.6+s*.7))*m.xz; m.xy=rot(.35+.18*sin(uT*2.6+s))*m.xy;
  float r=length(m.xy*vec2(.95,1.15)-vec2(.20,-.03)); float d=max(abs(m.z+.05*m.x-.02*sin(m.y*34.))-.010,r-.22-.012*sin(atan(m.y,m.x)*22.)); return d*.6; }
float map(vec3 w){ vec3 p=local(w); float b=length(p-vec3(0.,0.,-.6))-1.7; if(b>.2) return b;
  vec3 e=vec3(abs(p.x),p.yz)-vec3(.205,.095,.505); return min(min(smin(bodyD(p),pecD(p),.05),finD(p)),length(e)-.047); }`;
const shade = /* glsl */ `
vec3 shade(vec3 w,vec3 rd,float t,vec3 bg){
  vec3 p=local(w), n=nor(w,.003); float dB=bodyD(p), dF=min(finD(p),pecD(p));
  vec3 e=vec3(abs(p.x),p.yz)-vec3(.205,.095,.505); float dE=length(e)-.047;
  vec3 L=normalize(vec3(-.45,.75,-.65)), R=normalize(vec3(.8,.25,.55));
  float th=clamp(bodyD(p-n*.10)/-.10,0.,1.); // Thin parts let the light through.
  vec3 a=mix(vec3(.92,.66,.63),vec3(.90,.78,.76),fbm(p.xz*4.)); a=mix(a,vec3(.72,.34,.33),smoothstep(.55,.0,length((p-vec3(0.,-.14,.02))/vec3(.8,.55,.95)))*.42*smoothstep(.1,-.15,p.y));
  a*=.90+.14*n2(p.xz*28.+p.y*20.); a=mix(a,vec3(.75,.42,.42),smoothstep(.030,.0,abs(p.y+.115+.35*p.x*p.x))*smoothstep(.2,.14,abs(p.x))*smoothstep(.5,.62,p.z)*.75);
  for(int i=0;i<4;i++){ vec3 o=vec3(abs(p.x),p.yz)-vec3(.05+.052*float(i),-.015-.035*float(i)+.02,.70-.035*float(i)*float(i)*.5); a*=1.-.55*smoothstep(.018,.008,length(o.xy)); }
  float wr=pow(max(dot(n,L)*.62+.38,0.),1.5), fr=pow(1.-max(dot(n,-rd),0.),2.6);
  vec3 c=a*(vec3(.62,.80,.95)*wr*.85+vec3(.030,.06,.085)); c+=vec3(.75,.32,.28)*(1.-th)*.16*wr+vec3(.35,.75,.95)*fr*max(dot(n,R)*.6+.4,0.)*.85;
  c+=pow(max(dot(reflect(rd,n),L),0.),34.)*vec3(.7,.85,.95)*.38;
  if(dE<.004){ vec2 v=e.xy-uLook*vec2(sign(p.x),1.); c=mix(vec3(.10,.13,.16),vec3(.002),smoothstep(.040,.034,length(v)))*(wr+.3); c+=smoothstep(.965,.99,dot(reflect(rd,n),normalize(L+vec3(0.,.2,-.4))))*1.5; }
  else { c*=mix(.45,1.,smoothstep(.0,.03,dE)); }
  if(dF<dB && dE>.004){ float rays=.5+.5*sin(p.z<.0?p.z*95.:atan(p.y+.1,abs(p.x)-.25)*40.); c=mix(bg*1.2+vec3(.010,.022,.03),c*vec3(.85,.95,1.05),.16+.26*smoothstep(.35,1.,rays)); }
  return mix(bg,c,uSeen);
}`;
export const FISH = actor(map, shade, { near: 0.8, far: 9, steps: 100, snow: "vec3(.4,.65,.75)*snow(q,.22)" });
