# Fuentes de los vídeos

Estados: **Verificado** (página abierta y dato leído), **Pendiente** (no se ha podido abrir) y
**Calculado** (sale de otros datos con la fórmula indicada). Nada se renderiza con datos pendientes.

## 01 · ¿Y si la Luna estuviera a 400 km?

| Id | Dato | Fuente | Estado |
| --- | --- | --- | --- |
| L-1 | Distancia media Tierra-Luna entre centros: 384.400 km | [NASA NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) | Verificado (31/12/2026) |
| L-2 | Radio medio de la Luna: 1.737,4 km. Radio medio de la Tierra: 6.371 km | Misma página | Verificado (31/12/2026) |
| L-3 | Densidad media: Luna 3.344 kg/m³, Tierra 5.513 kg/m³ | Misma página y [ficha de la Tierra](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) | Verificado (31/12/2026) |
| L-4 | Límite de Roche de un cuerpo fluido: 2,44 · R · (ρ Tierra / ρ Luna)^(1/3) | [Wikipedia, Roche limit](https://en.wikipedia.org/wiki/Roche_limit) | Verificado (31/12/2026) |
| L-5 | Dentro de ese límite un cuerpo en órbita puede deshacerse en anillos | Misma página | Verificado (31/12/2026) |
| L-6 | La fuerza de marea depende del inverso del cubo de la distancia | [Wikipedia, Tidal force](https://en.wikipedia.org/wiki/Tidal_force) | Verificado (31/12/2026) |
| L-7 | La Luna se aleja 3,8 cm al año (solo para la simplificación 1) | [NASA NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) | Verificado (31/12/2026) |
| C-1 | Distancia actual entre superficies: 376.292 km | L-1 menos los dos radios | Calculado |
| C-2 | Límite de Roche: 18.364 km entre centros, 10.256 km entre superficies | L-2, L-3, L-4 | Calculado |
| C-3 | A 400 km la Luna mediría 109° y taparía el 42 % del cielo | 2·asen(1.737/2.137); 1 − cos(54,4°) | Calculado |
| C-4 | Fuerza de marea: ×8 a mitad de distancia, ×1.000 a una décima parte | L-6, con distancias entre centros | Calculado |
| C-5 | Mitad de distancia = 184.092 km entre superficies; una décima parte = 30.332 km | L-1, L-2 | Calculado |

## 02 · ¿Toda tu vida cabe en esta pantalla?

Todo sale del INE, consultado el 31/12/2026. Encuesta = Encuesta de Empleo del Tiempo 2024-2025
(personas de 10 y más años, publicada el 16/12/2026).

| Id | Dato | Fuente | Estado |
| --- | --- | --- | --- |
| S-1 | Esperanza de vida al nacer en 2025, ambos sexos: 84,05 años | [INE, Tablas de mortalidad](https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736177004&menu=ultiDatos&idp=1254735573002) | Verificado (31/12/2026) |
| S-2 | Minutos al día por actividad y edad (dormir, trabajo remunerado, hogar y familia, ver televisión y vídeos, informática, comidas, aseo, estudios, trayectos) | [INE, tabla 83237](https://www.ine.es/jaxi/Tabla.htm?tpx=83237&L=0) | Verificado (31/12/2026) |
| S-3 | Minutos al día en redes sociales (9), mensajes (1), videollamadas y llamadas (2) y videojuegos (4 + 4 + 2) | [INE, tabla 83249](https://www.ine.es/jaxi/Tabla.htm?tpx=83249&L=0) | Verificado (31/12/2026) |
| S-4 | 4.386 semanas de vida | S-1 × 365,25 / 7 | Calculado |
| S-5 | Dormir 1.671, trabajar 376, pantallas 507, tareas de casa 394 semanas | S-2 y S-3: minutos de cada grupo de edad × años que se pasan en él | Calculado |
| S-6 | Comer (305), aseo (163), estudiar (249) y trayectos y tiempo sin especificar (187): 904 semanas | S-2, mismo método | Calculado |
| S-7 | Quedan 1.438 semanas tras los cuatro bloques y 534 tras el quinto (unos 10 años) | S-4 menos S-5 y S-6 | Calculado |

Método: años por tramo de edad: 0-9 (10), 10-15 (6), 16-24 (9), 25-44 (20), 45-64 (20) y 65-84,05
(19,05). La encuesta no cubre a los menores de 10 años: se les asignan los valores del grupo de
10-15, con 0 minutos de trabajo y de tareas. S-3 no se publica por edad: se usa la media a todas
las edades. «Pantallas» suma televisión y vídeos, informática y S-3.
