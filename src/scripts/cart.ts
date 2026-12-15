// Lógica del carrito, sin tocar el HTML. Así se puede leer (y probar) por separado.

export type Cart = Record<string, number>; // { idDelProducto: cantidad }

export interface CartProduct {
  id: string;
  name: string;
  price: number;
}

const STORAGE_KEY = 'dulce-cacao:cart:v1';
const MAX_QTY = 99;

/** Lee el carrito guardado. Si el navegador bloquea localStorage o el dato está dañado, empieza vacío. */
export function loadCart(validIds: Set<string>): Cart {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') return {};
    const cart: Cart = {};
    for (const [id, qty] of Object.entries(data as Record<string, unknown>)) {
      // Ignora productos que ya no existen o cantidades raras.
      if (validIds.has(id) && Number.isInteger(qty) && (qty as number) > 0) {
        cart[id] = Math.min(qty as number, MAX_QTY);
      }
    }
    return cart;
  } catch {
    return {};
  }
}

/** Guarda el carrito. En modo privado o con el almacenamiento lleno, falla en silencio. */
export function saveCart(cart: Cart): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    /* el carrito sigue funcionando en memoria */
  }
}

export function setQty(cart: Cart, id: string, qty: number): Cart {
  const next = { ...cart };
  const clean = Math.max(0, Math.min(MAX_QTY, Math.round(qty)));
  if (clean === 0) delete next[id];
  else next[id] = clean;
  return next;
}

export function countItems(cart: Cart): number {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

/** Total en centavos para no arrastrar errores de decimales (0.1 + 0.2). */
export function totalCents(cart: Cart, products: Map<string, CartProduct>): number {
  let cents = 0;
  for (const [id, qty] of Object.entries(cart)) {
    const p = products.get(id);
    if (p) cents += Math.round(p.price * 100) * qty;
  }
  return cents;
}

export function formatUSD(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export interface OrderDetails {
  name: string;
  delivery: string;
  note: string;
}

export interface MessageLabels {
  hello: string;
  total: string;
  name: string;
  delivery: string;
  note: string;
}

/** Arma el texto del pedido que se manda por WhatsApp. */
export function buildMessage(
  cart: Cart,
  products: Map<string, CartProduct>,
  details: OrderDetails,
  labels: MessageLabels,
): string {
  const lines = [labels.hello, ''];
  for (const [id, qty] of Object.entries(cart)) {
    const p = products.get(id);
    if (!p) continue;
    const subtotal = Math.round(p.price * 100) * qty;
    lines.push(`• ${qty} × ${p.name} — ${formatUSD(subtotal)}`);
  }
  lines.push('', `${labels.total}: ${formatUSD(totalCents(cart, products))}`);
  lines.push(`${labels.name}: ${details.name}`);
  lines.push(`${labels.delivery}: ${details.delivery}`);
  if (details.note) lines.push(`${labels.note}: ${details.note}`);
  return lines.join('\n');
}

/** Enlace wa.me con el mensaje codificado para URL. */
export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
