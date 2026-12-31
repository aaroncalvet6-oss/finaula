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
