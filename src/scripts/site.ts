// Navegador: pone el contenido más nuevo, y maneja filtros, pedido y vista previa del panel.
import { ui } from '../i18n/ui';
import { fit, lines, orderUrl, setQty, sum, type Cart } from '../lib/cart';
import { regions, type RegionName } from '../lib/render';
import { clean, money, plain } from '../lib/rules';
import { onDemoPublish, readPublished } from '../lib/store';
import type { Content, Lang } from '../lib/types';
import { openWhatsApp, watchLinks } from './demo';

const $ = <T extends HTMLElement = HTMLElement>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, from: ParentNode = document) => [...from.querySelectorAll<T>(s)];

const start = JSON.parse($('#site-data').textContent!) as { content: Content; lang: Lang; now: string };
const { lang } = start;
const t = ui[lang];
const factory = start.content;
let content = factory;
/** true dentro del panel: muestra el borrador y no abre WhatsApp. */
const preview = window.parent !== window && new URLSearchParams(location.search).has('vista-previa');
if (!preview) watchLinks();

// ---------- Contenido ----------

const shown = new Map<string, string>();
for (const el of $$('[data-region]')) {
  const name = el.dataset.region as RegionName;
  shown.set(name, regions[name]({ content: factory, lang, now: new Date(start.now) }));
}

/** Vuelve a dibujar solo las partes que cambiaron. */
function paint() {
  const now = new Date();
  for (const el of $$('[data-region]')) {
    const name = el.dataset.region as RegionName;
    const html = regions[name]({ content, lang, now });
    if (html === shown.get(name)) continue;
    el.innerHTML = html;
    shown.set(name, html);
  }
  document.title = `${content.business.name} · ${content.hero.title[lang] || content.hero.title.es}`;
  applyFilter();
  paintCart();
}

async function refresh() {
  try {
    content = (await readPublished())?.content ?? factory;
  } catch {
    /* sin internet o base caída: queda lo último que se construyó */
  }
  paint();
}

// ---------- Filtros ----------

let filter = 'all';
const search = $<HTMLInputElement>('[data-search-input]');

function applyFilter() {
  if (filter !== 'all' && !filter.startsWith('promo:') && !content.categories.some((c) => c.id === filter)) filter = 'all';
  const words = plain(search.value).split(/\s+/).filter(Boolean);
  let n = 0;
  for (const card of $$('[data-product]')) {
    const group = filter === 'all' || card.dataset.category === filter || (filter.startsWith('promo:') && card.dataset.promos!.split(' ').includes(filter.slice(6)));
    card.hidden = !(group && words.every((w) => card.dataset.search!.includes(w)));
    if (!card.hidden) n++;
  }
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  $('[data-none]').hidden = n > 0;
  return n;
}
function setFilter(next: string) {
  filter = next;
  const n = applyFilter();
  $('[data-status]').textContent = `${n} ${n === 1 ? t.countOne : t.count}`;
}
search.addEventListener('input', () => setFilter(filter));

// ---------- Pedido ----------

const KEY = 'dulce-cacao:cart:v2';
const dialog = $<HTMLDialogElement>('[data-cart]');
const form = $<HTMLFormElement>('[data-cart-form]');
const nameInput = form.elements.namedItem('name') as unknown as HTMLInputElement;
const nameError = $('[data-name-error]');
const addressInput = form.elements.namedItem('address') as unknown as HTMLInputElement;
const addressError = $('[data-address-error]');
const undoBox = $('[data-undo]');
/** El pedido como estaba antes de quitar algo, por si fue sin querer. */
let beforeRemove: Cart | null = null;
let cart: Cart = {};
try {
  cart = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
} catch {
  /* modo privado o dato dañado: empieza vacío */
}

function paintCart() {
  const { kept, gone } = fit(cart, content, lang);
  if (gone.length) {
    $('[data-gone]').textContent = `${t.gone} ${gone.join(', ')}.`;
    $('[data-gone]').hidden = false;
  }
  cart = kept;
  if (!preview) {
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch {
      /* el pedido sigue en memoria */
    }
  }
  const list = lines(cart, content, lang, new Date());
  const count = sum(list, 'qty');
  const total = money(sum(list, 'total'));
  const saved = sum(list, 'saved');
  $$('[data-count]').forEach((el) => (el.textContent = String(count)));
  $('[data-total]').textContent = $('[data-total-bar]').textContent = total;
  $('[data-saved-row]').hidden = !saved;
  $('[data-saved]').textContent = money(saved);
  $('[data-phonebar]').hidden = !count;
  document.documentElement.classList.toggle('has-bar', count > 0);
  $('[data-cart-empty]').hidden = count > 0;
  form.hidden = !count;
  $('[data-cart-lines]').replaceChildren(
    ...list.map((l) => {
      const li = document.createElement('li');
      li.dataset.id = l.id;
      li.innerHTML = `<span class="cart__img"></span><div><strong></strong><span class="cart__price"></span>
        <div class="qty" role="group"><button type="button" data-step="-1">−</button><output></output><button type="button" data-step="1">+</button></div></div>
        <button type="button" class="cart__rm" data-rm>${t.remove}</button>`;
      if (l.image) {
        const img = new Image();
        img.src = l.image.small ?? l.image.src;
        img.alt = '';
        img.className = l.image.cutout ? 'cutout' : 'cover';
        $('.cart__img', li).append(img);
      }
      $('strong', li).textContent = l.name;
      $('.cart__price', li).textContent = money(l.total);
      $('output', li).textContent = String(l.qty);
      $('.qty', li).setAttribute('aria-label', `${t.qty}: ${l.name}`);
      $('[data-step="-1"]', li).setAttribute('aria-label', `${t.less} ${l.name}`);
      $('[data-step="1"]', li).setAttribute('aria-label', `${t.more} ${l.name}`);
      $('[data-rm]', li).setAttribute('aria-label', `${t.removeLabel} ${l.name}`);
      return li;
    }),
  );
}

