/* Ficha de cliente para propuesta.html?c=bonifacio
   Todo sale de @bonifacio_ind y de su demo (Escritorio/bonifacio, catalogo.js). */
window.CLIENTE = {
  base: 'clientes/bonifacio/',
  datos: {
    n: 'Bonifacio', ig: 'bonifacio_ind', mo: 'ARS', f: '2026-12-02', v: '15',
    planes: [{ id: 'carrito', m: 240000 }, { id: 'pasarela', m: 350000 }]
  },
  logo: 'bonifacio-wordmark.png',
  foto: 'hero-buzo-naranja-plaza.webp',
  rubro: 'Ropa de hombre · Pasteur 35, Sunchales',
  x: 'Hoy las prendas de Bonifacio viven repartidas entre publicaciones de Instagram. Vamos a juntarlas en una web propia: cada una con su foto, sus talles y su página, y el pedido llegando armado a tu WhatsApp.',

  /* teléfono: catálogo, carrito y mensaje con el formato real del carrito de su web */
  catalogo: [
    { n: 'Baggy liviano', img: 'baggy-new-in.webp' },
    { n: 'Buzo importado AZACLE', img: 'buzo-azacle.webp' },
    { n: 'Campera universitaria', img: 'campera-universitaria.webp' },
    { n: 'Remera lavada Motion Club', img: 'remera-motion-club.webp' }
  ],
  elegido: 1,
  carrito: [
    { n: 'Buzo importado AZACLE', img: 'buzo-azacle.webp', talle: 'L' },
    { n: 'Baggy denim', img: 'baggy-denim.webp', talle: '42' }
  ],
  mensaje: ['*Pedido BONIFACIO*', '• 1× Buzo importado AZACLE — talle L', '• 1× Baggy denim — talle 42', '¿Me confirman el total y si hay stock?'],

  /* la web ya armada */
  demo: {
    url: 'https://bonifacio-beta.vercel.app',
    titulo: 'Tu web ya está armada.',
    texto: 'No es una idea en el aire: la web de Bonifacio ya existe con tus prendas reales. La propuesta es terminarla, ponerle tu dominio y dejarla vendiendo.',
    cifras: [['71', 'prendas cargadas desde tus publicaciones'], ['6', 'categorías: remeras, baggy, buzos, camperas, chombas y conjuntos'], ['1', 'página propia por prenda, con fotos y talles']],
    datos: ['25% off en efectivo o transferencia', '3 y 6 cuotas sin interés', 'Envíos a todo el país', 'Pasteur 35, Sunchales'],
    fotos: [
      { img: 'remera-hasak.webp', n: 'Remera HASAK con brillos' },
      { img: 'campera-jean.webp', n: 'Campera de jean' },
      { img: 'sueter-andreice.webp', n: 'Suéter ANDREICE con roturas' },
      { img: 'chomba-lifestyle.webp', n: 'Chomba Lifestyle' },
      { img: 'baggy-recortes-cargo.webp', n: 'Baggy con recortes cargo' },
      { img: 'campera-jager.webp', n: 'Campera cazadora JAGER' }
    ],
    local: 'local-percheros.webp'
  }
};
