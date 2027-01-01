import { parseRoutine } from 'lib/routine';
import Link from 'next/link';
import RoutineImport from './routine-import';

export const metadata = {
  title: 'La tua routine',
  robots: { index: false, follow: false },
  referrer: 'no-referrer'
};

export default function RoutinePage({
  searchParams
}: {
  searchParams: { items?: string | string[]; request_id?: string | string[] };
}) {
  const { items, request_id: requestId } = searchParams;
  return (
    <section className="bg-gradient-gray mx-5 mt-5 flex min-h-[360px] flex-col items-center justify-center gap-6 px-5 py-20 text-center">
      <h1 className="text-title-2">La tua routine</h1>
      {typeof items === 'string' &&
      typeof requestId === 'string' &&
      parseRoutine(items, requestId) ? (
        <RoutineImport items={items} requestId={requestId} />
      ) : (
        <p role="alert" className="max-w-md">
          Il link non è valido. Torna alla guida e conferma di nuovo la selezione con quantità
          intere e positive.
        </p>
      )}
      <Link href="/search" className="button-text-visible-underline">
        Scopri tutti i prodotti
      </Link>
    </section>
  );
}
