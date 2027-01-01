import { negocio } from "./negocio";

/**
 * Mientras PUBLICADA no valga "true", todas las páginas llevan noindex.
 * Se cambia en las variables de entorno del alojamiento, no en el código.
 */
export const PUBLICADA = process.env.PUBLICADA === "true";

/** Dominio de la web: el de negocio.ts o, si falta, el que asigna Netlify o Cloudflare Pages. */
const direccion = negocio.web || process.env.URL || process.env.CF_PAGES_URL || "";

if (PUBLICADA && !direccion) {
  throw new Error('PUBLICADA=true pero falta el dominio: rellena "web" en src/data/negocio.ts.');
}

export const URL_WEB = direccion || "http://localhost:4321";