$('[data-cart-lines]').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button');
  const id = button?.closest('li')?.dataset.id;
  if (!button || !id) return;
  const step = button.dataset.step;
  const before = cart;
  const label = $('strong', button.closest('li')!).textContent!;
  cart = setQty(cart, id, step ? (cart[id] ?? 0) + Number(step) : 0);
  paintCart();
  undoBox.hidden = id in cart;
  if (!undoBox.hidden) {
    beforeRemove = before;
    $('span', undoBox).textContent = t.undoText.replace('{name}', () => label);
    $('button', undoBox).focus();
    return;
  }
  // Al volver a dibujar la lista, el foco vuelve al mismo botón.
  ($(`[data-id="${id}"] [data-step="${step}"]`) ?? $('[data-cart-close]')).focus();
});
$('button', undoBox).addEventListener('click', () => {
  if (beforeRemove) cart = beforeRemove;
  undoBox.hidden = true;
  paintCart();
  $('[data-cart-lines] button').focus();
});

const needed = [[nameInput, nameError], [addressInput, addressError]] as const;
for (const [input, error] of needed) {
  input.addEventListener('input', () => {
    error.hidden = true;
    input.removeAttribute('aria-invalid');
  });
}
const wantsHome = () => new FormData(form).get('delivery') === 'home';
form.addEventListener('change', () => ($('[data-address]').hidden = !wantsHome()));
/** Marca lo que falta y lleva al primer cuadro vacío. */
function complete() {
  const empty = needed.filter(([input]) => !input.value.trim() && (input !== addressInput || wantsHome()));
  for (const [input, error] of empty) {
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
  }
  empty[0]?.[0].focus();
  return !empty.length;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!complete()) return;
  const name = nameInput.value.trim();
  if (preview) return;
  const f = new FormData(form);
  const href = orderUrl(lines(cart, content, lang, new Date()), content, lang, { name, home: wantsHome(), address: addressInput.value.trim(), note: String(f.get('note') ?? '').trim() });
  openWhatsApp(href);
});
dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
dialog.addEventListener('close', () => ($('[data-gone]').hidden = undoBox.hidden = true));

// ---------- Clics (sirven también para lo que se dibuja después) ----------

const menu = $('[data-menu]');
const setMenu = (open: boolean) => {
  menu.setAttribute('aria-expanded', String(open));
  $('#menu').classList.toggle('is-open', open);
};
document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('a, button');
  if (!el) return;
  const d = el.dataset;
  if (d.add) {
    cart = setQty(cart, d.add, (cart[d.add] ?? 0) + 1);
    paintCart();
    const label = $('span', el);
    label.textContent = t.added;
    el.classList.add('is-added');
    $$('.bag__n').forEach((n) => n.animate({ scale: [1, 1.35, 1] }, 350));
    window.setTimeout(() => {
      label.textContent = t.add;
      el.classList.remove('is-added');
    }, 1300);
  }
  if (d.filter) setFilter(d.filter);
  if (d.go) setFilter(d.go);
  if (d.goPromo) setFilter(`promo:${d.goPromo}`);
  if ('clear' in d) {
    search.value = '';
    setFilter('all');
  }
  if ('cartOpen' in d) dialog.showModal();
  if ('cartClose' in d) dialog.close();
  if ('toShop' in d) $('#productos').scrollIntoView();
  if ('menu' in d) setMenu(el.getAttribute('aria-expanded') !== 'true');
  else if (el.closest('#menu')) setMenu(false);
  if (preview && el instanceof HTMLAnchorElement && !el.getAttribute('href')!.startsWith('#')) e.preventDefault();
});

// ---------- Arranque ----------

if (preview) {
  document.documentElement.classList.add('is-preview');
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== 'dc:content') return;
    content = clean(e.data.content);
    paint();
    // scrollTo y no scrollIntoView: el segundo también movería el panel que contiene el marco.
    const place = e.data.go && document.getElementById(e.data.go);
    if (place) window.scrollTo(0, place.getBoundingClientRect().top + window.scrollY - 76);
  });
  window.parent.postMessage({ type: 'dc:ready' }, location.origin);
} else {
  void refresh();
  onDemoPublish(refresh);
  // Promos y horario dependen de la hora: se revisan al volver a la pestaña.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void refresh());
}
