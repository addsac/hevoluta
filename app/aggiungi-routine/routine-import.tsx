'use client';

import { useRoutineCart } from 'components/cart/routine-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { importRoutine } from './actions';
import { importOnce } from './once';

export default function RoutineImport({ items, requestId }: { items: string; requestId: string }) {
  const { showReceipt } = useRoutineCart();
  const router = useRouter();
  const [message, setMessage] = useState('Stiamo verificando la disponibilità dei prodotti…');

  useEffect(() => {
    let active = true;
    const start = async () => {
      if (!active || (document as Document & { prerendering?: boolean }).prerendering) return;
      if (!navigator.cookieEnabled) {
        setMessage('Per usare il carrello, abilita i cookie del sito e ricarica la pagina.');
        return;
      }

      try {
        const receipt = await importOnce(requestId, () => importRoutine(items, requestId));
        if (!active) return;
        // A concurrent tab may have received the cart cookie after this page was rendered.
        if (receipt.repeated) router.refresh();
        setMessage(receipt.message || 'Puoi controllare la tua selezione nel carrello.');
        showReceipt(receipt);
      } catch {
        if (active) {
          setMessage(
            'Non è stato possibile confermare la richiesta. Controlla il carrello e verifica che il browser consenta di salvare i dati del sito.'
          );
          router.refresh();
        }
      }
    };
    // Never mutate on a crawler GET, Next prefetch or browser prerender.
    document.addEventListener('prerenderingchange', start, { once: true });
    const timer = setTimeout(start, 0);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('prerenderingchange', start);
    };
  }, [items, requestId, router, showReceipt]);

  return (
    <>
      <p className="max-w-md" role="status">
        {message}
      </p>
      <noscript>Attiva JavaScript per aggiungere i prodotti al carrello.</noscript>
    </>
  );
}
