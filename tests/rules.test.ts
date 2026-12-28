import { describe, expect, it } from 'vitest';
import factory from '../src/data/contenido.json';
import { priceChange, activePromos, changes, clean, groupHours, localNow, openState, priceOf, problems, promoState, tr } from '../src/lib/rules';

const content = () => clean(structuredClone(factory));
const at = (iso: string) => new Date(iso); // Quito = UTC-5

describe('contenido de fábrica', () => {
  it('pasa la limpieza sin perder nada y no tiene problemas', () => {
    expect(clean(factory)).toEqual(factory);
    expect(problems(content())).toEqual([]);
  });
});

describe('promos', () => {
  const promo = { ...content().promos[0], start: '2026-12-24', end: '2026-12-25', percent: 15 };
  it('vale desde el primer minuto hasta el último del día en Quito', () => {
    const c = { ...content(), promos: [promo] };
    expect(activePromos(c, at('2026-12-24T04:59:00Z'))).toHaveLength(0); // 23:59 del 23
    expect(activePromos(c, at('2026-12-24T05:00:00Z'))).toHaveLength(1);
    expect(activePromos(c, at('2026-12-26T04:59:00Z'))).toHaveLength(1);
    expect(activePromos(c, at('2026-12-26T05:00:00Z'))).toHaveLength(0);
  });
  it('dice su estado', () => {
    expect(promoState(promo, '2026-12-20')).toBe('programada');
    expect(promoState(promo, '2026-12-26')).toBe('terminada');
    expect(promoState({ ...promo, on: false }, '2026-12-24')).toBe('apagada');
  });
  it('usa el mejor descuento y no los suma', () => {
    const p = { ...content().products[0], id: 'x', price: 9.99 };
    const a = { ...promo, productIds: ['x'], percent: 10 };
    const b = { ...promo, productIds: ['x'], percent: 25 };
    expect(priceOf(p, [a, b])).toMatchObject({ base: 999, final: 749, promo: b });
    expect(priceOf(p, [])).toMatchObject({ final: 999, promo: null });
  });
});

describe('horario', () => {
  it('usa la hora de Quito y no la de quien visita', () => {
    expect(localNow(at('2026-12-22T02:00:00Z'), 'America/Guayaquil')).toEqual({ date: '2026-12-21', time: '21:00', weekday: 1 });
  });
  it('abierto, antes de abrir, después de cerrar y día cerrado', () => {
    const c = content();
    expect(openState(c, at('2026-12-22T16:00:00Z'))).toMatchObject({ open: true, time: '19:00' });
    expect(openState(c, at('2026-12-22T13:00:00Z'))).toMatchObject({ open: false, time: '10:00', inDays: 0 });
    expect(openState(c, at('2026-12-27T00:30:00Z'))).toMatchObject({ open: false, inDays: 3, weekday: 2 }); // sábado noche → martes
  });
  it('respeta los días cerrados especiales', () => {
    const c = { ...content(), closures: [{ id: 'n', date: '2026-12-25', reason: { es: 'Navidad', en: '' } }] };
    const s = openState(c, at('2026-12-25T16:00:00Z'));
    expect(s).toMatchObject({ open: false, inDays: 1, weekday: 6 });
    expect(s.closure?.reason.es).toBe('Navidad');
  });
  it('no se cuelga si nunca abre', () => {
    const c = { ...content(), hours: content().hours.map((d) => ({ ...d, closed: true })) };
    expect(openState(c, new Date())).toMatchObject({ open: false, time: null });
  });
  it('junta días iguales', () => {
    expect(groupHours(content().hours).map((g) => [g.from, g.to])).toEqual([[1, 1], [2, 5], [6, 6], [0, 0]]);
  });
});

describe('limpieza', () => {
  it('no revienta con basura', () => {
    for (const x of [null, undefined, 3, 'x', [], { products: 'x', hours: [null], faq: [5] }]) expect(clean(x).hours).toHaveLength(7);
  });
  it('corta enlaces y fotos peligrosas', () => {
    const c = clean({
      business: { mapUrl: 'javascript:alert(1)', instagram: 'a"><b', whatsapp: '+593 99-123', timezone: 'Marte/Uno' },
      products: [{ id: 'a"b', image: { src: 'data:image/svg+xml;base64,AAAA' } }, { id: 'c', image: { src: '/img/../x' } }, { id: 'd', image: { src: 'https://x.co/a.webp" onerror="x' } }],
    });
    expect(c.business).toMatchObject({ mapUrl: '', instagram: 'ab', whatsapp: '59399123', timezone: 'America/Guayaquil' });
    expect(c.products.map((p) => [p.id, p.image])).toEqual([['ab', null], ['c', null], ['d', null]]);
  });
  it('usa el otro idioma si falta una traducción', () => {
    expect(tr({ es: 'Hola', en: ' ' }, 'en')).toBe('Hola');
  });
});

describe('antes de publicar', () => {
  it('encuentra los errores comunes', () => {
    const c = content();
    c.products[0].price = 0;
    c.products[1].category = 'no-existe';
    c.promos[0].end = '2026-01-01';
    c.business.whatsapp = '099';
    c.hours[2].close = '08:00';
    expect(problems(c).map((p) => p.section)).toEqual(['productos', 'productos', 'promos', 'horario', 'horario']);
  });
  it('cuenta en palabras qué cambió', () => {
    const a = content();
    const b = content();
    expect(changes(a, b)).toEqual([]);
    b.products[0].price = 7;
    b.products[1].available = false;
    b.products.splice(4, 1);
    b.notice.on = true;
    expect(changes(a, b)).toEqual([
      'Barra 70 % cacao Nacional: precio $6.50 → $7.00', 'Trufas con escamas: agotado', 'Producto: se eliminó Porción de torta trufada', 'Aviso de arriba: encendido',
    ]);
    const o = content();
    o.products.reverse();
    expect(changes(a, o)).toEqual(['Producto: nuevo orden']);
  });
});

describe('un precio que salta mucho', () => {
  it('avisa si parece que faltó el punto', () => {
    expect(priceChange(12.5, 1250)).toContain('revisa el punto');
    expect(priceChange(12.5, 1.25)).toContain('revisa el punto');
  });
  it('no molesta con un cambio normal ni con un producto nuevo', () => {
    expect(priceChange(12.5, 14)).toBe('$12.50 → $14.00');
    expect(priceChange(0, 14)).toBe('$0.00 → $14.00');
  });
});
