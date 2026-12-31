import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { Easing } from "remotion";
import * as THREE from "three";
import { COMMON, LUNAR, quad } from "./glsl";
import { distanceKm, EARTH, keys, MOON, ROCHE_A, T } from "./timeline";
import { random, Tex, useShader } from "./util";

// Units: Earth radii. Earth and Moon sizes and their separation are to scale in this scene.
const R = MOON / EARTH;
const SUN = new THREE.Vector3(-0.72, 0.3, 0.62).normalize();
const BREAK = 22.7;

const near = new THREE.Vector3(0.15, -0.55, 0.82).normalize();
const north = new THREE.Vector3(0.1, 1, 0.3).projectOnPlane(near).normalize();
const BASIS = new THREE.Matrix4().makeBasis(near, new THREE.Vector3().crossVectors(north, near), north);
const BASIS_INV = new THREE.Matrix3().setFromMatrix4(BASIS).transpose();

/** The Moon as closed pieces of rock: two layers of jagged cells, each with an inner and outer face and walls. */
const chunkGeometry = () => {
  const rnd = random(21);
  const pos: number[] = [], nor: number[] = [], cen: number[] = [], ran: number[] = [], wall: number[] = [];
  const key = (a: THREE.Vector3) => `${Math.round(a.x * 5e3)},${Math.round(a.y * 5e3)},${Math.round(a.z * 5e3)}`;
  const bump = (q: THREE.Vector3, k: number) => 0.5 * Math.sin(q.x * k + q.y * k * 0.7) + 0.5 * Math.sin(q.z * k * 0.9 - q.y * k * 0.6);
  const layer = (cells: number, detail: number, r0: number, r1: number, surface: boolean) => {
    const seeds = Array.from({ length: cells }, () => {
      const z = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - z * z);
      return new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), z);
    });
    const rand = seeds.map(() => [rnd(), rnd(), rnd(), rnd()]);
    const p = new THREE.IcosahedronGeometry(1, detail).attributes.position;
    const w = new THREE.Vector3();
    const cellOf = (c: THREE.Vector3) => {
      w.set(c.x + 0.05 * bump(c, 23) + 0.02 * bump(c, 71), c.y + 0.05 * bump(c, 29) + 0.02 * bump(c, 83), c.z + 0.05 * bump(c, 19));
      let best = 0, bd = 9;
      seeds.forEach((s, i) => {
        const d = s.distanceToSquared(w);
        if (d < bd) [best, bd] = [i, d];
      });
      return best;
    };
    const tris: { c: number; v: THREE.Vector3[] }[] = [];
    const edges = new Map<string, number>();
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, i + j).normalize());
      const c = cellOf(v[0].clone().add(v[1]).add(v[2]).normalize());
      tris.push({ c, v });
      for (let j = 0; j < 3; j++) edges.set(`${key(v[j])}|${key(v[(j + 1) % 3])}`, c);
    }
    const m = (r0 + r1) / 2;
    const push = (q: THREE.Vector3, n: THREE.Vector3, c: number, f: number) => {
      pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); cen.push(seeds[c].x * m, seeds[c].y * m, seeds[c].z * m); ran.push(...rand[c]); wall.push(f);
    };
    const at = (q: THREE.Vector3, h: number) => q.clone().multiplyScalar(r0 + (r1 - r0) * h + (h < 1 || !surface ? 0.05 * bump(q, 17) + 0.02 * bump(q, 47) : 0));
    const n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, c: number) => {
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(d, a)).normalize();
      // Mostly rounded normals around each piece, so broken faces read as rock and not as blades.
      for (const x of [a, b, d]) {
        const o = x.clone().addScaledVector(seeds[c], -m).normalize();
        const k = bump(x, 34), l = bump(x, 61);
        push(x, o.multiplyScalar(0.8).addScaledVector(n, 0.22).add(new THREE.Vector3(k, l, k * l).multiplyScalar(0.4)).normalize(), c, 1);
      }
    };
    for (const { c, v: q } of tris) {
      const top = q.map((a) => at(a, 1)), low = q.map((a) => at(a, 0));
      if (surface) top.forEach((a) => push(a, a, c, 0));
      else tri(top[0], top[1], top[2], c);
      tri(low[0], low[2], low[1], c);
      for (let j = 0; j < 3; j++) {
        const a = q[j], b = q[(j + 1) % 3];
        if (edges.get(`${key(b)}|${key(a)}`) === c) continue;
        for (let k = 0; k < 5; k++) {
          const h0 = 1 - k / 5, h1 = 1 - (k + 1) / 5;
          const j0 = (x: THREE.Vector3, h: number) => at(x, h).addScaledVector(seeds[c], h > 0 && h < 1 ? 0.035 * bump(x, 60 + h * 90) : 0);
          tri(j0(b, h0), j0(a, h0), j0(a, h1), c); tri(j0(b, h0), j0(a, h1), j0(b, h1), c);
        }
      }
    }
  };
  layer(84, 60, 0.62, 1, true);
  layer(34, 20, 0.12, 0.62, false);
  const g = new THREE.BufferGeometry();
  const attr = (name: string, a: number[], s: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
  attr("position", pos, 3); attr("normal", nor, 3); attr("aCen", cen, 3); attr("aRand", ran, 4); attr("aWall", wall, 1);
  return g;
};

