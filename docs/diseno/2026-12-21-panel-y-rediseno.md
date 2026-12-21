# Dulce Cacao: rediseño y panel del dueño

Decidido con Linda el 21 dic 2026. Es el modelo para las demás webs.

## Para qué
Vender la web a negocios que cambian precios, fotos y promos seguido, sin que tengan que llamar a Linda.

## Caminos que se consideraron
1. **Elegido: un panel reutilizable y una base de Supabase por cliente.** Un error de permisos no toca a otros clientes. A cambio, cada cliente se configura una vez.
2. Una base compartida: más cómoda, pero un error expondría a todos.
3. Seguir con archivos JSON en el código: gratis, pero el dueño no puede cambiar nada.

## Diseño (congelado)
- Idea: papel rasgado, producto recortado que se sale del marco, un color por categoría.
- Colores: crema `#FAF1E4`, papel `#F3E3CF`, cacao `#8A574B`, chocolate `#371C18`, frambuesa `#A32F47` (solo ofertas).
- Categorías: rosa `#F2C4BB`, caramelo `#EDCDA3`, pistacho `#CDD6A9`, malva `#D6B9BF`.
- Letras: Young Serif (títulos) y Figtree (texto).
- El dueño no cambia colores ni estructura: así la web no se desarma.

## Panel
- Cambia: productos, precios, fotos, agotados, categorías, promos con fechas, aviso, horario, días cerrados, contacto, textos y preguntas.
- Todo se guarda como borrador. La web cambia solo al tocar **Publicar**, y antes muestra la lista de cambios.
- Vista previa al lado, Deshacer, e Historial para volver a una versión anterior.
- Dos modos con las mismas pantallas:
  - **Demo:** guarda en el navegador del visitante (IndexedDB). Sin cuenta y sin servidor.
  - **Real:** Supabase con correo y contraseña, RLS y solo administradores.

## Fuera de esta versión
Pagos en línea, inventario por cantidades, varios roles de usuario y estadísticas de ventas.
