# Pendientes

Todo se rellena en `src/data/negocio.ts`, salvo que se diga otra cosa.

## Obligatorio antes de publicar

- [ ] **NIF** de la comunidad de bienes (`nif`). Hueco [NIF] en las páginas legales.
- [ ] **Email** (`email`). Hueco [EMAIL].
- [ ] **Titulares**: nombre y apellidos de los comuneros (`titulares`). Hueco [TITULARES].
- [ ] **Servicios**: confirmar los cinco y sus frases (`src/textos/es.ts`) y poner `confirmado.servicios` en `true`.
- [ ] **Cómo trabajan**: confirmar los cuatro pasos, sobre todo que dan el precio antes de empezar, y poner `confirmado.pasos` en `true`.
- [ ] **Dominio** (`web`).
- [ ] **Textos legales**: que los revise su gestoría o un abogado. Son un borrador.
- [ ] **Permiso** del negocio para publicar la web y las reseñas con nombre e inicial.
- [ ] **«Cómo llegar»**: pulsarlo y comprobar que Google Maps lleva a su puerta (`busquedaMapa`). No se ha podido probar.
- [ ] **Llamada real**: probarla desde un iPhone y un Android.

## Mejora la web

- [ ] **Horario** (`horario`)
- [ ] **WhatsApp**: si lo usan y con qué número (`whatsapp`)
- [ ] **Enlace a su ficha de Google** (`google.enlace`)
- [ ] **Zona de trabajo** (`zona`)
- [ ] **Año de fundación** (`fundacion`)
- [ ] **Logo** (`logo`)
- [ ] **Fotos** propias de trabajos, del equipo o de la furgoneta (`fotos`)
- [ ] **Nota de Google**: 4,6 con 16 reseñas es de enero de 2027. Actualizarla de vez en cuando, con su fecha.

## No se menciona hasta que lo confirmen

Urgencias 24 h, gas, calefacción, aire acondicionado, garantías, precios y años de experiencia. El build falla si aparecen fuera de las reseñas. Si confirman alguno, quítalo de la lista de `scripts/comprobar.mjs`.
