import { loadFont } from "@remotion/fonts";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { useShader } from "../util";
import { BOTTOM, OPEN } from "./deep";
import { DIVER } from "./diver";
import { FISH } from "./fish";
import { BAG_F, BAG_V, FLOOR, SPECKS } from "./floor";
import words from "./palabras.json";
import { CALM, depthAt, ease, FLOOR_AT, REVEAL, TOTAL_S } from "./timeline";
import { TURTLE } from "./turtle";
import { BASE, HEAD, SURFACE } from "./water";
import { WRECK } from "./wreck";

for (const w of ["600", "700"]) loadFont({ family: "Barlow Condensed", url: staticFile(`gen/barlow-condensed-latin-${w}-normal.woff2`), weight: w });

const FULL = "void main(){ gl_Position = vec4(position.xy,0.,1.); }";
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const useCommon = (at: number) => {
  const { gl } = useThree();
  // The last shot is the start of the video again, 55 s earlier.
  const t = at >= CALM ? at - TOTAL_S : at;
  const d = depthAt(t), fell = Math.min(t, FLOOR_AT);
  const dive = ease((t - 0.3) / 0.9) * (1 - ease((t - 1.6) / 2.8));
  return {
    uT: t, uD: d, uHem: t < 1.4 ? 0 : 0.8 * Math.max(0, Math.sin(t * 0.9 - 0.6)) ** 2 * ease((t - 1.4) / 0.6),
    uRes: gl.getDrawingBufferSize(new THREE.Vector2()),
    // Distance fallen, as the eye feels it: always moving, faster between stops.
    uFall: fell * 0.55 + Math.log(1 + d) * 1.5 + 9 * ease((t - 31.3) / 4.1) ** 2 + (t - fell) * 0.02,
    uPitch: -0.3 * (1 - ease((t - 0.3) / 0.7)) + 0.62 * dive + 0.045 * Math.sin(t * 0.5) * ease((t - 2) / 3),
    uRoll: (0.05 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9)) * (1 - 0.8 * ease((t - FLOOR_AT) / 0.5)),
  };
};
const Quad = ({ frag, uniforms, blend }: { frag: string; uniforms: Record<string, unknown>; blend?: boolean }) => {
  const m = useShader(FULL, BASE + HEAD + frag, uniforms, { depthTest: false, depthWrite: false, transparent: !!blend, blending: blend ? THREE.AdditiveBlending : THREE.NoBlending });
  return <mesh material={m} frustumCulled={false} renderOrder={blend ? 9 : -9}><planeGeometry args={[2, 2]} /></mesh>;
};

const Surface = ({ t }: { t: number }) => {
  const c = useCommon(t);
  // Height over the water: a slow fall that ends in the splash at 0.4 s.
  return <Quad frag={SURFACE} uniforms={{ ...c, uH: c.uT < 0.4 ? 0.05 + 1.5 * Math.pow(0.4 - c.uT, 0.9) : 0 }} />;
};

const Turtle = ({ t }: { t: number }) => {
  const u = t - 4, near = ease(u / 3.4), gone = Math.max(0, t - 7.7);
  return <Quad frag={TURTLE} uniforms={{ ...useCommon(t), uPos: v3(-0.9 + 0.62 * near, 0.7 - 0.7 * near + 0.05 * Math.sin(t * 2.1) + 1.5 * gone ** 2 + 0.15 * gone, 17 - 13.2 * near), uTurn: v3(-0.12 - 0.35 * ease(gone / 1.4), Math.PI + 0.42 - 0.1 * near, 0.1 * Math.sin(t)), uJaw: 0.1 + 0.52 * ease((t - 5.6) / 1.4) }} />;
};

