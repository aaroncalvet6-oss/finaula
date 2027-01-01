# Instalaciones Inder C.B.

Web de una página, más aviso legal y privacidad. Astro estático, sin JavaScript en el navegador, sin cookies y sin peticiones a terceros.

## Ver la web en tu ordenador

Necesitas Node 22.23.4 o superior.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` genera la web en `dist/` y la revisa: teléfonos, enlaces, `noindex`, reseñas literales y temas sin confirmar.

## Cambiar datos

| Qué | Dónde |
| --- | --- |
| Teléfono, dirección, horario, email, NIF, WhatsApp, reseñas… | `src/data/negocio.ts` |
| Textos de la página | `src/textos/es.ts` |
| Textos legales | `src/textos/es-legal.ts` |
| Fotos | archivo en `src/assets/fotos/` y su nombre en `fotos`, en `negocio.ts` |
| Logo | archivo en `src/assets/logo/` y su nombre en `logo`, en `negocio.ts` |

- Un dato vacío no se muestra. Al rellenarlo, aparece su bloque.
- La etiqueta «Borrador por confirmar» se quita con `confirmado`, en `negocio.ts`.
- Lo que falta por pedir está en [PENDIENTES.md](PENDIENTES.md).

**Añadir valenciano:** copia `es.ts` y `es-legal.ts` como `va.ts` y `va-legal.ts`, tradúcelos, regístralos en `src/textos/index.ts` y crea `src/pages/va/index.astro` con `<Inicio idioma="va" />`. Faltará añadir las páginas legales en valenciano, apuntar a ellas desde el pie y poner un enlace para cambiar de idioma.

## Publicar

| | Netlify | Cloudflare Pages |
| --- | --- | --- |
| Carpeta raíz | `instalaciones-inder` | `instalaciones-inder` |
| Comando | `npm run build` (ya en `netlify.toml`) | `npm run build` |
| Carpeta publicada | `dist` | `dist` |

La carpeta raíz se llama *Base directory* en Netlify y *Root directory* en Cloudflare. Si pasas la web a su propio repositorio, déjala vacía.

**Mientras no esté lista**, no toques nada: `PUBLICADA` vale `false` y todas las páginas llevan `noindex`.

**Para abrirla a Google:**

1. Resuelve lo obligatorio de `PENDIENTES.md`.
2. Pon el dominio en `web`, dentro de `negocio.ts`.
3. Crea la variable de entorno `PUBLICADA` con valor `true` en el alojamiento, solo para producción.
4. Vuelve a desplegar. El build avisa si quedan huecos legales o secciones en borrador.
