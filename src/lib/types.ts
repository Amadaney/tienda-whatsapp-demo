// Forma del contenido que el dueño puede cambiar desde el panel.
// La web y el panel usan estos mismos tipos.

export type Lang = 'es' | 'en';
export type Bi = Record<Lang, string>;

/** Foto. `cutout`: producto recortado, sin fondo; si no, la foto llena la tarjeta. */
export interface Img {
  src: string;
  small?: string;
  cutout: boolean;
}

export const colors = ['rosa', 'caramelo', 'pistacho', 'malva'] as const;
export type Color = (typeof colors)[number];

export interface Category {
  id: string;
  name: Bi;
  color: Color;
}

export interface Product {
  id: string;
  category: string;
  name: Bi;
  description: Bi;
  price: number;
  image: Img | null;
  available: boolean;
}

export interface Promo {
  id: string;
  name: Bi;
  text: Bi;
  percent: number;
  productIds: string[];
  /** AAAA-MM-DD, incluidos los dos días, en la hora del negocio. */
  start: string;
  end: string;
  on: boolean;
}

export interface Day {
  closed: boolean;
  open: string;
  close: string;
}

export interface Closure {
  id: string;
  date: string;
  reason: Bi;
}

export interface Question {
  id: string;
  q: Bi;
  a: Bi;
}

export interface Content {
  business: {
    name: string;
    whatsapp: string;
    address: Bi;
    mapUrl: string;
    email: string;
    instagram: string;
    delivery: Bi;
    timezone: string;
  };
  notice: { on: boolean; text: Bi };
  hero: { title: Bi; lead: Bi; image: Img | null };
  story: { title: Bi; text: Bi };
  categories: Category[];
  products: Product[];
  promos: Promo[];
  /** Posición 0 = domingo, como en Date.getDay(). */
  hours: Day[];
  closures: Closure[];
  faq: Question[];
}
