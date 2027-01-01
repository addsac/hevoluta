'use server';

import { createHash } from 'node:crypto';
import { HIDDEN_PRODUCT_TAG, TAGS } from 'lib/constants';
import { parseRoutine, planRoutine, routineReceipt, variantGid } from 'lib/routine';
import type { RoutineReceipt, RoutineVariant } from 'lib/routine';
import { addToCart, createCart, getCart, shopifyFetch, updateCart } from 'lib/shopify';
import { routineVariantsQuery } from 'lib/shopify/queries/routine';
import { revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';

type VariantLookup = {
  variables: { ids: string[]; readStock: boolean };
  data: { nodes: (RoutineVariant | null)[] };
};

async function lookup(ids: string[]) {
  const fetchVariants = async (readStock: boolean) => {
    const { body } = await shopifyFetch<VariantLookup>({
      query: routineVariantsQuery,
      variables: { ids, readStock },
      cache: 'no-store'
    });
    return body.data.nodes;
  };
  try {
    return await fetchVariants(true);
  } catch (error) {
    // Some Storefront tokens can read products but not exact stock counts.
    // In that case Shopify enforces the limit when writing the cart.
    const cause = error as { error?: { message?: string }; message?: string };
    if (
      !/quantityAvailable|unauthenticated_read_product_inventory/i.test(
        cause.error?.message || cause.message || ''
      )
    )
      throw error;
    return fetchVariants(false);
  }
}

const historyCookie = 'routineRequests';

export async function importRoutine(
  items: string,
  requestId: string
): Promise<RoutineReceipt & { retryable?: boolean }> {
  const request = parseRoutine(items, requestId);
  if (!request) return { lines: [], message: 'Link della routine non valido.' };

  const jar = cookies();
  const key = createHash('sha256').update(request.requestId).digest('base64url');
  const recent = (jar.get(historyCookie)?.value || '').split('.').filter(Boolean);
  if (recent.includes(key)) return { repeated: true, lines: [] };

  let mutationStarted = false;
  let processed = false;
  try {
    const cartId = jar.get('cartId')?.value;
    const [variants, current] = await Promise.all([
      lookup(request.items.map((item) => variantGid(item.id))),
      cartId ? getCart(cartId) : undefined
    ]);
    const cart = current || (await createCart());
    if (!current) jar.set('cartId', cart.id, { path: '/', sameSite: 'lax' });

    const plan = planRoutine(request.items, variants, cart.lines, HIDDEN_PRODUCT_TAG);
    let remainingLines = 250 - cart.lines.length;
    for (const entry of plan) {
      if (!entry.lineId && entry.add && remainingLines-- <= 0) {
        entry.add = 0;
        entry.reason = 'Il carrello ha raggiunto il limite di prodotti diversi.';
      }
    }
    const updates = plan
      .filter((p) => p.add && p.lineId)
      .map((p) => ({
        id: p.lineId,
        merchandiseId: p.merchandiseId,
        quantity: p.lineQuantity + p.add
      }));
    const additions = plan
      .filter((p) => p.add && !p.lineId)
      .map((p) => ({
        merchandiseId: p.merchandiseId,
        quantity: p.add
      }));
    let result = cart;
    mutationStarted = Boolean(updates.length || additions.length);
    try {
      // Adding products can change existing Shopify cart line IDs.
      if (updates.length) result = await updateCart(cart.id, updates);
      if (additions.length) result = await addToCart(cart.id, additions);
    } catch (error) {
      // A transport error may follow a successful write. Check the actual delta.
      const current = await getCart(cart.id);
      if (!current) throw error;
      result = current;
    }
    processed = true;
    return routineReceipt(plan, result.lines);
  } catch {
    return mutationStarted
      ? {
          lines: [],
          message:
            'Non è stato possibile confermare tutte le quantità. Controlla il carrello prima di riprovare dalla guida.'
        }
      : {
          lines: [],
          retryable: true,
          message: 'Non è stato possibile contattare il negozio. Ricarica la pagina per riprovare.'
        };
  } finally {
    if (processed || mutationStarted) {
      // Also guard sequential POST replays if site storage was cleared but cookies remain.
      jar.set(historyCookie, [key, ...recent.slice(0, 63)].join('.'), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/aggiungi-routine',
        maxAge: 60 * 60 * 24 * 30
      });
      revalidateTag(TAGS.cart);
    }
  }
}
