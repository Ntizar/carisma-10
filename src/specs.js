// 10 personajes diseñados por qwen4-35b-a3b (api.nan.builders) con el prompt anti-típico v3
// (oficio imposible, silueta descrita, cabeza y piernas raras, asimetría) y construidos por código.
// Regenerar con: python3 tools/generar.py --modelo qwen4-35b-a3b --n 10 --salida fichas/x.json
export const CHARACTERS = [
 {
  "id": "onda-muda",
  "name": "Onda Muda",
  "epithet": "Peritadora de Pausas",
  "age": "adulta (41 aparentes)",
  "world": "El Foso de las Campanas Ahogadas, donde se valora cada hueco de conversación antes de que se enfríe",
  "silhouette": "cono altísimo con tetera y cola arrastrada",
  "personality": "solemne, tacaña, tierna",
  "catchphrase": "Eso suena a dinero. ¿A cuánto lo dejamos?",
  "bio": "Avala los huecos que la gente se queda callada y los guarda en frascos de petróleo para venderlos en temporada alta.",
  "build": {
   "height": 2.1,
   "head": 1.0,
   "shoulders": 0.95,
   "chest": 1.0,
   "waist": 0.78,
   "hips": 1.05,
   "belly": 0.15,
   "arms": 0.8,
   "legs": 1.0,
   "headShape": "egg",
   "legLen": 1.2,
   "asym": 0.2,
   "legStyle": "tail"
  },
  "colors": {
   "skin": "#cfe6df",
   "hair": "#0d2f35",
   "top": "#14545c",
   "bottom": "#0a2b31",
   "accent": "#ff3ea5",
   "eye": "#ffe66b",
   "shoe": "#071b1f"
  },
  "hair": {
   "style": "hood",
   "length": 0.5
  },
  "headgear": "teapot",
  "face": {
   "glasses": "none",
   "facial": "none",
   "eyes": "sleepy",
   "blush": 0.05
  },
  "extras": [
   "lantern",
   "balloon"
  ],
  "motion": {
   "style": "elegant",
   "speed": 0.6,
   "cadence": 0.7,
   "stride": 0.9,
   "bounce": 0.05,
   "lean": 1,
   "armSwing": 0.25,
   "sway": 0.9,
   "tiptoe": 0.3,
   "float": 0.25,
   "signature": "bow"
  },
  "motionNote": "Se desliza arrastrando la cola y, antes de hablar, hace una reverencia que dura demasiado.",
  "meta": {}
 },
 {
  "id": "panfilo-rueda",
  "name": "Pánfilo Rueda",
  "epithet": "Dictaminador de Ronquidos",
  "age": "adolescente (14, con tres siglos de oficio)",
  "world": "La Academia Municipal del Ronco, en los Divanes Públicos de Villahampa",
  "silhouette": "bola con farol de lámpara sobre una rueda",
  "personality": "agrio, metódico, celoso",
  "catchphrase": "Treinta decibeles y medio punto menos por cariño.",
  "bio": "Sobrevive sobre una rueda calificando el reposo ajeno con una libreta que nunca le pide permiso a nadie.",
  "build": {
   "height": 0.98,
   "head": 1.6,
   "shoulders": 0.8,
   "chest": 0.9,
   "waist": 1.25,
   "hips": 1.35,
   "belly": 0.6,
   "arms": 0.75,
   "legs": 0.8,
   "headShape": "wide",
   "legLen": 0.8,
   "asym": 0.1,
   "legStyle": "wheel"
  },
  "colors": {
   "skin": "#f4cfa4",
   "hair": "#7a4d18",
   "top": "#c98a1e",
   "bottom": "#7d5410",
   "accent": "#c6ff3d",
   "eye": "#3b2a12",
   "shoe": "#4a3410"
  },
  "hair": {
   "style": "mohawk",
   "length": 0.2
  },
  "headgear": "lampshade",
  "face": {
   "glasses": "round",
   "facial": "none",
   "eyes": "sharp",
   "blush": 0.2
  },
  "extras": [
   "sign",
   "medal"
  ],
  "motion": {
   "style": "dainty",
   "speed": 1.0,
   "cadence": 1.5,
   "stride": 0.5,
   "bounce": 0.5,
   "lean": 5,
   "armSwing": 0.4,
   "sway": 1.2,
   "tiptoe": 0.5,
   "float": 0,
   "signature": "spin"
  },
  "motionNote": "Rodaja en zigzag, frena con una rueda en el aire y anota sin mirar.",
  "meta": {}
 },
 {
  "id": "nicanor-vidala",
  "name": "Nicanor Vidala",
  "epithet": "Empalmador de Horizontes",
  "age": "adulto (58)",
  "world": "La Cordillera de los Salones Repetidos, donde se cose el fondo lejano con láminas pulidas",
  "silhouette": "torre bajo manto triangular con un disco encima",
  "personality": "obsesivo, sereno, pedante",
  "catchphrase": "Cuidado: ese pasillo te devuelve mejorado.",
  "bio": "Cose retazos de lejano para que los pasillos infinitos no se caigan a pedazos a mitad de la semana.",
  "build": {
   "height": 2.2,
   "head": 0.88,
   "shoulders": 1.15,
   "chest": 1.1,
   "waist": 0.85,
   "hips": 0.95,
   "belly": 0.1,
   "arms": 0.9,
   "legs": 0.9,
   "headShape": "long",
   "legLen": 1.55,
   "asym": 0.25,
   "legStyle": "robe"
  },
  "colors": {
   "skin": "#ded8ea",
   "hair": "#f2eefb",
   "top": "#9b8cc4",
   "bottom": "#5f5286",
   "accent": "#35e6ff",
   "eye": "#ffffff",
   "shoe": "#40356b"
  },
  "hair": {
   "style": "ponytail",
   "length": 0.6
  },
  "headgear": "halo",
  "face": {
   "glasses": "shades",
   "facial": "full",
   "eyes": "sharp",
   "blush": 0
  },
  "extras": [
   "floatOrbs",
   "cape"
  ],
  "motion": {
   "style": "stoic",
   "speed": 0.7,
   "cadence": 0.8,
   "stride": 1.5,
   "bounce": 0,
   "lean": 8,
   "armSwing": 0.3,
   "sway": 0.2,
   "tiptoe": 0,
   "float": 0,
   "signature": "stomp"
  },
  "motionNote": "Da zancas larguísimas y exactas, y planta el pie como una regla antes de medir.",
  "meta": {}
 },
 {
  "id": "tabida-ceniza",
  "name": "Tábida Ceniza",
  "epithet": "Alisadora de Penumbras",
  "age": "adulta (36)",
  "world": "El Sindicato de Sombras, en la azotea del Penumbro, donde se planchan las medias luces",
  "silhouette": "maciza de hombro único sobre cola de humo",
  "personality": "estoica, bruta, melancólica",
  "catchphrase": "Le he dejado el suelo más negro que nunca.",
  "bio": "Plancha las arrugas de luz que quedan colgando después de cada eclipse para que nadie se resbale con ellas.",
  "build": {
   "height": 1.78,
   "head": 0.95,
   "shoulders": 1.2,
   "chest": 1.05,
   "waist": 1.0,
   "hips": 1.0,
   "belly": 0.2,
   "arms": 1.2,
   "legs": 0.95,
   "headShape": "box",
   "legLen": 1.05,
   "asym": 0.75,
   "legStyle": "ghost"
  },
  "colors": {
   "skin": "#9c8f8a",
   "hair": "#e6e1d6",
   "top": "#33383c",
   "bottom": "#1e2226",
   "accent": "#eaff00",
   "eye": "#eaff00",
   "shoe": "#101315"
  },
  "hair": {
   "style": "bun",
   "length": 0.25
  },
  "headgear": "bucket",
  "face": {
   "glasses": "visor",
   "facial": "none",
   "eyes": "sleepy",
   "blush": 0
  },
  "extras": [
   "umbrella",
   "scarf"
  ],
  "motion": {
   "style": "heavy",
   "speed": 0.65,
   "cadence": 0.75,
   "stride": 0.8,
   "bounce": 0.1,
   "lean": 12,
   "armSwing": 0.9,
   "sway": 0.3,
   "tiptoe": 0,
   "float": 0.2,
   "signature": "wave"
  },
  "motionNote": "Arrastra el pie derecho como una fregona y barre el aire con el hombro alto.",
  "meta": {}
 },
 {
  "id": "kili-vatios",
  "name": "Kili Vatios",
  "epithet": "Contable de Truenos Menores",
  "age": "niño (9)",
  "world": "La Cámara de Tormentas de Barrio Alto, donde se liquidan los estruendos de segunda mano",
  "silhouette": "pelota sobre un nubejo con dos cables",
  "personality": "minucioso, eufórico, tramposo",
  "catchphrase": "Un estruendo, dos céntimos... y en rojo, por cierto.",
  "bio": "Lleva la contabilidad de cada trueno pequeño del vecindario y cobra en polvo de metal.",
  "build": {
   "height": 1.02,
   "head": 1.55,
   "shoulders": 0.85,
   "chest": 0.9,
   "waist": 1.0,
   "hips": 1.0,
   "belly": 0.3,
   "arms": 0.75,
   "legs": 0.8,
   "headShape": "round",
   "legLen": 0.9,
   "asym": 0.05,
   "legStyle": "cloud"
  },
  "colors": {
   "skin": "#f8c9a4",
   "hair": "#6f7d8a",
   "top": "#e6ecf0",
   "bottom": "#7f8b96",
   "accent": "#ff7a00",
   "eye": "#2ad4ff",
   "shoe": "#333c45"
  },
  "hair": {
   "style": "spiky",
   "length": 0.3
  },
  "headgear": "headphones",
  "face": {
   "glasses": "none",
   "facial": "none",
   "eyes": "happy",
   "blush": 0.35
  },
  "extras": [
   "kite",
   "backpack"
  ],
  "motion": {
   "style": "hyper",
   "speed": 1.5,
   "cadence": 1.6,
   "stride": 1.0,
   "bounce": 1.2,
   "lean": 3,
   "armSwing": 1.4,
   "sway": 1.3,
   "tiptoe": 0.2,
   "float": 0.7,
   "signature": "jump"
  },
  "motionNote": "Flota en saltitos de rana y da vueltas en el aire cuando una suma no cuadra.",
  "meta": {}
 },
 {
  "id": "yela-garganta",
  "name": "Yela Garganta",
  "epithet": "Subastadora de Bostezos",
  "age": "adulta (29)",
  "world": "La Lonja de Mediodía, un mercado cerrado justo cuando todo el mundo cierra los ojos",
  "silhouette": "bola con megáfono y un brazo descomunal",
  "personality": "estridente, generosa, caótica",
  "catchphrase": "¡En mejora, señores, con contagio incluido!",
  "bio": "Vende bostezos por lotes con certificado de contagio y ya ha arruinado cuatro asambleas enteras.",
  "build": {
   "height": 1.88,
   "head": 1.05,
   "shoulders": 1.0,
   "chest": 1.15,
   "waist": 0.9,
   "hips": 1.1,
   "belly": 0.25,
   "arms": 1.35,
   "legs": 1.05,
   "headShape": "egg",
   "legLen": 1.1,
   "asym": 0.85,
   "legStyle": "pants"
  },
  "colors": {
   "skin": "#e8a87c",
   "hair": "#24172b",
   "top": "#ff6f5e",
   "bottom": "#7a2f4a",
   "accent": "#7a3cff",
   "eye": "#fff2c0",
   "shoe": "#3d1220"
  },
  "hair": {
   "style": "long",
   "length": 0.9
  },
  "headgear": "megaphone",
  "face": {
   "glasses": "none",
   "facial": "none",
   "eyes": "big",
   "blush": 0.5
  },
  "extras": [
   "flag",
   "balloon"
  ],
  "motion": {
   "style": "groovy",
   "speed": 1.3,
   "cadence": 1.3,
   "stride": 1.1,
   "bounce": 1.0,
   "lean": 6,
   "armSwing": 1.5,
   "sway": 1.5,
   "tiptoe": 0.4,
   "float": 0,
   "signature": "groove"
  },
  "motionNote": "Camina en zigzag marcando compás y, cada tres pasos, se gira entera de golpe.",
  "meta": {}
 },
 {
  "id": "mostacho-rancio",
  "name": "Mostacho Rancio",
  "epithet": "Cartógrafo de Olores",
  "age": "anciano (74)",
  "world": "La Ciudad de los Vientos Torcidos, donde cada calle huele a otra cosa según la hora",
  "silhouette": "pera de nariz enorme sobre dos palillos",
  "personality": "curioso, mentiroso, delicado",
  "catchphrase": "Aquí huele a martes y a traición, a la izquierda.",
  "bio": "Dibuja mapas comestibles de corrientes que apestan y los vende a gente que ya no recuerda su barrio.",
  "build": {
   "height": 1.32,
   "head": 1.15,
   "shoulders": 0.9,
   "chest": 0.95,
   "waist": 1.15,
   "hips": 1.1,
   "belly": 0.45,
   "arms": 0.8,
   "legs": 0.85,
   "headShape": "pear",
   "legLen": 0.78,
   "asym": 0.35,
   "legStyle": "pants"
  },
  "colors": {
   "skin": "#cbb490",
   "hair": "#ded9c8",
   "top": "#6b7a2f",
   "bottom": "#3f4a1c",
   "accent": "#00ff9c",
   "eye": "#b6ff2e",
   "shoe": "#2f3516"
  },
  "hair": {
   "style": "curly",
   "length": 0.25
  },
  "headgear": "cap",
  "face": {
   "glasses": "round",
   "facial": "mustache",
   "eyes": "sharp",
   "blush": 0.2
  },
  "extras": [
   "toolbox",
   "flag"
  ],
  "motion": {
   "style": "sneaky",
   "speed": 0.8,
   "cadence": 1.2,
   "stride": 0.6,
   "bounce": 0.25,
   "lean": 10,
   "armSwing": 0.6,
   "sway": 0.8,
   "tiptoe": 0.8,
   "float": 0,
   "signature": "flex"
  },
  "motionNote": "Avanza de puntillas olfateando el suelo y se congela cuando pilla una corriente.",
  "meta": {}
 },
 {
  "id": "nadia-nadie",
  "name": "Nadia Nadié",
  "epithet": "Repartidora de Olvidos",
  "age": "adoptecente (17)",
  "world": "El Correo de los Buzones Grises, un servicio que solo entrega lo que ya nadie reclama",
  "silhouette": "bolsa de papel flotando sin pies",
  "personality": "taciturna, amable, difusa",
  "catchphrase": "Firme aquí... en la cabeza no hace falta.",
  "bio": "Reparte paquetes que contienen cosas que preferirías no recordar y nunca devuelve nadie nada.",
  "build": {
   "height": 1.62,
   "head": 1.0,
   "shoulders": 0.85,
   "chest": 0.85,
   "waist": 0.8,
   "hips": 0.95,
   "belly": 0.05,
   "arms": 0.75,
   "legs": 0.8,
   "headShape": "round",
   "legLen": 1.1,
   "asym": 0.1,
   "legStyle": "hover"
  },
  "colors": {
   "skin": "#e9dfe0",
   "hair": "#a89aa8",
   "top": "#7a1f3d",
   "bottom": "#3c0f20",
   "accent": "#ff5ad1",
   "eye": "#d9f2ff",
   "shoe": "#210a13"
  },
  "hair": {
   "style": "bob",
   "length": 0.2
  },
  "headgear": "paperBag",
  "face": {
   "glasses": "none",
   "facial": "none",
   "eyes": "cyclops",
   "blush": 0
  },
  "extras": [
   "backpack",
   "umbrella"
  ],
  "motion": {
   "style": "dreamy",
   "speed": 0.75,
   "cadence": 0.9,
   "stride": 0.7,
   "bounce": 0.15,
   "lean": -2,
   "armSwing": 0.35,
   "sway": 0.6,
   "tiptoe": 1,
   "float": 0.85,
   "signature": "float"
  },
  "motionNote": "Flota a dos dedos del suelo y entrega los paquetes sin mirar adentro.",
  "meta": {}
 },
 {
  "id": "meliton-gorgori",
  "name": "Melitón Gorgorí",
  "epithet": "Destilador de Risas",
  "age": "anciano (83)",
  "world": "Los Alambiques del Valle Agrio, donde se cuece la alegría tostada a fuego lento",
  "silhouette": "bola baja con cubo y manto ancho",
  "personality": "alborotado, cariñoso, imprudente",
  "catchphrase": "Tres gotas y se le acaba la cara seria.",
  "bio": "Destila carcajadas en cubos de cobre y las reparte en gotitas a cambio de secretos medianos.",
  "build": {
   "height": 1.24,
   "head": 1.3,
   "shoulders": 0.95,
   "chest": 1.2,
   "waist": 1.3,
   "hips": 1.2,
   "belly": 0.7,
   "arms": 0.95,
   "legs": 0.95,
   "headShape": "round",
   "legLen": 0.85,
   "asym": 0.2,
   "legStyle": "robe"
  },
  "colors": {
   "skin": "#d99a6c",
   "hair": "#ffffff",
   "top": "#2244cc",
   "bottom": "#14286f",
   "accent": "#ffd400",
   "eye": "#00e5ff",
   "shoe": "#0b1a4a"
  },
  "hair": {
   "style": "afro",
   "length": 0.75
  },
  "headgear": "helmet",
  "face": {
   "glasses": "round",
   "facial": "full",
   "eyes": "happy",
   "blush": 0.4
  },
  "extras": [
   "floatOrbs",
   "scarf"
  ],
  "motion": {
   "style": "bouncy",
   "speed": 1.1,
   "cadence": 1.1,
   "stride": 0.8,
   "bounce": 0.9,
   "lean": 7,
   "armSwing": 1.1,
   "sway": 1.0,
   "tiptoe": 0.2,
   "float": 0.1,
   "signature": "spin"
  },
  "motionNote": "Rebota como un saquito de patatas y tropieza con su propia barriga.",
  "meta": {}
 },
 {
  "id": "mencia-chapa",
  "name": "Mencia Chapa",
  "epithet": "Cerrajera de Puertas Inventadas",
  "age": "adulta (45)",
  "world": "El Callejón de lo que No Se Menciona, donde hay cuatrocientas entradas a sitios que nunca existieron",
  "silhouette": "losa ancha de hombros con cuernos y caja",
  "personality": "seca, leal, implacable",
  "catchphrase": "No existe, pero aguántale: por dentro es una casa entera.",
  "bio": "Abre lo que nadie ha cerrado y cierra lo que nadie habría querido encontrar.",
  "build": {
   "height": 1.94,
   "head": 0.9,
   "shoulders": 1.45,
   "chest": 1.3,
   "waist": 1.1,
   "hips": 1.15,
   "belly": 0.35,
   "arms": 1.3,
   "legs": 1.2,
   "headShape": "box",
   "legLen": 1.15,
   "asym": 0.65,
   "legStyle": "pants"
  },
  "colors": {
   "skin": "#b9765c",
   "hair": "#171a1f",
   "top": "#e0457b",
   "bottom": "#8f2549",
   "accent": "#00e0ff",
   "eye": "#ffe600",
   "shoe": "#2a1420"
  },
  "hair": {
   "style": "bald",
   "length": 0
  },
  "headgear": "horns",
  "face": {
   "glasses": "none",
   "facial": "none",
   "eyes": "sharp",
   "blush": 0.1
  },
  "extras": [
   "toolbox",
   "wings"
  ],
  "motion": {
   "style": "heavy",
   "speed": 0.85,
   "cadence": 0.9,
   "stride": 0.9,
   "bounce": 0.2,
   "lean": 6,
   "armSwing": 0.5,
   "sway": 0.4,
   "tiptoe": 0,
   "float": 0,
   "signature": "stomp"
  },
  "motionNote": "Pisa plano como una losa y golpea el suelo con el pie libre antes de meter la llave.",
  "meta": {}
 }
];
