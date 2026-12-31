import { loadFont } from "@remotion/fonts";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { useShader } from "../util";
import { FISH } from "./fish";
import { BAG_F, BAG_V, FLOOR, SPECKS } from "./floor";
import { depthAt, ease, REVEAL } from "./timeline";
import { TURTLE } from "./turtle";
import { BASE, HEAD, SURFACE } from "./water";
import { WRECK } from "./wreck";

for (const w of ["600", "700"]) loadFont({ family: "Barlow Condensed", url: staticFile(`gen/barlow-condensed-latin-${w}-normal.woff2`), weight: w });

const FULL = "void main(){ gl_Position = vec4(position.xy,0.,1.); }";
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const useCommon = (t: number) => {
  const { gl } = useThree();
  const d = depthAt(t);
  return {
    uT: t, uD: d, uHem: 0.8 * Math.max(0, Math.sin(t * 0.9 - 0.6)) ** 2, uRes: gl.getDrawingBufferSize(new THREE.Vector2()),
    // Distance fallen, as the eye feels it: always moving, faster between stops.
    uFall: t * 0.55 + Math.log(1 + d) * 1.5,
    uPitch: t < 4 ? 0.62 - 0.4 * ease((t - 1.8) / 2.6) : 0.12 * Math.sin(t * 0.5),
    uRoll: 0.05 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9),
  };
};
const Quad = ({ frag, uniforms, blend }: { frag: string; uniforms: Record<string, unknown>; blend?: boolean }) => {
  const m = useShader(FULL, BASE + HEAD + frag, uniforms, { depthTest: false, depthWrite: false, transparent: !!blend, blending: blend ? THREE.AdditiveBlending : THREE.NoBlending });
  return <mesh material={m} frustumCulled={false} renderOrder={blend ? 9 : -9}><planeGeometry args={[2, 2]} /></mesh>;
};

const Surface = ({ t }: { t: number }) => <Quad frag={SURFACE} uniforms={useCommon(t)} />;

const Turtle = ({ t }: { t: number }) => {
  const u = (t - 4) / 5;
  return <Quad frag={TURTLE} uniforms={{ ...useCommon(t), uPitch: 0.1, uPos: v3(-0.3 + 0.1 * u, 0.3 - 0.3 * u + 0.05 * Math.sin(t * 2.1), 7.4 - 3.9 * ease(u)), uTurn: v3(-0.12, Math.PI + 0.42 - 0.1 * u, 0.1 * Math.sin(t)), uJaw: 0.12 + 0.5 * ease((t - 5.4) / 1.6) }} />;
};

const Wreck = ({ t }: { t: number }) => {
  const u = t - 21;
  const lamp = (x: number, y: number, z: number, s: number, on: number, k: number) => new THREE.Vector4(x + 0.35 * Math.sin(t * 0.5 + k), y + 0.25 * Math.sin(t * 0.8 + k * 2), z, s * ease((t - on) / 0.9) * (0.85 + 0.15 * Math.sin(t * 2.3 + k)));
  return <Quad frag={WRECK} uniforms={{ ...useCommon(t), uPitch: -0.02, uPos: v3(0.75, -2.2 + 0.18 * u, 7.6), uTurn: v3(0, 0.55, 0.06),
    uLamp: [lamp(-1.5, 0.6, 5.6, 1.1, 20.6, 0), lamp(1.7, 1.3, 7.4, 1, 21.3, 1), lamp(0.5, -1.3, 5.4, 0.8, 22, 2), lamp(2.8, -0.4, 8.6, 1.2, 22.6, 3), lamp(-0.4, 2.5, 7.6, 0.9, 23, 4), lamp(3.7, 2.6, 11.5, 1.5, 23.4, 5)] }} />;
};

const Fish = ({ t }: { t: number }) => {
  const go = ease((t - 30) / 1.8);
  return <Quad frag={FISH} uniforms={{ ...useCommon(t), uPitch: 0, uPos: v3(-0.02 + 1.2 * go, 0.22 + 0.05 * Math.sin(t * 1.3), 4.0 + 2.4 * go), uTurn: v3(0.05, Math.PI + 0.76 - 0.2 * ease((t - 27) / 1.5) + 2 * go, 0.05 * Math.sin(t)), uLook: new THREE.Vector2(0.004, 0) }} />;
};

type BagData = { p: number[]; uv: number[]; i: number[] };
const useBags = () => {
  const [bags, set] = useState<THREE.BufferGeometry[] | null>(null);
  const [h] = useState(() => delayRender("bags"));
  useEffect(() => {
    Promise.all([0, 1].map((n) => fetch(staticFile(`gen/bolsa-${n}.json`)).then((r) => r.json() as Promise<BagData>)))
      .then((all) => {
        set(all.map((b) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
          g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
          g.setIndex(b.i);
          g.computeVertexNormals();
          return g;
        }));
        continueRender(h);
      })
      .catch(cancelRender);
  }, [h]);
  return bags;
};

const Bag = ({ geo, old, uniforms, ...pose }: { geo: THREE.BufferGeometry; old: number; uniforms: Record<string, unknown>; position: [number, number, number]; rotation: [number, number, number]; scale: number }) => {
  const u = { ...uniforms, uOld: old };
  const back = useShader(BAG_V, BASE + BAG_F, u, { side: THREE.BackSide, transparent: true, depthWrite: false });
  const front = useShader(BAG_V, BASE + BAG_F, u, { side: THREE.FrontSide, transparent: true, depthWrite: false });
  return <group {...pose}><mesh geometry={geo} material={back} renderOrder={1} /><mesh geometry={geo} material={front} renderOrder={2} /></group>;
};

