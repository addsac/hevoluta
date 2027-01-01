'use client';

import { removeItem } from 'components/cart/actions';
import Price from 'components/price';
import Modal from 'components/ui/modal';
import { AnimatePresence } from 'framer-motion';
import { DEFAULT_OPTION } from 'lib/constants';
import type { RoutineReceipt } from 'lib/routine';
import type { Cart, Connection, ProductVariant } from 'lib/shopify/types';
import { createUrl } from 'lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { EditItemQuantityButton } from './edit-item-quantity-button';
import { useRoutineCart } from './routine-context';

type MerchandiseSearchParams = {
  [key: string]: string;
};

function findVariant(variants: ProductVariant[] | Connection<ProductVariant>, id: string) {
  return Array.isArray(variants)
    ? variants.find((variant) => variant.id === id)
    : variants.edges.find(({ node }) => node.id === id)?.node;
}

function RoutineSummary({ receipt }: { receipt: RoutineReceipt }) {
  const { lines, message, repeated } = receipt;
  const incomplete = !lines.length || lines.some((line) => line.added < line.requested);

  return (
    <section
      role="status"
      aria-live="polite"
      className={`-mt-5 space-y-2.5 p-4 text-body-1_2 [overflow-wrap:anywhere] ${incomplete ? 'bg-amber-50' : 'bg-gray-100'}`}
    >
      <h2 className="text-title-5">{repeated ? 'Richiesta già elaborata' : 'La tua routine'}</h2>
      {repeated && !message && <p>Le quantità non sono state aggiunte una seconda volta.</p>}
      {message && <p>{message}</p>}
      {lines.length > 0 ? (
        <>
          {repeated && <p>Esito della prima richiesta</p>}
          <ul className="space-y-2.5">
            {lines.map(({ id, title, requested, added, reason }) => {
              const missing = requested - added;
              return (
                <li key={id}>
                  <p className="font-semibold">{title || `Variante ${id}`}</p>
                  <p>Confezioni aggiunte <strong>{added} su {requested}</strong></p>
                  {missing > 0 && (
                    <p className="text-amber-900">
                      {missing === 1 ? 'Manca 1 confezione.' : `Mancano ${missing} confezioni.`}
                      {reason && ` ${reason}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : !message && !repeated && <p>Nessun prodotto aggiunto.</p>}
    </section>
  );
}

export default function CartModal({ cart }: { cart: Cart | undefined }) {
  const { receipt, dismissReceipt } = useRoutineCart();
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const quantityRef = useRef(cart?.totalQuantity);
  const openCart = () => setIsOpen(true);
  const closeCart = () => {
    setIsOpen(false);
    dismissReceipt();
  };
  const continueShopping = () => {
    closeCart();
    if (pathname === '/aggiungi-routine') router.replace('/search');
  };

  useEffect(() => {
    // A repeated request or an unavailable routine can leave the quantity unchanged.
    if (receipt || cart?.totalQuantity !== quantityRef.current) {
      setIsOpen(true);
    }
    quantityRef.current = cart?.totalQuantity;
  }, [receipt, cart?.totalQuantity]);
  
  return (
    <div>
      <button 
        onClick={openCart}
        className="button-menu-cart"
        aria-label="Apri il carrello"
        aria-expanded={isOpen}
      > 
        <img 
          src="/img/icon/cart.svg"
          alt=""
          className="w-5 h-auto"
        />
        <p>
          {cart?.totalQuantity || 0}
        </p>
      </button>

      <AnimatePresence>
        {isOpen && (
          <Modal
            position='right'
            closeModal={closeCart}
          >
            {/* titles */}
            <div className="flex items-start justify-between">
              <div className="flex flex-col gap-2.5">
                <p className="text-title-4"> Carrello </p>
                <p className="opacity-50"> 
                  {cart?.totalQuantity === 1 ? '1 prodotto' : `${cart?.totalQuantity ?? 0} prodotti`}
                </p>
              </div>

              <button   
                className="button-close-modal"
                aria-label="Chiudi il carrello"
                onClick={closeCart}
              >
                <img 
                  src="/img/icon/close.svg"
                  alt=""
                  className="w-6 h-6"
                />
              </button>
            </div>

            {receipt && <RoutineSummary receipt={receipt} />}

            {/* free delivery data message */}
            {(cart && cart.lines.length > 0) && (
              <div 
                className={`
                  ${Number(cart?.cost?.totalAmount?.amount) < 65 ? 'bg-gray-100 text-black/60' : 'bg-green-100 text-green-600'}
                  text-body-1_2 text-center p-5 -mt-5
                `}
              >
                {Number(cart?.cost?.totalAmount?.amount) < 65 ? (
                  <p>
                    Ti mancano {(65-Number(cart?.cost?.totalAmount?.amount)).toFixed(2)}€ per la spedizione gratuita
                  </p> 
                ) : (
                  <p>
                    La spedizione è gratuita!
                  </p>
                )}
              </div>
            )}

            {/* products */}
            {!cart || cart.lines.length === 0 ? (
              <div className="py-8 w-full flex flex-col gap-4 items-center justify-center border border-gray-200">
                <img 
                  src="/img/icon/cart.svg"
                  alt=""
                  className="w-5 h-auto opacity-50"
                />
                <p className="text-center opacity-50">
                  Il tuo carrello è vuoto.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {/* product */}
                {cart.lines.map((item) => {
                  const merchandiseSearchParams = {} as MerchandiseSearchParams;

                  item.merchandise.selectedOptions.forEach(({ name, value }) => {
                    if (value !== DEFAULT_OPTION) {
                      merchandiseSearchParams[name.toLowerCase()] = value;
                    }
                  });

                  const merchandiseUrl = createUrl(
                    `/products/${item.merchandise.product.handle}`,
                    new URLSearchParams(merchandiseSearchParams)
                  );

                  const rightPrice = item.cost.totalAmount;
                  const compareAtPrice = findVariant(
                    item.merchandise.product.variants,
                    item.merchandise.id
                  )?.compareAtPrice;

                  return (
                    <div 
                      key={item.id}
                      className="w-full flex gap-3 sm:gap-5 p-2.5 border border-gray-200"
                    >
                      {/* img */}
                      <Link 
                        href={merchandiseUrl}
                        onClick={closeCart}
                        className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-gray shrink-0"
                      >
                        {item.merchandise.product.featuredImage && (
                          <Image
                            className="h-full w-full object-cover"
                            width={64}
                            height={64}
                            alt={
                              item.merchandise.product.featuredImage.altText ||
                              item.merchandise.product.title
                            }
                            src={item.merchandise.product.featuredImage.url}
                          />
                        )}
                      </Link>
      
                      {/* texts */}
                      <div className="min-w-0 flex-1 flex flex-col items-start gap-3">
                        <div className="max-w-full flex flex-col gap-2.5 break-words">
                          <p className="line-clamp-1">
                            {item.merchandise.product.title}
                          </p>
                          {item.merchandise.title !== DEFAULT_OPTION ? (
                            <p className="opacity-50 line-clamp-1">
                              {item.merchandise.title}
                            </p>
                          ) : null}
                        </div>
      
                        {/* ctas and price */}
                        <div className="flex w-full flex-wrap justify-between items-center gap-3">
                          {/* ctas */}
                          <div className="flex justify-start items-center gap-2.5">
                            <EditItemQuantityButton item={item} type="minus" />
                            <p> {item.quantity} </p>
                            <EditItemQuantityButton item={item} type="plus" />
                          </div>

                          {/* price */}
                          {compareAtPrice?.amount != undefined ? (
                            <div className="flex flex-wrap items-center gap-2.5">
                              <Price
                                amount={String(Number(compareAtPrice.amount) * item.quantity)}
                                currencyCode={compareAtPrice.currencyCode}
                                className="opacity-50 line-through"
                              />
                              <Price
                                amount={String(rightPrice.amount)}
                                currencyCode={rightPrice.currencyCode}
                                className="text-red-500"
                              />
                            </div>
                          ) : (
                            <Price
                              amount={String(rightPrice.amount)}
                              currencyCode={rightPrice.currencyCode}
                            />
                          )}
                        </div>

                        {/* remove product */}
                        <button
                          className="button-text opacity-50"
                          onClick={() => removeItem(null, item.id)}
                        >
                          Rimuovi
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {cart?.lines.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <p className="opacity-50">Tempo di spedizione:</p>
                  <p className="opacity-50">3 giorni</p>
                </div>
                {/* divider */}
                <div className="w-full h-px bg-gray-100"></div> 
                <div className="flex items-center justify-between gap-2.5">
                  <p> Subtotale: </p>
                  <Price
                    amount={Number(cart?.cost?.subtotalAmount?.amount || 0).toFixed(2)}
                    currencyCode={cart?.cost?.subtotalAmount?.currencyCode}
                  />
                </div>
              </div>
            )}
            
            {/* cta */}
            <div className="flex flex-col gap-4">
              <button
                onClick={() => window.location.assign(cart.checkoutUrl)}
                className="button-primary-lg text-center"
                disabled={!cart?.totalQuantity || !cart.checkoutUrl}
              >
                Procedi al pagamento
              </button>
              <button onClick={continueShopping} className="button-secondary-base text-center">
                Continua gli acquisti
              </button>
              <p className="text-13 opacity-50">
                I costi di spedizione saranno calcolati alla cassa. IVA inclusa. Il reso è gratuito e valido entro 15 giorni.
              </p>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
