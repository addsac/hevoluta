import { getCartRecommendations } from 'lib/shopify/cart-recommendations';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const cartId = request.cookies.get('cartId')?.value;
  // Suggestions are optional. A failed storefront request must never block the cart.
  const products = cartId ? await getCartRecommendations(cartId).catch(() => []) : [];
  return NextResponse.json({ products }, { headers: { 'Cache-Control': 'private, no-store' } });
}