const ROCKS = 16000;
const rockGeometry = () => {
  const rnd = random(77);
  const base = new THREE.IcosahedronGeometry(1, 1);
  const p = base.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    v.multiplyScalar(0.8 + 0.28 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 4 + 1));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  base.computeVertexNormals();
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", p); g.setAttribute("normal", base.attributes.normal);
  const q = new Float32Array(ROCKS * 3), r = new Float32Array(ROCKS * 4);
  for (let i = 0; i < ROCKS; i++) {
    const z = rnd() * 2 - 1, a = rnd() * 6.2832, s = 0.86 * Math.cbrt(rnd()), k = Math.sqrt(1 - z * z);
    q.set([s * k * Math.cos(a), s * k * Math.sin(a), s * z], i * 3);
    r.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  }
  g.setAttribute("aCen", new THREE.InstancedBufferAttribute(q, 3)); g.setAttribute("aRand", new THREE.InstancedBufferAttribute(r, 4));
  g.instanceCount = ROCKS;
  return g;
};

/** Keplerian motion around Earth, seen from a frame that turns with the Moon's old orbit. */
const ORBIT = /* glsl */ `
uniform float uA; uniform float uSt; uniform float uGap; uniform float uTime; uniform float uSpread; uniform float uTurn; uniform float uGrind;
mat3 spin(vec3 ax, float a){ ax = normalize(ax); float s=sin(a),c=cos(a),o=1.-c;
  return mat3(o*ax.x*ax.x+c,o*ax.x*ax.y+ax.z*s,o*ax.z*ax.x-ax.y*s, o*ax.x*ax.y-ax.z*s,o*ax.y*ax.y+c,o*ax.y*ax.z+ax.x*s, o*ax.z*ax.x+ax.y*s,o*ax.y*ax.z-ax.x*s,o*ax.z*ax.z+c); }
vec3 stretch(vec3 q){ return q*vec3(1./sqrt(uSt),uSt,1./sqrt(uSt)); }
vec3 orbit(vec3 q, vec4 r){
  q = stretch(q)*${R.toFixed(5)}*(1.+uGap*(.6+.9*r.x));
  float rad = mix(uA+q.y, 1.75+1.4*sqrt(r.y), uSpread);
  float th = q.x/uA + (pow(rad/uA,-1.5)-1.)*uTime + uTurn + (r.z-.5)*6.2832*smoothstep(.06,.75,uSpread); // last term: collisions mix the debris along the orbit
  vec3 polar = vec3(rad*sin(th), rad*cos(th), q.z*mix(1.,.05,uSpread));
  return mix(vec3(q.x,uA+q.y,q.z), polar, smoothstep(0.,.5,uTime));
}
`;
const EARTH_SHADOW = /* glsl */ `
float lit(vec3 p, vec3 s){ float k = dot(p,s); return k>0. ? 1. : smoothstep(.97,1.03,length(p-s*k)); }
`;
const BANDS = /* glsl */ `
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec3(i,3.,9.)),hash(vec3(i+1.,3.,9.)),f); }
float bands(float r){ float b = .5*n1(r*9.)+.3*n1(r*31.)+.2*n1(r*90.);
  return smoothstep(1.68,1.85,r)*smoothstep(3.22,3.08,r)*smoothstep(.22,.72,b)*(1.-.8*smoothstep(.035,.02,abs(r-2.52))); }
`;

