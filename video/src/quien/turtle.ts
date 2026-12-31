import { actor } from "./water";
/** 4-10 s. Green sea turtle swimming towards the camera with its beak open. */
const map = /* glsl */ `
uniform vec3 uPos; uniform vec3 uTurn; uniform float uJaw;
vec3 local(vec3 p){ p-=uPos; p.xz=rot(uTurn.y)*p.xz; p.yz=rot(uTurn.x)*p.yz; p.xy=rot(uTurn.z)*p.xy; return p; }
float flap(float s){ return .5*sin(uT*2.1)+.12*s; }
float gM;
float shellD(vec3 p){ float d=ell(p-vec3(0.,.02,-.1),vec3(.80,.40,1.04)); d=smax(d,-(p.y+.10+.05*p.z*p.z),.12);
  float rimm=ell(p-vec3(0.,-.09,-.1),vec3(.90,.075,1.13)); return smin(d,rimm,.09); }
float headD(vec3 p,out float mouth){
  vec3 h=p-vec3(0.,.09,1.40);
  float sk=ell(h-vec3(0.,.03,.0),vec3(.205,.195,.27)); sk=smin(sk,ell(h-vec3(0.,.015,.20),vec3(.115,.115,.16)),.10);
  // Brow over each eye and hooked upper beak.
  vec3 m=vec3(abs(h.x),h.yz); sk=smin(sk,ell(m-vec3(.115,.115,.10),vec3(.075,.04,.11)),.05);
  sk=smin(sk,cone(h,vec3(0.,.0,.30),vec3(0.,-.075,.345),.040,.012),.05);
  float a=uJaw; vec3 g=h-vec3(0.,-.035,.02); 
  float up=dot(g,normalize(vec3(0.,1.,-.10))), lo=dot(g,normalize(vec3(0.,-cos(a),-sin(a)))); 
  float wedge=max(max(up,lo),-g.z+.06); sk=smax(sk,-wedge,.03);
  sk=max(sk,-max(g.y-.0,-1.)*0.+sk);
  vec3 j=g; j.yz=rot(a)*j.yz; float jaw=ell(j-vec3(0.,-.045,.13),vec3(.125,.055,.20)); jaw=smax(jaw,j.y+.012,.03);
  jaw=smin(jaw,ell(j-vec3(0.,-.06,-.02),vec3(.14,.09,.13)),.06);
  float tongue=ell(j-vec3(0.,-.03,.10),vec3(.06,.03,.12));
  mouth=min(tongue, 1.); return smin(min(sk,tongue),jaw,.02);
}
float flipD(vec3 p){
  float s=sign(p.x); vec3 m=vec3(abs(p.x),p.yz)-vec3(.56,-.03,.58); 
  float f=flap(s); m.xy=rot(f*(.55+.45*smoothstep(0.,1.2,m.x)))*m.xy; m.y+=.10*m.x*m.x*sin(uT*2.1-1.);
  vec3 k=m*vec3(1.,3.6,1.); 
  float d=cone(k,vec3(-.1,0.,-.02),vec3(.56,0.,.12),.17,.19); d=smin(d,cone(k,vec3(.56,0.,.12),vec3(1.5,0.,-.62),.19,.045),.16);
  return d*.36;
}
float hindD(vec3 p){ vec3 m=vec3(abs(p.x),p.yz)-vec3(.42,-.08,-.88); m.xy=rot(.2*sin(uT*1.7+p.x))*m.xy; vec3 k=m*vec3(1.,3.,1.);
  return cone(k,vec3(0.),vec3(.36,0.,-.50),.13,.16)*.4; }
float map(vec3 w){
  vec3 p=local(w); float b=length(p)-2.4; if(b>.3) return b;
  float mo, d=shellD(p); float body=ell(p-vec3(0.,-.10,-.05),vec3(.66,.20,.92)); d=min(d,body);
  float hd=headD(p,mo); float neck=cone(p,vec3(0.,-.04,.72),vec3(0.,.07,1.28),.235,.155); neck+=.008*sin(p.z*46.);
  hd=smin(hd,neck,.09); vec3 e=vec3(abs(p.x),p.yz)-vec3(.172,.140,1.50); float eye=length(e)-.056;
  return min(min(min(d,eye),smin(hd,flipD(p),.12)),hindD(p));
}`;
const shade = /* glsl */ `
vec3 cell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+7.))*.7+.15; float d=length(g+o-f); if(d<a){b=a;a=d;id=h21(i+g+3.);} else b=min(b,d);} return vec3(a,b-a,id); }
vec3 shade(vec3 w,vec3 rd,float t,vec3 bg){
  vec3 p=local(w), n=nor(w,.0025), a; float gloss=.15, mo;
  float dS=min(shellD(p),ell(p-vec3(0.,-.10,-.05),vec3(.66,.20,.92))), dH=headD(p,mo);
  vec3 e=vec3(abs(p.x),p.yz)-vec3(.172,.140,1.50); float dE=length(e)-.056;
  vec3 skin; { vec2 u=p.z>.9?vec2(atan(p.x,p.y-.05)*1.5,p.z*7.):p.xz*vec2(8.,8.); vec3 k=cell(u); 
    skin=mix(vec3(.72,.66,.42),mix(vec3(.10,.12,.07),vec3(.20,.19,.10),k.z),smoothstep(.03,.13,k.y)); 
    skin=mix(skin,vec3(.70,.66,.46),smoothstep(.05,-.10,p.y-.02-(p.z>.9?0.:.02))*.75); }
  if(dE<.004){ a=vec3(.012); gloss=1.6; }
  else if(dS<.006 && p.z<1.05){
    if(p.y>-.10){ vec2 u=vec2(p.x*2.9,p.z*2.5+.3); u.x+=.5*mod(floor(u.y),2.); vec3 k=cell(p.xz*vec2(2.7,2.3)+3.); 
      float ray_=.5+.5*sin(atan(fract(k.z*9.)-.5+p.x*3.,p.z*3.)*26.+k.z*20.); 
      a=mix(vec3(.10,.055,.022),vec3(.34,.20,.075),ray_*.6+.3*fbm(p.xz*9.)); a=mix(vec3(.50,.42,.22),a,smoothstep(.015,.07,k.y)); gloss=.5; }
    else a=mix(vec3(.80,.74,.50),vec3(.62,.56,.34),fbm(p.xz*5.));
  } else { a=skin;
    vec3 g=p-vec3(0.,.055,1.42); if(length(p.xy-vec2(0.,.03))<.13 && p.z>1.44 && abs(g.y+.05)<.13 && dH<.01){ float in_=smoothstep(.0,.05,-n.y*0.+(.10-abs(p.x))) * smoothstep(1.70,1.60,p.z)*step(.2,abs(n.y)); a=mix(a,vec3(.42,.12,.10),in_*.9*step(n.y*sign(-g.y+.0),1.)*step(p.y,.07)); }
  }
  vec3 L=normalize(vec3(.25,1.,-.25)); float dif=max(dot(n,L),0.), sky_=.5+.5*n.y, fr=pow(1.-max(dot(n,-rd),0.),3.);
  float ca=pow(1.-abs(2.*n2(w.xz*3.2+vec2(uT*.5,-uT*.35))-1.),5.)+pow(1.-abs(2.*n2(w.xz*4.7-uT*.4)-1.),6.);
  vec3 light=vec3(.75,1.25,1.2)*dif*(1.1+1.5*ca)+vec3(.09,.42,.55)*sky_*.9+vec3(.03,.16,.22);
  light*=.72; light+=vec3(.45,.55,.50)*max(dot(n,normalize(vec3(-.35,.15,-1.))),0.)*.55;
  float ao=clamp(map(w+n*.12)/.12,.25,1.);
  vec3 c=a*light*ao; c+=vec3(.45,1.0,1.05)*fr*smoothstep(-.3,.7,n.y)*.75;
  c+=pow(max(dot(reflect(rd,n),L),0.),40.)*gloss*vec3(.9,1.1,1.1); if(dE<.004) c+=smoothstep(.93,.99,dot(reflect(rd,n),normalize(vec3(.3,.9,-.5))))*1.5;
  return mix(bg,c,exp(-max(t-2.6,0.)*.085));
}`;
export const TURTLE = actor(map, shade, { near: 1.2, far: 30, steps: 110, snow: "vec3(.5,.95,1.)*snow(q,.35)" });
