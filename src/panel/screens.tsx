// Las pantallas del panel. Todas reciben el borrador y avisan con set(nuevoBorrador).
import { useState } from 'preact/hooks';
import { activePromos, dayNames, localNow, money, openState, plain, priceOf, promoState, tr } from '../lib/rules';
import { colors, type Content, type Img, type Product, type Promo } from '../lib/types';
import type { Version } from '../lib/store';
import { BiField, Card, Field, Moves, Photo, PriceInput, Switch, Thumb, moved, newId, swap } from './fields';

export interface Screen {
  c: Content;
  set: (c: Content) => void;
  upload: (b: Blob, cutout: boolean) => Promise<Img>;
  go: (tab: string, open?: string) => void;
  opened?: string;
}
const name = (p: { name: { es: string; en: string } }) => tr(p.name, 'es') || 'Sin nombre';
const colorOf = (c: Content, p: Product) => c.categories.find((x) => x.id === p.category)?.color;

export function Home({ c, set, go }: Screen) {
  const now = new Date();
  const s = openState(c, now);
  const out = c.products.filter((p) => !p.available);
  const promos = activePromos(c, now);
  const today = localNow(now, c.business.timezone).date;
  const next = c.promos.filter((p) => promoState(p, today) === 'programada').length;
  return (
    <>
      <h1>Hoy en tu web</h1>
      <div class="tiles">
        <button type="button" onClick={() => go('horario')}><b>{s.open ? 'Abierto' : 'Cerrado'}</b><span>{s.open ? `Hasta las ${s.time}` : s.time ? `Abre ${s.inDays === 0 ? 'hoy' : s.inDays === 1 ? 'mañana' : `el ${dayNames.es[s.weekday].toLowerCase()}`} a las ${s.time}` : 'Sin horario'}</span></button>
        <button type="button" onClick={() => go('productos')}><b>{out.length}</b><span>{out.length === 1 ? 'producto agotado' : 'productos agotados'}</span></button>
        <button type="button" onClick={() => go('promos')}><b>{promos.length}</b><span>{promos.length === 1 ? 'promo activa' : 'promos activas'}{next ? `, ${next} por empezar` : ''}</span></button>
      </div>
      <Card title="¿Qué se agotó?">
        <p class="hint">Apaga lo que no tienes hoy. En la web sale como agotado y no se puede pedir.</p>
        <ul class="quick">{c.products.map((p) => (
          <li key={p.id}><Switch label={name(p)} on={p.available} onChange={(available) => set({ ...c, products: swap(c.products, { ...p, available }) })} /></li>
        ))}</ul>
      </Card>
      <Card title="Aviso arriba de la web">
        <Switch label="Mostrar el aviso" on={c.notice.on} onChange={(on) => set({ ...c, notice: { ...c.notice, on } })} />
        <BiField label="Texto del aviso" max={160} value={c.notice.text} onInput={(text) => set({ ...c, notice: { ...c.notice, text } })} />
      </Card>
    </>
  );
}

