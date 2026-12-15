# Guía del código (para Linda)

Esta guía te explica cómo funciona la tienda para que puedas cambiarla y defenderla en una entrevista. Léela con el código abierto al lado.

## La idea en una frase

Es una página estática hecha con Astro: el catálogo sale de un JSON, el carrito vive en el navegador y el pedido se manda como un mensaje de WhatsApp ya escrito. No hay servidor ni base de datos.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `src/data/products.json` | Los 10 productos: id, categoría, precio, foto y textos en ES y EN. |
| `src/data/site.ts` | Datos del negocio: nombre, número de WhatsApp (ficticio), barrio, horario. |
| `src/i18n/ui.ts` | Todos los textos de la página en los dos idiomas. |
| `src/components/*.astro` | Una pieza por sección: `Hero`, `Catalog`, `HowToOrder`, `Origin`, `Reviews`, `Faq`, `Visit`, `CartDrawer`. |
| `src/components/Home.astro` | Junta todas las secciones en orden. |
| `src/pages/index.astro` y `src/pages/en/index.astro` | Las dos páginas: solo llaman a `Home` con `lang="es"` o `lang="en"`. |
| `src/layouts/Base.astro` | El `<head>` (título, descripción, Open Graph), encabezado, pie y carrito. |
| `src/scripts/cart.ts` | La lógica del carrito, sin HTML: guardar, sumar, armar el mensaje. |
| `src/styles/global.css` | Colores, tipografía, botones y el bloque de movimiento reducido. |

## Cómo funcionan los dos idiomas

1. `ui.ts` tiene un objeto `es` y otro `en` con las mismas claves (`'hero.title'`, `'catalog.add'`...).
2. Cada componente recibe `lang` y hace `const t = useTranslations(lang)`. Luego escribe `{t('hero.title')}`.
3. TypeScript obliga a que `en` tenga todas las claves de `es` (`Record<keyof typeof es, string>`). Si olvidas una, el editor te avisa.
4. Español vive en `/` y el inglés en `/en/`. El botón ES/EN solo enlaza a la otra página.

**Para la entrevista:** "Separé los textos del diseño. Agregar un tercer idioma es copiar el objeto y crear una página más."

## Cómo funciona el carrito (lo más importante)

El carrito es solo un objeto `{ idDelProducto: cantidad }`, por ejemplo `{ "nibs": 2, "torta-entera": 1 }`.

- **Guardar y leer** (`saveCart`, `loadCart` en `cart.ts`): se guarda en `localStorage` como texto JSON. Va dentro de `try/catch` porque en modo privado o con el almacenamiento lleno, `localStorage` puede lanzar un error. Si falla, el carrito sigue funcionando en memoria.
- **Validar lo guardado:** al leer, se ignoran ids que ya no existen en el catálogo y cantidades raras. Así un dato viejo o manipulado no rompe la página.
- **Precios:** no se guardan en el carrito. Siempre se leen del catálogo, así un cambio de precio se ve de inmediato.
- **Sumar en centavos:** `Math.round(precio * 100) * cantidad`. Con decimales, JavaScript a veces da `0.1 + 0.2 = 0.30000000000000004`. Con enteros eso no pasa.
- **Funciones puras:** `setQty`, `totalCents` y `buildMessage` no tocan el HTML: reciben datos y devuelven datos. Por eso se pueden probar solas.

`CartDrawer.astro` conecta esa lógica con la página: escucha los botones "Agregar", dibuja la lista, actualiza el contador y el total.

## Cómo se arma el mensaje de WhatsApp

1. `buildMessage` crea líneas como `• 2 × Nibs de cacao tostado — $10.00`, el total, el nombre, la entrega y la nota.
2. `whatsappUrl` lo convierte en `https://wa.me/593990000000?text=...` usando `encodeURIComponent` (cambia espacios, tildes y saltos de línea por códigos válidos en una URL).
3. Al enviar el formulario se abre esa URL en otra pestaña. La persona revisa el mensaje en WhatsApp antes de enviarlo.

El número es de ejemplo. Para un cliente real se cambia en `src/data/site.ts` (solo dígitos, con código de país, sin `+`).

## Filtro y búsqueda

- Las tarjetas ya vienen en el HTML (las genera Astro). El JavaScript solo las oculta o muestra con el atributo `hidden`.
- Cada tarjeta tiene `data-category` y `data-search` (nombre + descripción + categoría, sin tildes y en minúsculas).
- La búsqueda quita tildes con `normalize('NFD')` y compara. Así "reposteria" encuentra "Repostería".
- El número de resultados está en una zona `role="status"`: el lector de pantalla lo anuncia.

**Ventaja:** si el JavaScript falla, el catálogo completo se sigue viendo.

## Accesibilidad (lo que puedes nombrar)

- Un solo `h1` y títulos en orden (`h2`, `h3`).
- Enlace "Saltar al contenido" al presionar Tab.
- Foco visible en todo (`:focus-visible` con borde verde de 3 px).
- El carrito usa `<dialog>` nativo con `showModal()`: atrapa el foco y se cierra con Esc sin código extra.
- Las preguntas usan `<details>` y `<summary>`: se abren con teclado sin JavaScript.
- Los botones de filtro usan `aria-pressed`; los de cantidad tienen `aria-label` con el nombre del producto.
- El error del nombre aparece debajo del campo y queda unido con `aria-describedby`.
- Contraste: texto gris a 8:1 y texto principal a 12.5:1 (el mínimo AA es 4.5:1).
- `prefers-reduced-motion`: si la persona pidió menos movimiento, se apagan las animaciones.

## Imágenes

Las fotos están en `src/assets/photos/`. `photo('nombre')` (en `src/lib/photos.ts`) las busca, y los componentes `<Image>` y `<Picture>` de Astro las convierten a WebP/AVIF, generan varios tamaños (`srcset`) y ponen `loading="lazy"`. Las del catálogo se recortan en cuadrado (`width`, `height`, `fit="cover"`).

Son fotos libres de Wikimedia Commons, solo de muestra. Los créditos están en `src/data/credits.json` y en la página `/creditos/`.

## Comandos

```bash
npm install
npm run dev      # para trabajar: http://localhost:4321
npm run build    # genera la web final en dist/
npm run preview  # mira dist/ como quedaría publicada
```

## Preguntas que te pueden hacer

- **¿Por qué no React?** "La página es casi todo contenido. Astro manda HTML ya hecho y muy poco JavaScript, así carga rápido en celulares con mala señal."
- **¿Por qué WhatsApp y no una pasarela de pago?** "Los negocios pequeños ya venden por WhatsApp. Esto les ordena el pedido sin pagar comisiones ni mantener un sistema de pagos."
- **¿Qué pasa si alguien cambia el precio en localStorage?** "Nada: solo guardo ids y cantidades. Los precios salen del catálogo. Igual el negocio confirma el total por WhatsApp."
- **¿Qué mejorarías?** Pruebas con Vitest para `cart.ts`, fotos reales, un panel o Google Sheet para editar precios, zonas de envío con precio.
