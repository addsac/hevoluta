'use client';

import clsx from 'clsx';
import { addItem } from 'components/cart/actions';
import LoadingDots from 'components/loading-dots';
import { useFormState, useFormStatus } from 'react-dom';

function SubmitButton({
  availableForSale,
  selectedVariantId,
  closeModalOnAddToCart
}: {
  availableForSale: boolean;
  selectedVariantId: string | undefined;
  closeModalOnAddToCart?: () => void;
}) {
  const { pending } = useFormStatus();
  const buttonClasses = 'relative flex items-center justify-center gap-4 w-full button-primary-lg';
  const disabledClasses = 'cursor-not-allowed';

  if (!availableForSale) {
    return (
      <button disabled className={clsx(buttonClasses, disabledClasses)}>
        Prodotto esaurito
      </button>
    );
  }

  if (!selectedVariantId) {
    return (
      <button className={clsx(buttonClasses, disabledClasses)} disabled>
        Scegli un formato
      </button>
    );
  }

  return (
    <button
      onClick={(e: React.FormEvent<HTMLButtonElement>) => {
        if (closeModalOnAddToCart) setTimeout(() => closeModalOnAddToCart(), 800);
        if (pending) e.preventDefault();
      }}
      className={clsx(buttonClasses, pending && disabledClasses)}
      disabled={pending}
    >
      <div className="absolute left-0 ml-4">
        {pending ? <LoadingDots className="mb-3 bg-white" /> : <></>}
      </div>
      Aggiungi al carrello
    </button>
  );
}

export function AddToCart({
  selectedVariantId,
  availableForSale,
  closeModalOnAddToCart
}: {
  selectedVariantId: string | undefined;
  availableForSale: boolean;
  closeModalOnAddToCart?: () => void;
}) {
  const [message, formAction] = useFormState(addItem, null);
  const actionWithVariant = formAction.bind(null, selectedVariantId);

  return (
    <form action={actionWithVariant}>
      <SubmitButton
        availableForSale={availableForSale}
        selectedVariantId={selectedVariantId}
        closeModalOnAddToCart={closeModalOnAddToCart}
      />
      <p aria-live="polite" className="sr-only" role="status">
        {message}
      </p>
    </form>
  );
}
