// Revisa la web ya construida (dist/). Falla si un enlace de teléfono no es el correcto,
// si hay enlaces internos rotos, si falta o sobra el noindex o si se cuela algo sin confirmar.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { negocio } from "../src/data/negocio.ts";

const dist = new URL("../dist/", import.meta.url).pathname;
const publicada = process.env.PUBLICADA === "true";
const errores = [];
const avisos = [];
let telefonos = 0;

const { visible, enlace } = negocio.telefono;
if (enlace !== `tel:+34${visible.replace(/\D/g, "")}`) errores.push(`El teléfono visible (${visible}) no coincide con ${enlace}`);

const paginas = readdirSync(dist, { recursive: true }).map(String).filter((ruta) => ruta.endsWith(".html"));
for (const pagina of paginas) {
  const html = readFileSync(join(dist, pagina), "utf8");
  const error = (mensaje) => errores.push(`${pagina}: ${mensaje}`);

  const enlaces = [...html.matchAll(/<a\b[^>]*?href="([^"]*)"/g)].map((m) => m[1]);
  const llamadas = enlaces.filter((href) => href.startsWith("tel:"));
  telefonos += llamadas.length;
  if (!llamadas.length) error("no tiene ningún enlace para llamar");
  for (const href of llamadas) if (href !== enlace) error(`enlace de teléfono incorrecto: ${href}`);

  for (const href of enlaces.filter((h) => h.startsWith("/") || h.startsWith("#"))) {
    const [ruta, ancla] = href.split("#");
    const archivo = ruta ? join(dist, ruta, ruta.endsWith("/") ? "index.html" : "") : join(dist, pagina);
    if (!existsSync(archivo)) error(`enlace roto: ${href}`);
    else if (ancla && !readFileSync(archivo, "utf8").includes(`id="${ancla}"`)) error(`ancla rota: ${href}`);
  }

  const noindex = html.includes('name="robots" content="noindex"');
  if (!publicada && !noindex) error("falta el noindex y la web no está publicada");
  if (publicada && noindex && pagina !== "404.html") error("lleva noindex aunque PUBLICADA=true");

  if (html.includes("aggregateRating")) error("el JSON-LD no debe llevar aggregateRating");
  if (/<(script(?![^>]*ld\+json)|iframe)\b/.test(html)) error("hay JavaScript o un iframe");

  const texto = html.replace(/<blockquote.*?<\/blockquote>|<style.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ");
  const prohibido = texto.match(/\b(urgencias?|24 ?h(oras)?|gas|calefacci[oó]n|aire acondicionado|garant[ií]as?|años de experiencia|\d+ ?€)(?![\wáéíóúñ])/i);
  if (prohibido) error(`menciona algo sin confirmar: «${prohibido[0]}»`);

  const huecos = [...new Set(texto.match(/\[(NIF|EMAIL|TITULARES)\]/g) ?? [])];
  if (publicada && huecos.length) avisos.push(`${pagina}: quedan huecos ${huecos.join(" ")}`);
}
const portada = readFileSync(join(dist, "index.html"), "utf8");
for (const { autor, texto } of negocio.resenas) if (!portada.includes(texto)) errores.push(`La reseña de ${autor} no sale literal`);
if (publicada) for (const [seccion, ok] of Object.entries(negocio.confirmado)) if (!ok) avisos.push(`la sección "${seccion}" sigue como borrador`);

for (const aviso of avisos) console.warn(`AVISO  ${aviso}`);
for (const error of errores) console.error(`ERROR  ${error}`);
console.log(`${paginas.length} páginas, ${telefonos} enlaces de teléfono a ${enlace}, ${errores.length} errores. PUBLICADA=${publicada}`);
process.exit(errores.length ? 1 : 0);
