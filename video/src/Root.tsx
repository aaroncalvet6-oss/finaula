import { Composition } from "remotion";
import { Luna400 } from "./Luna400";
import { FPS, TOTAL } from "./timeline";

export const Root = () => (
  <Composition id="Luna400" component={Luna400} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL * FPS} />
);
