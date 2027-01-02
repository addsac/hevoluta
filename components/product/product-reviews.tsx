'use client';

import { StarIcon } from '@heroicons/react/20/solid';
import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import type { Review } from 'lib/judgeme/types';
import type { Product } from 'lib/shopify/types';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const CreateReview = dynamic(() => import('components/ui/product/create-review'));
const reviewDate = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'Europe/Rome' });
const previewLength = 280;

function ReviewCard({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.content.length > previewLength;
  const textId = `review-text-${review.id}`;

  return (
    <li className="min-w-0 shrink-0 grow basis-full snap-start bg-white p-6 [overflow-wrap:anywhere] md:basis-[calc((100%-1rem)/2)] md:p-8 md:only:grid md:only:grid-cols-[1fr_2fr] md:only:gap-8 lg:basis-[calc((100%-2rem)/3)]">
      <div>
        <div className="flex gap-0.5" role="img" aria-label={`${review.score} stelle su 5`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon
              key={star}
              aria-hidden="true"
              className={`h-5 w-5 ${star <= review.score ? 'text-ocean' : 'text-line'}`}
            />
          ))}
        </div>
        <div className="mb-5 mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-semibold">{review.user.display_name}</span>
          <time className="text-13 text-slateblue" dateTime={review.created_at}>
            {reviewDate.format(new Date(review.created_at))}
          </time>
        </div>
      </div>
      <div className="max-w-[65ch]">
        <p id={textId} className="whitespace-pre-line leading-relaxed">
          {isLong && !expanded
            ? review.content.slice(0, previewLength).replace(/\s+\S*$/, '') + '…'
            : review.content}
        </p>
        {isLong && (
          <button
            type="button"
            className="min-h-11 mt-1 text-[14px] font-semibold text-ocean underline-offset-4 hover:underline"
            aria-expanded={expanded}
            aria-controls={textId}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Mostra meno' : 'Mostra di più'}
          </button>
        )}
      </div>
    </li>
  );
}

export default function ProductReviews({
  product,
  reviews = []
}: {
  product: Product;
  reviews: Review[];
}) {
  const [writing, setWriting] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const step = useRef(0);
  const [first, setFirst] = useState(0);
  const [visible, setVisible] = useState(3);

  useEffect(() => {
    const rail = list.current;
    if (!rail || reviews.length < 2) return;

    const [a, b] = [rail.children[0], rail.children[1]];
    const updatePosition = () => setFirst(Math.round(rail.scrollLeft / step.current));
    const measure = () => {
      // The distance between cards includes the gap and changes at each breakpoint.
      step.current = b.getBoundingClientRect().left - a.getBoundingClientRect().left;
      if (!step.current) return;
      setVisible(Math.round(rail.clientWidth / step.current));
      updatePosition();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    observer.observe(a);
    rail.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener('scroll', updatePosition);
    };
  }, [reviews.length]);

  return (
    <section
      id="reviews-wrapper"
      aria-labelledby="reviews-title"
      className="scroll-mt-24 bg-mist px-[5vw] py-14 text-ink lg:py-[5vw]"
    >
      <div className="mb-8 flex items-center justify-between gap-4">
        <h2 className="section-heading" id="reviews-title">
          Recensioni<span className="sr-only sm:not-sr-only"> del prodotto</span>
        </h2>
        {reviews.length > visible && (
          <div className="flex items-center gap-2">
            <span
              aria-live="polite"
              className="sr-only text-13 tabular-nums text-slateblue sm:not-sr-only sm:mr-3"
            >
              {first + 1}
              {visible > 1 && `–${first + visible}`} / {reviews.length}
            </span>
            {[-1, 1].map((direction) => {
              const previous = direction < 0;
              const Icon = previous ? ArrowLeftIcon : ArrowRightIcon;
              return (
                <button
                  key={direction}
                  type="button"
                  aria-controls="product-reviews"
                  aria-label={previous ? 'Recensione precedente' : 'Recensione successiva'}
                  disabled={previous ? first <= 0 : first + visible >= reviews.length}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white transition-colors enabled:hover:bg-ink enabled:hover:text-white"
                  onClick={() => list.current?.scrollBy({ left: direction * step.current })}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {reviews.length ? (
        <ul
          id="product-reviews"
          ref={list}
          aria-labelledby="reviews-title"
          tabIndex={reviews.length > visible ? 0 : undefined}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth"
        >
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </ul>
      ) : (
        <p className="text-slateblue">Non ci sono ancora recensioni per questo prodotto.</p>
      )}

      <button type="button" className="button-primary-base mt-8" onClick={() => setWriting(true)}>
        Scrivi una recensione
      </button>
      {writing && <CreateReview isOpen product={product} closeModal={() => setWriting(false)} />}
    </section>
  );
}
