import { loadFont } from "@remotion/fonts";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Coast } from "./Coast";
import { Overlay } from "./Overlay";
import { Space } from "./Space";
import { FPS, T } from "./timeline";
import { useTextures } from "./util";

loadFont({ family: "Bricolage", url: staticFile("gen/bricolage-grotesque-latin.woff2"), weight: "200 800" });

export const Luna400 = () => {
  const t = useCurrentFrame() / FPS;
  const tex = useTextures();
  const space = t >= T.space && t < T.back;
  return (
    <AbsoluteFill style={{ background: "#0B0E14" }}>
      {tex && (
        <ThreeCanvas key={space ? "space" : "coast"} width={1080} height={1920} flat linear dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          {space ? <Space time={t} tex={tex} /> : <Coast time={t} tex={tex} />}
        </ThreeCanvas>
      )}
      <Overlay t={t} />
      <Audio src={staticFile("gen/mezcla.wav")} />
    </AbsoluteFill>
  );
};