const v3 = (t: number, k: [number, [number, number, number]][], ease?: (x: number) => number) =>
  new THREE.Vector3(...([0, 1, 2].map((i) => keys(t, k.map(([s, v]) => [s, v[i]] as [number, number]), ease)) as [number, number, number]));

export const Space = ({ time: t, tex }: { time: number; tex: Tex }) => {
  const { camera } = useThree();
  const a = Math.max(ROCHE_A, (distanceKm(Math.min(t, 21)) + EARTH + MOON) / EARTH);
  const stretch = keys(t, [[15.8, 1.02], [18.7, 1.3], [21.5, 1.55], [23, 1.62]]);
  const after = Math.max(0, t - BREAK);
  const time = after <= 0 ? 0 : 0.42 * after + 0.022 * Math.pow(after, 4.05);
  const uniforms = {
    uA: a, uSt: stretch, uGap: keys(t, [[21.9, 0], [22.7, 0.035]]) + 0.13 * after * Math.exp(-after * 0.12), uTime: time,
    uSpread: keys(t, [[24.2, 0], [26, 0.14], [29.4, 1]]), uTurn: keys(t, [[26, 0], [36, 1.1]], Easing.in(Easing.quad)), uGrind: keys(t, [[24, 1], [29, 0.2]]), uSun: SUN,
  };

  // Camera. Cuts at T.space, T.roche and T.crack; one continuous move from the break to the dive.
  const cam = camera as THREE.PerspectiveCamera;
  const up = new THREE.Vector3(0, 1, 0);
  if (t < T.roche) {
    cam.position.copy(v3(t, [[T.space, [0.7, 3.8, 13]], [18.7, [0.75, a - 0.1, 2.5]]]));
    up.set(0.1, 1, 0);
  } else if (t < T.crack) {
    cam.position.copy(v3(t, [[T.roche, [-1.7, 2.5, 6.3]], [T.crack, [-1.1, 2.5, 5.3]]], Easing.linear));
  } else {
    cam.position.copy(v3(t, [[T.crack, [0.55, ROCHE_A - 0.05, 2.7]], [24.2, [0.1, ROCHE_A - 0.05, 3.1]], [27.2, [-1.2, 0.6, 13.5]], [30, [-2.6, -14.6, 6.9]], [T.dive, [-1, -15.4, 5.3]], [T.back + 0.1, [0.3, -3.05, 0.35]]]));
    up.copy(v3(t, [[24.5, [0, 1, 0]], [30, [0.22, 0.12, 1]], [T.dive, [0.26, 0.1, 1]], [T.back, [0, 0.1, 1]]])).normalize();
  }
  const look = t < T.roche ? new THREE.Vector3() : t < T.crack ? v3(t, [[T.roche, [0, 2.35, 0]], [T.crack, [0, 2.6, 0]]]) : v3(t, [[T.crack, [0, ROCHE_A - 0.02, 0]], [24.2, [0, ROCHE_A - 0.02, 0]], [27.2, [0, -0.2, 0]], [30, [0, 0, -0.5]], [T.dive, [0, 0, -0.4]], [T.back, [0, 0.4, 0.05]]]);
  if (t < T.roche) look.set(keys(t, [[T.space, -0.75], [18, 0]]), keys(t, [[T.space, 4.05], [18.5, a - 0.02]]), 0);
  cam.up.copy(up);
  cam.fov = 40;
  cam.near = 0.01;
  cam.far = 200;
  cam.lookAt(look);
  cam.updateProjectionMatrix();

  const ring = keys(t, [[27.4, 0], [29.8, 1]]);
  const skyMat = useShader(quad, `in vec3 vP; ${COMMON} void main(){ vec3 d = normalize(vP-cameraPosition); outColor = vec4(tone(vec3(.0035,.005,.009)+stars(d)*vec3(1.,.97,.92)),1.); }`, {}, { side: THREE.BackSide, depthWrite: false });
  const earthMat = useShader(
    `out vec3 vN; out vec3 vP; out vec2 vUv; void main(){ vUv = uv; vP = (modelMatrix*vec4(position,1.)).xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `in vec3 vN; in vec3 vP; in vec2 vUv; ${COMMON}${BANDS} uniform sampler2D uEarth; uniform sampler2D uClouds; uniform vec3 uSun; uniform float uDrift; uniform float uRing;
    void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition-vP); vec3 e = texture(uEarth,vUv).rgb; vec3 base = pow(e,vec3(2.2));
      float sea = smoothstep(.02,.0,base.r-.03); float cl = texture(uClouds,vUv+vec2(uDrift,0.)).r; float sh = texture(uClouds,vUv+vec2(uDrift+.0025,.001)).r;
      float d = dot(n,uSun), l = smoothstep(-.12,1.,d)*1.15; 
      if (uRing>0. && vP.z*uSun.z<0.){ vec3 h = vP-uSun*(vP.z/uSun.z); l *= 1.-.75*uRing*bands(length(h.xy)); }
      base = pow(base,vec3(1.18))*vec3(1.05,1.,.95); vec3 c = base*l*(1.-.5*sh)*1.15; c += sea*pow(max(dot(n,normalize(v+uSun)),0.),70.)*vec3(1.,.85,.65)*.5*l;
      c = mix(c, vec3(.95,.97,1.)*l*1.05, cl*.9);
      float f = pow(1.-max(dot(n,v),0.),3.); c += vec3(.16,.4,.95)*f*smoothstep(-.25,.6,d)*.9;
      outColor = vec4(tone(c+vec3(.0015,.003,.007)),1.); }`,
    { uEarth: tex.earth, uClouds: tex.clouds, uSun: SUN, uDrift: t * 0.0012, uRing: ring },
  );
  const airMat = useShader(quad, `in vec3 vP; ${COMMON} uniform vec3 uSun; void main(){ vec3 d = normalize(vP-cameraPosition); float k = -dot(cameraPosition,d); vec3 q = cameraPosition+d*k; float b = length(q);
      float g = exp(-max(b-1.,0.)/.016)*smoothstep(-.35,.5,dot(q/b,uSun)); outColor = vec4(vec3(.2,.48,1.)*g*.8,1.); }`, { uSun: SUN }, { side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const chunkMat = useShader(
    `in vec3 aCen; in vec4 aRand; in float aWall; out vec3 vD; out vec3 vN; out vec3 vP; out float vW; out mat3 vS; ${ORBIT}
    void main(){ mat3 s = spin(aRand.xyz-.5, uTime*(.25+.5*aRand.w)*exp(-uTime*.05)*1.6);
      vec3 c = orbit(aCen,aRand), o = stretch(position)*${R.toFixed(5)}-stretch(aCen)*${R.toFixed(5)};
      o *= mix(1.,uGrind*(.35+.9*aRand.w*aRand.w),1.-smoothstep(.2,1.,uGrind)); 
      vD = position; vW = aWall; vS = s; vN = s*normal; vP = c+s*o; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `in vec3 vD; in vec3 vN; in vec3 vP; in float vW; in mat3 vS; ${COMMON}${LUNAR}${EARTH_SHADOW} uniform vec3 uSun; uniform mat3 uInv;
    void main(){ vec3 c; if (vW<.5){ vec3 d = normalize(vD); vec4 m = lunar(uInv*d,1.); vec3 n = vS*(transpose(uInv)*m.xyz); c = lunarLight(n,normalize(vN),m.w,uSun); }
      else { float k = .15+.05*hash(floor(vD*140.)); c = vec3(1.,.9,.8)*k*max(dot(normalize(vN),uSun),0.)*1.2; }
      c *= lit(vP,uSun); c += vec3(.4,.6,1.)*.012*max(dot(normalize(vN),-normalize(vP)),0.); c += .006; outColor = vec4(tone(c),1.); }`,
    { ...uniforms, uMoon: tex.moon, uDetail: tex.detail, uFine: 0.55, uInv: BASIS_INV },
    { side: THREE.DoubleSide },
  );
  const rockMat = useShader(
    `in vec3 aCen; in vec4 aRand; out vec3 vN; out vec3 vP; out float vA; ${ORBIT}
    void main(){ mat3 s = spin(aRand.xyz-.5, aRand.w*6.28+uTime*.2); float z = .0022+.011*pow(aRand.w,9.)+.004*aRand.z*aRand.z;
      z = max(z, .00085*distance(cameraPosition,orbit(aCen,aRand))); vN = s*normal; vP = orbit(aCen,aRand)+s*position*z; vA = aRand.z;
      gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `in vec3 vN; in vec3 vP; in float vA; ${COMMON}${EARTH_SHADOW} uniform vec3 uSun;
    void main(){ float l = max(dot(normalize(vN),uSun),0.); vec3 c = mix(vec3(.3,.27,.24),vec3(.5,.47,.43),vA)*(l*1.5+.03)*lit(vP,uSun); outColor = vec4(tone(c+.003),1.); }`,
    uniforms,
  );
  const ringMat = useShader(quad, `in vec3 vP; ${COMMON}${BANDS}${EARTH_SHADOW} uniform vec3 uSun; uniform float uRing;
    void main(){ float r = length(vP.xy); float b = bands(r); float close = smoothstep(.15,1.6,length(vP-cameraPosition));
      vec3 c = mix(vec3(.34,.29,.25),vec3(.62,.56,.48),n1(r*17.))*lit(vP,uSun)*.95; outColor = vec4(tone(c+.002),b*uRing*.88*close); }`, { uSun: SUN, uRing: ring }, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const lineMat = useShader(quad, `in vec3 vP; uniform float uDraw; uniform float uFade; void main(){ float th = abs(atan(vP.x,vP.y))/3.14159; if (th>uDraw || fract(th*48.)>.62) discard; outColor = vec4(vec3(1.,.42,.21),uFade); }`, { uDraw: keys(t, [[18.7, 0.02], [20.6, 1]]), uFade: keys(t, [[21.9, 1], [23.2, 0]]) }, { transparent: true });
  const boulderSpin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 + t * 0.25, -1.4, 0.2));
  // A last boulder covers the lens and hides the cut back to the first shot.
  const boulderMat = useShader(
    `out vec3 vD; out vec3 vN; void main(){ vD = normalize(position); vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `in vec3 vD; in vec3 vN; ${COMMON}${LUNAR} uniform vec3 uSunL; void main(){ vec4 m = lunar(vD,1.); outColor = vec4(tone(lunarLight(m.xyz,vD,m.w,uSunL)+.004),1.); }`,
    { uMoon: tex.moon, uDetail: tex.detail, uFine: 1, uSunL: new THREE.Vector3(-0.45, 0.4, 0.8).normalize().applyQuaternion(boulderSpin.clone().invert()) },
  );

  const chunks = useMemo(() => {
    const g = chunkGeometry();
    return g;
  }, []);
  const rocks = useMemo(rockGeometry, []);
  const view = new THREE.Vector3();
  cam.updateMatrixWorld();
  const near01 = keys(t, [[34.2, 0], [T.back - 0.1, 1]], Easing.inOut(Easing.quad));
  view.set(2.9 * (1 - near01), 1.2 * (1 - near01), -(4.6 - 3.55 * near01)).applyMatrix4(cam.matrixWorld);

  return (
    <>
      <mesh material={skyMat} position={cam.position} renderOrder={-2}>
        <sphereGeometry args={[100, 32, 24]} />
      </mesh>
      <mesh material={earthMat} rotation={[Math.PI / 2 - 0.55, 0.0, 0.5 + t * 0.012, "XYZ"]}>
        <sphereGeometry args={[1, 128, 96]} />
      </mesh>
      <mesh material={airMat}>
        <sphereGeometry args={[1.14, 64, 48]} />
      </mesh>
      {t < T.back && <mesh material={chunkMat} geometry={chunks} frustumCulled={false} />}
      {t > 22 && <mesh material={rockMat} geometry={rocks} frustumCulled={false} />}
      {t > T.roche && t < 23.3 && (
        <mesh material={lineMat}>
          <torusGeometry args={[ROCHE_A, 0.011, 8, 400]} />
        </mesh>
      )}
      {ring > 0 && (
        <mesh material={ringMat}>
          <ringGeometry args={[1.6, 3.3, 200, 1]} />
        </mesh>
      )}
      {t > 34.2 && (
        <mesh material={boulderMat} position={view} quaternion={cam.quaternion.clone().multiply(boulderSpin)} scale={[0.92, 1.0, 0.85]}>
          <sphereGeometry args={[1, 96, 64]} />
        </mesh>
      )}
    </>
  );
};
