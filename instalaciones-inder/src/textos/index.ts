import { negocio, direccionCompleta } from "../data/negocio";
import { es, type Textos } from "./es";
import { esLegal, type TextosLegales } from "./es-legal";

/** Para añadir valenciano: importa va.ts y va-legal.ts y añade aquí `va: { textos: va, legal: vaLegal }`. */
export const idiomas = {
  es: { textos: es, legal: esLegal },
} satisfies Record<string, { textos: Textos; legal: TextosLegales }>;

export type { Textos };
export type Idioma = keyof typeof idiomas;

const datos: Record<string, string> = {
  nombre: negocio.nombre,
  nombreCorto: negocio.nombreCorto,
  localidad: negocio.direccion.localidad,
  telefono: negocio.telefono.visible,
  direccion: direccionCompleta,
  nota: negocio.google.nota,
  sobre: negocio.google.sobre,
  resenas: negocio.google.resenas,
  fecha: negocio.google.fecha,
  fundacion: negocio.fundacion,
  nif: negocio.nif,
  email: negocio.email,
  titulares: negocio.titulares,
};

export interface Trozo {
  texto: string;
  falta: boolean;
}

/** Parte un texto en trozos y marca los datos que faltan como huecos visibles: [NIF]. */
export function trocear(plantilla: string, extra: Record<string, string> = {}): Trozo[] {
  return plantilla
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((parte) => {
      const clave = /^\{(\w+)\}$/.exec(parte)?.[1];
      if (!clave) return { texto: parte, falta: false };
      const valor = extra[clave] ?? datos[clave];
      return valor ? { texto: valor, falta: false } : { texto: `[${clave.toUpperCase()}]`, falta: true };
    });
}

export function rellenar(plantilla: string, extra?: Record<string, string>): string {
  return trocear(plantilla, extra)
    .map((trozo) => trozo.texto)
    .join("");
}
