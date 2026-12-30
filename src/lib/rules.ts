// Reglas del negocio, sin tocar el HTML: precios con promo, horario, limpieza y revisión del contenido.
import { colors, type Bi, type Category, type Closure, type Color, type Content, type Day, type Img, type Lang, type Product, type Promo, type Question } from './types';

// ---------- Textos y dinero ----------

/** Si falta la traducción, usa el otro idioma: nunca deja un hueco en la web. */
export const tr = (text: Bi, lang: Lang) => text[lang].trim() || text[lang === 'es' ? 'en' : 'es'].trim();

export const cents = (price: number) => Math.round(price * 100);
export const money = (c: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(c / 100);
export const BIG = 'cambia mucho, revisa el punto';
/** "$1.80 → $2.00". Un salto de 4 veces o más casi siempre es un punto olvidado: se avisa antes de publicar. */
export const priceChange = (a: number, b: number) =>
  `${money(cents(a))} → ${money(cents(b))}${a > 0 && b > 0 && (b >= a * 4 || b <= a / 4) ? ` (${BIG})` : ''}`;

/** Sin tildes ni mayúsculas, para buscar "cafe" y encontrar "Café". */
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ---------- Fecha y hora del negocio ----------

export interface LocalNow {
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  weekday: number;
}

/** La hora en la zona del negocio, aunque quien visita esté en otro país. */
export function localNow(now: Date, timezone: string): LocalNow {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return { date, time: `${parts.hour}:${parts.minute}`, weekday: new Date(`${date}T12:00:00Z`).getUTCDay() };
}

// ---------- Promos ----------

export type PromoState = 'activa' | 'programada' | 'terminada' | 'apagada';

export function promoState(p: Promo, today: string): PromoState {
  if (!p.on) return 'apagada';
  if (today < p.start) return 'programada';
  if (today > p.end) return 'terminada';
  return 'activa';
}

export const activePromos = (c: Content, now: Date) => {
  const { date } = localNow(now, c.business.timezone);
  return c.promos.filter((p) => promoState(p, date) === 'activa');
};

export interface Priced {
  base: number;
  final: number;
  promo: Promo | null;
}

/** Precio en centavos. Si dos promos tocan el mismo producto, gana la mejor; no se suman. */
export function priceOf(product: Product, promos: Promo[]): Priced {
  const base = cents(product.price);
  let best: Priced = { base, final: base, promo: null };
  for (const promo of promos) {
    if (!promo.productIds.includes(product.id)) continue;
    const final = Math.round((base * (100 - promo.percent)) / 100);
    if (final < best.final) best = { base, final, promo };
  }
  return best;
}

// ---------- Horario ----------

export interface OpenState {
  open: boolean;
  /** Si está abierto, a qué hora cierra. Si no, cuándo abre. */
  time: string | null;
  /** Días que faltan para abrir (0 = hoy). */
  inDays: number;
  weekday: number;
  closure: Closure | null;
}

export function openState(c: Content, now: Date): OpenState {
  const { date, time, weekday } = localNow(now, c.business.timezone);
  const day = c.hours[weekday];
  const closure = c.closures.find((x) => x.date === date) ?? null;
  if (day && !day.closed && !closure && time >= day.open && time < day.close) {
    return { open: true, time: day.close, inDays: 0, weekday, closure: null };
  }
  for (let i = 0; i <= 14; i++) {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const w = d.getUTCDay();
    const h = c.hours[w];
    if (!h || h.closed || c.closures.some((x) => x.date === iso)) continue;
    if (i === 0 && time >= h.open) continue; // hoy ya cerró
    return { open: false, time: h.open, inDays: i, weekday: w, closure };
  }
  return { open: false, time: null, inDays: -1, weekday, closure };
}

/** Junta días seguidos con el mismo horario: "Martes a viernes". Empieza en lunes. */
export function groupHours(hours: Day[]) {
  const groups: { from: number; to: number; day: Day }[] = [];
  for (const w of [1, 2, 3, 4, 5, 6, 0]) {
    const day = hours[w];
    const last = groups.at(-1);
    const same = last && last.day.closed === day.closed && (day.closed || (last.day.open === day.open && last.day.close === day.close));
    if (same) last.to = w;
    else groups.push({ from: w, to: w, day });
  }
  return groups;
}

// ---------- Limpieza: lo que llega de la base nunca se usa sin revisar ----------

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const arr = (v: unknown, max: number): Raw[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const bi = (v: unknown, max: number): Bi => ({ es: str(obj(v).es, max), en: str(obj(v).en, max) });
const id = (v: unknown) => str(v, 60).replace(/[^\w-]/g, '');
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);
const isoDate = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v, 10)) ? str(v, 10) : '');
const hour = (v: unknown, fallback: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(str(v, 5)) ? str(v, 5) : fallback);