const Diver = ({ t }: { t: number }) => {
  const drift = t - 9.2, y = -4.6 * (1 - ease(drift / 2.1)) + 0.05 * drift + 3.4 * Math.max(0, t - 15.4) ** 2;
  const turn = Math.PI + 0.06 + 0.1 * Math.sin(t * 0.5), lean = 0.05 * Math.sin(t * 0.9);
  const pos = v3(0.02, 0.12 + y, 4.5);
  // Inverse of local(): the shader needs the torch in camera space.
  const out = (x: number, h: number, z: number) => {
    const cl = Math.cos(lean), sl = Math.sin(lean), cy = Math.cos(turn), sy = Math.sin(turn);
    const X = cl * x - sl * h, Y = sl * x + cl * h;
    return v3(cy * X - sy * z, Y, sy * X + cy * z);
  };
  const beam = out(-0.8 + 0.15 * Math.sin(t * 0.8), -0.34 + 0.1 * Math.sin(t * 0.6), 0.5).normalize();
  return <Quad frag={DIVER} uniforms={{ ...useCommon(t), uPos: pos, uTurn: v3(0, turn, lean), uTorch: out(-0.35, 0.095, 0.64).add(pos), uBeam: beam }} />;
};

const Open = ({ t }: { t: number }) => <Quad frag={OPEN} uniforms={{ ...useCommon(t), uRay: ease((t - 16.9) / 0.7) * (1 - ease((t - 18.0) / 1.5)), uSnow: 1.9 + 1.6 * ease((t - 31.4) / 3) }} />;

const Wreck = ({ t }: { t: number }) => {
  const u = t - 20.2, y = -9 * (1 - ease(u / 2.1)) + 0.12 * u + 5 * Math.max(0, t - 24.9) ** 2;
  const lamp = (x: number, h: number, z: number, s: number, on: number, k: number) => new THREE.Vector4(x + 0.35 * Math.sin(t * 0.5 + k), h + y * (y > 0 ? 1 : 0.25) + 0.25 * Math.sin(t * 0.8 + k * 2), z, 1.7 * s * ease((t - on) / 0.9) * (1 - ease((t - 25.1) / 0.85)) * (0.85 + 0.15 * Math.sin(t * 2.3 + k)));
  return <Quad frag={WRECK} uniforms={{ ...useCommon(t), uPos: v3(0.75, -1.5 + y, 7.6), uTurn: v3(0, 0.55, 0.06), uSeen: 1 - ease((t - 25) / 0.9),
    uLamp: [lamp(-1.5, 0.6, 5.6, 1.1, 20.5, 0), lamp(1.7, 1.3, 7.4, 1, 21.0, 1), lamp(0.5, -1.3, 5.4, 0.8, 21.6, 2), lamp(2.8, -0.4, 8.6, 1.2, 22.2, 3), lamp(-0.4, 2.5, 7.6, 0.9, 22.7, 4), lamp(3.7, 2.6, 11.5, 1.5, 23.1, 5)] }} />;
};

const Fish = ({ t }: { t: number }) => {
  const come = ease((t - 26) / 2), go = ease((t - 29.4) / 1.9);
  return <Quad frag={FISH} uniforms={{ ...useCommon(t), uPos: v3(-0.75 + 0.73 * come + 1.5 * go, 0.05 + 0.17 * come + 0.05 * Math.sin(t * 1.3) + 0.5 * go, 5.4 - 1.5 * come + 2.6 * go), uTurn: v3(0.05, Math.PI + 1.15 - 0.62 * come + 1.35 * go, 0.05 * Math.sin(t)), uLook: new THREE.Vector2(0.004, 0), uSeen: ease((t - 26) / 1.1) * (1 - ease((t - 30.1) / 1.0)) }} />;
};

