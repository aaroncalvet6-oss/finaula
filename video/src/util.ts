import { useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

export type Tex = Record<"moon" | "detail" | "earth" | "clouds", THREE.Texture>;

export const useTextures = () => {
  const [tex, setTex] = useState<Tex | null>(null);
  const [handle] = useState(() => delayRender("textures", { timeoutInMilliseconds: 110000 }));
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const names = ["moon", "detail", "earth", "clouds"] as const;
    Promise.all(names.map((n) => loader.loadAsync(staticFile(`tex/${n}.png`))))
      .then((all) => {
        all.forEach((t, i) => {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = names[i] === "detail" ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
          t.colorSpace = THREE.NoColorSpace;
          t.anisotropy = 4;
        });
        setTex(Object.fromEntries(names.map((n, i) => [n, all[i]])) as Tex);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle]);
  return tex;
};

/** GLSL3 material whose uniforms are refreshed on every render. */
export const useShader = (
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, unknown>,
  options: THREE.ShaderMaterialParameters = {},
) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader,
        fragmentShader: `out vec4 outColor;\n${fragmentShader}`,
        uniforms: Object.fromEntries(Object.keys(uniforms).map((k) => [k, { value: uniforms[k] }])),
        ...options,
      }),
    // The programs are static: only uniform values change between frames.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vertexShader, fragmentShader],
  );
  for (const k of Object.keys(uniforms)) material.uniforms[k].value = uniforms[k];
  return material;
};

export const random = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