/** Solo https o rutas propias: corta "javascript:" y similares. */
export const safeUrl = (v: unknown) => (/^https:\/\/[^\s"'<>]+$/i.test(str(v, 500)) ? str(v, 500) : '');
const safeSrc = (v: unknown) => {
  const s = typeof v === 'string' ? v : '';
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  return /^\/img\/[\w./-]+$/.test(s) && !s.includes('..') ? s : safeUrl(s);
};
function img(v: unknown): Img | null {
  const src = safeSrc(obj(v).src);
  if (!src) return null;
  const small = safeSrc(obj(v).small);
  return { src, ...(small ? { small } : {}), cutout: obj(v).cutout === true };
}

function timezone(v: unknown) {
  const tz = str(v, 60);
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz || 'x' });
    return tz;
  } catch {
    return 'America/Guayaquil';
  }
}

export function clean(value: unknown): Content {
  const v = obj(value);
  const b = obj(v.business);
  const categories: Category[] = arr(v.categories, 12)
    .map((c) => ({ id: id(c.id), name: bi(c.name, 60), color: colors.includes(c.color as Color) ? (c.color as Color) : 'rosa' }))
    .filter((c) => c.id);
  const products: Product[] = arr(v.products, 300)
    .map((p) => ({
      id: id(p.id), category: id(p.category), name: bi(p.name, 90), description: bi(p.description, 300),
      price: num(p.price, 0, 99999), image: img(p.image), available: p.available !== false,
    }))
    .filter((p) => p.id);
  const days = Array.isArray(v.hours) ? v.hours : [];
  return {
    business: {
      name: str(b.name, 60), whatsapp: str(b.whatsapp, 20).replace(/\D/g, ''), address: bi(b.address, 160), mapUrl: safeUrl(b.mapUrl),
      email: str(b.email, 120), instagram: str(b.instagram, 40).replace(/[^\w.]/g, ''), delivery: bi(b.delivery, 160), timezone: timezone(b.timezone),
    },
    notice: { on: obj(v.notice).on === true, text: bi(obj(v.notice).text, 160) },
    hero: { title: bi(obj(v.hero).title, 90), lead: bi(obj(v.hero).lead, 260), image: img(obj(v.hero).image) },
    story: { title: bi(obj(v.story).title, 90), text: bi(obj(v.story).text, 900) },
    categories,
    products,
    promos: arr(v.promos, 30).map((p): Promo => ({
      id: id(p.id), name: bi(p.name, 80), text: bi(p.text, 200), percent: Math.round(num(p.percent, 0, 90)),
      productIds: Array.isArray(p.productIds) ? p.productIds.slice(0, 300).map(id).filter(Boolean) : [],
      start: isoDate(p.start), end: isoDate(p.end), on: p.on === true,
    })).filter((p) => p.id),
    hours: Array.from({ length: 7 }, (_, i): Day => {
      const d = obj(days[i]);
      return { closed: d.closed !== false, open: hour(d.open, '09:00'), close: hour(d.close, '18:00') };
    }),
    closures: arr(v.closures, 60).map((c): Closure => ({ id: id(c.id), date: isoDate(c.date), reason: bi(c.reason, 90) })).filter((c) => c.id),
    faq: arr(v.faq, 20).map((f): Question => ({ id: id(f.id), q: bi(f.q, 140), a: bi(f.a, 600) })).filter((f) => f.id),
  };
}

// ---------- Revisión antes de publicar ----------

export interface Problem {
  section: Section;
  /** El producto o la promo que hay que abrir. */
  id?: string;
  text: string;
}
export type Section = 'productos' | 'categorias' | 'promos' | 'horario' | 'textos';