export function Products({ c, set, go, upload, opened }: Screen) {
  const [q, setQ] = useState('');
  const promos = activePromos(c, new Date());
  const p = c.products.find((x) => x.id === opened);
  const put = (x: Product) => set({ ...c, products: swap(c.products, x) });

  if (p) {
    const price = priceOf(p, promos);
    return (
      <>
        <button type="button" class="b b--text back" onClick={() => go('productos')}>← Todos los productos</button>
        <h1>{name(p)}</h1>
        <Card title="Lo básico">
          <Photo label="Foto" value={p.image} color={colorOf(c, p)} upload={upload} onChange={(image) => put({ ...p, image })} />
          <BiField label="Nombre" max={90} value={p.name} onInput={(v) => put({ ...p, name: v })} />
          <BiField label="Descripción" max={300} long help="Tamaño, porciones o ingredientes. Una o dos frases." value={p.description} onInput={(description) => put({ ...p, description })} />
          <PriceInput label="Precio en dólares" value={p.price} onInput={(v) => put({ ...p, price: v })} />
          {price.promo && <p class="hint">Con la promo "{name(price.promo)}" se vende a {money(price.final)}.</p>}
          <div class="field"><label for="cat">Categoría</label>
            <select id="cat" value={p.category} onChange={(e) => put({ ...p, category: (e.target as HTMLSelectElement).value })}>
              {!c.categories.some((x) => x.id === p.category) && <option value={p.category}>Elige una categoría</option>}
              {c.categories.map((x) => <option key={x.id} value={x.id}>{name(x)}</option>)}
            </select>
          </div>
          <Switch label={p.available ? 'Disponible' : 'Agotado'} on={p.available} onChange={(available) => put({ ...p, available })} />
        </Card>
        <button type="button" class="b b--danger" onClick={() => {
          set({ ...c, products: c.products.filter((x) => x.id !== p.id), promos: c.promos.map((x) => ({ ...x, productIds: x.productIds.filter((i) => i !== p.id) })) });
          go('productos');
        }}>Eliminar producto</button>
      </>
    );
  }

  const add = () => {
    const id = newId();
    set({ ...c, products: [{ id, category: c.categories[0]?.id ?? '', name: { es: '', en: '' }, description: { es: '', en: '' }, price: 0, image: null, available: true }, ...c.products] });
    go('productos', id);
  };
  const list = c.products.map((x, i) => ({ x, i })).filter(({ x }) => plain(`${x.name.es} ${x.name.en}`).includes(plain(q)));
  return (
    <>
      <div class="row"><h1>Productos</h1><button type="button" class="b b--main" onClick={add}>Agregar producto</button></div>
      <Field label="Buscar" type="search" value={q} onInput={setQ} />
      <ul class="list">{list.map(({ x, i }) => (
        <li key={x.id}>
          <button type="button" class="open" onClick={() => go('productos', x.id)}><Thumb img={x.image} color={colorOf(c, x)} /><span><b>{name(x)}</b><small>{x.available ? 'Editar' : 'Agotado'}</small></span></button>
          <PriceInput hideLabel label={`Precio de ${name(x)}`} value={x.price} onInput={(price) => put({ ...x, price })} />
          <Switch state={x.available ? 'Disponible' : 'Agotado'} label={`${name(x)} disponible`} on={x.available} onChange={(available) => put({ ...x, available })} />
          {!q && <Moves i={i} n={c.products.length} name={name(x)} move={(to) => set({ ...c, products: moved(c.products, i, to) })} />}
        </li>
      ))}</ul>
      {!list.length && <p class="hint">{q ? 'No hay productos con ese nombre.' : 'Todavía no tienes productos. Agrega el primero.'}</p>}
    </>
  );
}

export function Categories({ c, set }: Screen) {
  return (
    <>
      <div class="row"><h1>Categorías</h1><button type="button" class="b b--main" disabled={c.categories.length >= 12} onClick={() => set({ ...c, categories: [...c.categories, { id: newId(), name: { es: '', en: '' }, color: colors[c.categories.length % 4] }] })}>Agregar categoría</button></div>
      {c.categories.map((x, i) => {
        const n = c.products.filter((p) => p.category === x.id).length;
        const put = (v: typeof x) => set({ ...c, categories: swap(c.categories, v) });
        return (
          <section class="box" key={x.id}>
            <div class="row"><h2>{name(x)}</h2><Moves i={i} n={c.categories.length} name={name(x)} move={(to) => set({ ...c, categories: moved(c.categories, i, to) })} /></div>
            <BiField label="Nombre" max={60} value={x.name} onInput={(v) => put({ ...x, name: v })} />
            <fieldset class="colors"><legend>Color</legend>{colors.map((k) => <label key={k} class={`c-${k}`}><input type="radio" name={`color-${x.id}`} checked={x.color === k} onChange={() => put({ ...x, color: k })} /><span class="sr">{k}</span></label>)}</fieldset>
            {n ? <p class="hint">Tiene {n} {n === 1 ? 'producto' : 'productos'}. Para eliminarla, primero pásalos a otra categoría.</p>
              : <button type="button" class="b b--danger" onClick={() => set({ ...c, categories: c.categories.filter((k) => k.id !== x.id) })}>Eliminar categoría</button>}
          </section>
        );
      })}
    </>
  );
}

const stateText = { activa: 'Activa', programada: 'Por empezar', terminada: 'Terminó', apagada: 'Apagada' };
const shortDate = (d: string) => (d ? new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)) : 'sin fecha');

