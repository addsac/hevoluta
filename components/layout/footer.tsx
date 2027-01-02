import AuthButtons from 'components/ui/auth-buttons';
import { getFooterProducts } from 'lib/shopify';
import { Customer } from 'lib/shopify/types';
import { cookies } from 'next/headers';
import Link from 'next/link';
import Balancer from 'react-wrap-balancer';

export default async function Footer({ customer }: { customer: Customer }) {
  const products = await getFooterProducts();
  const token = cookies().get('login-token')?.value;

  return (
    <footer className="flex w-full flex-col bg-mist px-[5vw]">
      <div className="flex w-full flex-col gap-16 py-16 lg:flex-row lg:gap-8">
        <div className="w-full lg:w-1/3">
          {/* logo */}
          <img src="/img/logo.png" alt="Hevoluta" className="h-5 w-auto" />

          <p className="text-body-1_2_170 mt-8 max-w-[400px] text-slateblue lg:pr-10">
            <Balancer>
              I cosmetici HEVOLUTA® sono prodotti in un’azienda italiana, situata in Italia e
              regolarmente certificata UNI EN ISO 9001:2008, UNI EN ISO 22716:2007 e ISO 13485
              (produzione di dispositivi medici per uso topico), per garantire i massimi livelli di
              qualità e sicurezza dalla “ricerca e sviluppo”, alla produzione fino al
              confezionamento del cosmetico.
            </Balancer>
          </p>
        </div>
        <div className="grid w-full gap-10 sm:grid-cols-3 lg:w-2/3 lg:gap-6">
          <div className="flex w-full flex-col gap-5 lg:gap-7">
            <p className="font-semibold">Pagine</p>

            <div className="flex flex-col items-start gap-3 lg:gap-4">
              <Link href="/" className="button-text">
                {' '}
                Home{' '}
              </Link>
              <Link href="/search" className="button-text">
                {' '}
                Prodotti{' '}
              </Link>
              <Link href="/blog" className="button-text">
                {' '}
                Blog{' '}
              </Link>
              <Link href="/chat" className="button-text">
                {' '}
                Chatta con noi{' '}
              </Link>
              <Link href="/about" className="button-text">
                {' '}
                Chi siamo{' '}
              </Link>
              <Link href="/manifesto" className="button-text">
                {' '}
                Manifesto Hevoluta{' '}
              </Link>
              <AuthButtons customer={customer} theme="text" token={token} />
            </div>
          </div>

          <div className="flex w-full flex-col gap-5 lg:gap-7">
            <p className="font-semibold">Prodotti</p>

            <div className="flex flex-col items-start gap-3 lg:gap-4">
              {products.slice(0, 5).map((item) => (
                <Link
                  prefetch={false}
                  key={item.handle}
                  href={`/products/${item.handle}`}
                  className="button-text"
                >
                  <Balancer>{item.title}</Balancer>
                </Link>
              ))}

              {products.length > 5 && (
                <Link href="/search" className="button-text">
                  <Balancer>Vedi tutti...</Balancer>
                </Link>
              )}
            </div>
          </div>

          <div className="flex w-full flex-col gap-5 lg:gap-7">
            <p className="font-semibold">Contatti</p>

            <div className="flex flex-col items-start gap-3 lg:gap-4">
              <Link href="mailto:moirabonaldo@gmail.com" className="button-text break-all">
                {' '}
                moirabonaldo@gmail.com{' '}
              </Link>
              <p>
                <Balancer>
                  Siamo a tua disposizione in chat dal lunedì al venerdi (CET), dalle 9:00 alle
                  12:00 e dalle 15:00 alle 18:00.
                </Balancer>
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="https://www.tiktok.com/@moirabonaldocosmetologa?_t=8iybYXlBN5M&_r=1"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ink hover:bg-ocean"
                >
                  <img src="/img/social/social-tiktok.png" alt="TikTok" className="h-5 w-auto" />
                </Link>
                <Link
                  href="https://instagram.com/hevoluta"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ink hover:bg-ocean"
                >
                  <img
                    src="/img/social/social-instagram.png"
                    alt="Instagram"
                    className="h-6 w-auto"
                  />
                </Link>
                <Link
                  href="https://www.facebook.com/drssabonaldomoira"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ink hover:bg-ocean"
                >
                  <img
                    src="/img/social/social-facebook.png"
                    alt="Facebook"
                    className="h-5 w-auto"
                  />
                </Link>
                <Link
                  href="https://www.youtube.com/@MoiraBonaldo"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ink hover:bg-ocean"
                >
                  <img src="/img/social/social-youtube.png" alt="YouTube" className="h-4 w-auto" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-5 border-t border-line py-10 text-center">
        <p className="text-body-1_2">
          <Balancer>
            P.Iva e C.F.: 05063580285 &nbsp;&nbsp;|&nbsp;&nbsp; Sede: Via degli Alpini 13/5 35013 -
            Cittadella (PD) - Italia &nbsp;&nbsp;|&nbsp;&nbsp;
            <Link className="button-text" href="/policy/privacy">
              Privacy
            </Link>
            &nbsp; | &nbsp;
            <Link className="button-text" href="/policy/terms">
              Termini
            </Link>
            &nbsp; | &nbsp;
            <Link className="button-text" href="/policy/delivery">
              Spedizioni
            </Link>
            &nbsp; | &nbsp;
            <Link className="button-text" href="/policy/return">
              Rimborsi
            </Link>
            &nbsp; | &nbsp;
            <a className="button-text" href="?cookie=open-modal">
              Gestione cookie
            </a>
          </Balancer>
        </p>

        <p className="text-body-1_2 text-slateblue">
          © {new Date().getFullYear()} HEVOLUTA® - All rights reserved &nbsp;|&nbsp; Il nome
          Hevoluta ® è un marchio registrato di Moira Bonaldo
        </p>
      </div>
    </footer>
  );
}
