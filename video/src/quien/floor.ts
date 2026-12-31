/** 46-55 s. The robot's view: a cold beam on the pale mud of the trench. World axes: y up, floor at y = 0. */
export const FLOOR = /* glsl */ `
uniform vec3 uEye, uAim, uLight, uSpot; uniform float uWide, uOn; uniform mat3 uCam; uniform float uFoc; uniform vec4 uShade[4];
float ground(vec2 p){ return .11*fbm(p*.9+3.)+.035*fbm(p*4.)+.012*n2(p*17.)-.06; }
float cone_(vec3 p){ vec3 v=normalize(p-uLight), a=normalize(uSpot-uLight); float c=acos(clamp(dot(v,a),-1.,1.))/uWide; return exp(-pow(c,3.2)*1.1); }
void main(){
  vec2 q=screen(); vec3 rd=uCam*normalize(vec3(q,uFoc)); vec3 c=vec3(.0004,.0014,.0026); float far_=40.;
  float t=rd.y<-.03?max(.2,(uEye.y-.10)/-rd.y):99.; bool hit=false; for(int i=0;i<90;i++){ if(t>26.) break; vec3 p=uEye+rd*t; float d=p.y-ground(p.xz); if(d<.002*t){ hit=true; break; } t+=d*.7; if(t>26.) break; }
  if(hit){ far_=t; vec3 p=uEye+rd*t; float e=.012+.003*t; float h=ground(p.xz); vec3 n=normalize(vec3(h-ground(p.xz+vec2(e,0.)),e*.8,h-ground(p.xz+vec2(0.,e))));
    vec3 l=uLight-p; float r=length(l); l/=r; vec3 a=mix(vec3(.44,.40,.33),vec3(.60,.57,.50),fbm(p.xz*3.)); a*=.72+.5*n2(p.xz*46.)*n2(p.xz*21.+4.)+.12;
    // Soft shadows of what lies on the mud.
    float sh=1.; for(int i=0;i<4;i++){ vec3 o=uShade[i].xyz-p; float b=dot(o,l); float h2=length(o-l*b); if(b>0.) sh*=1.-.80*smoothstep(uShade[i].w*1.25,uShade[i].w*.45,h2); sh*=1.-.5*smoothstep(uShade[i].w*1.5,.0,length(o.xz)); }
    c+=a*vec3(.80,.94,1.)*max(dot(n,l),0.)*cone_(p)*sh*uOn*52./(1.+r*r)*exp(-(t+r)*.085); }
  // Light caught by the water in front of the lamp.
  float s=0.; float dt=min(far_,14.)/22.; for(int i=0;i<22;i++){ vec3 p=uEye+rd*dt*(float(i)+h21(gl_FragCoord.xy+float(i))); float r=length(p-uLight); s+=cone_(p)/(1.2+r*r)*exp(-r*.1)*dt*(.6+.8*n3(p*1.4+vec3(uT*.12,0.,0.))); }
  c+=vec3(.42,.70,.85)*s*uOn*.16;
  outColor=vec4(finish(c,q),1.);
}`;
/** Specks in front of the lamp plus vignette, drawn over the bag. */
export const SPECKS = /* glsl */ `
uniform float uOn;
void main(){ vec2 q=screen(); float s=snow(q,.75)*exp(-dot(q-vec2(0.,-.1),q-vec2(0.,-.1))*1.3)*uOn; outColor=vec4(vec3(.8,.93,1.)*s,1.); }`;
/** The film of the bag: thin, creased, lit from both sides. */
export const BAG_V = `uniform float uT; out vec3 vW; out vec3 vN; out vec2 vU; void main(){ vec3 s=position; float k=uv.y*uv.y; s.x+=k*(.030*sin(uT*1.1+uv.x*3.)); s.z+=k*.035*sin(uT*.8+uv.x*4.+uv.y*3.); vec4 w=modelMatrix*vec4(s,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const BAG_F = /* glsl */ `
in vec3 vW; in vec3 vN; in vec2 vU; uniform vec3 uEye, uLight, uSpot; uniform float uWide, uOn, uOld;
float cone_(vec3 p){ vec3 v=normalize(p-uLight), a=normalize(uSpot-uLight); float c=acos(clamp(dot(v,a),-1.,1.))/uWide; return exp(-pow(c,3.2)*1.1); }
float ridge(vec2 p){ p+=.6*n2(p*.7+2.); float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*abs(2.*n2(p)-1.); p=rot(.8)*p*2.1+3.; a*=.5; } return s; }
void main(){
  float cx=abs(vU.x-.5)/.25; if(cx<1. && vU.y>.70+.09*pow(cx,4.)) discard;
  if(uOld>.5 && vW.y<.05+.07*n2(vW.xz*6.)) discard;   // sunk in the mud
  vec3 v=normalize(uEye-vW), n=normalize(vN); vec2 u=vU*vec2(7.,8.); float e=.03;
  vec3 tx=normalize(cross(n,vec3(0.,1.,.01))), ty=cross(n,tx); float h=ridge(u);
  n=normalize(n+1.5*((ridge(u+vec2(e,0.))-h)*tx+(ridge(u+vec2(0.,e))-h)*ty)/e*.16); if(dot(n,v)<0.) n=-n;
  vec3 l=uLight-vW; float r=length(l); l/=r; float d=dot(n,l), fr=pow(1.-max(dot(n,v),0.),2.2);
  vec3 a=mix(vec3(.93,.96,.98),vec3(.62,.59,.47)*(.6+.7*fbm(vU*9.)),uOld);
  float li=cone_(vW)*uOn*58./(1.+r*r)*exp(-r*.16);
  float sp=pow(max(dot(reflect(-l,n),v),0.),46.)+.4*pow(max(dot(reflect(-l,n),v),0.),12.);
  vec3 c=a*vec3(.84,.96,1.)*(pow(max(d,0.),1.6)*.66+max(-d,0.)*.30+.035)*li+sp*li*(1.-.75*uOld)*vec3(.95,1.,1.)*.75+fr*li*.22*a;
  float al=clamp(mix(.42,.86,uOld)+fr*.42+sp*.7,0.,1.); float mud=smoothstep(.16,.0,vW.y); c=mix(c,vec3(.45,.41,.34)*li*.45,mud*.45);
  if(uOld>.5){ float ho=n2(vU*13.); if(ho>.86) discard; }
  outColor=vec4(tone(c),al*smoothstep(0.,.25,uOn));
}`;
