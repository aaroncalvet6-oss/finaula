import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { Easing } from "remotion";
import * as THREE from "three";
import { COMMON, LUNAR, quad, SKY } from "./glsl";
import { distanceKm, keys, MOON, T, TOTAL } from "./timeline";
import { random, Tex, useShader } from "./util";

const RAD = Math.PI / 180;
const FAR = 20000; // Scene distance to the Moon centre. The whole Moon is scaled to keep its true angular size.
const SUN = new THREE.Vector3(-0.8, 0.22, 0.5).normalize();

const noise = (x: number, z: number) =>
  Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) * 1.6 + Math.sin(x * 0.31 + z * 0.23) * 0.7 + Math.sin(x * 0.73 - z * 0.61) * 0.3;
const land = (x: number, z: number) => {
  const g = (cx: number, cz: number, sx: number, sz: number, h: number) => h * Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
  const h = g(-62, -330, 46, 80, 46) + g(-20, -285, 36, 34, 15) + g(20, -268, 17, 20, 8) - 3;
  return h + noise(x, z) * Math.min(1, Math.max(0, (h + 3) / 10));
};

const houseGeometry = () => {
  const s = new THREE.Shape([[-3, -4], [3, -4], [3, 4], [0, 6.4], [-3, 4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false });
  g.translate(0, 0, -4);
  return g;
};

const objectVertex = `out vec3 vP; out vec3 vN; out vec3 vL; out float vR;
void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = modelMatrix*instanceMatrix; vR = fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.37);
#else
  vR = 0.;
#endif
  vL = position; vP = (m*vec4(position,1.)).xyz; vN = normalize(mat3(m)*normal); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`;

/** Continuous time: the last seconds of the video run into second 0, which closes the loop. */
const loopTime = (t: number) => (t > T.back ? t - TOTAL : t);

export const Coast = ({ time, tex }: { time: number; tex: Tex }) => {
  const t = loopTime(time);
  const { camera } = useThree();
  const km = t < 0 ? 400 : distanceKm(t);
  const d = km + MOON;
  const angular = Math.asin(MOON / d);

  const water = keys(t, [[9.2, 0], [12.2, 3.2], [15.6, 17]], Easing.inOut(Easing.quad));
  const swell = Math.sin(t * 1.4) * 0.25;
  // Camera: looks up at the Moon, tilts down to the sea, then narrows the lens during the rewind.
  const tilt = t < 3 ? 34 + 21 * (1 - Easing.inOut(Easing.sin)(Math.max(0, Math.min(1, (t + 1.6) / 4.6)))) : keys(t, [[3, 34], [7, 31], [9, 3]]);
  const fov = keys(t, [[7, 90], [9, 40]]);
  const elevation = keys(t, [[7, 70], [9, 7.8], [12.5, 7.8], [14.4, 8.6]]);
  const azimuth = keys(t, [[7, 0], [9, 2.6]]);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(keys(t, [[-2, -3], [7, 3]], Easing.linear), 18 + water * 0.32 + swell * 0.5, keys(t, [[9, 0], [15.6, -28]], Easing.linear));
  cam.up.set(Math.sin(keys(t, [[-1.6, 0.09], [3.2, 0]])), 1, 0);
  cam.fov = fov;
  cam.near = 2;
  cam.far = 90000;
  cam.lookAt(cam.position.x, cam.position.y + Math.sin(tilt * RAD), cam.position.z - Math.cos(tilt * RAD));
  cam.updateProjectionMatrix();

  const dir = new THREE.Vector3(Math.sin(azimuth * RAD) * Math.cos(elevation * RAD), Math.sin(elevation * RAD), -Math.cos(azimuth * RAD) * Math.cos(elevation * RAD));
  const near = dir.clone().negate();
  const north = new THREE.Vector3(0.35, 1, -0.6).projectOnPlane(near).normalize();
  // A slow turn gives the surface its own movement in the opening.
  north.applyAxisAngle(near, t < 7 ? (t + 2) * 0.012 : 0.1);
  const basis = new THREE.Matrix4().makeBasis(near, new THREE.Vector3().crossVectors(north, near), north);
  const moonMatrix = new THREE.Matrix4().makeTranslation(cam.position.clone().addScaledVector(dir, FAR)).multiply(basis).multiply(new THREE.Matrix4().makeScale(...(Array(3).fill((FAR * MOON) / d) as [number, number, number])));
  // The Moon is lit more from the front than the scene, so its face can be read (see guion.md).
  const moonSun = SUN.clone().addScaledVector(near, 0.75).normalize();
  const sunLocal = moonSun.applyMatrix4(basis.clone().transpose());

  const skyMat = useShader(quad, `in vec3 vP; ${COMMON}${SKY} void main(){ vec3 d = normalize(vP-cameraPosition); outColor = vec4(tone(sky(d)+stars(d)*smoothstep(.03,.35,d.y)),1.); }`, {}, { side: THREE.BackSide, depthWrite: false });
  const moonMat = useShader(
    `out vec3 vO; out vec3 vP; void main(){ vO = position; vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `in vec3 vO; in vec3 vP; ${COMMON}${SKY}${LUNAR} uniform vec3 uSun;
    void main(){ vec3 p = normalize(vO); vec4 m = lunar(p,1.); vec3 c = lunarLight(m.xyz,p,m.w,uSun);
      c += vec3(.35,.5,.8)*pow(m.w,1.6)*.07*(.5+.5*dot(m.xyz,vec3(1.,0.,0.)));
      outColor = vec4(tone(c+sky(normalize(vP-cameraPosition))*.8),1.); }`,
    { uMoon: tex.moon, uDetail: tex.detail, uFine: keys(t, [[7, 1], [8, 0]]), uSun: sunLocal },
  );
  const seaMat = useShader(
    quad,
    `in vec3 vP; ${COMMON}${SKY} uniform float uT; uniform vec3 uDir; uniform float uAng; uniform float uPow;
    void main(){ vec3 v = normalize(vP-cameraPosition); float dist = length(vP-cameraPosition);
      vec2 g = vec2(0.); float a = .05, f = .05; vec2 q = vP.xz;
      for (int i=0;i<10;i++){ float an = float(i)*2.4+.5; vec2 k = vec2(cos(an),sin(an)); float ph = dot(q,k)*f+uT*(1.1+.35*float(i));
        g += k*cos(ph+1.5*sin(ph*.37+float(i)))*a*exp(-dist*f*.0045); f *= 1.72; a *= .94; }
      vec3 n = normalize(vec3(-g.x,1.,-g.y)); vec3 r = reflect(v,n); r.y = abs(r.y);
      float fr = .03+.97*pow(1.-max(dot(-v,n),0.),5.);
      vec3 c = mix(vec3(.006,.022,.032), sky(r)*1.1, clamp(fr*1.3,0.,1.));
      float ang = acos(clamp(dot(r,uDir),-1.,1.));
      c += vec3(1.,.93,.82)*uPow*fr*(1.-smoothstep(uAng*.6,uAng*1.05+.13,ang));
      c = mix(c, sky(vec3(v.x,.0,v.z)), 1.-exp(-dist*.00028));
      outColor = vec4(tone(c),1.); }`,
    { uT: t, uDir: dir, uAng: angular, uPow: keys(t, [[7, 0.35], [9, 0.45], [12, 0.6], [14.4, 0.75]]) },
  );
  const lit = `in vec3 vP; in vec3 vN; in vec3 vL; in float vR; ${COMMON}${SKY} uniform vec3 uSun; uniform vec3 uDir; uniform float uWater; uniform float uGlow; uniform int uKind;
    void main(){ vec3 n = normalize(vN); float dist = length(vP-cameraPosition); vec3 base; vec3 em = vec3(0.);
      if (uKind==0){ float k = hash(floor(vP*1.3)); base = mix(vec3(.07,.085,.05),vec3(.16,.14,.12),smoothstep(.9,.6,n.y)+.25*k); 
        float wet = smoothstep(2.2,0.,vP.y-uWater); base *= 1.-.55*wet; base += .35*smoothstep(.55,.0,abs(vP.y-uWater-.2-.25*sin(vP.x*.6+vP.z*.4))); }
      else if (uKind==1){ bool roof = abs(n.y)>.3; base = roof ? vec3(.30,.11,.06) : mix(vec3(.55,.5,.43),vec3(.42,.36,.3),vR);
        if(!roof){ vec2 w = abs(n.x)>.0 && abs(vL.z)<3.99 ? vL.zy : vL.xy; vec2 c = fract(w/vec2(2.4,2.6)+.5)-.5; float win = step(abs(c.x),.17)*step(abs(c.y),.2)*step(-3.4,w.y)*step(w.y,3.4);
          float on = step(.35,hash(vec3(floor(w/vec2(2.4,2.6)+.5),vR*50.)))*smoothstep(-.3,.6,vP.y-uWater); em = win*mix(vec3(.02),vec3(1.5,.75,.25),on); base *= 1.-win; } }
      else { base = mix(vec3(.75,.72,.66),vec3(.5,.1,.05),step(.5,fract(vL.y/9.+.25))); if (vL.y>8.6) em = vec3(3.,2.2,1.2); }
      vec3 c = base*(max(dot(n,uSun),0.)*vec3(1.,.62,.4)*.55 + max(dot(n,uDir),0.)*vec3(.7,.78,.9)*uGlow + vec3(.05,.065,.1)*(1.+n.y))+em;
      c = mix(c, sky(vec3(normalize(vP-cameraPosition).x,.02,0.)), 1.-exp(-dist*.0009));
      outColor = vec4(tone(c),1.); }`;
  const shared = { uSun: SUN, uDir: dir, uWater: water + swell, uGlow: keys(t, [[7, 0.5], [9, 0.12], [12, 0.18], [14.4, 0.6]]) };
  const landMat = useShader(objectVertex, lit, { ...shared, uKind: 0 });
  const houseMat = useShader(objectVertex, `${lit} `, { ...shared, uKind: 1 });
  const towerMat = useShader(objectVertex, `${lit}  `, { ...shared, uKind: 2 });

  const landGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 400, 160, 200).rotateX(-Math.PI / 2).translate(-60, 0, -330);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  const houses = useMemo(() => {
    const r = random(5);
    const mesh = new THREE.InstancedMesh(houseGeometry(), new THREE.Material(), 44);
    const placed: [number, number][] = [];
    let n = 0;
    for (let i = 0; i < 6000 && n < 44; i++) {
      const x = -75 + r() * 100, z = -330 + r() * 85, h = land(x, z);
      if (h < 2 || h > 27 || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 9.5)) continue;
      placed.push([x, z]);
      const s = 0.75 + r() * 0.35;
      mesh.setMatrixAt(n++, new THREE.Matrix4().compose(new THREE.Vector3(x, h + 2.4, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.round(r() * 3) * 1.57 + r() * 0.5), new THREE.Vector3(s, s * (0.9 + r() * 0.4), s)));
    }
    mesh.count = n;
    mesh.frustumCulled = false;
    return mesh;
  }, []);
  houses.material = houseMat;

  return (
    <>
      <mesh material={skyMat} position={cam.position} renderOrder={-2}>
        <sphereGeometry args={[60000, 32, 24]} />
      </mesh>
      <mesh material={moonMat} matrixAutoUpdate={false} matrix={moonMatrix} frustumCulled={false}>
        <sphereGeometry args={[1, 192, 128]} />
      </mesh>
      <mesh material={seaMat} position={[0, water + swell, -3000]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14000, 14000]} />
      </mesh>
      <mesh material={landMat} geometry={landGeo} />
      <primitive object={houses} />
      <mesh material={towerMat} position={[22, land(22, -268) + 10, -268]}>
        <cylinderGeometry args={[1.5, 2.4, 21, 20]} />
      </mesh>
    </>
  );
};

