import { Product } from 'lib/shopify/types';
import ProductCard from './product-card';

export default function ProductRows({ items }: { items: Product[] }) {
  return (
    <div className="grid w-full grid-cols-2 gap-x-3 gap-y-9 md:gap-x-5 lg:grid-cols-4 lg:gap-y-12">
      {items.map((item) => (
        <ProductCard key={item.id} item={item} />
      ))}
    </div>
  );
}
