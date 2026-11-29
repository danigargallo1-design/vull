/* Catálogo de VULL */
var SIZES = ["XS", "S", "M", "L", "XL"];
var DEFAULT_SIZE = "M";

var HERO_SLIDES = [
  {
    src: "img/hero-1.jpg",
    mobilePosition: "73% 18%",
    alt: "Un hombre y una mujer con ropa deportiva VULL en negro y hueso dentro de un estudio arquitectónico de hormigón gris",
  },
  {
    src: "img/hero-2.jpg",
    mobilePosition: "42% 20%",
    alt: "Atleta entrenando con la camiseta de manga larga Compresión Core de VULL bajo luz arquitectónica direccional",
  },
  {
    src: "img/hero-3.jpg",
    mobilePosition: "56% 28%",
    alt: "Detalle textil en primer plano del punto técnico deportivo de alto gramaje en verde bosque profundo con costuras planas de VULL",
  },
  {
    src: "img/hero-4.jpg",
    mobilePosition: "50% 18%",
    alt: "Dos atletas con Sudaderas Pesadas de VULL en hueso y negro lavado dentro de una galería minimalista de hormigón",
  },
];

var PRODUCTS = [
  {
    "id": "vull-tank",
    "name": "Camiseta sin Mangas",
    "price": 68,
    "color": "Gris Claro",
    "category": "Sin mangas",
    "image": "img/tank-blanco-modelo.jpg",
    "badge": "",
    "colors": [
      {
        "name": "Gris Claro",
        "hex": "#D8D9D9",
        "image": "img/tank-blanco-modelo.jpg"
      }
    ],
    "alt": "Camiseta sin Mangas de VULL sobre un atleta",
    "description": "Camiseta sin mangas de VULL en gris claro jaspeado, con cuello redondo y marcas negras en el pecho.",
    "specs": [
      "Cuello redondo",
      "Diseño sin mangas",
      "Acabado jaspeado con logo VULL"
    ]
  },
  {
    "id": "vull-zip",
    "name": "Camiseta con Cremallera",
    "price": 84,
    "color": "Azul Claro",
    "category": "Manga corta · Cremallera",
    "image": "img/zip-azul-modelo.jpg",
    "badge": "",
    "colors": [
      {
        "name": "Azul Claro",
        "hex": "#95BFDE",
        "image": "img/zip-azul-modelo.jpg"
      }
    ],
    "alt": "Camiseta con Cremallera de VULL sobre un atleta",
    "description": "Camiseta azul claro de VULL con cuello alto, cremallera parcial y mangas raglán.",
    "specs": [
      "Cuello alto con cremallera parcial",
      "Manga corta raglán",
      "Logo y nombre VULL en el pecho"
    ]
  },
  {
    "id": "vull-short",
    "name": "Pantalón de Entrenamiento",
    "price": 76,
    "color": "Negro",
    "category": "Pantalón corto",
    "image": "img/short-negro-modelo.jpg",
    "badge": "",
    "colors": [
      {
        "name": "Negro",
        "hex": "#141414",
        "image": "img/short-negro-modelo.jpg"
      },
      {
        "name": "Gris Antracita",
        "hex": "#45474A",
        "image": "img/short-gris-modelo.jpg"
      }
    ],
    "alt": "Pantalón de Entrenamiento de VULL sobre un atleta",
    "description": "Pantalón corto de VULL con cintura elástica, bolsillos laterales con cremallera y logo blanco. Disponible en negro y gris antracita.",
    "specs": [
      "Cintura elástica",
      "Bolsillos laterales con cremallera",
      "Logo VULL blanco"
    ]
  },
  {
    "id": "vull-tee",
    "name": "Camiseta Gris Jaspeado",
    "price": 145,
    "color": "Gris Jaspeado",
    "category": "Manga corta · Cuello redondo",
    "image": "img/tee-gris-modelo.jpg",
    "badge": "",
    "colors": [
      {
        "name": "Gris Jaspeado",
        "hex": "#9A9C9E",
        "image": "img/tee-gris-modelo.jpg"
      }
    ],
    "alt": "Camiseta Gris Jaspeado de VULL sobre un atleta",
    "description": "Camiseta gris jaspeado de VULL con cuello redondo, mangas cortas raglán y marcas negras en el pecho.",
    "specs": [
      "Cuello redondo",
      "Manga corta raglán",
      "Acabado gris jaspeado"
    ]
  }
];

function getProductById(id) {
  return PRODUCTS.find(function (p) { return p.id === id; }) || PRODUCTS[0];
}

function getColor(product, index) {
  var i = parseInt(index, 10);
  return product.colors[i >= 0 && i < product.colors.length ? i : 0];
}
