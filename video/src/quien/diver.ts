import { actor } from "./water";
/** 9-17 s. Technical diver holding a rope, torch in hand. Local axes: y up, z the way they face. */
const map = /* glsl */ `
uniform vec3 uPos; uniform vec3 uTurn; uniform vec3 uTorch, uBeam;
vec3 local(vec3 p){ p-=uPos; p.xz=rot(uTurn.y)*p.xz; p.xy=rot(uTurn.z)*p.xy; return p; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float ropeD(vec3 p){ return length(p.xz-vec2(.30,.50)-.012*sin(p.y*.8+uT))-.013-.003*sin(p.y*60.+atan(p.x-.3,p.z-.5)*2.); }
float skinD(vec3 p){
  float d=ell(p-vec3(0.,.57,.05),vec3(.125,.150,.140)); d=smin(d,cone(p,vec3(0.,.36,.0),vec3(0.,.50,.03),.085,.08),.05);
  d=smin(d,cone(p*vec3(.82,1.,1.),vec3(0.,.22,0.),vec3(0.,-.28,.0),.185,.145),.08); d=smin(d,cone(p,vec3(-.2,.30,0.),vec3(.2,.30,0.),.09,.09),.07);
  d=smin(d,min(cone(p,vec3(.22,.30,0.),vec3(.40,.40,.24),.075,.062),cone(p,vec3(.40,.40,.24),vec3(.31,.60,.47),.060,.045)),.05);
  d=smin(d,min(cone(p,vec3(-.22,.30,0.),vec3(-.42,.06,.10),.075,.062),cone(p,vec3(-.42,.06,.10),vec3(-.35,.10,.42),.060,.045)),.05);
  for(int i=0;i<2;i++){ float s=i==0?1.:-1.; float k=.13*sin(uT*1.8+float(i)*3.1); vec3 kn=vec3(.12*s,-.72,.10+k*.6), an=vec3(.13*s,-1.12,-.10+k*1.5);
    d=smin(d,cone(p,vec3(.10*s,-.32,0.),kn,.115,.082),.07); d=smin(d,cone(p,kn,an,.080,.055),.04);
    vec3 f=p-an; f.yz=rot(-.35-k*1.2)*f.yz; float w=.075+.10*smoothstep(0.,-.55,f.y); d=min(d,box(f-vec3(0.,-.30,.02),vec3(w,.30,.016),.012)); }
  return d; }
float gearD(vec3 p){ vec3 m=vec3(abs(p.x),p.yz);
  float d=cone(m,vec3(.115,.32,-.24),vec3(.115,-.24,-.24),.105,.105); d=min(d,cone(m,vec3(.115,.40,-.24),vec3(.115,.47,-.24),.04,.03));
  vec3 a=m-vec3(.31,-.12,-.03); a.yz=rot(.12)*a.yz; d=min(d,cone(a,vec3(0.,.24,0.),vec3(0.,-.24,0.),.078,.078)); d=min(d,cone(a,vec3(0.,.33,0.),vec3(0.,.38,0.),.03,.025));
  d=min(d,box(p-vec3(0.,.50,.17),vec3(.055,.045,.05),.025));                                   // regulator
  d=min(d,length(vec2(length((p-vec3(.10,.44,.06)).xz)-.13,p.y-.46+.10*p.x))-.016);             // hose
  d=min(d,cone(p,vec3(-.35,.10,.40),vec3(-.35,.095,.60),.038,.050)); return d; }
float maskD(vec3 p){ return box(p-vec3(0.,.605,.155),vec3(.092,.050,.04),.03); }
float map(vec3 w){ vec3 p=local(w); float r=ropeD(p); float b=max(length(p.xz)-.75,abs(p.y+.45)-1.5); if(b>.25) return min(b,r); return min(r,min(min(skinD(p),gearD(p)),maskD(p))); }`;
const shade = /* glsl */ `
vec3 shade(vec3 w,vec3 rd,float t,vec3 bg){
  vec3 p=local(w), n=nor(w,.002); float r=ropeD(p), g=gearD(p), m=maskD(p), s=skinD(p); vec3 a=vec3(.030,.034,.040); float gl=.25;
  if(r<.004){ a=vec3(.62,.60,.50)*(.7+.3*sin(p.y*60.+p.x*30.)); }
  else if(m<.004){ a=vec3(.02,.05,.06); gl=2.2; }
  else if(g<s){ a=mix(vec3(.30,.33,.35),vec3(.62,.50,.10),step(.27,abs(p.x))*step(p.z,.1)); if(p.z>.3) a=vec3(.08); gl=.8; a*=.8+.3*n2(p.xy*14.); }
  else { a*=.8+.6*n2(p.xy*30.); a=mix(a,vec3(.45,.08,.04),smoothstep(.012,.006,abs(abs(p.x)-.16-.05*p.y))*step(-.3,p.y)*step(p.y,.3)*step(0.,p.z)); if(p.y<-1.1) a=vec3(.05,.06,.07); }
  vec3 L=normalize(vec3(.2,1.,-.15)); float dif=max(dot(n,L),0.), fr=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 c=a*(vec3(.12,.55,.85)*dif*1.5+vec3(.02,.10,.17)*(1.+n.y)); c+=vec3(.05,.33,.55)*fr*(.35+.65*smoothstep(-.4,.8,n.y))*1.1;
  c+=pow(max(dot(reflect(rd,n),L),0.),24.)*gl*vec3(.12,.45,.65);
  vec3 l=uTorch-w; float d2=dot(l,l); c+=a*vec3(1.,.93,.78)*max(dot(n,normalize(l)),0.)*.16/(.04+d2)*(.3+max(0.,dot(normalize(-l),uBeam))*3.);
  return mix(bg,c,exp(-max(t-2.,0.)*.10)); }`;