const Reveal = ({ t }: { t: number }) => {
  const bags = useBags();
  const common = useCommon(t);
  const u = t - REVEAL;
  const eye = v3(0.12 + 0.05 * Math.sin(t * 0.6), 1.0 + 0.03 * Math.sin(t * 0.9), -3.7 + 0.16 * u);
  const aim = v3(0.02, 0.5, 0);
  const cam = useMemo(() => new THREE.PerspectiveCamera(), []);
  const { set, size } = useThree();
  useEffect(() => set({ camera: cam }), [set, cam]);
  const foc = 1.9;
  cam.fov = (2 * Math.atan(1 / foc) * 180) / Math.PI;
  cam.aspect = size.width / size.height;
  cam.position.copy(eye);
  cam.lookAt(aim);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const f = aim.clone().sub(eye).normalize(), r = v3(0, 1, 0).cross(f).normalize().negate(), up = r.clone().cross(f);
  const wide = 0.24 + 0.24 * ease((u - 4) / 1.5);
  const lights = { uEye: eye, uLight: v3(1.1, 2.0, -3.6), uSpot: v3(0, 0.45, 0.1), uWide: wide, uOn: 1 };
  return (
    <>
      <Quad frag={FLOOR} uniforms={{ ...common, uRoll: 0, uPitch: 0, ...lights, uAim: aim, uFoc: foc, uCam: new THREE.Matrix3().set(r.x, up.x, f.x, r.y, up.y, f.y, r.z, up.z, f.z), uShade: [new THREE.Vector4(0, 0.3, 0, 0.42), new THREE.Vector4(-0.05, 0.8, 0.05, 0.36), new THREE.Vector4(0.95, 0.05, 1.7, u > 4 ? 0.4 : 0.001), new THREE.Vector4(0, -9, 0, 0.1)] }} />
      {bags && u > 4 && <Bag geo={bags[1]} old={1} uniforms={{ ...common, ...lights, uOn: ease((u - 4) / 1.2) }} position={[0.95, -0.42, 1.7]} rotation={[0, 0.7, 0]} scale={1} />}
      {bags && <Bag geo={bags[0]} old={0} uniforms={{ ...common, ...lights }} position={[0, 0, 0]} rotation={[0, 0.3, 0]} scale={1.0} />}
      <Quad frag={SPECKS} uniforms={{ ...common, uOn: 1 }} blend />
    </>
  );
};

const NIGHT = "rgba(1,6,13,.92)";
const stroke = (px: number) => ({ paintOrder: "stroke fill", WebkitTextStroke: `${px}px ${NIGHT}`, strokeLinejoin: "round" }) as const;
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const Depth = ({ t }: { t: number }) => t >= REVEAL ? null : (
  <div style={{ position: "absolute", left: 64, top: 262, color: "#EAF7FA", fontSize: 150, fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: "tabular-nums", ...stroke(12) }}>
    {thousands(Math.round(depthAt(t)))}<span style={{ fontSize: 78, fontWeight: 600, marginLeft: 14 }}>m</span>
  </div>
);

/** Captions of the review frames. The final ones come from the word timings of the voice. */
const DRAFT: [number, number, string][] = [[1.6, 2.6, "Adivina hasta dónde"], [6, 8, "Me ha confundido"], [24, 26, "Él tampoco quería"], [27, 33, "nadie me mira"], [46.5, 49, "bolsa de plástico."]];
const TITLES: [number, number, string][] = [[20.8, 25.2, "Profundidad del Titanic"], [26.8, 30.2, "El pez más profundo jamás filmado"]];

export const Quien = ({ shift }: { shift?: [number, number][] }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const at = frame / fps;
  const t = at + (shift?.find(([a]) => Math.abs(a - at) < 0.02)?.[1] ?? 0);
  const label = TITLES.find(([a, b]) => t >= a && t < b), cap = DRAFT.find(([a, b]) => t >= a && t < b);
  return (
    <AbsoluteFill style={{ background: "#01060D", fontFamily: "Barlow Condensed" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true }}>
        {t < 4 ? <Surface t={t} /> : t < 10 ? <Turtle t={t} /> : t >= REVEAL ? <Reveal t={t} /> : t < 26 ? <Wreck t={t} /> : <Fish t={t} />}
      </ThreeCanvas>
      <Depth t={t} />
      {label && <div style={{ position: "absolute", left: 66, top: 418, width: 780, color: "#BFE6EE", fontSize: 54, fontWeight: 600, lineHeight: 1.05, ...stroke(9) }}>{label[2]}</div>}
      {t > 0.5 && t < 3.6 && <div style={{ position: "absolute", left: 60, top: 640, width: 860, color: "#fff", fontSize: 218, fontWeight: 700, lineHeight: 0.88, letterSpacing: -2, ...stroke(20) }}>¿QUIÉN TE HABLA?</div>}
      {cap && <div style={{ position: "absolute", left: 60, width: 860, bottom: 420, color: "#fff", fontSize: 108, fontWeight: 700, lineHeight: 1, ...stroke(16) }}>{cap[2]}</div>}
    </AbsoluteFill>
  );
};
