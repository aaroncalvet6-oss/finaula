import { Composition, Still } from "remotion";
import { Luna400 } from "./Luna400";
import { Portada, Quien } from "./quien/Quien";
import { TOTAL_S as QUIEN_S } from "./quien/timeline";
import { TOTAL_S } from "./semanas/data";
import { Semanas } from "./semanas/Semanas";
import { FPS, TOTAL } from "./timeline";

const vertical = { width: 1080, height: 1920, fps: FPS };

export const Root = () => (
  <>
    <Composition id="Luna400" component={Luna400} {...vertical} durationInFrames={TOTAL * FPS} />
    <Composition id="Semanas" component={Semanas} {...vertical} durationInFrames={TOTAL_S * FPS} />
    <Composition id="Quien" component={Quien} {...vertical} durationInFrames={QUIEN_S * FPS} />
    <Still id="QuienPortada" component={Portada} width={1080} height={1920} />
  </>
);
