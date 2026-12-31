export const COMMON = /* glsl */ `
#define PI 3.14159265
vec3 tone(vec3 c){ c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.), vec3(1./2.2)); }
float hash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float stars(vec3 d){
  vec3 q = d*95., c = floor(q); float h = hash(c);
  if (h < .984) return 0.;
  vec3 o = vec3(hash(c+7.),hash(c+13.),hash(c+29.))*.6+.2;
  return smoothstep(.085,.0,length(q-c-o)) * (.25+1.6*pow(fract(h*917.),4.));
}
`;

/** Dusk sky for the coast scene. */
export const SKY = /* glsl */ `
vec3 sky(vec3 d){
  float e = max(d.y,0.);
  float side = .5-.5*d.x;
  vec3 low = mix(vec3(.05,.075,.12), vec3(.42,.17,.07), side*side);
  return mix(low, vec3(.006,.011,.026), pow(1.-exp(-e*7.),.8));
}
`;

/** Moon surface. p: unit direction in lunar axes (x: near side, z: north). Returns normal, albedo. */
export const LUNAR = /* glsl */ `
uniform sampler2D uMoon; uniform sampler2D uDetail; uniform float uFine;
vec4 lunar(vec3 p, float relief){
  float lat = asin(clamp(p.z,-1.,1.)), lon = atan(p.y,p.x);
  float u = lon/(2.*PI)+.5, u2 = fract(u+.5)-.5;
  vec2 uv = vec2(fwidth(u) < fwidth(u2)+.0001 ? u : u2, lat/PI+.5);
  vec3 m = texture(uMoon, uv).rgb;
  vec3 eLon = normalize(vec3(-p.y,p.x,1e-5)), eLat = cross(p,eLon);
  vec2 s = (m.rg*2.-1.);
  vec3 g = (s.x*eLon + s.y*eLat)*1.5;
  float alb = m.b;
  vec3 w = pow(abs(p),vec3(6.)); w /= w.x+w.y+w.z;
  for (int i=0;i<2;i++){
    float k = i==0 ? 3.7 : 12.3, a = (i==0 ? .5 : .42)*uFine;
    vec3 X = texture(uDetail,p.yz*k).rgb-.5, Y = texture(uDetail,p.xz*k+.3).rgb-.5, Z = texture(uDetail,p.xy*k+.6).rgb-.5;
    g += a*2.*(w.x*vec3(0.,X.r,X.g)+w.y*vec3(Y.r,0.,Y.g)+w.z*vec3(Z.r,Z.g,0.));
    alb *= 1.+(.7*uFine)*(w.x*X.b+w.y*Y.b+w.z*Z.b);
  }
  g -= dot(g,p)*p;
  return vec4(normalize(p-g*relief), alb);
}
vec3 lunarLight(vec3 n, vec3 geo, float alb, vec3 sun){
  float l = max(dot(n,sun),0.)*smoothstep(-.06,.12,dot(geo,sun));
  return vec3(1.,.965,.91)*pow(alb,1.7)*pow(l,.8)*1.9;
}
`;

export const quad = `out vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`;
