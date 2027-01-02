import { describe, expect, it } from 'vitest';
import factory from '../src/data/contenido.json';
import { fit, lines, orderUrl, setQty, sum } from '../src/lib/cart';
import { regions, type RegionName } from '../src/lib/render';
import { changes, clean, problems } from '../src/lib/rules';
import { isExample } from '../src/scripts/demo';

const now = new Date('2026-12-22T15:00:00Z');
const base = () => clean(structuredClone(factory));

describe('lo que se dibuja en la web', () => {
  it('ningún texto del panel puede meter HTML', () => {
    const c = base();
    const evil = '"><img src=x onerror=alert(1)><script>x</script>';
    const b = { es: evil, en: evil };
    c.products[0].name = c.products[0].description = b;
    c.categories[0].name = c.promos[0].name = c.promos[0].text = c.hero.title = c.hero.lead = b;
    c.story.title = c.story.text = c.faq[0].q = c.faq[0].a = c.business.address = c.business.delivery = b;
    c.notice = { on: true, text: b };
    c.business.name = c.business.email = c.business.instagram = evil;
    c.business.mapUrl = 'javascript:alert(1)';
    const html = (Object.keys(regions) as RegionName[]).map((r) => regions[r]({ content: clean(c), lang: 'es', now })).join('');
    expect(html).not.toMatch(/<script|<img src=x|javascript:/);
  });
  it('un producto agotado no tiene botón de agregar', () => {
    const c = base();
    c.products.forEach((p) => (p.available = false));
    expect(regions.products({ content: c, lang: 'es', now })).not.toContain('data-add');
  });
  it('sin promos activas no dibuja el bloque', () => {
    const c = base();
    c.promos.forEach((p) => (p.on = false));
    expect(regions.promo({ content: c, lang: 'es', now }).trim()).toBe('');
  });
  it('sin inglés, la web en inglés usa el español', () => {
    const c = base();
    c.hero.title = { es: 'Solo español', en: '' };
    expect(regions.hero({ content: c, lang: 'en', now })).toContain('Solo español');
  });
});

describe('el pedido', () => {
  it('cobra el precio con promo y lo manda al WhatsApp del panel', () => {
    const c = base();
    const promo = c.promos[0];
    const p = c.products.find((x) => promo.productIds.includes(x.id) && x.available)!;
    c.business.whatsapp = '12025550123';
    const list = lines(setQty({}, p.id, 2), c, 'es', now);
    const each = Math.round((Math.round(p.price * 100) * (100 - promo.percent)) / 100);
    expect(sum(list, 'total')).toBe(each * 2);
    const url = orderUrl(list, c, 'es', { name: 'Ana & José', home: true, address: 'Calle 5 & Loja', note: '¿Con vela?' });
    expect(decodeURIComponent(url)).toContain('Dirección: Calle 5 & Loja');
    expect(decodeURIComponent(orderUrl(list, c, 'es', { name: 'Ana & José', home: false, address: 'Calle 5 & Loja', note: '¿Con vela?' }))).not.toContain('Calle 5');
    expect(url).toContain('12025550123');
    expect(decodeURIComponent(url)).toContain('Ana & José');
  });
  it('saca del pedido lo que se agotó y avisa', () => {
    const c = base();
    const p = c.products.find((x) => x.available)!;
    p.available = false;
    const r = fit({ [p.id]: 1 }, c, 'es');
    expect(r.kept).toEqual({});
    expect(r.gone).toHaveLength(1);
  });
});

describe('antes de publicar', () => {
  it('el contenido de fábrica no tiene errores', () => expect(problems(base())).toEqual([]));
  it('un producto vacío bloquea y dice cuál abrir', () => {
    const c = base();
    c.products.unshift({ ...c.products[0], id: 'nuevo', name: { es: '', en: '' }, price: 0 });
    expect(problems(c).every((x) => x.id === 'nuevo')).toBe(true);
    expect(changes(base(), c)).toEqual(['Producto: se agregó uno sin nombre']);
  });
});

describe('modo demo de WhatsApp', () => {
  it('reconoce el número de ejemplo y se apaga con uno real', () => {
    expect(isExample(`https://wa.me/${base().business.whatsapp}?text=Hola`)).toBe(true);
    expect(isExample('https://wa.me/12025550147')).toBe(true);
    expect(isExample('https://wa.me/12025551234?text=Hola')).toBe(false);
    expect(isExample('https://wa.me/593000000000')).toBe(false);
  });
});
