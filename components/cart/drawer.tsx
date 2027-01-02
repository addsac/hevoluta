'use client';

import {
  ArrowRightIcon,
  CheckCircleIcon,
  LockClosedIcon,
  ShoppingBagIcon,
  TruckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import Price from 'components/price';
import { productImageLoader } from 'components/product/image-loader';
import { DEFAULT_OPTION, FREE_SHIPPING_THRESHOLD_EUR } from 'lib/constants';
import type { RoutineReceipt } from 'lib/routine';
import type { Cart, CartItem, Money } from 'lib/shopify/types';
import { createUrl } from 'lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { addItem, updateItemQuantity } from './actions';
import styles from './drawer.module.css';
import { EditItemQuantityButton } from './edit-item-quantity-button';
import Recommendations from './recommendations';
import RoutineSummary from './routine-summary';

function ShippingProgress({ total }: { total: Money }) {
  if (total.currencyCode !== 'EUR') return null;
  const amount = Number(total.amount);
  const remaining = FREE_SHIPPING_THRESHOLD_EUR - amount;

  return (
    <div className="bg-mist px-[var(--gutter)] py-[var(--block-space)]">
      <div role="status" className="flex items-center gap-2.5 text-13 sm:text-[14px]">
        {remaining > 0 ? (
          <>
            <TruckIcon className="h-5 w-5 shrink-0 text-ocean" />
            <span>
              Ancora{' '}
              <strong>
                {remaining.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
              </strong>{' '}
              per la spedizione gratuita
            </span>
          </>
        ) : (
          <>
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-ocean" />
            <span className="font-semibold">La spedizione è gratuita!</span>
          </>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#d1e6f0]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-ocean motion-safe:transition-[width] motion-safe:duration-300"
          style={{ width: `${Math.min(100, (100 * amount) / FREE_SHIPPING_THRESHOLD_EUR)}%` }}
        />
      </div>
    </div>
  );
}

function CartLine({
  item,
  disabled,
  update,
  close
}: {
  item: CartItem;
  disabled: boolean;
  update: React.Dispatch<number>;
  close: () => void;
}) {
  const { merchandise, quantity, cost } = item;
  const { product, compareAtPrice } = merchandise;
  const options = new URLSearchParams();
  merchandise.selectedOptions.forEach(({ name, value }) => {
    if (value !== DEFAULT_OPTION) options.set(name.toLowerCase(), value);
  });
  const href = createUrl(`/products/${product.handle}`, options);
  const previous = Number(compareAtPrice?.amount) * quantity;

  return (
    <li className="flex gap-3 py-[var(--item-space)] sm:gap-4">
      <Link
        href={href}
        prefetch={false}
        onClick={close}
        tabIndex={-1}
        aria-hidden="true"
        className="grid h-[var(--item-image)] w-[76px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#f7fbfd] to-[#e9f3f8] sm:w-24"
      >
        {product.featuredImage && (
          <Image
            src={product.featuredImage.url}
            loader={productImageLoader(product.featuredImage.url)}
            width={96}
            height={96}
            alt=""
            className="h-full w-full object-contain mix-blend-multiply"
          />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-[7rem] flex-1">
            <Link
              href={href}
              onClick={close}
              prefetch={false}
              className="block text-[14px] font-semibold leading-snug tracking-[-0.015em] [overflow-wrap:anywhere] hover:text-ocean sm:text-15"
            >
              {product.title}
            </Link>
            {merchandise.title !== DEFAULT_OPTION && (
              <p className="mt-1 text-13 text-slateblue">{merchandise.title}</p>
            )}
          </div>
          <div className="text-right text-[14px] font-semibold tabular-nums sm:text-15">
            <Price {...cost.totalAmount} />
            {previous > Number(cost.totalAmount.amount) && (
              <Price
                amount={String(previous)}
                currencyCode={compareAtPrice.currencyCode}
                className="text-12 font-normal text-slateblue line-through"
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <div className="flex items-center rounded-full border border-line text-[14px]">
            <EditItemQuantityButton
              title={product.title}
              type="minus"
              disabled={disabled}
              onClick={() => update(quantity - 1)}
            />
            <span className="min-w-[22px] text-center font-semibold tabular-nums">{quantity}</span>
            <EditItemQuantityButton
              title={product.title}
              type="plus"
              disabled={disabled}
              onClick={() => update(quantity + 1)}
            />
          </div>
          <button
            type="button"
            className="min-h-[40px] text-13 text-slateblue underline underline-offset-4 hover:text-ocean"
            aria-label={`Rimuovi ${product.title}`}
            disabled={disabled}
            onClick={() => update(0)}
          >
            Rimuovi
          </button>
        </div>
      </div>
    </li>
  );
}

export default function CartDrawer({
  cart,
  receipt,
  onClose
}: {
  cart?: Cart;
  receipt: RoutineReceipt | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const hasItems = Boolean(cart?.lines.length);
  const productIds = Array.from(
    new Set(cart?.lines.map(({ merchandise }) => merchandise.product.id))
  );
  const busy = Boolean(pending);

  useEffect(() => {
    const panel = dialog.current;
    panel.showModal();
    return () => panel.close();
  }, []);

  async function change(id: string, operation: () => Promise<string | void>) {
    if (busy) return;
    setError('');
    setPending(id);
    try {
      const message = await operation();
      if (message) setError(message);
    } catch {
      setError('Impossibile aggiornare il carrello. Riprova tra poco.');
    } finally {
      setPending('');
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby="cart-heading"
      onCancel={onClose}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX < event.currentTarget.getBoundingClientRect().left
        )
          onClose();
      }}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-[var(--gutter)] py-[var(--block-space)]">
        <div className="flex items-center gap-3">
          <h2
            id="cart-heading"
            className="text-[24px] font-medium tracking-[-0.04em] sm:text-[28px]"
          >
            Il tuo carrello
          </h2>
          {hasItems && (
            <span
              className="rounded-full bg-mist px-2.5 py-1 text-13 font-semibold text-ocean"
              aria-live="polite"
            >
              {cart.totalQuantity}
              <span className="sr-only">
                {cart.totalQuantity === 1 ? ' prodotto' : ' prodotti'}
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label="Chiudi il carrello"
          onClick={onClose}
          className="-mr-2 grid h-11 w-11 place-items-center rounded-full hover:bg-mist"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {hasItems && <ShippingProgress total={cart.cost.totalAmount} />}
        {receipt && (
          <div className="px-[var(--gutter)]">
            <RoutineSummary receipt={receipt} />
          </div>
        )}
        {hasItems ? (
          <>
            <ul
              aria-label="Prodotti nel carrello"
              className="mx-[var(--gutter)] divide-y divide-line border-b border-line"
              aria-busy={busy}
            >
              {cart.lines.map((item) => (
                <CartLine
                  key={item.id}
                  item={item}
                  disabled={busy}
                  close={onClose}
                  update={(quantity) =>
                    change(item.id, () =>
                      updateItemQuantity(null, {
                        lineId: item.id,
                        variantId: item.merchandise.id,
                        quantity
                      })
                    )
                  }
                />
              ))}
            </ul>
            <Recommendations
              key={productIds.join(',')}
              pending={pending}
              onAdd={(variantId) => change(variantId, () => addItem(null, variantId))}
              onClose={onClose}
            />
          </>
        ) : (
          <div className="flex min-h-[72%] flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-6 grid h-20 w-20 place-items-center rounded-full bg-mist text-ocean">
              <ShoppingBagIcon className="h-9 w-9" />
            </div>
            <p className="text-title-4">Il tuo carrello è vuoto.</p>
            <Link href="/search" onClick={onClose} className="button-primary-base mt-7">
              Scopri i prodotti <ArrowRightIcon className="h-5 w-5" />
            </Link>
          </div>
        )}
      </div>

      {hasItems && (
        <footer className={`${styles.footer} shrink-0 border-t border-line`}>
          {error && (
            <p role="alert" className="mb-2 text-13 text-red-700">
              {error}
            </p>
          )}
          <div
            className="flex items-center justify-between gap-2 text-19 font-semibold tracking-[-0.02em]"
            aria-live="polite"
          >
            <span>Subtotale</span>
            <Price {...cart.cost.subtotalAmount} className="tabular-nums" />
          </div>
          <small className="mt-1 block text-12 text-slateblue">
            IVA inclusa ·{' '}
            {cart.cost.totalAmount.currencyCode === 'EUR' &&
            Number(cart.cost.totalAmount.amount) >= FREE_SHIPPING_THRESHOLD_EUR
              ? 'Spedizione gratuita'
              : 'Spedizione calcolata alla cassa'}{' '}
            ·{' '}
            <Link
              href="/policy/return"
              prefetch={false}
              onClick={onClose}
              className="underline underline-offset-2"
            >
              Resi
            </Link>
          </small>
          <button
            type="button"
            onClick={() => window.location.assign(cart.checkoutUrl)}
            className="button-primary-lg mt-4 w-full !gap-3"
            disabled={busy || !cart.checkoutUrl}
          >
            <LockClosedIcon className="h-5 w-5" />
            {busy ? 'Aggiornamento…' : 'Procedi al pagamento'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              if (pathname === '/aggiungi-routine') router.replace('/search');
            }}
            className="mt-1 w-full py-3 text-center text-[14px] font-semibold hover:text-ocean"
          >
            Continua gli acquisti
          </button>
        </footer>
      )}
    </dialog>
  );
}
