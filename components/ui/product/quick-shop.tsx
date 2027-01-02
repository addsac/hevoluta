'use client';

import { Dialog } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { Gallery } from 'components/product/gallery';
import { ProductDescription } from 'components/product/product-description';
import { Product } from 'lib/shopify/types';

export default function QuickShop({ item, onClose }: { item: Product; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} className="relative z-40">
      <div className="fixed inset-0 bg-ink/40" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-3 sm:p-10">
        <div className="flex min-h-full items-center justify-center">
          <Dialog.Panel className="relative w-full max-w-5xl bg-white p-5 pt-14 lg:p-12">
            <Dialog.Title className="sr-only">Acquisto rapido di {item.title}</Dialog.Title>
            <button
              type="button"
              className="absolute right-2 top-2 grid h-11 w-11 place-items-center"
              aria-label="Chiudi acquisto rapido"
              onClick={onClose}
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <Gallery
                images={item.images.map(({ url, altText }) => ({ src: url, altText }))}
                modalAddToCart
              />
              <ProductDescription product={item} modalAddToCart closeModalOnAddToCart={onClose} />
            </div>
          </Dialog.Panel>
        </div>
      </div>
    </Dialog>
  );
}