export function Promos({ c, set, go, opened }: Screen) {
  const today = localNow(new Date(), c.business.timezone).date;
  const p = c.promos.find((x) => x.id === opened);
  const put = (x: Promo) => set({ ...c, promos: swap(c.promos, x) });

  if (p) {
    const all = p.productIds.length === c.products.length;
    return (
      <>
        <button type="button" class="b b--text back" onClick={() => go('promos')}>← Todas las promos</button>
        <div class="row"><h1>{name(p)}</h1><span class={`state s-${promoState(p, today)}`}>{stateText[promoState(p, today)]}</span></div>
        <Card title="La promo">
          <Switch label="Promo encendida" on={p.on} onChange={(on) => put({ ...p, on })} />
          <BiField label="Título" max={80} value={p.name} onInput={(v) => put({ ...p, name: v })} />
          <BiField label="Frase corta" max={200} value={p.text} onInput={(text) => put({ ...p, text })} />
          <Field label="Descuento en %" inputMode="numeric" value={p.percent ? String(p.percent) : ''} onInput={(v) => put({ ...p, percent: Math.min(90, Number(v.replace(/\D/g, '')) || 0) })} help="De 1 a 90. La web calcula el precio nuevo." />
          <div class="two">
            <Field label="Empieza" type="date" value={p.start} onInput={(start) => put({ ...p, start })} />
            <Field label="Termina" type="date" value={p.end} onInput={(end) => put({ ...p, end })} />
          </div>
          <p class="hint">Se enciende y se apaga sola en esas fechas, con la hora de tu negocio. Los dos días cuentan.</p>
        </Card>
        <Card title="Productos en promo">
          <button type="button" class="b" onClick={() => put({ ...p, productIds: all ? [] : c.products.map((x) => x.id) })}>{all ? 'Quitar todos' : 'Elegir todos'}</button>
          <ul class="quick">{c.products.map((x) => {
            const on = p.productIds.includes(x.id);
            const base = Math.round(x.price * 100);
            return <li key={x.id}><label class="check"><input type="checkbox" checked={on} onChange={() => put({ ...p, productIds: on ? p.productIds.filter((i) => i !== x.id) : [...p.productIds, x.id] })} /><span>{name(x)}</span><small>{money(base)}{on && p.percent > 0 ? ` → ${money(Math.round((base * (100 - p.percent)) / 100))}` : ''}</small></label></li>;
          })}</ul>
        </Card>
        <button type="button" class="b b--danger" onClick={() => { set({ ...c, promos: c.promos.filter((x) => x.id !== p.id) }); go('promos'); }}>Eliminar promo</button>
      </>
    );
  }
  return (
    <>
      <div class="row"><h1>Promos</h1><button type="button" class="b b--main" onClick={() => {
        const id = newId();
        set({ ...c, promos: [{ id, name: { es: '', en: '' }, text: { es: '', en: '' }, percent: 10, productIds: [], start: today, end: today, on: true }, ...c.promos] });
        go('promos', id);
      }}>Crear promo</button></div>
      <ul class="list">{c.promos.map((x) => (
        <li key={x.id}><button type="button" class="open" onClick={() => go('promos', x.id)}><span class="pct">{x.percent} %</span><span><b>{name(x)}</b><small>{shortDate(x.start)} al {shortDate(x.end)}</small></span></button>
          <span class={`state s-${promoState(x, today)}`}>{stateText[promoState(x, today)]}</span></li>
      ))}</ul>
      {!c.promos.length && <p class="hint">Crea una promo con fechas y descuento. La web cambia los precios sola.</p>}
    </>
  );
}

