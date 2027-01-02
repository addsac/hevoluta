import { ArrowUpRightIcon, ChevronDownIcon, PlusIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function ProductDetails({ story }: { story?: string }) {
  const text = story?.replace(/\r\n?/g, '\n').trim();
  if (!text) return null;

  // This field contains either an editorial story or numbered questions (1. or 1)).
  // Keep the entire original text if it doesn't follow the question/answer format.
  const blocks = text.split(/\n(?=\d+[.)]\s+[^\n]+\?\s*\n)/);
  const isFaq = blocks.every((block) => /^\d+[.)]\s+[^\n]+\?\s*\n\s*\S/.test(block));

  const questions =
    isFaq &&
    blocks.map((block, index) => {
      const start = block.indexOf('\n');
      const question = block.slice(0, start).replace(/^\d+[.)]\s+/, '');
      return (
        <details key={index} className="group/question">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-medium hover:text-sky-200 focus-visible:outline-sky-200 lg:text-17 [&::-webkit-details-marker]:hidden">
            {question}
            <PlusIcon className="h-5 w-5 shrink-0 text-sky-200 group-open/question:rotate-45 motion-safe:transition-transform" />
          </summary>
          <p className="max-w-prose whitespace-pre-line pb-7 leading-relaxed text-sky-50/90 motion-safe:animate-fadeIn">
            {block.slice(start).trim()}
          </p>
        </details>
      );
    });

  return (
    <section
      className="grid gap-8 bg-ink px-[5vw] py-14 text-white lg:grid-cols-[1fr_2fr] lg:gap-[6vw] lg:py-[6vw]"
      aria-labelledby="product-details"
    >
      <div>
        <h2 className="section-heading" id="product-details">
          {isFaq ? 'Domande frequenti' : 'La storia del prodotto'}
        </h2>
        <Link href="/chat" className="section-link mt-6 hover:!text-sky-200">
          Chatta con noi <ArrowUpRightIcon className="h-4 w-4" />
        </Link>
      </div>
      {questions ? (
        <div className="divide-y divide-white/25 border-y border-white/25">
          {questions.slice(0, 5)}
          {questions.length > 5 && (
            <details className="group/more">
              <summary className="flex cursor-pointer list-none items-center gap-3 py-6 font-semibold text-sky-200 focus-visible:outline-sky-200 [&::-webkit-details-marker]:hidden">
                <span className="group-open/more:hidden">
                  Tutte le domande ({questions.length})
                </span>
                <span className="hidden group-open/more:inline">Mostra meno</span>
                <ChevronDownIcon className="h-4 w-4 group-open/more:rotate-180" />
              </summary>
              <div className="divide-y divide-white/25 border-t border-white/25">
                {questions.slice(5)}
              </div>
            </details>
          )}
        </div>
      ) : (
        <p className="max-w-prose whitespace-pre-line leading-relaxed text-sky-50/90">{text}</p>
      )}
    </section>
  );
}
