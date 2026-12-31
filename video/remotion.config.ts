import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("swangle");
Config.setBrowserExecutable("/opt/pw-browsers/chromium_headless_shell");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
