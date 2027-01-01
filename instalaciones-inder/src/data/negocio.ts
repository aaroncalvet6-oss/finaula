/**
 * Todos los datos del negocio. Es el único archivo que hay que tocar para cambiarlos.
 * Un dato vacío ("" o []) no se muestra en la web. Lo que falta está en PENDIENTES.md.
 */

export interface Resena {
  autor: string;
  estrellas: number;
  /** Copia literal de Google. No corregir ni recortar. */
  texto: string;
}

export interface TramoHorario {
  /** Como se lee en la web: "Lunes a viernes". */
  dias: string;
  /** "8:00 a 18:00" */
  horas: string;
  /** El mismo tramo para Google: "Mo-Fr 08:00-18:00". */
  schema: string;
}

export interface Foto {
  /** Nombre del archivo dentro de src/assets/fotos. */
  archivo: string;
  /** Qué se ve en la foto, para quien no puede verla. */
  descripcion: string;
}

export interface Negocio {
  nombre: string;
  nombreCorto: string;
  telefono: { visible: string; enlace: string };
  direccion: {
    calle: string;
    cp: string;
    localidad: string;
    provincia: string;
    /** Lo que se busca en Google Maps al pulsar "Cómo llegar". */
    busquedaMapa: string;
  };
  google: { nota: string; sobre: string; resenas: string; fecha: string; enlace: string };
  resenas: Resena[];
  web: string;
  horario: TramoHorario[];
  email: string;
  nif: string;
  titulares: string;
  whatsapp: string;
  zona: string;
  fundacion: string;
  logo: string;
  fotos: Foto[];
  confirmado: { servicios: boolean; pasos: boolean };
}

export const negocio: Negocio = {
  // ── Confirmados ───────────────────────────────────────────
  nombre: "Instalaciones Inder C.B.",
  nombreCorto: "Instalaciones Inder",
  telefono: { visible: "609 66 19 84", enlace: "tel:+34609661984" },
  direccion: {
    calle: "Carrer de Peníscola, 64, b",
    cp: "12580",
    localidad: "Benicarló",
    provincia: "Castelló",
    busquedaMapa: "Carrer de Peníscola, 64, 12580 Benicarló, Castelló",
  },
  google: {
    nota: "4,6",
    sobre: "5",
    resenas: "16",
    fecha: "enero de 2027",
    enlace: "", // pendiente: dirección de su ficha de Google
  },
  resenas: [
    {
      autor: "Antonio Juan G.",
      estrellas: 5,
      texto:
        "Buenos profesionales y mejores personas y te aconsejan lo mejor y más económico, los recomiendo, soy cliente desde hace 15 años y no me han defraudado nunca.",
    },
    {
      autor: "Isi I.",
      estrellas: 5,
      texto:
        "Rapidez en la atención, gran profesionalidad y precio muy económico. Sin duda alguna, muy recomendable.",
    },
    {
      autor: "Juan Carlos M.",
      estrellas: 5,
      texto: "Trabajadores rápidos, buenos y formales. Precio muy ajustado. Seguro que repetiré con ellos.",
    },
  ],

  // ── Pendientes (vacío = no se muestra) ────────────────────
  web: "", // "https://www.ejemplo.es"
  horario: [], // [{ dias: "Lunes a viernes", horas: "8:00 a 18:00", schema: "Mo-Fr 08:00-18:00" }]
  email: "",
  nif: "",
  titulares: "", // nombre y apellidos de los comuneros
  whatsapp: "", // con prefijo y sin espacios: "34600000000"
  zona: "", // "Benicarló, Vinaròs y Peñíscola"
  fundacion: "", // "1998"
  logo: "", // archivo dentro de src/assets/logo: "logo.svg"
  fotos: [], // [{ archivo: "bano.jpg", descripcion: "Plato de ducha recién instalado" }]

  // Con false se ve la etiqueta "Borrador por confirmar" en esa sección.
  confirmado: { servicios: false, pasos: false },
};

export const enlaceMapa = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  negocio.direccion.busquedaMapa,
)}`;

export const enlaceWhatsapp = negocio.whatsapp ? `https://wa.me/${negocio.whatsapp}` : "";

export const direccionCompleta = `${negocio.direccion.calle}, ${negocio.direccion.cp} ${negocio.direccion.localidad}, ${negocio.direccion.provincia}`;
