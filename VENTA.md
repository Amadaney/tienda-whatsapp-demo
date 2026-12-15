# Cómo vender esta plantilla

Tienda web con catálogo, carrito y pedidos por WhatsApp. El negocio recibe el pedido ya ordenado (productos, total, nombre y entrega) y confirma el pago por chat. No paga comisiones por venta ni necesita pasarela de pagos.

## A quién ofrecerla

- **Chocolaterías y pastelerías** que hoy reciben pedidos por Instagram o WhatsApp sin orden.
- **Tiendas de regalos, florerías y detalles** con productos de precio fijo.
- **Panaderías, cafeterías con venta para llevar y emprendimientos de comida** (snacks, granola, salsas).
- Negocios hispanos pequeños en EE. UU. o Latinoamérica con 8 a 40 productos y que ya venden por WhatsApp.

Señal de que la necesitan: responden "¿qué precio tiene?" muchas veces al día, o tienen el catálogo solo en fotos de Instagram.

## Qué se personaliza

| Qué | Dónde está |
|---|---|
| Nombre, colores, tipografía y logo | `src/styles/global.css`, `Header.astro` |
| Productos, precios, categorías y fotos | `src/data/products.json`, `src/assets/photos/` |
| Número de WhatsApp, barrio u horario | `src/data/site.ts` |
| Textos en español e inglés (o un solo idioma) | `src/i18n/ui.ts` |
| Secciones (cómo pedir, FAQ, testimonios reales, ubicación) | `src/components/` |
| Dominio propio y publicación en Netlify | configuración del hosting |

## Tiempo de entrega

- **Versión básica** (sus productos, fotos, colores y número): **3 a 5 días hábiles** desde que el cliente envía fotos, precios y textos.
- **Con ajustes de diseño o un idioma extra:** 1 a 2 semanas.
- Incluye una ronda de cambios y una explicación corta de cómo pedir cambios después.

## Precio sugerido

| Servicio | Precio |
|---|---|
| Tienda con catálogo, carrito y pedidos por WhatsApp | **USD 250 – 400** (pago único) |
| Mantenimiento mensual (cambios de precios y productos, hosting, revisión) | **USD 30 – 60 al mes** |

Referencia: el rango bajo para 10 a 15 productos con fotos ya listas; el alto para más productos, dos idiomas o fotos que haya que preparar. Pedir 50 % al iniciar y 50 % al entregar.

## Mensaje para ofrecerla por WhatsApp

> Hola, [nombre]. Soy Linda, desarrolladora web. Vi que reciben pedidos de [productos] por WhatsApp. Hice una tienda web donde sus clientes ven el catálogo con precios, arman su pedido y se lo envían ya listo por WhatsApp, sin comisiones por venta. Aquí puede ver un ejemplo: [enlace a la demo]. Si le interesa, le preparo una con sus productos en unos días. ¿Le cuento los detalles?

Antes de enviarlo: cambia [nombre], [productos] y el enlace a la demo (todavía no está publicada; falta el sí de Linda para subirla a Netlify).