export function Schedule({ c, set }: Screen) {
  const b = c.business;
  const biz = (v: Partial<typeof b>) => set({ ...c, business: { ...b, ...v } });
  return (
    <>
      <h1>Horario y contacto</h1>
      <Card title="Horario de la semana">
        <ul class="week">{[1, 2, 3, 4, 5, 6, 0].map((w) => {
          const d = c.hours[w];
          const put = (v: Partial<typeof d>) => set({ ...c, hours: c.hours.map((x, i) => (i === w ? { ...x, ...v } : x)) });
          const time = (k: 'open' | 'close', label: string) => <input type="time" aria-label={`${dayNames.es[w]}, ${label}`} value={d[k]} onInput={(e) => { const v = (e.target as HTMLInputElement).value; if (v) put({ [k]: v }); }} />;
          return <li key={w}><Switch label={dayNames.es[w]} on={!d.closed} onChange={(on) => put({ closed: !on })} />{d.closed ? <span class="hint">Cerrado</span> : <span class="times">{time('open', 'abre')} a {time('close', 'cierra')}</span>}</li>;
        })}</ul>
      </Card>
      <Card title="Días cerrados">
        <p class="hint">Feriados o vacaciones. Ese día la web dice que está cerrado.</p>
        {c.closures.map((x) => {
          const put = (v: typeof x) => set({ ...c, closures: swap(c.closures, v) });
          return <div class="sub" key={x.id}><Field label="Fecha" type="date" value={x.date} onInput={(date) => put({ ...x, date })} /><BiField label="Motivo" max={90} value={x.reason} onInput={(reason) => put({ ...x, reason })} /><button type="button" class="b b--text" onClick={() => set({ ...c, closures: c.closures.filter((k) => k.id !== x.id) })}>Quitar este día</button></div>;
        })}
        <button type="button" class="b" onClick={() => set({ ...c, closures: [...c.closures, { id: newId(), date: '', reason: { es: '', en: '' } }] })}>Agregar día cerrado</button>
      </Card>
      <Card title="Contacto">
        <Field label="Nombre del negocio" max={60} value={b.name} onInput={(v) => biz({ name: v })} />
        <Field label="WhatsApp donde llegan los pedidos" inputMode="tel" max={16} help="Con código de país y solo números. Ejemplo: 593 y los nueve dígitos del celular." value={b.whatsapp} onInput={(v) => biz({ whatsapp: v.replace(/\D/g, '') })} />
        <BiField label="Dirección" max={160} value={b.address} onInput={(address) => biz({ address })} />
        <Field label="Enlace de Google Maps" type="url" help="En Google Maps: Compartir, y copia el enlace." value={b.mapUrl} onInput={(mapUrl) => biz({ mapUrl })} />
        <BiField label="Entrega a domicilio" max={160} value={b.delivery} onInput={(delivery) => biz({ delivery })} />
        <Field label="Correo" type="email" max={120} value={b.email} onInput={(email) => biz({ email })} />
        <Field label="Usuario de Instagram" max={40} help="Sin la @. Déjalo vacío para no mostrarlo." value={b.instagram} onInput={(v) => biz({ instagram: v.replace(/[^\w.]/g, '') })} />
      </Card>
    </>
  );
}

export function Texts({ c, set, upload }: Screen) {
  return (
    <>
      <h1>Textos de la web</h1>
      <Card title="Portada">
        <Photo label="Foto grande" value={c.hero.image} upload={upload} onChange={(image) => set({ ...c, hero: { ...c.hero, image } })} />
        <BiField label="Título" max={90} help="Corto se ve mejor: hasta 6 palabras." value={c.hero.title} onInput={(title) => set({ ...c, hero: { ...c.hero, title } })} />
        <BiField label="Texto" max={260} long value={c.hero.lead} onInput={(lead) => set({ ...c, hero: { ...c.hero, lead } })} />
      </Card>
      <Card title="Nuestro cacao">
        <BiField label="Título" max={90} value={c.story.title} onInput={(title) => set({ ...c, story: { ...c.story, title } })} />
        <BiField label="Texto" max={900} long value={c.story.text} onInput={(text) => set({ ...c, story: { ...c.story, text } })} />
      </Card>
      <Card title="Preguntas frecuentes">
        {c.faq.map((f, i) => {
          const put = (v: typeof f) => set({ ...c, faq: swap(c.faq, v) });
          return <div class="sub" key={f.id}><BiField label="Pregunta" max={140} value={f.q} onInput={(q) => put({ ...f, q })} /><BiField label="Respuesta" max={600} long value={f.a} onInput={(a) => put({ ...f, a })} />
            <div class="row"><button type="button" class="b b--text" onClick={() => set({ ...c, faq: c.faq.filter((x) => x.id !== f.id) })}>Quitar pregunta</button><Moves i={i} n={c.faq.length} name="la pregunta" move={(to) => set({ ...c, faq: moved(c.faq, i, to) })} /></div></div>;
        })}
        <button type="button" class="b" disabled={c.faq.length >= 20} onClick={() => set({ ...c, faq: [...c.faq, { id: newId(), q: { es: '', en: '' }, a: { es: '', en: '' } }] })}>Agregar pregunta</button>
      </Card>
    </>
  );
}

export function History({ list, live, onRestore }: { list: Version[] | null; live: number; onRestore: (v: Version) => void }) {
  const when = (d: string) => new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
  return (
    <>
      <h1>Historial</h1>
      <p class="hint">Cada vez que publicas queda guardada una copia. Al volver a una, primero la ves como borrador.</p>
      {list === null ? <p class="hint">Cargando…</p> : !list.length ? <p class="hint">Todavía no has publicado cambios.</p> : (
        <ul class="list">{list.map((v) => <li key={v.version}><span class="open"><span><b>{when(v.date)}</b><small>{v.version === live ? 'Es la que se ve ahora' : `Versión ${v.version}`}</small></span></span>{v.version !== live && <button type="button" class="b" onClick={() => onRestore(v)}>Volver a esta</button>}</li>)}</ul>
      )}
    </>
  );
}
