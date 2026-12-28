// Lógica del pedido, sin tocar el HTML.
import { ui } from '../i18n/ui';
import { activePromos, money, priceOf, tr } from './rules';
import type { Content, Lang } from './types';

export type Cart = Record<string, number>; // { idDelProducto: cantidad }
const MAX = 99;

export const setQty = (cart: Cart, id: string, qty: number): Cart => {
  const next = { ...cart };
  const n = Math.max(0, Math.min(MAX, Math.round(qty)));
  if (n) next[id] = n;
  else delete next[id];
  return next;
};

/** Quita del pedido lo que ya no existe o se agotó, y dice qué fue. */
export function fit(cart: Cart, content: Content, lang: Lang) {
  const kept: Cart = {};
  const gone: string[] = [];
  for (const [id, qty] of Object.entries(cart)) {
    const p = content.products.find((x) => x.id === id);
    if (p?.available && Number.isInteger(qty) && qty > 0) kept[id] = Math.min(qty, MAX);
    else if (p) gone.push(tr(p.name, lang));
  }
  return { kept, gone };
}

/** Líneas con el precio de hoy: el pedido guarda solo cantidades, nunca precios viejos. */
export function lines(cart: Cart, content: Content, lang: Lang, now: Date) {
  const promos = activePromos(content, now);
  return Object.entries(cart).flatMap(([id, qty]) => {
    const p = content.products.find((x) => x.id === id);
    if (!p) return [];
    const { base, final } = priceOf(p, promos);
    return [{ id, qty, name: tr(p.name, lang), image: p.image, total: final * qty, saved: (base - final) * qty }];
  });
}
export type Line = ReturnType<typeof lines>[number];
export const sum = (list: Line[], key: 'total' | 'saved' | 'qty') => list.reduce((n, l) => n + l[key], 0);

export function orderUrl(list: Line[], content: Content, lang: Lang, d: { name: string; home: boolean; address: string; note: string }) {
  const t = ui[lang];
  const text = [
    t.hello.replace('{name}', () => content.business.name), '',
    ...list.map((l) => `• ${l.qty} × ${l.name}: ${money(l.total)}`), '',
    `${t.total}: ${money(sum(list, 'total'))}`,
    `${t.msgName}: ${d.name}`,
    `${t.delivery}: ${d.home ? t.home : t.pickup}`,
    ...(d.home && d.address ? [`${t.msgAddress}: ${d.address}`] : []),
    ...(d.note ? [`${t.note.replace(/ \(.*/, '')}: ${d.note}`] : []),
  ].join('\n');
  return `https://wa.me/${content.business.whatsapp}?text=${encodeURIComponent(text)}`;
}
