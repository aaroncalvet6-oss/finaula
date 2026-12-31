/** Open water with nothing in it, plus the last ray of sun (uRay fades it out). */
export const OPEN = /* glsl */ `
uniform float uRay, uSnow;
void main(){ vec2 q=screen(); vec3 rd=ray(q); vec3 c=water(rd)+shafts(q)*.8;
  float x=q.x-.10+.10*(q.y-1.); float w=.03+.055*(1.-q.y)*.5; float b=exp(-pow(x/w,2.))*(.55+.45*n2(vec2(x*30.,uT*.6)))*exp(-(1.-q.y)*mix(3.2,.75,uRay));
  c+=vec3(.05,.34,.62)*b*uRay*.85;
  c+=mix(vec3(.25,.55,.65),vec3(.5,.95,1.),uRay)*snow(q,.16*uSnow); c=hem(q,c,uHem); outColor=vec4(finish(c,q),1.); }`;

/** 35-46 s. Lying on the mud of the trench, looking along the floor. Two lamps come on far away. */
export const BOTTOM = /* glsl */ `
uniform vec4 uLampA, uLampB; uniform float uSince, uGlow;
float ground(vec2 p){ return .13*fbm(p*.7+3.)+.04*fbm(p*3.)-.08; }
void main(){
  vec2 q=screen(); vec3 rd=ray(q); vec3 eye=vec3(0.,.34,0.); vec3 c=vec3(.0004,.0014,.0026); float t=rd.y<-.0075?(eye.y-.09)/-rd.y:99., far_=40.; bool hit=false;
  for(int i=0;i<170;i++){ if(t>32.) break; vec3 p=eye+rd*t; float d=p.y-ground(p.xz); if(d<.0015*t){ hit=true; break; } t+=max(d*.6,.0012*t); if(t>32.) break; }
  vec4 L[2]; L[0]=uLampA; L[1]=uLampB;
  if(hit){ far_=t; vec3 sea=c; vec3 p=eye+rd*t; float e=.01+.004*t, h=ground(p.xz); vec3 n=normalize(vec3(h-ground(p.xz+vec2(e,0.)),e,h-ground(p.xz+vec2(0.,e)))); vec3 a=vec3(.42,.38,.31)*(.7+.6*n2(p.xz*30.));
    c+=a*vec3(.010,.020,.026)*uGlow*exp(-t*.35);
    for(int i=0;i<2;i++){ vec3 l=L[i].xyz-p; float r=length(l); l/=r; c+=a*vec3(.8,.94,1.)*(max(dot(n,l),0.)*1.3+.03)*L[i].w*9./(1.+r*r*.32)*exp(-t*.05); }
    c=mix(sea,c,exp(-pow(t*.20,2.))); }
  // The mud that the landing throws up: rolls out, hangs, and settles.
  float s=uSince; if(s>0.){ float grow=1.-exp(-s*1.5), y=q.y+.42; float top=.95*grow*exp(-s*.16); 
    vec2 u=q*vec2(1.9,2.3)-vec2(0.,s*.10+grow*.7); float f=fbm(u+vec2(fbm(u*1.7+s*.12),fbm(u*1.6-s*.1))*1.1); float m=smoothstep(.24,.80,f+.42*(1.-smoothstep(-.6,top,y)))*smoothstep(top+.35,-.3,y)*exp(-s*.30);
    float back=0.; for(int i=0;i<2;i++) back+=L[i].w; c=mix(c,vec3(.20,.175,.14)*(.25+f)*(.55+back*.5),clamp(m*1.15,0.,.93)); }
  for(int i=0;i<2;i++){ vec3 l=L[i].xyz-eye; float b=dot(l,rd), h=length(l-rd*b)/b*10.; if(b>0.&&b<far_+2.) c+=vec3(.72,.9,1.)*L[i].w*(.012/(h*h+.006)+.20*exp(-h*1.1)+.10*exp(-abs(rd.y-l.y/b)*70.)*exp(-h*.45)); }
  float back=L[0].w+L[1].w; c+=vec3(.7,.9,1.)*snow(q,.05+.35*back); c=hem(q,c,uHem*back*1.4); outColor=vec4(finish(c,q),1.); }`;
