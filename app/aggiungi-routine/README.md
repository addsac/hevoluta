# Pulsante della guida skincare

Aprire come normale pagina di primo livello nello stesso browser dello shop.

```text
https://www.hevoluta.com/aggiungi-routine?items=51183821947219:12,56066683994451:4&request_id=prova-001
```

- `items` contiene da 1 a 100 coppie `ID_variante:quantità`, separate da virgole. Usare le cifre dell’ID Shopify come stringa e quantità intere positive. Il sito somma le coppie ripetute e legge prezzi e disponibilità da Shopify.
- `request_id` identifica una selezione confermata. Sono ammessi da 1 a 128 caratteri tra lettere ASCII, cifre, trattino e underscore. Generarlo con `crypto.randomUUID()` alla conferma e conservare lo stesso URL per eventuali doppi clic o tentativi ripetuti. Generare un nuovo ID per ogni nuova aggiunta intenzionale, anche a pari prodotti.
- Usare un singolo `&` nell’URL, oppure `&amp;` nel sorgente HTML. Anche i separatori codificati con `URLSearchParams` sono accettati. Omettere dati personali, prezzi e identificativi del carrello.

Il caricamento iniziale della pagina è in sola lettura. Il browser invia una Server Action dopo l’attivazione della pagina. Il controllo dei duplicati vale nello stesso profilo del browser con i dati del sito disponibili. La cronologia locale usa IndexedDB e il server controlla anche gli ultimi 64 identificativi tramite cookie per 30 giorni. L’apertura in un browser integrato o in un altro profilo può creare un carrello separato.

## Collaudo locale

Eseguire `node --test tests/routine.test.cjs` per i test della logica. Per collaudare la pagina con il catalogo simulato, avviare `node tests/fixtures/shopify.cjs` e, in un secondo terminale, eseguire dalla radice del progetto

```sh
SHOPIFY_STORE_DOMAIN=fixture.invalid SHOPIFY_STOREFRONT_ACCESS_TOKEN=fixture NODE_OPTIONS=--require=./tests/fixtures/shopify.cjs NEXT_TELEMETRY_DISABLED=1 npm run dev -- -H 127.0.0.1
```

Usare il percorso dell’esempio su `http://127.0.0.1:3000`. Verificare 16 confezioni e, con il cookie `cartId=seeded` e un nuovo ID richiesta, 14 Reset Eyes, 4 Lift Up Mask e 1 Crema viso. Ricaricamento e ritorno indietro devono conservare anche le modifiche manuali. Per provare le disponibilità parziali usare `items=555:5,444:3,666:7` con un nuovo ID. La simulazione offre 3 confezioni della prima variante, la seconda è esaurita e la terza è sconosciuta.