const extra = /* glsl */ `
  float lim=hit?t:14.; float s=0.; float dt=min(lim,9.)/26.;
  for(int i=0;i<26;i++){ vec3 p=rd*dt*(float(i)+h21(gl_FragCoord.xy+float(i)))-uTorch; float b=dot(p,uBeam), r=length(p); float an=length(p-uBeam*b)/max(b,.02); if(b>0.) s+=exp(-an*an*32.)/(.12+r*r)*exp(-r*.35)*dt; }
  c+=vec3(1.,.95,.82)*s*.085; { float b=dot(rd,uTorch); float h=length(uTorch-rd*b); if(b<lim+.12) c+=vec3(1.,.95,.84)*(.0011/(h*h+.0011)*1.1+.05*exp(-h*5.)); }
  // Bubbles from the regulator, climbing past the head.
  { vec3 o=uPos+vec3(0.,.55,-.2); vec2 e=o.xy/o.z*1.9; vec2 v=q-e; if(v.y>0.&&o.z>0.){ for(int i=0;i<3;i++){ float f=float(i); vec2 u=vec2(v.x+.03*sin(v.y*9.+uT*2.+f*2.)*(.3+v.y),v.y-uT*(.42+.1*f))*mix(16.,26.,f/2.); vec2 id=floor(u); float k=h21(id+f*9.); float col=exp(-pow(v.x/(.05+.10*v.y),2.)); vec2 w=u-id-.5-.25*(vec2(h21(id+4.),h21(id+8.))-.5); float r=(.10+.25*k); float d=length(w)/r; if(k<.55*col&&d<1.) c+=vec3(.12,.45,.62)*(pow(d,3.)*.9+.12+smoothstep(.4,.0,length(w/r-vec2(.2,.4))))*exp(-v.y*.8); } } }
`;
export const DIVER = actor(map, shade, { near: 0.8, far: 16, steps: 120, snow: "vec3(.3,.65,.85)*snow(q,.30)", extra });