const Bottom = ({ t }: { t: number }) => {
  const flick = t < 43.75 ? (Math.sin(t * 71) > 0.1 ? 0.5 : 0.08) : 1;
  const on = t < 43.35 ? 0 : flick * (0.3 + 1.1 * ease((t - 43.6) / 2.4));
  const z = 15 - 7.5 * ease((t - 43.3) / 3.2), sway = 0.12 * Math.sin(t * 0.9);
  return <Quad frag={BOTTOM} uniforms={{ ...useCommon(t), uPitch: -0.02, uSince: t - FLOOR_AT, uGlow: ease((t - FLOOR_AT) / 1.5), uLampA: new THREE.Vector4(0.15 + sway, 1.55, z, on), uLampB: new THREE.Vector4(1.15 + sway, 1.5, z + 0.1, on * ease((t - 43.65) / 0.2)) }} />;
};

type BagData = { p: number[]; uv: number[]; i: number[] };
const useBags = () => {
  const [bags, set] = useState<THREE.BufferGeometry[] | null>(null);
  const [h] = useState(() => delayRender("bags"));
  useEffect(() => {
    Promise.all([0].map((n) => fetch(staticFile(`gen/bolsa-${n}.json`)).then((r) => r.json() as Promise<BagData>)))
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
  const u = t - REVEAL, wideOpen = ease((u - 4.6) / 1.3);
  const eye = v3(0.12 + 0.05 * Math.sin(t * 0.6) + 0.12 * wideOpen, 1.0 + 0.03 * Math.sin(t * 0.9), -3.7 + 0.16 * u);
  const aim = v3(0.02 + 0.16 * wideOpen, 0.5, 0);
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
  const wide = 0.24 + 0.24 * wideOpen;
  const lights = { uEye: eye, uLight: v3(1.1, 2.0, -3.6), uSpot: v3(0, 0.45, 0.1), uWide: wide, uOn: 0.25 + 0.75 * ease(u / 0.35) };
  return (
    <>
      <Quad frag={FLOOR} uniforms={{ ...common, uRoll: 0, uPitch: 0, ...lights, uAim: aim, uFoc: foc, uCam: new THREE.Matrix3().set(r.x, up.x, f.x, r.y, up.y, f.y, r.z, up.z, f.z), uShade: [new THREE.Vector4(0, 0.3, 0, 0.42), new THREE.Vector4(-0.05, 0.8, 0.05, 0.36), new THREE.Vector4(0.95, 0.05, 1.7, u > 4.6 ? 0.4 : 0.001), new THREE.Vector4(0, -9, 0, 0.1)] }} />
      {bags && u > 4.6 && <Bag geo={bags[0]} old={1} uniforms={{ ...common, ...lights, uOn: wideOpen }} position={[0.82, -0.36, 1.5]} rotation={[0.25, 2.7, 0.42]} scale={1} />}
      {bags && <Bag geo={bags[0]} old={0} uniforms={{ ...common, ...lights }} position={[0, 0, 0]} rotation={[0, 0.3, 0]} scale={1.0} />}
      <Quad frag={SPECKS} uniforms={{ ...common, uOn: 1 }} blend />
    </>
  );
};

const NIGHT = "rgba(1,6,13,.92)";
const stroke = (px: number) => ({ paintOrder: "stroke fill", WebkitTextStroke: `${px}px ${NIGHT}`, strokeLinejoin: "round" }) as const;
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const Depth = ({ t }: { t: number }) => t >= REVEAL && t < CALM ? null : (
  <div style={{ position: "absolute", left: 64, top: 262, color: "#EAF7FA", fontSize: 150, fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: "tabular-nums", ...stroke(12) }}>
    {thousands(t >= CALM ? 0 : Math.round(depthAt(t)))}<span style={{ fontSize: 78, fontWeight: 600, marginLeft: 14 }}>m</span>
  </div>
);

const NOTES: [number, number, string][] = [[10.6, 16.2, "Récord de buceo en el mar: 332 m"], [21.6, 25.4, "Profundidad del Titanic"], [27.3, 31, "El pez más profundo jamás filmado"], [50.9, CALM, "Dato real: hallaron una a 10.898 m"]];
const Note = ({ t }: { t: number }) => {
  const n = NOTES.find(([a, b]) => t >= a && t < b);
  if (!n) return null;
  const real = n[0] > REVEAL, on = ease((t - n[0]) / 0.35) * (real ? 1 : 1 - ease((t - n[1] + 0.3) / 0.3));
  return <div style={{ position: "absolute", left: 66, top: real ? 290 : 418, width: real ? 700 : 800, opacity: on, color: real ? "#fff" : "#BFE6EE", fontSize: real ? 92 : 56, fontWeight: real ? 700 : 600, lineHeight: 1.02, textWrap: "balance", ...stroke(real ? 14 : 9) }}>{n[2]}</div>;
};

type Word = { l: number; g: number; w: string; s: number; e: number };
const CAPTIONS = (words as Word[]).reduce<Word[][]>((out, w) => {
  const last = out[out.length - 1]?.[0];
  if (last && last.l === w.l && last.g === w.g) out[out.length - 1].push(w);
  else out.push([w]);
  return out;
}, []);
const Caption = ({ t }: { t: number }) => {
  const g = CAPTIONS.find((c, k) => t >= c[0].s - 0.05 && t < Math.min((CAPTIONS[k + 1]?.[0].s ?? 99) - 0.05, c[c.length - 1].e + 0.35));
  if (!g) return null;
  return (
    <div style={{ position: "absolute", left: 60, width: 865, bottom: 424, fontSize: 112, fontWeight: 700, lineHeight: 0.98, letterSpacing: -0.5, whiteSpace: "nowrap", transformOrigin: "0 60%", transform: `scale(${0.93 + 0.07 * ease((t - g[0].s + 0.05) / 0.12)})`, ...stroke(17) }}>
      {g.map((w, k) => <span key={k} style={{ color: t >= w.s - 0.03 && t < (g[k + 1]?.s ?? 99) - 0.03 ? "#8FEAF7" : "#fff" }}>{w.w}{k < g.length - 1 ? " " : ""}</span>)}
    </div>
  );
};

const Title = ({ t }: { t: number }) => {
  const on = ease((t - 0.45) / 0.2) * (1 - ease((t - 3.5) / 0.4));
  return on <= 0 ? null : <div style={{ position: "absolute", left: 60, top: 620, width: 860, opacity: on, color: "#fff", fontSize: 218, fontWeight: 700, lineHeight: 0.88, letterSpacing: -2, transformOrigin: "0 50%", transform: `scale(${1.12 - 0.12 * ease((t - 0.45) / 0.3) + 0.012 * t})`, ...stroke(20) }}>¿QUIÉN TE HABLA?</div>;
};

const Scene = ({ t }: { t: number }) =>
  t < 4.1 || t >= CALM ? <Surface t={t} /> : t < 9.4 ? <Turtle t={t} /> : t < 16.9 ? <Diver t={t} /> : t < 20.2 ? <Open t={t} /> : t < 26 ? <Wreck t={t} /> : t < 31.2 ? <Fish t={t} /> : t < FLOOR_AT ? <Open t={t} /> : t < REVEAL ? <Bottom t={t} /> : <Reveal t={t} />;

export const Quien = () => {
  const { width, height, fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{ background: "#01060D", fontFamily: "Barlow Condensed" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true }}><Scene t={t} /></ThreeCanvas>
      <Depth t={t} />
      <Note t={t} />
      <Title t={t} />
      <Caption t={t} />
      <Audio src={staticFile("gen/03-mezcla.wav")} />
    </AbsoluteFill>
  );
};

export const Portada = () => (
  <AbsoluteFill style={{ background: "#000", fontFamily: "Barlow Condensed", color: "#fff", fontWeight: 700 }}>
    <div style={{ position: "absolute", left: 70, top: 560, fontSize: 250, lineHeight: 0.9, letterSpacing: -4 }}>10.898 m</div>
    <div style={{ position: "absolute", left: 76, top: 850, width: 800, fontSize: 170, lineHeight: 0.92, color: "#3EC6E0" }}>¿Quién te habla?</div>
  </AbsoluteFill>
);
