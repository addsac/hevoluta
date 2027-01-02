import { PlusIcon } from '@heroicons/react/24/outline';
import type { ProductDetailFields } from 'lib/shopify/types';

const sections = [
  ['benefici', 'Benefici'],
  ['indicazioni_prodotto', 'A chi è rivolto'],
  ['ingredienti', 'Ingredienti'],
  ['modalita_uso', 'Modalità d’uso'],
  ['cura_e_mantenimento', 'Cura e mantenimento']
];

export default function ProductAccordion({ metafields }: Pick<ProductDetailFields, 'metafields'>) {
  const available = sections
    .map(([key, title]) => ({
      title,
      text: metafields.find((field) => field?.key === key)?.value.trim()
    }))
    .filter((section) => section.text);

  if (!available.length) return null;
  return (
    <div className="divide-y divide-line border-y border-line">
      {available.map(({ title, text }) => (
        <details key={title} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 font-semibold hover:text-ocean [&::-webkit-details-marker]:hidden">
            {title}
            <PlusIcon className="h-5 w-5 text-ocean group-open:rotate-45 motion-safe:transition-transform" />
          </summary>
          <p className="whitespace-pre-line pb-6 leading-relaxed text-slateblue [overflow-wrap:anywhere] motion-safe:animate-fadeIn">
            {text}
          </p>
        </details>
      ))}
    </div>
  );
}
