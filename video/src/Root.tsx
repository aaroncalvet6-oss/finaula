import { Composition } from "remotion";
import { Luna400 } from "./Luna400";
import { TOTAL_S } from "./semanas/data";
import { Semanas } from "./semanas/Semanas";
import { FPS, TOTAL } from "./timeline";

const vertical = { width: 1080, height: 1920, fps: FPS };

export const Root = () => (
  <>
    <Composition id="Luna400" component={Luna400} {...vertical} durationInFrames={TOTAL * FPS} />
    <Composition id="Semanas" component={Semanas} {...vertical} durationInFrames={TOTAL_S * FPS} />
  </>
);
