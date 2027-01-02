'use client';

import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import { KeyboardEvent, TouchEvent, useEffect, useRef, useState } from 'react';
import { productImageLoader } from './image-loader';
import { useProductSelection } from './use-product-selection';

export function Gallery({
  images,
  modalAddToCart = false
}: {
  images: { src: string; altText: string }[];
  modalAddToCart?: boolean;
}) {
  const { params, select } = useProductSelection(modalAddToCart);
  const [previewSrc, setPreviewSrc] = useState('');
  const start = useRef<React.Touch | null>(null);
  const thumbnails = useRef<HTMLUListElement>(null);
  const requested = params.get('image') || '0';
  const imageIndex =
    /^\d+$/.test(requested) && Number(requested) < images.length ? Number(requested) : 0;
  const image = images[imageIndex];

  useEffect(() => {
    const strip = thumbnails.current;
    const selected = strip?.children[imageIndex];
    if (!strip || !(selected instanceof HTMLElement)) return;
    // Keep the active thumbnail in view without scrolling the page or the quick shop panel.
    const revealThumbnail = () => {
      if (strip.scrollWidth === strip.clientWidth) return;
      const left = selected.offsetLeft - 4;
      const right = left + selected.offsetWidth + 8;
      if (left < strip.scrollLeft) strip.scrollLeft = left;
      else if (right > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = right - strip.clientWidth;
    };
    revealThumbnail();
    window.addEventListener('resize', revealThumbnail);
    return () => window.removeEventListener('resize', revealThumbnail);
  }, [imageIndex, images.length]);

  if (!image) return <div className="w-full" />;
  const loader = productImageLoader(image.src);
  const showPreview = previewSrc === image.src;

  function showPhoto(index: number) {
    if (index === imageIndex) return;
    setPreviewSrc(images[index].src);
    select('image', String(index));
  }

  function step(index: number, direction: number) {
    return (index + direction + images.length) % images.length;
  }

  function onSwipeEnd(event: TouchEvent<HTMLDivElement>) {
    const from = start.current;
    start.current = null;
    // Leave scrolling, pinch zoom and panning a magnified image to the browser.
    if (!from || event.touches.length || window.visualViewport?.scale > 1) return;
    const to = event.changedTouches[0];
    if (to.identifier !== from.identifier) return;
    const dx = to.clientX - from.clientX;
    const dy = to.clientY - from.clientY;
    if (Math.abs(dx) < 44 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    showPhoto(step(imageIndex, dx < 0 ? 1 : -1));
  }

  function onArrow(event: KeyboardEvent<HTMLUListElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (!(event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
    const next = step(buttons.indexOf(event.target), event.key === 'ArrowRight' ? 1 : -1);
    showPhoto(next);
    buttons[next].focus();
  }

  return (
    <div className="w-full min-w-0" role="region" aria-label="Galleria prodotto">
      <div
        className="relative bg-gradient-to-br from-[#f7fbfd] to-[#e9f3f8] p-5 sm:p-10"
        onTouchStart={(event) => {
          start.current = images.length > 1 && event.touches.length === 1 ? event.touches[0] : null;
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
        onTouchEnd={onSwipeEnd}
      >
        <div className="relative mx-auto aspect-square w-full max-w-[500px] mix-blend-multiply">
          {/* Reuse the cached thumbnail while the full photo downloads and decodes. */}
          {showPreview && (
            <Image
              key={`preview-${image.src}`}
              src={image.src}
              loader={loader}
              alt=""
              width={80}
              height={80}
              loading="eager"
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}
          <Image
            key={image.src}
            src={image.src}
            loader={loader}
            alt={image.altText}
            width={500}
            height={500}
            sizes="(max-width: 600px) calc(90vw - 40px), 500px"
            priority
            onLoad={() => setPreviewSrc((current) => (current === image.src ? '' : current))}
            className={`relative h-full w-full object-contain ${showPreview ? 'opacity-0' : ''}`}
          />
        </div>
        {images.length > 1 && (
          <>
            <span
              role="status"
              className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-12 font-semibold tabular-nums text-ink lg:bottom-5 lg:left-5 lg:right-auto"
            >
              <span className="sr-only">
                Foto {imageIndex + 1} di {images.length}
              </span>
              <span aria-hidden="true">
                {imageIndex + 1} / {images.length}
              </span>
            </span>
            <div className="absolute bottom-4 right-4 hidden gap-2 lg:flex">
              <button
                type="button"
                aria-label="Foto precedente"
                onClick={() => showPhoto(step(imageIndex, -1))}
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white hover:bg-ink hover:text-white"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Foto successiva"
                onClick={() => showPhoto(step(imageIndex, 1))}
                className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white hover:bg-ink hover:text-white"
              >
                <ArrowRightIcon className="h-5 w-5" />
              </button>
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul
          ref={thumbnails}
          onKeyDown={onArrow}
          className="relative -mx-1 mt-2 flex gap-2 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:thin] lg:gap-3"
        >
          {images.map((photo, index) => (
            <li key={photo.src} className="w-[20%] max-w-[90px] shrink-0 lg:w-[14%]">
              <button
                type="button"
                aria-keyshortcuts="ArrowLeft ArrowRight"
                aria-label={`Mostra foto ${index + 1} di ${images.length}`}
                aria-pressed={index === imageIndex}
                onClick={() => showPhoto(index)}
                className={`block aspect-square w-full bg-[#f3f8fa] p-1 focus-visible:outline-offset-2 ${
                  index === imageIndex ? 'ring-2 ring-ocean' : 'hover:ring-1 hover:ring-sky-400'
                }`}
              >
                <Image
                  alt=""
                  src={photo.src}
                  loader={productImageLoader(photo.src)}
                  width={80}
                  height={80}
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
