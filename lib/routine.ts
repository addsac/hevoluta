export type RoutineItem = { id: string; quantity: number };
export type RoutineRequest = { requestId: string; items: RoutineItem[] };
export type RoutineReceipt = {
  lines: {
    id: string;
    title: string;
    requested: number;
    added: number;
    reason?: string;
  }[];
  repeated?: boolean;
  message?: string;
};

export type RoutineVariant = {
  id: string;
  title: string;
  product: { title: string; tags: string[] };
  availableForSale: boolean;
  quantityAvailable?: number | null;
  currentlyNotInStock: boolean;
  quantityRule: { minimum: number; maximum: number | null; increment: number };
};

type CartLine = { id: string; merchandise: { id: string }; quantity: number };

const MAX_QUANTITY = 2147483647; // Shopify GraphQL Int
const MAX_VARIANT_ID = '18446744073709551615';

export function parseRoutine(items: unknown, requestId: unknown): RoutineRequest | null {
  if (
    typeof requestId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(requestId) ||
    typeof items !== 'string' ||
    !items.length ||
    items.length > 4096
  )
    return null;

  const pairs = items.split(',');
  if (pairs.length > 100) return null;
  const quantities = new Map<string, number>();
  for (const pair of pairs) {
    const match = /^([1-9]\d{0,19}):([1-9]\d{0,9})$/.exec(pair);
    if (!match) return null;
    const [, id, count] = match;
    // Keep variant IDs as strings, including those outside JS's safe integer range.
    if (id.length === MAX_VARIANT_ID.length && id > MAX_VARIANT_ID) return null;
    const quantity = (quantities.get(id) || 0) + Number(count);
    if (quantity > MAX_QUANTITY) return null;
    quantities.set(id, quantity);
  }
  return { requestId, items: Array.from(quantities, ([id, quantity]) => ({ id, quantity })) };
}

export const variantGid = (id: string) => `gid://shopify/ProductVariant/${id}`;

export function planRoutine(
  items: RoutineItem[],
  variants: (RoutineVariant | null)[],
  lines: CartLine[],
  hiddenTag: string
) {
  return items.map(({ id, quantity: requested }) => {
    const merchandiseId = variantGid(id);
    const variant = variants.find((v) => v?.id === merchandiseId);
    const existing = lines.filter((line) => line.merchandise.id === merchandiseId);
    const before = existing.reduce((sum, line) => sum + line.quantity, 0);
    const base = {
      id,
      merchandiseId,
      requested,
      before,
      lineId: existing[0]?.id,
      lineQuantity: existing[0]?.quantity ?? 0
    };
    if (!variant || variant.product.tags.includes(hiddenTag)) {
      return {
        ...base,
        title: `Variante ${id}`,
        add: 0,
        reason: 'Prodotto non trovato nel catalogo.'
      };
    }
    const title =
      variant.title === 'Default Title'
        ? variant.product.title
        : `${variant.product.title} · ${variant.title}`;
    const { minimum, maximum, increment } = variant.quantityRule;
    const available =
      !variant.availableForSale || variant.currentlyNotInStock
        ? 0
        : variant.quantityAvailable ?? MAX_QUANTITY;
    const limit = Math.min(before + requested, available, maximum ?? MAX_QUANTITY);
    const target = Math.floor(limit / increment) * increment;
    const add = target >= minimum ? Math.max(0, target - before) : 0;
    let reason: string | undefined;
    if (available <= 0) reason = 'Prodotto esaurito.';
    else if (add < requested) {
      reason =
        available < before + requested
          ? 'Disponibilità insufficiente.'
          : 'Quantità limitata dalle regole di acquisto.';
    }
    return { ...base, title, add, reason };
  });
}

// Compare against the actual Shopify response, including stock changes during the import.
export function routineReceipt(
  plan: ReturnType<typeof planRoutine>,
  lines: CartLine[]
): RoutineReceipt {
  return {
    lines: plan.map(({ id, title, requested, merchandiseId, before, reason }) => {
      const after = lines.reduce(
        (sum, line) => sum + (line.merchandise.id === merchandiseId ? line.quantity : 0),
        0
      );
      const added = Math.max(0, Math.min(requested, after - before));
      return {
        id,
        title,
        requested,
        added,
        ...(added < requested && { reason: reason || 'Quantità non confermata da Shopify.' })
      };
    })
  };
}