export function problems(c: Content): Problem[] {
  const out: Problem[] = [];
  const add = (section: Section, text: string, id?: string) => out.push({ section, text, ...(id && { id }) });
  const ids = new Set(c.categories.map((x) => x.id));
  if (!c.categories.length) add('categorias', 'Necesitas al menos una categoría.');
  c.categories.forEach((x) => tr(x.name, 'es') || add('categorias', 'Hay una categoría sin nombre.'));
  for (const p of c.products) {
    const name = tr(p.name, 'es');
    if (!name) add('productos', 'Hay un producto sin nombre.', p.id);
    if (p.price <= 0) add('productos', `"${name || 'Producto sin nombre'}" necesita un precio mayor que $0.`, p.id);
    if (!ids.has(p.category)) add('productos', `"${name || 'Producto sin nombre'}" no tiene categoría.`, p.id);
  }
  for (const p of c.promos.filter((x) => x.on)) {
    const name = tr(p.name, 'es') || 'Promo sin nombre';
    if (!tr(p.name, 'es')) add('promos', 'Hay una promo sin nombre.', p.id);
    if (!p.start || !p.end) add('promos', `"${name}" necesita fecha de inicio y de fin.`, p.id);
    else if (p.end < p.start) add('promos', `"${name}" termina antes de empezar.`, p.id);
    if (p.percent < 1) add('promos', `"${name}" necesita un descuento de al menos 1 %.`, p.id);
    if (!p.productIds.length) add('promos', `"${name}" no tiene productos elegidos.`, p.id);
  }
  c.hours.forEach((d, i) => !d.closed && d.close <= d.open && add('horario', `El ${dayNames.es[i].toLowerCase()} cierra antes de abrir.`));
  c.closures.forEach((x) => x.date || add('horario', 'Hay un día cerrado sin fecha.'));
  if (!/^\d{8,15}$/.test(c.business.whatsapp)) add('horario', 'Escribe el WhatsApp con código de país, solo números. Ejemplo: 593 y los nueve dígitos del celular.');
  if (!c.business.name.trim()) add('horario', 'Falta el nombre del negocio.');
  if (!tr(c.hero.title, 'es')) add('textos', 'El título de la portada está vacío.');
  return out;
}

export const dayNames: Record<Lang, string[]> = {
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

// ---------- Qué cambió (para la lista antes de publicar y el Historial) ----------

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function listChanges<T extends { id: string }>(before: T[], after: T[], name: (x: T) => string, detail: (a: T, b: T) => string[], what: string) {
  const out: string[] = [];
  const old = new Map(before.map((x) => [x.id, x]));
  const now = new Set(after.map((x) => x.id));
  for (const x of after) {
    const prev = old.get(x.id);
    if (!prev) out.push(`${what}: se agregó ${name(x) || 'uno sin nombre'}`);
    else if (!same(prev, x)) out.push(`${name(x) || 'Sin nombre'}: ${detail(prev, x).join(', ') || 'cambios'}`);
  }
  before.filter((x) => !now.has(x.id)).forEach((x) => out.push(`${what}: se eliminó ${name(x) || 'uno sin nombre'}`));
  const order = (l: T[], other: Set<string>) => l.filter((x) => other.has(x.id)).map((x) => x.id);
  if (!same(order(before, now), order(after, new Set(old.keys())))) out.push(`${what}: nuevo orden`);
  return out;
}

export function changes(a: Content, b: Content): string[] {
  const es = (x: Bi) => tr(x, 'es');
  const out = [
    ...listChanges(a.products, b.products, (p) => es(p.name), (p, q) => [
      ...(p.price !== q.price ? [`precio ${priceChange(p.price, q.price)}`] : []),
      ...(p.available !== q.available ? [q.available ? 'disponible otra vez' : 'agotado'] : []),
      ...(!same(p.image, q.image) ? ['foto'] : []),
      ...(!same([p.name, p.description], [q.name, q.description]) ? ['textos'] : []),
      ...(p.category !== q.category ? ['categoría'] : []),
    ], 'Producto'),
    ...listChanges(a.categories, b.categories, (c) => es(c.name), (c, d) => [...(!same(c.name, d.name) ? ['nombre'] : []), ...(c.color !== d.color ? ['color'] : [])], 'Categoría'),
    ...listChanges(a.promos, b.promos, (p) => es(p.name), (p, q) => [
      ...(p.on !== q.on ? [q.on ? 'encendida' : 'apagada'] : []),
      ...(p.percent !== q.percent ? [`${p.percent} % → ${q.percent} %`] : []),
      ...(p.start !== q.start || p.end !== q.end ? ['fechas'] : []),
      ...(!same(p.productIds, q.productIds) ? ['productos'] : []),
      ...(!same([p.name, p.text], [q.name, q.text]) ? ['textos'] : []),
    ], 'Promo'),
    ...listChanges(a.faq, b.faq, (f) => es(f.q), () => ['texto'], 'Pregunta'),
    ...listChanges(a.closures, b.closures, (c) => `Cerrado el ${c.date}`, () => [], 'Día cerrado'),
  ];
  if (!same(a.notice, b.notice)) out.push(a.notice.on !== b.notice.on ? `Aviso de arriba: ${b.notice.on ? 'encendido' : 'apagado'}` : 'Aviso de arriba: texto');
  if (!same(a.hours, b.hours)) out.push('Horario de la semana');
  if (!same(a.business, b.business)) out.push('Datos de contacto');
  if (!same(a.hero, b.hero)) out.push('Portada');
  if (!same(a.story, b.story)) out.push('Nuestra historia');
  return out;
}
