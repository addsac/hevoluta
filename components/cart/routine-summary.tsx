import type { RoutineReceipt } from 'lib/routine';

export default function RoutineSummary({ receipt }: { receipt: RoutineReceipt }) {
  const { lines, message, repeated } = receipt;
  const incomplete = !lines.length || lines.some((line) => line.added < line.requested);

  return (
    <section
      role="status"
      aria-live="polite"
      className={`mt-5 space-y-2.5 rounded-xl p-4 text-13 [overflow-wrap:anywhere] ${
        incomplete ? 'bg-amber-50' : 'bg-mist'
      }`}
    >
      <h2 className="text-title-5">{repeated ? 'Richiesta già elaborata' : 'La tua routine'}</h2>
      {repeated && !message && <p>Le quantità non sono state aggiunte una seconda volta.</p>}
      {message && <p>{message}</p>}
      {lines.length > 0 ? (
        <>
          {repeated && <p>Esito della prima richiesta</p>}
          <ul className="space-y-2.5">
            {lines.map(({ id, title, requested, added, reason }) => {
              const missing = requested - added;
              return (
                <li key={id}>
                  <p className="font-semibold">{title || `Variante ${id}`}</p>
                  <p>
                    Confezioni aggiunte{' '}
                    <strong>
                      {added} su {requested}
                    </strong>
                  </p>
                  {missing > 0 && (
                    <p className="text-amber-900">
                      {missing === 1 ? 'Manca 1 confezione.' : `Mancano ${missing} confezioni.`}
                      {reason && ` ${reason}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        !message && !repeated && <p>Nessun prodotto aggiunto.</p>
      )}
    </section>
  );
}
