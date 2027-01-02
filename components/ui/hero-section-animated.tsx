'use client';

import { ArrowLeftIcon, ArrowRightIcon, PlusIcon } from '@heroicons/react/24/outline';
import { HOME_PRODUCT_HANDLES } from 'lib/constants';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import styles from './hero-section.module.css';

const stories = [
  {
    label: 'Cosmetica funzionale italiana',
    title: 'La mia pelle cambia.',
    accent: 'La mia cura evolve.',
    text: 'Studiamo gli attivi e sviluppiamo in Italia formule che seguono la tua pelle nelle diverse fasi della vita.',
    image: '/img/home/texture-siero.webp',
    alt: '',
    link: '/manifesto',
    action: 'Leggi il Manifesto'
  },
  {
    label: 'Ricerca cosmetica',
    title: 'Mi affido alla scienza.',
    accent: 'Pretendo chiarezza.',
    text: 'Per ogni attivo studiamo le prove disponibili e ti spieghiamo quale funzione ha nella formula.',
    image: '/img/home/laboratorio.webp',
    alt: 'Strumenti in vetro per la preparazione delle formule in laboratorio',
    link: '/about',
    action: 'Il nostro metodo'
  },
  {
    label: 'Cura quotidiana',
    title: 'Mi amo anche',
    accent: 'mentre cambio.',
    text: 'La pelle ha esigenze diverse nel corso della vita. Se hai dubbi su come prendertene cura, parliamone insieme.',
    image: '/img/home/cura-quotidiana.webp',
    alt: 'Una donna con un flacone di cosmetico Hevoluta accanto al viso',
    link: '/chat',
    action: 'Chatta con noi'
  }
];

const featured = [
  {
    title: 'Crema Viso Protettiva',
    image: '/img/home/crema-viso.webp',
    handle: HOME_PRODUCT_HANDLES.dayCream,
    placement: styles.cream
  },
  {
    title: 'Hevoluronic Peptide',
    image: '/img/home/hevoluronic-peptide.webp',
    handle: HOME_PRODUCT_HANDLES.serum,
    placement: styles.serum
  }
];

function FeaturedProducts() {
  return (
    <div className={styles.pair}>
      {featured.map(({ title, image, handle, placement }) => (
        <Link
          key={handle}
          href={`/products/${handle}`}
          aria-label={`Scopri ${title}`}
          prefetch={false}
          className={`${styles.product} ${placement}`}
        >
          <span className={styles.bottle}>
            <Image src={image} alt="" fill priority unoptimized className="object-cover" />
          </span>
          <span className={styles.marker} aria-hidden="true">
            <PlusIcon className="h-5 w-5" />
            <span className={styles.caption}>{title}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function HeroSectionAnimated() {
  const [index, setIndex] = useState(0);
  const story = stories[index];

  return (
    <section aria-label="La filosofia Hevoluta" className={styles.hero}>
      <div className={styles.copy}>
        <div aria-live="polite" aria-atomic="true">
          <p className="eyebrow">{story.label}</p>
          <h1 className={styles.title}>
            {story.title} <span className="block text-ocean">{story.accent}</span>
          </h1>
          <p className={styles.description}>{story.text}</p>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-4 min-[375px]:gap-x-[5vw] md:mt-[2.4vw] md:gap-x-[2.4vw]">
          <Link
            className="button-primary-lg !gap-3 !px-5 text-[14px] max-[365px]:!px-4 lg:!gap-6 lg:!px-7 lg:text-15"
            href="/search"
          >
            Scopri i prodotti <ArrowRightIcon className="h-5 w-5 max-[365px]:hidden" />
          </Link>
          <Link className="section-link" href={story.link}>
            {story.action}
          </Link>
        </div>
      </div>
      {stories.map(({ image, alt }, slide) => (
        <div key={image} className={styles.scene} hidden={slide !== index}>
          <div className={slide === 0 ? styles.texture : styles.photo}>
            <Image
              src={image}
              alt={alt}
              fill
              priority={slide === 0}
              loading="eager"
              fetchPriority={slide === index ? 'high' : 'low'}
              unoptimized
              className="object-cover"
            />
          </div>
          {slide === 0 && <FeaturedProducts />}
        </div>
      ))}
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => setIndex((index + stories.length - 1) % stories.length)}
          aria-label="Principio precedente"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => setIndex((index + 1) % stories.length)}
          aria-label="Principio successivo"
        >
          <ArrowRightIcon className="h-5 w-5" />
        </button>
        <div
          className="ml-4 flex items-center gap-3 text-13 font-semibold tabular-nums"
          aria-hidden="true"
        >
          0{index + 1}
          <div className="h-px w-20 bg-ink/25">
            <div
              className="h-full bg-ink motion-safe:transition-[width]"
              style={{ width: `${(100 * (index + 1)) / stories.length}%` }}
            />
          </div>
          <span className="text-slateblue">0{stories.length}</span>
        </div>
      </div>
    </section>
  );
}
