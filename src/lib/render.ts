// Las partes de la web que dependen del contenido del dueño, como HTML.
// Astro las usa al construir la página (buena para Google) y el navegador las vuelve a usar
// cuando hay contenido más nuevo o en la vista previa del panel. Todo texto pasa por esc().
import { ui } from '../i18n/ui';
import { activePromos, dayNames, groupHours, localNow, money, openState, plain, priceOf, tr } from './rules';
import type { Content, Img, Lang } from './types';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const svg = (d: string, size = 22) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icons = {
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  bike: svg('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>'),
  pin: svg('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.400"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 18),
};

function picture(img: Img | null, sizes: string, attrs = 'loading="lazy" decoding="async"') {
  if (!img) return '<span class="nophoto" aria-hidden="true"></span>';
  const set = img.small ? ` srcset="${esc(img.small)} 480w, ${esc(img.src)} 900w" sizes="${sizes}"` : '';
  return `<img class="${img.cutout ? 'cutout' : 'cover'}" src="${esc(img.src)}"${set} alt="" ${attrs}>`;
}

export interface Ctx {
  content: Content;
  lang: Lang;
  now: Date;
}

const longDate = (iso: string, lang: Lang) =>
  iso ? new Intl.DateTimeFormat(lang === 'es' ? 'es-EC' : 'en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)) : '';

function openText({ content, lang, now }: Ctx) {
  const t = ui[lang];
  const s = openState(content, now);
  const reason = s.closure ? tr(s.closure.reason, lang) : '';
  let detail = '';
  if (s.open) detail = `${t.until} ${s.time}`;
  else if (s.time) {
    detail = s.inDays === 0 ? `${t.opensToday} ${s.time}` : s.inDays === 1 ? `${t.opensTomorrow} ${s.time}` : `${t.opens} ${lang === 'es' ? dayNames.es[s.weekday].toLowerCase() : dayNames.en[s.weekday]} ${t.at} ${s.time}`;
  }
  return { open: s.open, title: s.open ? t.openNow : t.closedNow, detail: [reason, detail].filter(Boolean).join('. ') };
}

const priceHtml = (base: number, final: number, lang: Lang) =>
  final < base
    ? `<span class="visually-hidden">${ui[lang].before} </span><s>${money(base)}</s> <strong><span class="visually-hidden">${ui[lang].now} </span>${money(final)}</strong>`
    : `<strong>${money(base)}</strong>`;

export const regions = {
  brand: ({ content }: Ctx) => esc(content.business.name),

  notice: ({ content, lang }: Ctx) => {
    const text = tr(content.notice.text, lang);
    return content.notice.on && text ? `<p class="notice"><span class="wrap">${esc(text)}</span></p>` : '';
  },

  hero: ({ content, lang }: Ctx) => `
    <div class="hero__text">
      <h1>${esc(tr(content.hero.title, lang))}</h1>
      <p>${esc(tr(content.hero.lead, lang))}</p>
      <a class="btn btn--light" href="#productos">${ui[lang].heroCta}</a>
    </div>`,

  heroPhoto: ({ content }: Ctx) => {
    const img = content.hero.image;
    if (!img) return '';
    const set = img.small ? ` srcset="${esc(img.small)} 800w, ${esc(img.src)} 1500w" sizes="(min-width: 900px) 52vw, 92vw"` : '';
    return `<img class="${img.cutout ? 'cutout' : 'cover'}" src="${esc(img.src)}"${set} alt="" fetchpriority="high">`;
  },

  facts: (ctx: Ctx) => {
    const { content, lang } = ctx;
    const o = openText(ctx);
    const item = (icon: string, title: string, text: string, cls = '') =>
      text ? `<li class="${cls}"><span class="fact__icon">${icon}</span><div><strong>${esc(title)}</strong><span>${esc(text)}</span></div></li>` : '';
    return (
      item(icons.clock, o.title, o.detail || ' ', o.open ? 'is-open' : 'is-closed') +
      item(icons.bike, ui[lang].deliveryLabel, tr(content.business.delivery, lang)) +
      item(icons.pin, ui[lang].addressLabel, tr(content.business.address, lang))
    );
  },

  categories: ({ content, lang }: Ctx) =>
    content.categories
      .map((c) => {
        const inside = content.products.filter((p) => p.category === c.id);
        const star = inside.find((p) => p.available && p.image) ?? inside.find((p) => p.image);
        return inside.length
          ? `<li><a class="cat c-${c.color}" href="#productos" data-go="${c.id}"><span class="cat__name">${esc(tr(c.name, lang))}</span><span class="cat__photo">${picture(star?.image ?? null, '(min-width: 900px) 280px, 46vw')}</span><span class="cat__count">${inside.length} ${inside.length === 1 ? ui[lang].countOne : ui[lang].count}</span></a></li>`
          : '';
      })
      .join(''),

  promo: ({ content, lang, now }: Ctx) =>
    activePromos(content, now)
      .map((p) => {
        const items = content.products.filter((x) => p.productIds.includes(x.id) && x.image && x.available).slice(0, 3);
        return `<article class="promo"><div class="promo__text">
          <p class="promo__off"><span>${p.percent} %</span> ${ui[lang].off}</p>
          <h2>${esc(tr(p.name, lang))}</h2>
          <p>${esc(tr(p.text, lang))}</p>
          <p class="promo__date">${ui[lang].promoUntil} ${longDate(p.end, lang)}${p.end.slice(0, 4) === localNow(now, content.business.timezone).date.slice(0, 4) ? '' : `${lang === 'es' ? ' de' : ','} ${p.end.slice(0, 4)}`}</p>
          <a class="btn btn--light" href="#productos" data-go-promo="${p.id}">${ui[lang].promoCta}</a>
        </div><div class="promo__photos n${items.length}">${items.map((x) => `<span>${picture(x.image, '(min-width: 900px) 260px, 32vw')}</span>`).join('')}</div></article>`;
      })
      .join(''),

  chips: ({ content, lang }: Ctx) =>
    [`<button type="button" class="chip" data-filter="all" aria-pressed="true">${ui[lang].all}</button>`]
      .concat(content.categories.filter((c) => content.products.some((p) => p.category === c.id))
        .map((c) => `<button type="button" class="chip c-${c.color}" data-filter="${c.id}" aria-pressed="false">${esc(tr(c.name, lang))}</button>`))
      .join(''),

  products: ({ content, lang, now }: Ctx) => {
    const t = ui[lang];
    const promos = activePromos(content, now);
    const cats = new Map(content.categories.map((c) => [c.id, c]));
    // Lo agotado va al final de la lista.
    return [...content.products].sort((a, b) => Number(b.available) - Number(a.available))
      .map((p) => {
        const c = cats.get(p.category);
        const name = tr(p.name, lang);
        const desc = tr(p.description, lang);
        const { base, final, promo } = priceOf(p, promos);
        return `<li class="card${p.available ? '' : ' is-out'}" data-product="${p.id}" data-category="${p.category}" data-promos="${promos.filter((x) => x.productIds.includes(p.id)).map((x) => x.id).join(' ')}" data-search="${esc(plain(`${name} ${desc} ${c ? tr(c.name, lang) : ''}`))}">
          <div class="card__photo c-${c?.color ?? 'rosa'}">${picture(p.image, '(min-width: 1100px) 270px, (min-width: 700px) 30vw, 46vw')}${p.available ? (promo ? `<span class="tag">−${promo.percent} %</span>` : '') : `<span class="tag tag--out">${t.soldOut}</span>`}</div>
          <h3>${esc(name)}</h3><p class="card__desc">${esc(desc)}</p>
          <div class="card__foot"><p class="price">${priceHtml(base, final, lang)}</p>${
            p.available ? `<button type="button" class="add" data-add="${p.id}" aria-label="${t.addTo} ${esc(name)}">${icons.plus}<span>${t.add}</span></button>` : ''
          }</div></li>`;
      })
      .join('');
  },

  story: ({ content, lang }: Ctx) => `<h2>${esc(tr(content.story.title, lang))}</h2>${tr(content.story.text, lang).split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}`,

  faq: ({ content, lang }: Ctx) =>
    content.faq.filter((f) => tr(f.q, lang) && tr(f.a, lang)).map((f) => `<details><summary>${esc(tr(f.q, lang))}${icons.plus}</summary><p>${esc(tr(f.a, lang))}</p></details>`).join(''),

  hours: ({ content, lang, now }: Ctx) => {
    const t = ui[lang];
    const n = dayNames[lang];
    const low = (s: string) => (lang === 'es' ? s.toLowerCase() : s);
    const rows = groupHours(content.hours).map((g) => `<div><dt>${g.from === g.to ? n[g.from] : `${n[g.from]} ${t.to} ${low(n[g.to])}`}</dt><dd>${g.day.closed ? t.closed : `${g.day.open} – ${g.day.close}`}</dd></div>`);
    const today = now.toISOString().slice(0, 10);
    const special = content.closures.filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
      .map((c) => `<div class="special"><dt>${longDate(c.date, lang)}${tr(c.reason, lang) ? ` (${esc(tr(c.reason, lang))})` : ''}</dt><dd>${t.closed}</dd></div>`);
    return rows.concat(special).join('');
  },

  contact: ({ content, lang }: Ctx) => {
    const t = ui[lang];
    const b = content.business;
    const link = (href: string, text: string) => `<a href="${esc(href)}"${href.startsWith('https') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(text)}</a>`;
    return [
      `<p>${esc(tr(b.address, lang))}</p>`,
      b.mapUrl && `<p>${link(b.mapUrl, t.map)}</p>`,
      b.email && `<p>${link(`mailto:${b.email}`, b.email)}</p>`,
      b.instagram && `<p>${link(`https://instagram.com/${b.instagram}`, `@${b.instagram}`)}</p>`,
      `<a class="btn btn--light" href="https://wa.me/${b.whatsapp}" target="_blank" rel="noopener noreferrer">${t.write}</a>`,
    ].filter(Boolean).join('');
  },
} satisfies Record<string, (ctx: Ctx) => string>;

export type RegionName = keyof typeof regions;
