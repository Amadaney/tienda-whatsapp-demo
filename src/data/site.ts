// Datos del negocio en un solo lugar.
// Para vender la plantilla a otro cliente, se cambia sobre todo este archivo
// y products.json.

export const site = {
  name: 'Dulce Cacao',
  // Número FICTICIO de ejemplo (formato internacional, solo dígitos, sin "+").
  // wa.me lo necesita así: https://wa.me/593990000000
  whatsappNumber: '593990000000',
  whatsappDisplay: '+593 99 000 0000',
  district: 'La Floresta, Quito',
  // Búsqueda en el mapa (solo el barrio: no hay dirección real).
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=La+Floresta+Quito',
  email: 'hola@dulce-cacao.example',
  currency: 'USD',
  // Horario de ejemplo (supuesto, no de un negocio real).
  hours: [
    { days: { es: 'Martes a viernes', en: 'Tuesday to Friday' }, time: '10:00 – 19:00' },
    { days: { es: 'Sábado', en: 'Saturday' }, time: '09:00 – 14:00' },
    { days: { es: 'Domingo y lunes', en: 'Sunday and Monday' }, time: { es: 'Cerrado', en: 'Closed' } },
  ],
} as const;
