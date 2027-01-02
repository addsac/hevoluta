'use client';

import { ShoppingBagIcon } from '@heroicons/react/24/outline';
import type { Cart } from 'lib/shopify/types';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useRoutineCart } from './routine-context';

const CartDrawer = dynamic(() => import('./drawer'));

export default function CartModal({ cart }: { cart?: Cart }) {
  const { receipt, dismissReceipt } = useRoutineCart();
  const [isOpen, setIsOpen] = useState(false);
  const quantity = cart?.totalQuantity ?? 0;
  const previous = useRef(quantity);

  useEffect(() => {
    // A routine import may need to show a receipt even if no items were added.
    if (receipt || quantity > previous.current) setIsOpen(true);
    previous.current = quantity;
  }, [quantity, receipt]);

  function closeCart() {
    setIsOpen(false);
    dismissReceipt();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="button-menu-cart"
        aria-label="Apri il carrello"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <ShoppingBagIcon className="h-[21px] w-[21px]" />
        <span
          className={
            quantity ? 'min-w-[20px] rounded-full bg-ink px-1 text-[11px] leading-5 text-white' : ''
          }
        >
          {quantity}
        </span>
      </button>
      {isOpen && <CartDrawer cart={cart} receipt={receipt} onClose={closeCart} />}
    </>
  );
}
