import { negocio } from "./negocio";
import { PUBLICADA, URL_WEB } from "./publicacion";

/**
 * JSON-LD con los datos confirmados. Los vacíos no salen.
 * Sin aggregateRating a propósito: las reseñas son de Google, no propias.
 */
export const schemaNegocio: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "Plumber",
  name: negocio.nombre,
  telephone: negocio.telefono.enlace.replace("tel:", ""),
  address: {
    "@type": "PostalAddress",
    streetAddress: negocio.direccion.calle,
    postalCode: negocio.direccion.cp,
    addressLocality: negocio.direccion.localidad,
    addressRegion: negocio.direccion.provincia,
    addressCountry: "ES",
  },
  ...(PUBLICADA && { url: URL_WEB }),
  ...(negocio.email && { email: negocio.email }),
  ...(negocio.nif && { taxID: negocio.nif }),
  ...(negocio.fundacion && { foundingDate: negocio.fundacion }),
  ...(negocio.zona && { areaServed: negocio.zona }),
  ...(negocio.horario.length > 0 && { openingHours: negocio.horario.map((tramo) => tramo.schema) }),
  ...(negocio.google.enlace && { sameAs: [negocio.google.enlace] }),
};
