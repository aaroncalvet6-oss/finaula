import { URL_WEB } from "../data/publicacion";

// No se bloquea el rastreo aunque la web no esté publicada: si Google no puede entrar,
// tampoco puede leer el noindex.
export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", URL_WEB).href}\n`);
}
