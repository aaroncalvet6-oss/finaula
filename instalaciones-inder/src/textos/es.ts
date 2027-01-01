/**
 * Textos en castellano. Para añadir otro idioma, copia este archivo (por ejemplo, va.ts),
 * tradúcelo y regístralo en index.ts. Los {datos} entre llaves salen de src/data/negocio.ts.
 */
export const es = {
  idioma: "es",
  locale: "es_ES",
  meta: {
    titulo: "Fontanero en {localidad} | {nombreCorto}",
    descripcion:
      "Fontanero en {localidad} (Castellón). Llama a {nombreCorto} al {telefono} y cuéntanos qué te pasa. {nota} sobre {sobre} en Google con {resenas} reseñas.",
    imagenAlt: "{nombreCorto}, fontanero en {localidad}",
  },
  comun: {
    saltar: "Ir al contenido",
    llamar: "Llamar",
    comoLlegar: "Cómo llegar",
    borrador: "Borrador por confirmar",
    contactoRapido: "Contacto rápido",
  },
  hero: {
    // Cada elemento es una línea del titular.
    titular: ["Tu fontanero", "en {localidad}"],
    entrada: "¿Se sale el agua? Cierra la llave de paso y llámanos.",
    llamada: "Llámanos",
    nota: "{nota} sobre {sobre} en Google",
    notaDetalle: "{resenas} reseñas, {fecha}",
  },
  servicios: {
    titulo: "¿Qué se ha estropeado?",
    lista: [
      {
        nombre: "Fugas y averías",
        frase:
          "Hay una mancha en el techo o el contador corre con todo cerrado. Buscamos de dónde sale el agua y lo reparamos.",
      },
      {
        nombre: "Grifos y cisternas",
        frase:
          "El grifo gotea o la cisterna no para de llenarse. Cambiamos la pieza que falla o te decimos si toca poner uno nuevo.",
      },
      {
        nombre: "Desatascos",
        frase:
          "El fregadero traga lento o el váter sube en vez de bajar. No eches más productos: llama y lo desatascamos.",
      },
      {
        nombre: "Termos de agua",
        frase: "La ducha sale fría o el termo pierde por abajo. Miramos si se puede arreglar o si hay que cambiarlo.",
      },
      {
        nombre: "Baños y cocinas",
        frase:
          "Quieres cambiar la bañera por una ducha o mover el fregadero. Instalamos las tomas, los desagües y los sanitarios.",
      },
    ],
  },
  trabajos: { titulo: "Trabajos nuestros" },
  resenas: {
    titulo: "Lo que cuentan los clientes",
    sobre: "sobre {sobre}",
    detalle: "{resenas} reseñas en Google, {fecha}",
    estrellas: "{n} de 5 estrellas",
    enlace: "Ver las reseñas en Google",
  },
  pasos: {
    titulo: "Así trabajamos",
    lista: [
      { nombre: "Llamas", frase: "Nos cuentas qué pasa y dónde estás." },
      { nombre: "Lo vemos", frase: "Vamos a mirar la avería o la obra." },
      { nombre: "Te decimos el precio", frase: "Antes de empezar. Tú decides." },
      { nombre: "Lo arreglamos", frase: "Y comprobamos contigo que funciona." },
    ],
  },
  contacto: {
    titulo: "Llama y cuéntanos qué pasa",
    telefono: "Teléfono",
    direccion: "Dirección",
    horario: "Horario",
    whatsapp: "WhatsApp",
    escribir: "Escribir por WhatsApp",
    email: "Correo",
    zona: "Zona de trabajo",
  },
  pie: {
    desde: "Desde {fundacion}",
    legal: "Legal",
    inicio: "Volver al inicio",
  },
  noEncontrada: {
    titulo: "Esta página no existe",
    frase: "Puede que el enlace esté mal escrito. Si tienes una avería, llámanos.",
  },
};

export type Textos = typeof es;
