# Los Diez — personajes 3D hechos con código

Diez personajes 3D originales, diseñados por **qwen4-max** y construidos **por código**, sin un solo
modelo importado (cero GLB, cero Blender). El método es el de
[andrewtdiz/anime-pilot](https://github.com/andrewtdiz/anime-pilot) (Clay Engine) portado a three.js.

Vivo: **https://carisma-10.pages.dev**

- Arrastra (o un dedo) para girar la cámara; rueda / pinza para acercar.
- Pulsa un nombre para abrir su ficha y ver cómo se mueve.
- Botones: **Parado · Andar · Correr · Su firma** (la firma es el gesto propio de cada uno).

## Qué se aprendió del sistema original

anime-pilot no modela a mano: describe. Cada personaje es una **tabla de medidas** (altura, cabeza,
hombros, pecho, cintura, cadera, barriga, brazos, piernas) más un puñado de rasgos (pelo, tocado,
extras, cara) y un bloque de **movimiento** (cadencia, zancada, rebote, cimbreo, inclinación,
brazos, puntillas, levita). De esa tabla sale todo: geometría, esqueleto y forma de andar.

Lo que se ha portado, pieza por pieza:

| Pieza del sistema | Cómo está aquí |
|---|---|
| Cuerpo por proporciones | `src/build.js`: `buildCharacter(spec)` monta cápsulas, esferas y conos escalados desde la tabla |
| Esqueleto rígido jerárquico | `holder → hips → torso → headG`, y de `torso` cuelgan hombros → codos → manos; de `hips`, muslos → rodillas → tobillos |
| Cel-shading | `MeshToonMaterial` + `gradientMap` de 4 pasos (`DataTexture` 4×1, `NearestFilter`) y una luz clave + hemisférica |
| Contorno de tinta | casco invertido: la misma geometría, `BackSide` y shader propio, escalada 1,6 cm fuera |
| Muelles secundarios | `src/motion.js`: cadenas de 2-4 esferas con muelle amortiguado que siguen el vaivén del cuerpo (pelo, capa, colas, faldón) |
| Marchas | poses sinusoidales por parámetros, no clips: `poseWalk(..., 'walk' | 'run')` con fase por cadencia |
| Gestos propios | `poseSignature()`: ocho firmas (jump, bow, flex, float, stomp, spin, groove, wave) |

El motor nativo de Clay Engine **no se pudo instalar**: pide login con Google en
`auth.clayengine.com` y en la VM faltan librerías gráficas (solo hay `libX11`, ni GTK ni Mesa). El
método sí se trasladó entero, y el resultado se ve en cualquier navegador.

## Los diez

| # | Nombre | Epíteto | Medidas | Su forma de moverse |
|---|---|---|---|---|
| 1 | **Mochi Brasa** | El Fogón de Bolsillo | 0,99 m · pantalón | Pasitos cortos y rapidísimos rebotando sobre la barriga, con el gorro a punto de caerse |
| 2 | **Abuela Kiriha** | La Hoja que No Tiembla | 1,74 m · túnica | Zancadas largas y silenciosas de kimono, torso inmóvil, se para en seco sin balancearse |
| 3 | **NÓMINA-7** | El Empleado del Mes Eterno | 1,95 m · levita | Flota a media altura con sacudidas de servo; gira el torso entero antes que la cabeza |
| 4 | **Vela Cardo** | La Alumna que Reprobó Gravedad | 1,52 m · fantasma | Se deja llevar boca arriba como una medusa; el bajo del vestido se deshace en niebla |
| 5 | **Bruno Kilovatio** | El Muro que Saluda | 2,22 m · pantalón | Clava el talón, balancea los hombros como un gorila y hace temblar el suelo al frenar |
| 6 | **Bloop Pomelo** | La Bolita que Rebota | 0,95 m · levita | No camina: brinca en el sitio, se inclina hasta casi caerse y corrige con la cola |
| 7 | **Ramona Vinilo** | La Reina del Bajo Cósmico | 1,80 m · vestido | Marca el contratiempo con la cadera y da un golpe de tacón cada dos pasos |
| 8 | **Comandante Zenit** | La Jardinera de Órbita | 1,68 m · pantalón | Cámara lenta de astronauta: sube y baja como flotando y usa los brazos de remo |
| 9 | **Reina Alfiler IX** | Su Majestad de un Dedal | 1,08 m · tutú | Puntillas casi sin tocar el suelo, pecho fuera y pirueta cada vez que se para |
| 10 | **Lluvia Grapa** | La Sabueso de Papel | 1,60 m · falda | De puntillas pegada a las estanterías, tronco encorvado; se congela si suena un teléfono |

Cada ficha enseña sus nueve parámetros de movimiento medidos (velocidad, ritmo de pasos, zancada,
rebote, cimbreo, brazos, inclinación, puntillas, levita). No son etiquetas: son los números con los
que se calcula su pose.

## Cómo se mueve un personaje (resumen técnico)

1. **Pose = diccionario de números.** `poseIdle`, `poseWalk` y `poseSignature` devuelven grados y
   metros relativos a la altura: `lThigh`, `rKnee`, `lShZ`, `bob`, `lean`, `rootYaw`...
2. **Mezcla exponencial.** La pose actual se acerca a la objetivo con `1 - e^(-14·dt)`: cambiar de
   modo no da un salto, se funde en ~0,2 s.
3. **Andar**: una fase `ph = 2π·(cadencia/2)·t` mueve muslos en coseno opuesto, rodillas con
   `max(0, sin)` (solo se doblan al volver), tobillos con empuje final, cadera y torso en
   contrafase y brazos al revés que las piernas. El rebote es `0,5 - 0,5·cos(2·ph)`: baja en cada
   apoyo.
4. **Estilos**: `bouncy`, `heavy`, `groovy`, `sneaky`, `robotic`, `elegant`, `dainty`, `hyper`,
   `stoic`, `dreamy` no son animaciones aparte: son multiplicadores y añadidos sobre la misma
   marcha (el robot cuantiza la fase a 45°, el sigiloso agacha 5,5 cm y abre 32° las rodillas, el
   groovy añade 3° de cadera al contratiempo...).
5. **Firma**: ocho gestos con sobreimpulso, el que pide el diseño de cada uno.
6. **Muelles**: cada cadena (pelo, capa, cola, faldón) recibe como excitación la velocidad del
   rebote y el vaivén; el muelle resuelve `a = -k·x - c·v + drive`. Ahí está el retardo del pelo.

## Ficheros

```
index.html          UI (ficha, chips, botones) y estilos
src/specs.js        los 10 personajes tal como los diseñó qwen4 (tabla + movimiento)
src/build.js        de spec a malla: esqueleto, piezas, cel-shading, tinta, pelo, props
src/motion.js       poses procedurales (idle/andar/correr/firma), estilos y muelles
src/main.js         escena, cámara orbital propia, UI, bucle y parámetros de URL
vendor/three.*      three.js 0.180 (sin bundler, módulos ES nativos)
publicar.sh         copia lo publicable a _site/ y lo sube a Cloudflare Pages
```

### Parámetros de URL (para capturas deterministas)

`?char=<id>&mode=idle|walk|run|signature&t=<segundos>&ui=0&yaw=..&dist=..`
`t=` congela el tiempo: la pose se calcula con N pasos de 1/60 s, siempre igual.

### Verificación

```bash
~/.local/bin/node --check src/*.js                     # sintaxis
python3 -m http.server 8787                            # local
~/.local/bin/node ~/.hermes/tools/carisma/cdp-shot.mjs \
  "http://127.0.0.1:8787/?t=1&char=ramona-vinilo" --w 900 --h 900 --shot /tmp/a.png
```

`cdp-shot.mjs` es una sonda CDP sin dependencias: lanza el wrapper `~/.local/bin/chromium` con
SwiftShader, evalúa expresiones (`window.__app.cast`, `window.__app.poseAt(i, 'walk', t)`) y guarda
capturas. `window.__app` expone además `go(i)`, `setMode(m)`, `time(t)` y `render(n)`.

Pruebas medidas que valen como recibo:

- 10 personajes construidos, 0 errores de consola, 0 peticiones externas.
- Ciclo de andar: muslos ±16..31° según zancada, rodillas 4..62°, brazos en contrafase.
- Firmas: salto 0,44 m de altura, giro de 360° (720° el pomelo), reverencia 46°, estocada 43-56°.

## Publicar

```bash
./publicar.sh          # _site/ + wrangler pages deploy → https://carisma-10.pages.dev
```

Usa `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` de `~/.config/mayimai/env` (token con Pages
Edit). El proyecto de Pages `carisma-10` ya existe; `publicar.sh` no lo crea.

## Pendiente / deudas conocidas

- El repo vive solo en local (`~/proyectos/carisma-10`, rama `master`): falta remote en GitHub.
- Sin texturas: todo es color plano + cel-shading. La boca y los ojos son geometría.
- Sin esqueleto exportable: no hay GLB, así que no se puede llevar a Blender ni a un motor de juego.
- Las firmas duran 1,5-4,4 s y se repiten en bucle; no hay mezcla entre firmas distintas.

## Motor v2 (pasada de calidad tras el feedback)

El salto no venía de cambiar de three.js, sino de cambiar el método de construcción:

- **Cuerpo continuo con piel.** Torso, cuello, brazos, piernas y cabeza se generan como
  superficies de revolución (`loft` en `src/engine2.js`) y se atan a un `THREE.Skeleton`
  real (15 huesos, pesos por vértice con mezcla suave en hombro, codo, cadera y rodilla).
  Los huesos son `THREE.Bone`, así que `motion.js` no cambia: `applyPose` rota los mismos
  campos de siempre. Las mallas con piel cuelgan de un grupo propio (`R.skin`) que main.js
  añade a la escena: si colgaran de `holder` la transformación se aplicaría dos veces.
- **Sombreado toon propio** (`src/engine2.js`): dos escalones duros con antialias
  (`smoothstep(0.20,0.27,nl)` y `smoothstep(0.82,0.88,nl)`), **sombra con color** (base×0.52
  sesgada a violeta, no gris), rim ligado a la zona iluminada. El corte de sombra va alto
  (ndl≈0.25) para que la forma se lea; en la práctica se mide: meseta 255 → meseta 175.
- **Contorno de tinta de grosor constante**: `uT * distancia` en el shader de casco
  invertido, con los mismos chunks de skinning, así que el borde no engorda ni desaparece
  al alejar la cámara.
- **Cara dibujada en shader** (`src/face2.js`): parche pegado al cráneo con SDF de ojos
  (esclerótica, iris con degradado, pupila, dos brillos, pestaña, rabillo), cejas, boca y
  rubor; parpadea por uniforme (`uBlink`) y el antialias se ajusta por distancia (`uAA`).
  El fondo del parche se sombrea con la misma fórmula que la piel del cráneo → sin costura.
  Estilos: `big`, `happy`, `sleepy`, `sharp`, `cyclops`, `visor`.
- **Manga y antebrazo en una sola malla** con color por vértice (`toonVC`), para que el
  codo no deje línea de unión.
- **Flequillo de mechones**: 5 tubos afilados (`tube`) cayendo sobre la frente en vez de
  una esfera aplastada.

Pendiente (lo que aún separa esto del repo original): oclusión ambiental y sombras
proyectadas, blendshapes de expresión, ropa como tela real (sábanas con resortes),
pelo por mechones finos con línea de guía, y accesorios modelados en vez de compuestos.

## Repositorio

- Este proyecto: <https://github.com/Ntizar/carisma-10>
- El original: <https://github.com/andrewtdiz/anime-pilot> (MIT © Andrew DiZenzo), añadido
  como submódulo en `referencia/anime-pilot` para tenerlo al lado sin copiarlo:
  `git clone --recurse-submodules https://github.com/Ntizar/carisma-10.git`
- `fichas/qwen4-max.json` es la salida literal del modelo que diseñó los 10 personajes de
  fábrica; sirve de ejemplo del formato que consume el generador.

## Probar con otros modelos

Las fichas (`src/specs.js`) y el motor (`src/build.js`, `src/motion.js`) están separados a
propósito: se puede cambiar el que diseña sin tocar el que construye.

```bash
export OPENAI_API_KEY=sk-...                  # o ~/.hermes/.env, lo lee de ahí si no está exportada
./tools/generar.py --modelo deepseek-chat --n 10 --salida fichas.json
python3 -m http.server 8787                   # y abrir http://127.0.0.1:8787/?specs=fichas.json
```

`?specs=<url>` carga un JSON de fichas en vez de las de fábrica, sin editar nada. Si el
resultado convence y se quiere fijar como el oficial:

```bash
./tools/generar.py --modelo qwen4-max --n 10 --salida fichas/qwen4-max.json --specs-js src/specs.js
bash publicar.sh                              # Cloudflare Pages
```

Opciones útiles de `tools/generar.py`: `--endpoint` (cualquier API compatible con OpenAI;
también lee `OPENAI_BASE_URL`), `--clave-env` (qué variable usar), `--n`, `--temperatura`,
`--max-tokens`, `--reintentos`. Valida que cada ficha traiga `id`, `build`, `colors`,
`hair`, `face` y `motion`, y repara ids repetidos o con acentos.

El **menú de parámetros** que ve el modelo (proporciones, estilos de pelo, tocados, extras,
estilos de marcha…) está en `tools/prompt-fichas.txt`. Si añades un tocado o un extra nuevo
al motor, añádelo también ahí: es el contrato entre el modelo y `build.js`.

## Ideas imposibles (prompt v2)

Con el prompt v1 los modelos convergían: chef, bruja, robot, fantasma, forzudo, bailarín... da igual
el modelo. `tools/prompt-fichas.txt` ahora lista esos arquetipos como **prohibidos** y exige, por
personaje: un oficio que no existe (`world` + `epithet`), un contraste absurdo entre arquetipo y
accesorio, una `silhouette` descrita en 4-8 palabras, paleta dominante única con acento ácido y un
gesto de movimiento que se recuerde. Además el menú del motor creció para que esas ideas se puedan
construir: tocados `megaphone`, `lampshade`, `bucket`, `teapot` y extras `kite`, `flag`, `sign`.

Ejemplos reales con qwen4-max y el prompt v2 (`fichas/qwen4-max-v2.json`): descorchadora de
tormentas, empadronador de charcos, aduanera de suspiros, peluquera de tornados, afilador de
silencios, veterinaria de ascensores, intérprete de estornudos, embajadora de los lunes,
planchadora de arrugas del tiempo y descifradora de grafitis del futuro.

Comparador: `python3 tools/comparar.py` (genera la hoja de contacto de un JSON de fichas contra el
visor que esté sirviendo en http://127.0.0.1:8787).
