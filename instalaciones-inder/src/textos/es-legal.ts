/**
 * Textos legales en castellano. Los {datos} salen de src/data/negocio.ts;
 * si faltan nif, email o titulares se ve un hueco marcado: [NIF], [EMAIL], [TITULARES].
 */
export interface SeccionLegal {
  titulo: string;
  parrafos?: string[];
  lista?: string[];
}

export interface PaginaLegal {
  titulo: string;
  descripcion: string;
  secciones: SeccionLegal[];
}

export const esLegal: { aviso: PaginaLegal; privacidad: PaginaLegal } = {
  aviso: {
    titulo: "Aviso legal",
    descripcion: "Quién es el responsable de la web de {nombreCorto} y en qué condiciones se usa.",
    secciones: [
      {
        titulo: "Quién está detrás de esta web",
        parrafos: [
          "Estos son los datos del titular, según el artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI):",
        ],
        lista: [
          "Titular: {nombre}, comunidad de bienes",
          "Comuneros: {titulares}",
          "NIF: {nif}",
          "Domicilio: {direccion}",
          "Teléfono: {telefono}",
          "Correo electrónico: {email}",
        ],
      },
      {
        titulo: "Para qué sirve",
        parrafos: [
          "Esta web informa de la actividad de {nombreCorto} y de cómo ponerse en contacto. No se vende ni se contrata nada a través de ella.",
        ],
      },
      {
        titulo: "Uso de la web",
        parrafos: [
          "Puedes consultarla libremente y sin registrarte. Te pedimos que no la uses para nada ilegal ni que pueda dañarla.",
          "Intentamos que la información esté al día. Si ves un error, avísanos y lo corregimos.",
        ],
      },
      {
        titulo: "Contenidos",
        parrafos: [
          "Los textos propios y el diseño no se pueden copiar con fines comerciales sin permiso. Las reseñas son opiniones que sus autores publicaron en Google y se reproducen tal cual.",
        ],
      },
      {
        titulo: "Enlaces a otras webs",
        parrafos: [
          "Algunos enlaces llevan a servicios de otras empresas, como Google Maps. Cada una tiene sus propias condiciones y no controlamos su contenido.",
        ],
      },
      {
        titulo: "Ley aplicable",
        parrafos: ["Esta web se rige por la ley española."],
      },
    ],
  },
  privacidad: {
    titulo: "Política de privacidad",
    descripcion: "Qué datos trata {nombreCorto} cuando visitas la web o llamas por teléfono.",
    secciones: [
      {
        titulo: "En pocas palabras",
        parrafos: [
          "Esta web no usa cookies, no mide las visitas y no tiene formularios. Solo tratamos los datos que tú nos das cuando nos llamas o nos escribes.",
        ],
      },
      {
        titulo: "Responsable",
        lista: [
          "{nombre}, NIF {nif}",
          "Comuneros: {titulares}",
          "{direccion}",
          "Teléfono: {telefono}",
          "Correo electrónico: {email}",
        ],
      },
      {
        titulo: "Qué datos usamos y para qué",
        parrafos: [
          "Cuando contactas con nosotros usamos tu nombre, tu teléfono, tu dirección y lo que nos cuentes del trabajo. Sirven para atenderte, darte un precio, hacer el trabajo y facturarlo.",
          "La base legal es la preparación o el cumplimiento del encargo que nos haces y, para las facturas, nuestras obligaciones legales.",
        ],
      },
      {
        titulo: "Cuánto tiempo los guardamos",
        parrafos: [
          "Mientras haga falta para atenderte. Si hay trabajo y factura, durante los plazos que marca la ley.",
        ],
      },
      {
        titulo: "Con quién los compartimos",
        parrafos: [
          "No vendemos ni cedemos tus datos, salvo que una ley nos obligue.",
          "La empresa que aloja la web puede registrar datos técnicos, como la dirección IP, para que funcione y sea segura. Si pulsas un enlace a Google Maps o a otro servicio, pasas a su web y se aplica su política de privacidad.",
        ],
      },
      {
        titulo: "Tus derechos",
        parrafos: [
          "Puedes pedir el acceso a tus datos, su corrección, su borrado, su portabilidad, que limitemos su uso u oponerte a él. Escríbenos a {email} o a {direccion}.",
          "Si crees que no lo hemos hecho bien, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).",
        ],
      },
    ],
  },
};

export type TextosLegales = typeof esLegal;
