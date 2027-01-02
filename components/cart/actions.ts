'use server';

import { TAGS } from 'lib/constants';
import { addToCart, createCart, getCart, removeFromCart, updateCart } from 'lib/shopify';
import { revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';

const missingCart = 'Il carrello non è più disponibile. Ricarica la pagina.';
const failedUpdate = 'Impossibile aggiornare il carrello. Riprova tra poco.';

export async function addItem(prevState: string | null, selectedVariantId: string | undefined) {
  if (!selectedVariantId) return 'Seleziona un formato.';
  try {
    const cartId = cookies().get('cartId')?.value;
    let cart = cartId ? await getCart(cartId) : undefined;
    if (!cart) {
      cart = await createCart();
      cookies().set('cartId', cart.id);
    }

    const result = await addToCart(cart.id, [{ merchandiseId: selectedVariantId, quantity: 1 }]);
    revalidateTag(TAGS.cart);
    if (result.totalQuantity <= cart.totalQuantity) {
      return 'Non è stato possibile aggiungere il prodotto. Verifica la disponibilità.';
    }
  } catch {
    return failedUpdate;
  }
}

export async function removeItem(prevState: string | null, lineId: string) {
  const cartId = cookies().get('cartId')?.value;
  if (!cartId) return missingCart;
  try {
    const result = await removeFromCart(cartId, [lineId]);
    revalidateTag(TAGS.cart);
    if (result.lines.some((line) => line.id === lineId)) return failedUpdate;
  } catch {
    return failedUpdate;
  }
}

export async function updateItemQuantity(
  prevState: string | null,
  { lineId, variantId, quantity }: { lineId: string; variantId: string; quantity: number }
) {
  if (quantity === 0) return removeItem(prevState, lineId);
  const cartId = cookies().get('cartId')?.value;
  if (!cartId) return missingCart;
  try {
    const result = await updateCart(cartId, [{ id: lineId, merchandiseId: variantId, quantity }]);
    revalidateTag(TAGS.cart);
    if (result.lines.find((line) => line.id === lineId)?.quantity !== quantity) {
      return 'La quantità richiesta non è disponibile. Controlla il carrello.';
    }
  } catch {
    return failedUpdate;
  }
}
