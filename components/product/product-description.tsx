'use client';

import { AddToCart } from 'components/cart/add-to-cart';
import Price from 'components/price';
import Prose from 'components/prose';
import { Product } from 'lib/shopify/types';
import Image from 'next/image';
import { ReactNode } from 'react';
import Balancer from 'react-wrap-balancer';
import { useProductSelection } from './use-product-selection';
import { VariantSelector } from './variant-selector';

export function ProductDescription({
  product,
  accordion,
  children,
  closeModalOnAddToCart = null,
  modalAddToCart = false
}: {
  product: Product;
  accordion?: ReactNode;
  children?: ReactNode;
  closeModalOnAddToCart?: () => void;
  modalAddToCart?: boolean;
}) {
  const Title = modalAddToCart ? 'h2' : 'h1';
  const { params, select } = useProductSelection(modalAddToCart);
  const selectedVariant =
    product.variants.length === 1
      ? product.variants[0]
      : product.variants.find((variant) =>
          variant.selectedOptions.every(
            ({ name, value }) => params.get(name.toLowerCase()) === value
          )
        );
  const displayedVariant = selectedVariant ?? product.variants[0];
  const rightPrice = displayedVariant?.price ?? product.priceRange.minVariantPrice;
  const compareAtPrice = displayedVariant?.compareAtPrice;

  return (
    <>
      <div className={`w-full ${modalAddToCart ? '' : 'lg:px-10'} flex flex-col gap-10`}>
        {/* title and ctas */}
        <div className="flex flex-col items-start gap-6">
          <Title className="text-title-3">
            <Balancer>{product.title}</Balancer>
          </Title>

          {/* price in full and cancelled, if there is a discount */}
          {compareAtPrice?.amount != undefined ? (
            <div className="flex items-center gap-2.5">
              <Price
                amount={compareAtPrice.amount}
                currencyCode={compareAtPrice.currencyCode}
                className="-mt-2 line-through opacity-50"
              />
              <Price
                amount={rightPrice.amount}
                currencyCode={rightPrice.currencyCode}
                className="-mt-2 text-red-500"
              />
            </div>
          ) : (
            <Price
              amount={rightPrice.amount}
              currencyCode={rightPrice.currencyCode}
              className="-mt-2"
            />
          )}

          {/* klarna */}
          <div className="flex items-center gap-4 border border-line bg-mist/60 px-4 py-3">
            <Image
              src="/img/icon/klarna.svg"
              alt="Klarna"
              width={60}
              height={30}
              className="h-8 w-auto shrink-0"
            />
            <div className="text-body-1_2 flex flex-wrap items-start">
              Paga in 3 rate da &nbsp;
              <Price
                amount={(Number(rightPrice.amount) / 3).toFixed(2)}
                currencyCode={rightPrice.currencyCode}
              />{' '}
              &nbsp; senza interessi.
            </div>
          </div>

          {product.descriptionHtml ? (
            <Prose className="text-slateblue" html={product.descriptionHtml} />
          ) : null}

          <VariantSelector
            options={product.options}
            variants={product.variants}
            params={params}
            select={select}
          />

          {/* cta and reviews */}
          <div className="mt-3 flex w-full flex-col gap-3">
            <AddToCart
              selectedVariantId={selectedVariant?.id}
              availableForSale={
                product.availableForSale && selectedVariant?.availableForSale !== false
              }
              closeModalOnAddToCart={closeModalOnAddToCart}
            />

            {children}
          </div>
        </div>

        {accordion}
      </div>
    </>
  );
}
